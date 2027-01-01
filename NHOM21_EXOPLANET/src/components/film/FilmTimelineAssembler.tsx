import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  Volume2,
  Subtitles,
  ArrowUp,
  ArrowDown,
  Scissors,
  Music2,
  Mic,
  Download,
  Plus,
  Trash2,
  Film,
  Sparkles,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  FileText,
} from 'lucide-react';
import {
  FilmAudioTrackItem,
  FilmMixSettings,
  FilmProjectState,
  FilmScene,
  FilmServerCapabilities,
  FilmSubtitleCue,
  FilmVideoClipVersion,
} from '../../types/film';
import {
  buildSrtContent,
  dataUrlToBlob,
  formatTimecodeExact,
  loadFilmAssetBlob,
  probeAudioDuration,
  resolveBuiltinAssetUrl,
  saveFilmAsset,
} from '../../services/filmDb';
import { SYNTH_PRESETS, SynthPresetId, synthesizePresetWav } from '../../services/filmAudioSynth';

interface FilmTimelineAssemblerProps {
  project: FilmProjectState;
  capabilities: FilmServerCapabilities | null;
  assetUrls: Record<string, string>;
  onRegisterAssetUrl: (assetId: string, url: string) => void;
  onUpdateProject: (updater: (prev: FilmProjectState) => FilmProjectState) => void;
  onNotify: (type: 'info' | 'success' | 'warning' | 'error', text: string) => void;
}

function getOrderedSceneClips(scene: FilmScene): FilmVideoClipVersion[] {
  const clips = [...scene.videoVersions];
  clips.sort((a, b) => a.orderIndex - b.orderIndex);
  return clips;
}

function resolveClipAtTime(
  scene: FilmScene,
  offsetInScene: number
): { clip: FilmVideoClipVersion | null; localSeekSec: number } {
  const clips = getOrderedSceneClips(scene);
  if (clips.length === 0) return { clip: null, localSeekSec: 0 };

  let cursor = 0;
  for (const clip of clips) {
    const segLen = Math.max(0.5, clip.trimEndSec - clip.trimStartSec);
    if (offsetInScene >= cursor && offsetInScene < cursor + segLen) {
      return {
        clip,
        localSeekSec: clip.trimStartSec + (offsetInScene - cursor),
      };
    }
    cursor += segLen;
  }
  const last = clips[clips.length - 1];
  return {
    clip: last,
    localSeekSec: Math.min(last.trimEndSec, last.trimStartSec + (offsetInScene % Math.max(0.5, last.trimEndSec - last.trimStartSec))),
  };
}

export const FilmTimelineAssembler: React.FC<FilmTimelineAssemblerProps> = ({
  project,
  capabilities,
  assetUrls,
  onRegisterAssetUrl,
  onUpdateProject,
  onNotify,
}) => {
  const [selectedSceneNum, setSelectedSceneNum] = useState<number>(1);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [selectedPreset, setSelectedPreset] = useState<SynthPresetId>('sci_fi_ambient');
  const [synthBusy, setSynthBusy] = useState<boolean>(false);
  const [ttsBusyId, setTtsBusyId] = useState<string | null>(null);
  const [newSubSpeaker, setNewSubSpeaker] = useState<string>('Người dẫn chuyện');
  const [newSubText, setNewSubText] = useState<string>('');
  const [newSubStart, setNewSubStart] = useState<number>(0);
  const [newSubEnd, setNewSubEnd] = useState<number>(5);

  const [exporting, setExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number>(0);
  const [exportStatusText, setExportStatusText] = useState<string>('');
  const [lastExportUrl, setLastExportUrl] = useState<{ url: string; fileName: string } | null>(null);

  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number>(0);
  const playingTrackAudioRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const exportAbortRef = useRef<boolean>(false);

  const activeScene = useMemo(
    () => project.scenes.find((s) => s.sceneNumber === selectedSceneNum) ?? project.scenes[0],
    [project.scenes, selectedSceneNum]
  );

  const currentPlaybackScene = useMemo(() => {
    return (
      project.scenes.find((s) => currentTime >= s.startSec && currentTime < s.endSec) ??
      project.scenes[project.scenes.length - 1]
    );
  }, [project.scenes, currentTime]);

  const currentSubtitle = useMemo(() => {
    if (!project.mix.subtitlesEnabled) return null;
    return (
      project.subtitles.find(
        (sub) => currentTime >= sub.startSec && currentTime <= sub.endSec
      ) ?? null
    );
  }, [project.subtitles, project.mix.subtitlesEnabled, currentTime]);

  const activeResolution = useMemo(() => {
    const offset = Math.max(0, currentTime - currentPlaybackScene.startSec);
    return resolveClipAtTime(currentPlaybackScene, offset);
  }, [currentPlaybackScene, currentTime]);

  const activeClipUrl = activeResolution.clip
    ? assetUrls[activeResolution.clip.assetId]
    : undefined;

  const ensureAssetUrlLoaded = useCallback(
    async (assetId: string): Promise<string | null> => {
      if (assetUrls[assetId]) return assetUrls[assetId];
      const direct = resolveBuiltinAssetUrl(assetId);
      if (direct) {
        onRegisterAssetUrl(assetId, direct);
        return direct;
      }
      const blob = await loadFilmAssetBlob(assetId);
      if (!blob) return null;
      const url = URL.createObjectURL(blob);
      onRegisterAssetUrl(assetId, url);
      return url;
    },
    [assetUrls, onRegisterAssetUrl]
  );

  // Preload URLs for active clips & audio tracks
  useEffect(() => {
    const neededIds = new Set<string>();
    project.scenes.forEach((sc) =>
      sc.videoVersions.forEach((v) => neededIds.add(v.assetId))
    );
    project.audioTracks.forEach((t) => neededIds.add(t.assetId));
    project.scenes.forEach((sc) =>
      sc.dialogues.forEach((d) => {
        if (d.audioAssetId) neededIds.add(d.audioAssetId);
      })
    );
    neededIds.forEach((id) => {
      if (!assetUrls[id]) {
        void ensureAssetUrlLoaded(id);
      }
    });
  }, [project.scenes, project.audioTracks, assetUrls, ensureAssetUrlLoaded]);

  // Stop all secondary audio elements
  const stopAllAudioTracks = useCallback(() => {
    playingTrackAudioRef.current.forEach((el) => {
      el.pause();
    });
  }, []);

  // Sync video & audio elements during master playback
  useEffect(() => {
    const v = previewVideoRef.current;
    if (v && activeClipUrl) {
      if (v.getAttribute('data-clip-src') !== activeClipUrl) {
        v.setAttribute('data-clip-src', activeClipUrl);
        v.src = activeClipUrl;
      }
      v.volume = Math.max(0, Math.min(1, project.mix.videoAudioVolume / 100));
      if (Math.abs(v.currentTime - activeResolution.localSeekSec) > 0.35) {
        if (v.readyState >= 1) {
          v.currentTime = activeResolution.localSeekSec;
        }
      }
      if (isPlaying && v.paused) {
        void v.play().catch(() => {});
      } else if (!isPlaying && !v.paused) {
        v.pause();
      }
    } else if (v && !activeClipUrl) {
      if (!v.paused) v.pause();
    }

    // Sync dialogue + music + SFX audio tracks
    const trackEntries: Array<{
      key: string;
      assetId: string;
      startSec: number;
      durationSec: number;
      vol: number;
    }> = [];

    project.scenes.forEach((sc) => {
      sc.dialogues.forEach((dlg) => {
        if (dlg.audioAssetId) {
          trackEntries.push({
            key: `dlg-${dlg.id}`,
            assetId: dlg.audioAssetId,
            startSec: sc.startSec + dlg.offsetSec,
            durationSec: dlg.durationSec,
            vol: (project.mix.dialogueVolume / 100) * 1.0,
          });
        }
      });
    });

    project.audioTracks.forEach((tr) => {
      const catMult =
        tr.category === 'music'
          ? project.mix.musicVolume / 100
          : tr.category === 'sfx'
            ? project.mix.sfxVolume / 100
            : project.mix.dialogueVolume / 100;
      trackEntries.push({
        key: `tr-${tr.id}`,
        assetId: tr.assetId,
        startSec: tr.startSec,
        durationSec: tr.durationSec,
        vol: catMult * (tr.volume / 100),
      });
    });

    const activeKeys = new Set<string>();
    for (const item of trackEntries) {
      const url = assetUrls[item.assetId];
      if (!url) continue;
      const inRange =
        isPlaying &&
        currentTime >= item.startSec &&
        currentTime < item.startSec + item.durationSec;

      let el = playingTrackAudioRef.current.get(item.key);
      if (inRange) {
        activeKeys.add(item.key);
        if (!el) {
          el = new Audio(url);
          playingTrackAudioRef.current.set(item.key, el);
        } else if (el.src !== url) {
          el.src = url;
        }
        el.volume = Math.max(0, Math.min(1, item.vol));
        const targetLocal = currentTime - item.startSec;
        if (Math.abs(el.currentTime - targetLocal) > 0.4 && el.readyState >= 1) {
          el.currentTime = targetLocal;
        }
        if (el.paused) {
          void el.play().catch(() => {});
        }
      }
    }

    playingTrackAudioRef.current.forEach((el, k) => {
      if (!activeKeys.has(k) && !el.paused) {
        el.pause();
      }
    });
  }, [
    isPlaying,
    currentTime,
    activeClipUrl,
    activeResolution.localSeekSec,
    project.mix,
    project.scenes,
    project.audioTracks,
    assetUrls,
  ]);

  // Playback master clock
  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      stopAllAudioTracks();
      return;
    }
    lastTickRef.current = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.1, (now - lastTickRef.current) / 1000);
      lastTickRef.current = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= project.targetDurationSec) {
          setIsPlaying(false);
          return project.targetDurationSec;
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, project.targetDurationSec, stopAllAudioTracks]);

  const updateMix = (patch: Partial<FilmMixSettings>) => {
    onUpdateProject((prev) => ({
      ...prev,
      mix: { ...prev.mix, ...patch },
    }));
  };

  const handleReorderClip = (sceneNum: number, clipId: string, dir: -1 | 1) => {
    onUpdateProject((prev) => ({
      ...prev,
      scenes: prev.scenes.map((sc) => {
        if (sc.sceneNumber !== sceneNum) return sc;
        const sorted = getOrderedSceneClips(sc);
        const idx = sorted.findIndex((c) => c.id === clipId);
        const target = idx + dir;
        if (idx < 0 || target < 0 || target >= sorted.length) return sc;
        const [moved] = sorted.splice(idx, 1);
        sorted.splice(target, 0, moved);
        return {
          ...sc,
          videoVersions: sorted.map((c, i) => ({ ...c, orderIndex: i })),
        };
      }),
    }));
  };

  const handleTrimClip = (
    sceneNum: number,
    clipId: string,
    patch: Partial<Pick<FilmVideoClipVersion, 'trimStartSec' | 'trimEndSec'>>
  ) => {
    onUpdateProject((prev) => ({
      ...prev,
      scenes: prev.scenes.map((sc) => {
        if (sc.sceneNumber !== sceneNum) return sc;
        return {
          ...sc,
          videoVersions: sc.videoVersions.map((c) => {
            if (c.id !== clipId) return c;
            const trimStart = Math.max(
              0,
              Math.min(c.durationSec - 0.5, patch.trimStartSec ?? c.trimStartSec)
            );
            const trimEnd = Math.max(
              trimStart + 0.5,
              Math.min(c.durationSec, patch.trimEndSec ?? c.trimEndSec)
            );
            return { ...c, trimStartSec: trimStart, trimEndSec: trimEnd };
          }),
        };
      }),
    }));
  };

  const handleSynthesizeAudio = async () => {
    setSynthBusy(true);
    try {
      const { blob, preset } = await synthesizePresetWav(selectedPreset);
      const assetId = `asset-audio-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      await saveFilmAsset(
        {
          id: assetId,
          kind: 'audio',
          name: `${preset.label}.wav`,
          mimeType: 'audio/wav',
          size: blob.size,
          durationSec: preset.durationSec,
          sourceLabel: 'Tổng hợp WAV nguyên bản (Trình duyệt)',
          createdAt: Date.now(),
          linkedTarget: `Phân cảnh ${String(activeScene.sceneNumber).padStart(2, '0')}`,
        },
        blob
      );
      const url = URL.createObjectURL(blob);
      onRegisterAssetUrl(assetId, url);

      const newTrack: FilmAudioTrackItem = {
        id: `track-${Date.now()}`,
        category: preset.category,
        title: preset.label,
        sceneNumber: activeScene.sceneNumber,
        startSec: activeScene.startSec,
        durationSec: Math.min(preset.durationSec, activeScene.durationSec),
        volume: preset.category === 'music' ? 75 : 90,
        assetId,
        sourceLabel: 'WAV nguyên bản',
        createdAt: Date.now(),
      };
      onUpdateProject((prev) => ({
        ...prev,
        audioTracks: [...prev.audioTracks, newTrack],
      }));
      onNotify(
        'success',
        `Đã tạo và gắn "${preset.label}" vào Phân cảnh ${String(activeScene.sceneNumber).padStart(2, '0')}.`
      );
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Không thể tổng hợp âm thanh.'
      );
    } finally {
      setSynthBusy(false);
    }
  };

  const handleUploadAudioTrack = async (
    files: FileList | null,
    category: 'music' | 'sfx' | 'dialogue'
  ) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    const dur = await probeAudioDuration(file);
    const assetId = `asset-audio-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    await saveFilmAsset(
      {
        id: assetId,
        kind: 'audio',
        name: file.name,
        mimeType: file.type || 'audio/mpeg',
        size: file.size,
        durationSec: dur,
        sourceLabel: 'Tệp người dùng tải lên',
        createdAt: Date.now(),
        linkedTarget: `Phân cảnh ${String(activeScene.sceneNumber).padStart(2, '0')}`,
      },
      file
    );
    const url = URL.createObjectURL(file);
    onRegisterAssetUrl(assetId, url);

    const newTrack: FilmAudioTrackItem = {
      id: `track-${Date.now()}`,
      category,
      title: file.name.replace(/\.[^.]+$/, ''),
      sceneNumber: activeScene.sceneNumber,
      startSec: activeScene.startSec,
      durationSec: Math.min(dur, project.targetDurationSec - activeScene.startSec),
      volume: category === 'music' ? 75 : 100,
      assetId,
      sourceLabel: 'Tải lên cục bộ',
      createdAt: Date.now(),
    };
    onUpdateProject((prev) => ({
      ...prev,
      audioTracks: [...prev.audioTracks, newTrack],
    }));
    onNotify('success', `Đã thêm tệp âm thanh "${file.name}" vào timeline.`);
  };

  const handleGenerateDialogueTts = async (dlgId: string) => {
    const dlg = activeScene.dialogues.find((d) => d.id === dlgId);
    if (!dlg) return;
    const charProfile =
      project.characters.find((c) => c.id === dlg.characterId) ?? project.characters[0];

    setTtsBusyId(dlgId);
    try {
      const resp = await fetch('/api/film/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: dlg.text,
          voice: charProfile?.defaultVoice ?? 'Charon',
          style: charProfile?.voiceStylePrompt ?? 'Giọng tiếng Việt điện ảnh rõ ràng',
        }),
      });
      const data = (await resp.json()) as {
        audioDataUrl?: string | null;
        fallback?: boolean;
        message?: string;
        error?: string;
      };
      if (resp.ok && (data.fallback || !data.audioDataUrl)) {
        onNotify(
          'info',
          data.message ||
            'TTS đám mây đang tạm nghỉ giới hạn tần suất; rạp chiếu sẽ tự động đọc bằng giọng tiếng Việt trình duyệt.'
        );
        return;
      }
      if (!resp.ok || !data.audioDataUrl) {
        throw new Error(data.error || 'Lỗi tạo giọng nói Gemini TTS.');
      }

      const blob = dataUrlToBlob(data.audioDataUrl);
      const dur = await probeAudioDuration(blob);
      const assetId = `asset-tts-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      await saveFilmAsset(
        {
          id: assetId,
          kind: 'audio',
          name: `Thoai_Canh${String(activeScene.sceneNumber).padStart(2, '0')}_${dlg.speaker}.wav`,
          mimeType: 'audio/wav',
          size: blob.size,
          durationSec: dur,
          sourceLabel: 'Gemini TTS tiếng Việt',
          createdAt: Date.now(),
          linkedTarget: `Phân cảnh ${String(activeScene.sceneNumber).padStart(2, '0')}`,
        },
        blob
      );
      const url = URL.createObjectURL(blob);
      onRegisterAssetUrl(assetId, url);

      onUpdateProject((prev) => ({
        ...prev,
        scenes: prev.scenes.map((sc) =>
          sc.sceneNumber !== activeScene.sceneNumber
            ? sc
            : {
                ...sc,
                dialogues: sc.dialogues.map((item) =>
                  item.id === dlgId ? { ...item, audioAssetId: assetId } : item
                ),
              }
        ),
      }));
      onNotify('success', `Đã tạo lời thoại "${dlg.speaker}" (${dur.toFixed(1)}s).`);
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Không thể tạo giọng nói TTS.'
      );
    } finally {
      setTtsBusyId(null);
    }
  };

  const handleDownloadSrt = () => {
    const srt = buildSrtContent(project.subtitles);
    const blob = new Blob(['\ufeff', srt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'NEXUS_THE_FUTURE_phu_de_vi.srt';
    a.click();
    URL.revokeObjectURL(url);
    onNotify('success', 'Đã xuất tệp phụ đề NEXUS_THE_FUTURE_phu_de_vi.srt.');
  };

  // Real assembled movie export via Canvas + MediaRecorder
  const handleExportMasterVideo = async (onlyCompletedScenes: boolean) => {
    const scenesToExport = onlyCompletedScenes
      ? project.scenes.filter((s) => s.videoVersions.length > 0)
      : project.scenes;

    if (scenesToExport.length === 0) {
      onNotify(
        'warning',
        'Chưa có phân cảnh nào được tải video clip. Hãy tải lên clip từ Veo / Kling AI ở mục Sản xuất video AI.'
      );
      return;
    }

    if (typeof MediaRecorder === 'undefined') {
      onNotify('error', 'Trình duyệt hiện tại không hỗ trợ MediaRecorder để kết xuất video.');
      return;
    }

    const mimeCandidates = [
      'video/mp4;codecs=avc1,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
    ];
    const selectedMime =
      mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? 'video/webm';
    const ext = selectedMime.includes('mp4') ? 'mp4' : 'webm';

    setIsPlaying(false);
    setExporting(true);
    setExportProgress(0);
    exportAbortRef.current = false;
    setExportStatusText('Đang chuẩn bị bộ ghép 24 FPS và trộn âm thanh...');

    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setExporting(false);
      return;
    }

    const audioCtx = new AudioContext();
    const dest = audioCtx.createMediaStreamDestination();
    const videoEl = document.createElement('video');
    videoEl.crossOrigin = 'anonymous';
    videoEl.playsInline = true;
    videoEl.muted = false;

    try {
      const vidSrc = audioCtx.createMediaElementSource(videoEl);
      const vidGain = audioCtx.createGain();
      vidGain.gain.value = project.mix.videoAudioVolume / 100;
      vidSrc.connect(vidGain).connect(dest);
    } catch {
      // ignore if unsupported
    }

    const stream = canvas.captureStream(24);
    dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));

    const chunks: Blob[] = [];
    const recorder = new MediaRecorder(stream, {
      mimeType: selectedMime,
      videoBitsPerSecond: 5_000_000,
    });
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    const finishedPromise = new Promise<Blob>((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: selectedMime }));
    });

    recorder.start(250);

    const totalExportSec = scenesToExport.reduce((sum, s) => sum + s.durationSec, 0);
    let elapsedTotal = 0;

    // Schedule audio tracks & dialogue WAVs on audioCtx
    const playedAudioSet = new Set<string>();
    const triggerAudioClip = async (key: string, assetId: string, gainLevel: number) => {
      if (playedAudioSet.has(key)) return;
      playedAudioSet.add(key);
      const url = await ensureAssetUrlLoaded(assetId);
      if (!url) return;
      try {
        const res = await fetch(url);
        const ab = await res.arrayBuffer();
        const decoded = await audioCtx.decodeAudioData(ab);
        const srcNode = audioCtx.createBufferSource();
        srcNode.buffer = decoded;
        const gNode = audioCtx.createGain();
        gNode.gain.value = gainLevel;
        srcNode.connect(gNode).connect(dest);
        srcNode.start();
      } catch {
        // skip audio decode failure cleanly
      }
    };

    for (const sc of scenesToExport) {
      if (exportAbortRef.current) break;
      setExportStatusText(
        `Đang kết xuất Cảnh ${String(sc.sceneNumber).padStart(2, '0')}: ${sc.title}...`
      );
      const clips = getOrderedSceneClips(sc);
      const sceneClipUrl = clips[0] ? await ensureAssetUrlLoaded(clips[0].assetId) : null;
      if (sceneClipUrl) {
        videoEl.src = sceneClipUrl;
        videoEl.currentTime = clips[0].trimStartSec;
        await videoEl.play().catch(() => {});
      }

      const sceneDuration = sc.durationSec;
      const frames = Math.round(sceneDuration * 24);

      for (let f = 0; f < frames; f++) {
        if (exportAbortRef.current) break;
        const localSec = f / 24;
        const globalSec = sc.startSec + localSec;

        // Trigger scene dialogues at their offset
        for (const dlg of sc.dialogues) {
          if (dlg.audioAssetId && localSec >= dlg.offsetSec) {
            void triggerAudioClip(
              `exp-dlg-${dlg.id}`,
              dlg.audioAssetId,
              project.mix.dialogueVolume / 100
            );
          }
        }
        for (const tr of project.audioTracks) {
          if (globalSec >= tr.startSec && globalSec < tr.startSec + tr.durationSec) {
            const mult =
              tr.category === 'music'
                ? project.mix.musicVolume / 100
                : tr.category === 'sfx'
                  ? project.mix.sfxVolume / 100
                  : project.mix.dialogueVolume / 100;
            void triggerAudioClip(
              `exp-tr-${tr.id}`,
              tr.assetId,
              mult * (tr.volume / 100)
            );
          }
        }

        // Switch sub-clip if multiple clips exist
        const resolved = resolveClipAtTime(sc, localSec);
        if (resolved.clip) {
          const nextUrl = await ensureAssetUrlLoaded(resolved.clip.assetId);
          if (nextUrl && videoEl.getAttribute('data-clip-src') !== nextUrl) {
            videoEl.setAttribute('data-clip-src', nextUrl);
            videoEl.src = nextUrl;
            videoEl.currentTime = resolved.localSeekSec;
            await videoEl.play().catch(() => {});
          }
        }

        // Draw frame to 1280x720 Canvas
        ctx.fillStyle = '#050814';
        ctx.fillRect(0, 0, 1280, 720);

        if (resolved.clip && videoEl.readyState >= 2) {
          ctx.drawImage(videoEl, 0, 0, 1280, 720);
        } else {
          ctx.fillStyle = '#0b162a';
          ctx.fillRect(48, 48, 1184, 624);
          ctx.strokeStyle = '#00F5FF';
          ctx.lineWidth = 2;
          ctx.strokeRect(48, 48, 1184, 624);
          ctx.fillStyle = '#00F5FF';
          ctx.font = 'bold 28px Outfit, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(
            `PHÂN CẢNH ${String(sc.sceneNumber).padStart(2, '0')} · ${sc.title.toUpperCase()}`,
            640,
            320
          );
          ctx.fillStyle = '#94a3b8';
          ctx.font = '20px Plus Jakarta Sans, sans-serif';
          ctx.fillText('Chưa tải lên video clip AI cho phân cảnh này', 640, 368);
        }

        // Burn Vietnamese subtitles if enabled
        if (project.mix.subtitlesEnabled) {
          const cue = project.subtitles.find(
            (c) => globalSec >= c.startSec && globalSec <= c.endSec
          );
          if (cue) {
            ctx.fillStyle = 'rgba(5, 8, 20, 0.82)';
            ctx.fillRect(120, 610, 1040, 78);
            ctx.fillStyle = '#e9c78c';
            ctx.font = 'bold 16px Plus Jakarta Sans, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(cue.speaker.toUpperCase(), 640, 636);
            ctx.fillStyle = '#ffffff';
            ctx.font = '22px Plus Jakarta Sans, sans-serif';
            ctx.fillText(cue.text.slice(0, 96), 640, 668);
          }
        }

        elapsedTotal += 1 / 24;
        setExportProgress(Math.min(99, Math.round((elapsedTotal / totalExportSec) * 100)));
        await new Promise((r) => setTimeout(r, 1000 / 24));
      }
      videoEl.pause();
    }

    recorder.stop();
    const finalBlob = await finishedPromise;
    await audioCtx.close().catch(() => {});

    if (!exportAbortRef.current) {
      const outUrl = URL.createObjectURL(finalBlob);
      const fileName = onlyCompletedScenes
        ? `NEXUS_THE_FUTURE_ban_dung_${scenesToExport.length}canh.${ext}`
        : `NEXUS_THE_FUTURE_300s.${ext}`;
      setLastExportUrl({ url: outUrl, fileName });
      setExportProgress(100);
      setExportStatusText(
        `Kết xuất hoàn tất (${fileName} · ${(finalBlob.size / (1024 * 1024)).toFixed(1)} MB).`
      );
      onNotify('success', `Đã xuất tệp video "${fileName}" sẵn sàng tải xuống.`);
    } else {
      setExportStatusText('Đã hủy quá trình xuất video.');
    }
    setExporting(false);
  };

  const handleAddSubtitle = () => {
    if (!newSubText.trim()) return;
    const s = Math.max(0, Math.min(299, newSubStart));
    const e = Math.max(s + 1, Math.min(300, newSubEnd));
    const cue: FilmSubtitleCue = {
      id: `sub-custom-${Date.now()}`,
      sceneNumber: activeScene.sceneNumber,
      speaker: newSubSpeaker.trim() || 'Người dẫn chuyện',
      startSec: s,
      endSec: e,
      text: newSubText.trim(),
    };
    onUpdateProject((prev) => ({
      ...prev,
      subtitles: [...prev.subtitles, cue].sort((a, b) => a.startSec - b.startSec),
    }));
    setNewSubText('');
    onNotify('success', 'Đã thêm dòng phụ đề vào timeline.');
  };

  const completedSceneCount = project.scenes.filter((s) => s.videoVersions.length > 0).length;

  return (
    <div className="space-y-5">
      {/* Top Preview + Mix + Export Bar */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0b1022]/85 p-4 xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-[#00F5FF]">
                Bản dựng tổng thể 05:00 · {completedSceneCount}/12 phân cảnh có clip video thật
              </p>
              <h3 className="font-display text-lg font-bold text-[#EAF6FF]">
                Cảnh {String(currentPlaybackScene.sceneNumber).padStart(2, '0')}:{' '}
                {currentPlaybackScene.title}
              </h3>
            </div>
            <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-[#e9c78c]">
              <span>{formatTimecodeExact(currentTime)}</span>
              <span>/</span>
              <span>05:00</span>
            </div>
          </div>

          <div className="relative aspect-video overflow-hidden rounded-xl border border-white/10 bg-[#050814]">
            {activeClipUrl ? (
              <video
                ref={previewVideoRef}
                playsInline
                className="h-full w-full object-contain bg-black"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
                <Film className="h-10 w-10 text-slate-500" />
                <p className="mt-3 font-display text-base font-semibold text-[#EAF6FF]">
                  Phân cảnh {String(currentPlaybackScene.sceneNumber).padStart(2, '0')} chưa có clip video
                </p>
                <p className="mt-1 max-w-md text-xs text-slate-400">
                  Hệ thống không dùng ảnh tĩnh thay thế cho video. Hãy chuyển sang mục Sản xuất video AI
                  để tải lên clip từ Google Veo, Kling AI hoặc máy tính.
                </p>
              </div>
            )}

            {currentSubtitle && (
              <div className="pointer-events-none absolute inset-x-6 bottom-4 rounded-lg bg-black/80 px-4 py-2 text-center backdrop-blur-sm">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#e9c78c]">
                  {currentSubtitle.speaker}
                </p>
                <p className="mt-0.5 text-sm font-medium text-white">{currentSubtitle.text}</p>
              </div>
            )}
          </div>

          {/* Scrub & Transport */}
          <div className="space-y-2.5 pt-1">
            <input
              type="range"
              min={0}
              max={300}
              step={0.1}
              value={currentTime}
              onChange={(e) => {
                const t = Number(e.target.value);
                setCurrentTime(t);
              }}
              aria-label="Thanh tua thời gian 5 phút"
              className="nexus-slider w-full"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#00F5FF] px-4 py-2 text-xs font-bold text-[#050510] transition hover:brightness-110 whitespace-nowrap"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{isPlaying ? 'Tạm dừng' : 'Phát bản dựng 5 phút'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentTime(0);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#EAF6FF] hover:border-[#00F5FF]/40 whitespace-nowrap"
              >
                <SkipBack className="h-3.5 w-3.5" />
                <span>Về 00:00</span>
              </button>
              <button
                type="button"
                onClick={() => updateMix({ subtitlesEnabled: !project.mix.subtitlesEnabled })}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
                  project.mix.subtitlesEnabled
                    ? 'border-[#e9c78c]/60 bg-[#e9c78c]/15 text-[#e9c78c]'
                    : 'border-white/15 bg-white/5 text-slate-400'
                }`}
              >
                <Subtitles className="h-3.5 w-3.5" />
                <span>{project.mix.subtitlesEnabled ? 'Phụ đề: Bật' : 'Phụ đề: Tắt'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadSrt}
                className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#EAF6FF] hover:border-[#A855F7]/50 whitespace-nowrap"
              >
                <FileText className="h-3.5 w-3.5 text-[#A855F7]" />
                <span>Tải phụ đề .SRT</span>
              </button>
            </div>
          </div>
        </div>

        {/* Audio Mix & Master Export Panel */}
        <div className="flex flex-col justify-between space-y-4 rounded-2xl border border-white/10 bg-[#0b1022]/85 p-4 xl:col-span-4">
          <div className="space-y-3">
            <h3 className="font-display text-base font-bold text-[#EAF6FF]">
              Cân bằng âm thanh (Audio Mix)
            </h3>
            {[
              { key: 'videoAudioVolume' as const, label: 'Âm thanh gốc Video', val: project.mix.videoAudioVolume },
              { key: 'dialogueVolume' as const, label: 'Lời thoại nhân vật', val: project.mix.dialogueVolume },
              { key: 'musicVolume' as const, label: 'Nhạc nền phim', val: project.mix.musicVolume },
              { key: 'sfxVolume' as const, label: 'Hiệu ứng (SFX)', val: project.mix.sfxVolume },
            ].map((row) => (
              <div key={row.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">{row.label}</span>
                  <span className="font-mono tabular-nums text-[#00F5FF]">{row.val}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={row.val}
                  onChange={(e) => updateMix({ [row.key]: Number(e.target.value) })}
                  className="nexus-slider w-full"
                />
              </div>
            ))}
          </div>

          <div className="space-y-2.5 border-t border-white/10 pt-4">
            <h4 className="font-display text-sm font-bold text-[#EAF6FF]">
              Kết xuất phim tổng hợp (24 FPS)
            </h4>
            <p className="text-xs leading-relaxed text-slate-400">
              Ghép các video clip thật cùng lời thoại WAV, nhạc nền và phụ đề tiếng Việt. Tải xuống để đặt vào{' '}
              <code className="font-mono text-[#00F5FF]">Nexus_phim/assets/film.mp4</code>.
            </p>

            {exporting ? (
              <div className="space-y-2 rounded-xl border border-[#00F5FF]/35 bg-[#00F5FF]/10 p-3">
                <div className="flex items-center justify-between text-xs text-[#00F5FF]">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Đang kết xuất {exportProgress}%</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      exportAbortRef.current = true;
                    }}
                    className="rounded px-2 py-0.5 text-rose-300 hover:bg-rose-500/20"
                  >
                    Dừng
                  </button>
                </div>
                <p className="text-[11px] text-slate-300">{exportStatusText}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  disabled={completedSceneCount === 0}
                  onClick={() => void handleExportMasterVideo(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#00F5FF] px-4 py-2.5 text-xs font-bold text-[#050510] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Xuất các cảnh đã có video ({completedSceneCount}/12)</span>
                </button>
                <button
                  type="button"
                  disabled={completedSceneCount === 0}
                  onClick={() => void handleExportMasterVideo(false)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-[#EAF6FF] transition hover:border-[#e9c78c]/60 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Film className="h-3.5 w-3.5 text-[#e9c78c]" />
                  <span>Xuất bản dựng đầy đủ 5 phút (300s)</span>
                </button>
              </div>
            )}

            {lastExportUrl && (
              <a
                href={lastExportUrl.url}
                download={lastExportUrl.fileName}
                className="flex items-center justify-between rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
              >
                <span className="flex items-center gap-1.5 truncate">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span className="truncate">{lastExportUrl.fileName}</span>
                </span>
                <span className="shrink-0 underline">Tải xuống</span>
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Interactive 5-Minute 12-Scene Timeline Bar */}
      <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0b1022]/85 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-bold text-[#EAF6FF]">
            Timeline 12 phân cảnh (00:00 – 05:00)
          </h3>
          <span className="text-xs text-slate-400">
            Nhấn vào từng phân cảnh để nhảy mốc thời gian và biên tập clip / thoại / nhạc bên dưới
          </span>
        </div>

        <div className="flex w-full overflow-hidden rounded-xl border border-white/15 bg-[#050814]">
          {project.scenes.map((sc) => {
            const widthPct = (sc.durationSec / 300) * 100;
            const hasVideo = sc.videoVersions.length > 0;
            const isSel = sc.sceneNumber === selectedSceneNum;
            const isPlayhead =
              currentTime >= sc.startSec &&
              (sc.sceneNumber === 12 ? currentTime <= sc.endSec : currentTime < sc.endSec);
            return (
              <button
                key={sc.sceneNumber}
                type="button"
                style={{ width: `${widthPct}%` }}
                onClick={() => {
                  setSelectedSceneNum(sc.sceneNumber);
                  setCurrentTime(sc.startSec);
                }}
                title={`Cảnh ${sc.sceneNumber}: ${sc.title} (${sc.timecodeLabel})`}
                className={`relative border-r border-white/10 px-1.5 py-3 text-left transition last:border-r-0 ${
                  isSel
                    ? 'bg-[#00F5FF]/20 text-[#00F5FF]'
                    : hasVideo
                      ? 'bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                      : 'bg-white/[0.02] text-slate-400 hover:bg-white/[0.06]'
                }`}
              >
                <span className="block font-mono text-[11px] font-bold tabular-nums">
                  {String(sc.sceneNumber).padStart(2, '0')}
                </span>
                <span className="block truncate text-[10px]">{sc.durationSec}s</span>
                {isPlayhead && (
                  <span className="absolute inset-x-0 top-0 h-1 bg-[#e9c78c]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Scene Clip Ordering, Audio & Dialogue Assembly */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Left: Video Clips & Trim in Selected Scene */}
        <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0b1022]/85 p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h4 className="font-display text-base font-bold text-[#EAF6FF]">
                Sắp xếp &amp; Cắt clip · Cảnh {String(activeScene.sceneNumber).padStart(2, '0')}
              </h4>
              <p className="text-xs text-slate-400">
                Thời lượng mục tiêu: {activeScene.durationSec} giây ({activeScene.timecodeLabel})
              </p>
            </div>
          </div>

          {activeScene.videoVersions.length === 0 ? (
            <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-4 text-xs text-amber-100">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                <span>
                  Chưa có clip video nào trong Cảnh {String(activeScene.sceneNumber).padStart(2, '0')}. Hãy tải lên
                  clip tại mục Sản xuất video AI.
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {getOrderedSceneClips(activeScene).map((clip, idx, arr) => (
                <div
                  key={clip.id}
                  className="rounded-xl border border-white/10 bg-[#050814]/80 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <strong className="block truncate text-[#EAF6FF]">
                        Clip {idx + 1}: {clip.fileName}
                      </strong>
                      <span className="text-[11px] text-slate-400">
                        {clip.sourceTool} · Gốc {clip.durationSec.toFixed(1)}s · Phát{' '}
                        {(clip.trimEndSec - clip.trimStartSec).toFixed(1)}s
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleReorderClip(activeScene.sceneNumber, clip.id, -1)}
                        className="rounded-lg border border-white/10 p-1.5 text-slate-300 hover:border-[#00F5FF]/50 disabled:opacity-30"
                        title="Đưa lên trước"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === arr.length - 1}
                        onClick={() => handleReorderClip(activeScene.sceneNumber, clip.id, 1)}
                        className="rounded-lg border border-white/10 p-1.5 text-slate-300 hover:border-[#00F5FF]/50 disabled:opacity-30"
                        title="Đưa xuống sau"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="mb-1 flex items-center gap-1 text-[11px] text-slate-400">
                        <Scissors className="h-3 w-3" /> Điểm vào (giây)
                      </span>
                      <input
                        type="number"
                        step={0.5}
                        min={0}
                        max={Math.max(0, clip.durationSec - 0.5)}
                        value={clip.trimStartSec}
                        onChange={(e) =>
                          handleTrimClip(activeScene.sceneNumber, clip.id, {
                            trimStartSec: Number(e.target.value),
                          })
                        }
                        className="w-full rounded-lg border border-white/15 bg-[#0b1022] px-2.5 py-1.5 font-mono text-xs text-[#EAF6FF]"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 flex items-center gap-1 text-[11px] text-slate-400">
                        <Scissors className="h-3 w-3" /> Điểm ra (giây)
                      </span>
                      <input
                        type="number"
                        step={0.5}
                        min={0.5}
                        max={clip.durationSec}
                        value={clip.trimEndSec}
                        onChange={(e) =>
                          handleTrimClip(activeScene.sceneNumber, clip.id, {
                            trimEndSec: Number(e.target.value),
                          })
                        }
                        className="w-full rounded-lg border border-white/15 bg-[#0b1022] px-2.5 py-1.5 font-mono text-xs text-[#EAF6FF]"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Scene Dialogue TTS Track Generator */}
          <div className="space-y-2 border-t border-white/10 pt-3">
            <div className="flex items-center justify-between">
              <h5 className="text-xs font-bold text-[#EAF6FF]">
                Lời thoại tiếng Việt · Cảnh {String(activeScene.sceneNumber).padStart(2, '0')}
              </h5>
              <span className="text-[11px] text-slate-400">
                {capabilities?.ttsAvailable ? 'Gemini TTS sẵn sàng' : 'Cần GEMINI_API_KEY cho TTS'}
              </span>
            </div>
            {activeScene.dialogues.map((dlg) => (
              <div
                key={dlg.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#050814]/80 px-3 py-2 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <span className="font-semibold text-[#e9c78c]">{dlg.speaker}</span>
                  <span className="mx-1.5 text-slate-500">·</span>
                  <span className="font-mono text-[11px] text-slate-400">
                    +{dlg.offsetSec}s ({dlg.durationSec}s)
                  </span>
                  <p className="mt-0.5 line-clamp-2 text-slate-200">{dlg.text}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {dlg.audioAssetId && assetUrls[dlg.audioAssetId] && (
                    <audio controls src={assetUrls[dlg.audioAssetId]} className="h-8 w-36" />
                  )}
                  <button
                    type="button"
                    disabled={ttsBusyId === dlg.id || !capabilities?.ttsAvailable}
                    onClick={() => void handleGenerateDialogueTts(dlg.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#00F5FF]/40 bg-[#00F5FF]/15 px-2.5 py-1.5 text-[11px] font-semibold text-[#00F5FF] hover:bg-[#00F5FF]/25 disabled:opacity-45 whitespace-nowrap"
                  >
                    {ttsBusyId === dlg.id ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Mic className="h-3 w-3" />
                    )}
                    <span>{dlg.audioAssetId ? 'Tạo lại TTS' : 'Tạo giọng TTS'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Music, SFX & Subtitle Editor */}
        <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0b1022]/85 p-4">
          <div className="space-y-2.5">
            <h4 className="font-display text-base font-bold text-[#EAF6FF]">
              Nhạc nền &amp; Âm thanh (Theo hồ sơ PDF)
            </h4>
            <p className="text-xs text-slate-400">
              Nhịp gợi ý cảnh này: <strong className="text-[#00F5FF]">{activeScene.musicMood}</strong>.{' '}
              {activeScene.audioNote}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedPreset}
                onChange={(e) => setSelectedPreset(e.target.value as SynthPresetId)}
                className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#050814] px-3 py-2 text-xs text-[#EAF6FF]"
              >
                {SYNTH_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} ({p.durationSec}s)
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={synthBusy}
                onClick={() => void handleSynthesizeAudio()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#A855F7] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#9333EA] disabled:opacity-50 whitespace-nowrap"
              >
                {synthBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                <span>Tạo WAV nguyên bản</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#EAF6FF] hover:border-[#00F5FF]/50">
                <Music2 className="h-3.5 w-3.5 text-[#00F5FF]" />
                <span>Tải nhạc nền (MP3/WAV/OGG)</span>
                <input
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => {
                    void handleUploadAudioTrack(e.target.files, 'music');
                    e.target.value = '';
                  }}
                />
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#EAF6FF] hover:border-[#e9c78c]/50">
                <Volume2 className="h-3.5 w-3.5 text-[#e9c78c]" />
                <span>Tải SFX / Thu âm</span>
                <input
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => {
                    void handleUploadAudioTrack(e.target.files, 'sfx');
                    e.target.value = '';
                  }}
                />
              </label>
            </div>

            {project.audioTracks.length > 0 && (
              <div className="max-h-40 space-y-1.5 overflow-y-auto pt-1">
                {project.audioTracks.map((tr) => (
                  <div
                    key={tr.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#050814]/80 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-[#EAF6FF]">{tr.title}</span>
                      <span className="ml-2 font-mono text-[11px] text-slate-400">
                        {formatTimecodeExact(tr.startSec)} · {tr.durationSec.toFixed(0)}s
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateProject((prev) => ({
                          ...prev,
                          audioTracks: prev.audioTracks.filter((x) => x.id !== tr.id),
                        }))
                      }
                      className="rounded-lg p-1 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                      title="Gỡ khỏi timeline"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Subtitle Editor */}
          <div className="space-y-2.5 border-t border-white/10 pt-3">
            <h4 className="font-display text-sm font-bold text-[#EAF6FF]">
              Thêm phụ đề tiếng Việt đồng bộ
            </h4>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={newSubSpeaker}
                onChange={(e) => setNewSubSpeaker(e.target.value)}
                placeholder="Nhân vật"
                className="rounded-lg border border-white/15 bg-[#050814] px-2.5 py-1.5 text-xs text-[#EAF6FF]"
              />
              <input
                type="number"
                min={0}
                max={299}
                value={newSubStart}
                onChange={(e) => setNewSubStart(Number(e.target.value))}
                placeholder="Từ (s)"
                className="rounded-lg border border-white/15 bg-[#050814] px-2.5 py-1.5 font-mono text-xs text-[#EAF6FF]"
              />
              <input
                type="number"
                min={1}
                max={300}
                value={newSubEnd}
                onChange={(e) => setNewSubEnd(Number(e.target.value))}
                placeholder="Đến (s)"
                className="rounded-lg border border-white/15 bg-[#050814] px-2.5 py-1.5 font-mono text-xs text-[#EAF6FF]"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newSubText}
                onChange={(e) => setNewSubText(e.target.value)}
                placeholder="Nhập nội dung phụ đề tiếng Việt..."
                className="flex-1 rounded-lg border border-white/15 bg-[#050814] px-3 py-1.5 text-xs text-[#EAF6FF]"
              />
              <button
                type="button"
                onClick={handleAddSubtitle}
                className="inline-flex items-center gap-1 rounded-lg bg-[#e9c78c] px-3 py-1.5 text-xs font-bold text-[#1f1c16] whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Thêm</span>
              </button>
            </div>

            <div className="max-h-44 space-y-1 overflow-y-auto pt-1">
              {project.subtitles
                .filter((sub) => sub.sceneNumber === activeScene.sceneNumber)
                .map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#050814]/75 px-2.5 py-1.5 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="font-mono text-[11px] text-[#00F5FF]">
                        {formatTimecodeExact(sub.startSec)}–{formatTimecodeExact(sub.endSec)}
                      </span>{' '}
                      <strong className="text-[#e9c78c]">{sub.speaker}:</strong>{' '}
                      <span className="text-slate-200">{sub.text}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateProject((prev) => ({
                          ...prev,
                          subtitles: prev.subtitles.filter((x) => x.id !== sub.id),
                        }))
                      }
                      className="rounded p-1 text-slate-400 hover:text-rose-300"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
