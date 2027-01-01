import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Clapperboard,
  Disc3,
  Film,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Pause,
  Play,
  Sparkles,
  Subtitles,
  Upload,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FilmProjectState, FilmScene, FilmVideoClipVersion } from '../types/film';
import { createInitialFilmProjectState } from '../services/nexusFilmData';
import {
  formatTimecodeExact,
  loadFilmAssetBlob,
  loadFilmProject,
  resolveBuiltinAssetUrl,
} from '../services/filmDb';
import { film3dVoiceActing } from '../services/film3dVoiceActing';
import { TheaterStage3D } from './film/TheaterStage3D';

interface FilmTheaterPlayerProps {
  onGoHome: () => void;
  onOpenFilmStudio: () => void;
  onOpenDanceStudio: () => void;
  onOpenAnimatedMovie3D: () => void;
  onPlaybackStart?: () => void;
}

type SourceMode = 'studio' | 'integrated_path' | 'local_file';

function resolveClipInScene(
  scene: FilmScene,
  offsetInScene: number
): { clip: FilmVideoClipVersion | null; seekSec: number } {
  if (scene.videoVersions.length === 0) return { clip: null, seekSec: 0 };
  const sorted = [...scene.videoVersions].sort((a, b) => a.orderIndex - b.orderIndex);
  let cursor = 0;
  for (const clip of sorted) {
    const seg = Math.max(0.5, clip.trimEndSec - clip.trimStartSec);
    if (offsetInScene >= cursor && offsetInScene < cursor + seg) {
      return { clip, seekSec: clip.trimStartSec + (offsetInScene - cursor) };
    }
    cursor += seg;
  }
  const last = sorted[sorted.length - 1];
  const lastLen = Math.max(0.5, last.trimEndSec - last.trimStartSec);
  return { clip: last, seekSec: last.trimStartSec + (offsetInScene % lastLen) };
}

export const FilmTheaterPlayer: React.FC<FilmTheaterPlayerProps> = ({
  onGoHome,
  onOpenFilmStudio,
  onOpenDanceStudio,
  onOpenAnimatedMovie3D,
  onPlaybackStart,
}) => {
  const [project, setProject] = useState<FilmProjectState>(() =>
    createInitialFilmProjectState()
  );
  const [assetUrls, setAssetUrls] = useState<Record<string, string>>({});
  const [sourceMode, setSourceMode] = useState<SourceMode>('studio');
  const [localFileUrl, setLocalFileUrl] = useState<string | null>(null);
  const [localFileName, setLocalFileName] = useState<string>('');
  const [integratedMissing, setIntegratedMissing] = useState<boolean>(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [integratedDuration, setIntegratedDuration] = useState(300);
  const [volume, setVolume] = useState(85);
  const [muted, setMuted] = useState(false);
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [actors3dEnabled, setActors3dEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const theaterRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number>(0);
  const audioPlayersRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const ttsCacheRef = useRef<Map<string, string>>(new Map());
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const ttsCooldownRef = useRef<number>(0);
  const lastSpokenCueRef = useRef<string>('');
  const ttsGenRef = useRef(0);
  const urlsRef = useRef<Record<string, string>>({});
  urlsRef.current = assetUrls;

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const proj = await loadFilmProject();
      if (!mounted) return;
      setProject(proj);
      setSubtitlesEnabled(proj.mix.subtitlesEnabled);

      const ids = new Set<string>();
      proj.scenes.forEach((sc) => {
        sc.videoVersions.forEach((v) => ids.add(v.assetId));
        sc.dialogues.forEach((d) => {
          if (d.audioAssetId) ids.add(d.audioAssetId);
        });
      });
      proj.audioTracks.forEach((tr) => ids.add(tr.assetId));

      const map: Record<string, string> = {};
      await Promise.all(
        Array.from(ids).map(async (id) => {
          const direct = resolveBuiltinAssetUrl(id);
          if (direct) {
            map[id] = direct;
            return;
          }
          const blob = await loadFilmAssetBlob(id);
          if (blob) map[id] = URL.createObjectURL(blob);
        })
      );
      if (mounted) {
        setAssetUrls(map);
      }
    };
    void load();
    return () => {
      mounted = false;
      Object.values(urlsRef.current).forEach((u) => {
        if (u.startsWith('blob:')) URL.revokeObjectURL(u);
      });
      if (localFileUrl && localFileUrl.startsWith('blob:')) URL.revokeObjectURL(localFileUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const currentChapter = useMemo(() => {
    return (
      project.scenes.find((s) => currentTime >= s.startSec && currentTime < s.endSec) ??
      project.scenes[project.scenes.length - 1]
    );
  }, [project.scenes, currentTime]);

  const activeDialogueCue = useMemo(() => {
    for (const sc of project.scenes) {
      for (const d of sc.dialogues) {
        const start = sc.startSec + d.offsetSec;
        const end = start + d.durationSec;
        if (currentTime >= start && currentTime <= end + 0.35) {
          const charProfile = project.characters.find((c) => c.id === d.characterId);
          return {
            key: `${sc.sceneNumber}:${d.id}`,
            speaker: d.speaker,
            speakerId: d.characterId,
            text: d.text,
            voice: charProfile?.defaultVoice ?? '',
            style: charProfile?.voiceStylePrompt ?? '',
            hasUploadedAudio: Boolean(d.audioAssetId && assetUrls[d.audioAssetId]),
          };
        }
      }
    }
    return null;
  }, [project.scenes, project.characters, currentTime, assetUrls]);

  const activeSubtitle = useMemo(() => {
    if (!subtitlesEnabled) return null;
    return (
      project.subtitles.find(
        (sub) => currentTime >= sub.startSec && currentTime <= sub.endSec
      ) ?? null
    );
  }, [project.subtitles, subtitlesEnabled, currentTime]);

  const studioClipResolution = useMemo(() => {
    const offset = Math.max(0, currentTime - currentChapter.startSec);
    return resolveClipInScene(currentChapter, offset);
  }, [currentChapter, currentTime]);

  const studioVideoUrl = studioClipResolution.clip
    ? assetUrls[studioClipResolution.clip.assetId]
    : undefined;

  const stopVoicePlayback = useCallback(() => {
    ttsGenRef.current += 1;
    if (ttsAbortRef.current) {
      ttsAbortRef.current.abort();
      ttsAbortRef.current = null;
    }
    if (ttsAudioRef.current) {
      ttsAudioRef.current.pause();
      ttsAudioRef.current.currentTime = 0;
    }
    film3dVoiceActing.stop();
    setIsSpeaking(false);
  }, []);

  const stopAuxAudio = useCallback(() => {
    audioPlayersRef.current.forEach((el) => el.pause());
    stopVoicePlayback();
  }, [stopVoicePlayback]);

  // Cleanup voice playback on unmount
  useEffect(() => {
    return () => {
      stopVoicePlayback();
    };
  }, [stopVoicePlayback]);

  // Sync TTS audio volume immediately when slider or mute changes
  useEffect(() => {
    const effVol = muted ? 0 : Math.max(0, Math.min(1, volume / 100));
    const dlgScale =
      project.mix.dialogueVolume > 0 && project.mix.dialogueVolume <= 1
        ? project.mix.dialogueVolume
        : project.mix.dialogueVolume / 100;
    const finalVol = Math.max(0, Math.min(1, effVol * dlgScale));
    if (ttsAudioRef.current) {
      ttsAudioRef.current.volume = finalVol;
    }
    film3dVoiceActing.setVolume(finalVol);
    film3dVoiceActing.setMuted(muted || !voiceEnabled);
  }, [volume, muted, voiceEnabled, project.mix.dialogueVolume]);

  // Real Vietnamese voice acting for active dialogue line (Gemini TTS with Web Speech fallback)
  useEffect(() => {
    if (
      !isPlaying ||
      !voiceEnabled ||
      muted ||
      sourceMode !== 'studio' ||
      !activeDialogueCue ||
      activeDialogueCue.hasUploadedAudio
    ) {
      if (!isPlaying || !voiceEnabled || muted || sourceMode !== 'studio' || !activeDialogueCue) {
        lastSpokenCueRef.current = '';
        stopVoicePlayback();
      }
      return;
    }

    if (lastSpokenCueRef.current === activeDialogueCue.key) return;
    lastSpokenCueRef.current = activeDialogueCue.key;

    stopVoicePlayback();
    const myGen = ttsGenRef.current;

    const effVol = muted ? 0 : Math.max(0, Math.min(1, volume / 100));
    const dlgScale =
      project.mix.dialogueVolume > 0 && project.mix.dialogueVolume <= 1
        ? project.mix.dialogueVolume
        : project.mix.dialogueVolume / 100;
    const finalVol = Math.max(0, Math.min(1, effVol * dlgScale));

    const playDataUrl = (dataUrl: string) => {
      if (ttsGenRef.current !== myGen) return;
      let audioEl = ttsAudioRef.current;
      if (!audioEl) {
        audioEl = new Audio();
        ttsAudioRef.current = audioEl;
      }
      audioEl.src = dataUrl;
      audioEl.volume = finalVol;
      audioEl.onplay = () => {
        if (ttsGenRef.current === myGen) setIsSpeaking(true);
      };
      audioEl.onended = () => {
        if (ttsGenRef.current === myGen) setIsSpeaking(false);
      };
      audioEl.onerror = () => {
        if (ttsGenRef.current === myGen) setIsSpeaking(false);
      };
      void audioEl.play().catch(() => {
        if (ttsGenRef.current === myGen) {
          setIsSpeaking(false);
          film3dVoiceActing.setEnabled(true);
          film3dVoiceActing.setMuted(false);
          film3dVoiceActing.setVolume(finalVol);
          film3dVoiceActing.speakCue(activeDialogueCue.speaker, activeDialogueCue.text);
        }
      });
    };

    const allowedVoices = new Set(['Charon', 'Fenrir', 'Puck', 'Kore', 'Zephyr']);
    const voiceName = allowedVoices.has(activeDialogueCue.voice)
      ? activeDialogueCue.voice
      : activeDialogueCue.speakerId === 'char-chairman'
        ? 'Charon'
        : activeDialogueCue.speakerId === 'char-director'
          ? 'Fenrir'
          : activeDialogueCue.speakerId === 'char-tech'
            ? 'Kore'
            : 'Zephyr';

    const cacheKey = `${voiceName}|${activeDialogueCue.text}`;
    const cached = ttsCacheRef.current.get(cacheKey);
    if (cached) {
      playDataUrl(cached);
      return;
    }

    const speakBrowserFallback = () => {
      if (ttsGenRef.current !== myGen) return;
      film3dVoiceActing.setEnabled(true);
      film3dVoiceActing.setMuted(false);
      film3dVoiceActing.setVolume(finalVol);
      film3dVoiceActing.speakCue(activeDialogueCue.speaker, activeDialogueCue.text);
    };

    if (Date.now() < ttsCooldownRef.current) {
      setIsSpeaking(true);
      speakBrowserFallback();
      return;
    }

    const controller = new AbortController();
    ttsAbortRef.current = controller;
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 2500);
    setIsSpeaking(true);

    void (async () => {
      try {
        const resp = await fetch('/api/film/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            text: activeDialogueCue.text,
            voice: voiceName,
            style:
              activeDialogueCue.style ||
              'Giọng tiếng Việt điện ảnh rõ ràng, tự nhiên, giàu cảm xúc',
          }),
        });
        if (!resp.ok) {
          ttsCooldownRef.current = Date.now() + 60_000;
          speakBrowserFallback();
          return;
        }
        const data = (await resp.json()) as { audioDataUrl?: string | null; fallback?: boolean };
        if (data.fallback || !data.audioDataUrl) {
          ttsCooldownRef.current = Date.now() + 60_000;
          speakBrowserFallback();
          return;
        }
        ttsCacheRef.current.set(cacheKey, data.audioDataUrl);
        playDataUrl(data.audioDataUrl);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError' && !timedOut) return;
        ttsCooldownRef.current = Date.now() + (timedOut ? 20_000 : 60_000);
        speakBrowserFallback();
      } finally {
        window.clearTimeout(timeoutId);
      }
    })();
  }, [
    isPlaying,
    voiceEnabled,
    muted,
    sourceMode,
    activeDialogueCue,
    volume,
    project.mix.dialogueVolume,
    stopVoicePlayback,
  ]);

  // Studio timeline mode loop
  useEffect(() => {
    if (sourceMode !== 'studio' || !isPlaying) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (sourceMode === 'studio' && !isPlaying) stopAuxAudio();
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
  }, [sourceMode, isPlaying, project.targetDurationSec, stopAuxAudio]);

  // Sync video & audio tracks
  useEffect(() => {
    const v = videoRef.current;
    const effVol = muted ? 0 : Math.max(0, Math.min(1, volume / 100));

    if (sourceMode === 'studio') {
      if (v && studioVideoUrl) {
        if (v.getAttribute('data-src') !== studioVideoUrl) {
          v.setAttribute('data-src', studioVideoUrl);
          v.src = studioVideoUrl;
        }
        const vidScale =
          project.mix.videoAudioVolume > 0 && project.mix.videoAudioVolume <= 1
            ? project.mix.videoAudioVolume
            : project.mix.videoAudioVolume / 100;
        const duckFactor = isSpeaking && voiceEnabled ? 0.36 : 1.0;
        v.volume = Math.max(0, Math.min(1, effVol * vidScale * duckFactor));
        if (Math.abs(v.currentTime - studioClipResolution.seekSec) > 0.35 && v.readyState >= 1) {
          v.currentTime = studioClipResolution.seekSec;
        }
        if (isPlaying && v.paused) void v.play().catch(() => {});
        else if (!isPlaying && !v.paused) v.pause();
      } else if (v && !v.paused) {
        v.pause();
      }

      const activeKeys = new Set<string>();
      const entries: Array<{
        key: string;
        assetId: string;
        startSec: number;
        dur: number;
        vol: number;
      }> = [];

      project.scenes.forEach((sc) =>
        sc.dialogues.forEach((d) => {
          if (d.audioAssetId) {
            entries.push({
              key: `dlg-${d.id}`,
              assetId: d.audioAssetId,
              startSec: sc.startSec + d.offsetSec,
              dur: d.durationSec,
              vol: effVol * (project.mix.dialogueVolume / 100),
            });
          }
        })
      );
      project.audioTracks.forEach((tr) =>
        entries.push({
          key: `tr-${tr.id}`,
          assetId: tr.assetId,
          startSec: tr.startSec,
          dur: tr.durationSec,
          vol:
            effVol *
            (tr.volume / 100) *
            ((tr.category === 'music' ? project.mix.musicVolume : project.mix.sfxVolume) / 100),
        })
      );

      for (const item of entries) {
        const u = assetUrls[item.assetId];
        if (!u) continue;
        const active =
          isPlaying && currentTime >= item.startSec && currentTime < item.startSec + item.dur;
        if (active) {
          activeKeys.add(item.key);
          let el = audioPlayersRef.current.get(item.key);
          if (!el) {
            el = new Audio(u);
            audioPlayersRef.current.set(item.key, el);
          } else if (el.src !== u) {
            el.src = u;
          }
          el.volume = Math.max(0, Math.min(1, item.vol));
          const loc = currentTime - item.startSec;
          if (Math.abs(el.currentTime - loc) > 0.4 && el.readyState >= 1) el.currentTime = loc;
          if (el.paused) void el.play().catch(() => {});
        }
      }
      audioPlayersRef.current.forEach((el, k) => {
        if (!activeKeys.has(k) && !el.paused) el.pause();
      });
    } else if (v) {
      stopAuxAudio();
      v.volume = effVol;
    }
  }, [
    sourceMode,
    isPlaying,
    currentTime,
    studioVideoUrl,
    studioClipResolution.seekSec,
    volume,
    muted,
    project,
    assetUrls,
    isSpeaking,
    voiceEnabled,
    stopAuxAudio,
  ]);

  const handleTogglePlay = () => {
    if (!isPlaying) onPlaybackStart?.();
    if (sourceMode === 'studio') {
      setIsPlaying((p) => !p);
    } else if (videoRef.current) {
      if (videoRef.current.paused) {
        void videoRef.current.play().catch(() => {});
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    }
  };

  const handleSeek = (sec: number) => {
    setCurrentTime(sec);
    if (sourceMode !== 'studio' && videoRef.current && videoRef.current.readyState >= 1) {
      videoRef.current.currentTime = Math.min(sec, videoRef.current.duration || sec);
    }
  };

  const handleJumpChapter = (sc: FilmScene) => {
    onPlaybackStart?.();
    handleSeek(sc.startSec);
    setIsPlaying(true);
    if (sourceMode !== 'studio' && videoRef.current && videoRef.current.readyState >= 1) {
      void videoRef.current.play().catch(() => {});
    }
  };

  const handleToggleFullscreen = () => {
    const el = theaterRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      void el.requestFullscreen().catch(() => {});
    } else {
      void document.exitFullscreen().catch(() => {});
    }
  };

  const durationLimit =
    sourceMode === 'studio' ? project.targetDurationSec : integratedDuration || 300;
  const completedCount = project.scenes.filter((s) => s.videoVersions.length > 0).length;

  return (
    <div className="min-h-screen bg-[#040711] text-[#EAF6FF]">
      {/* Header */}
      <header className="border-b border-white/10 bg-[#040711]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-3.5 sm:px-6">
          <div className="font-display text-base font-bold tracking-tight text-[#EAF6FF] whitespace-nowrap shrink-0">
            NEXUS – THE FUTURE
          </div>

          <nav className="hidden items-center gap-6 text-xs font-medium text-slate-300 md:flex">
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                onGoHome();
              }}
              className="inline-flex items-center gap-1.5 hover:text-[#00F5FF] whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Quay về Trang chủ</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                onOpenFilmStudio();
              }}
              className="inline-flex items-center gap-1.5 hover:text-[#e9c78c] whitespace-nowrap shrink-0"
            >
              <Clapperboard className="h-3.5 w-3.5" />
              <span>Nexus AI Film Studio</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                onOpenDanceStudio();
              }}
              className="inline-flex items-center gap-1.5 hover:text-[#A855F7] whitespace-nowrap shrink-0"
            >
              <Disc3 className="h-3.5 w-3.5" />
              <span>Nexus Dance Studio</span>
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                onOpenAnimatedMovie3D();
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#FF2DAA] via-[#A855F7] to-[#00F5FF] px-3.5 py-2 text-xs font-bold text-[#050510] hover:brightness-110 whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Xem bản Phim Hoạt Hình 3D Mới</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                onOpenFilmStudio();
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#00F5FF] px-4 py-2 text-xs font-bold text-[#050510] hover:brightness-110 whitespace-nowrap shrink-0"
            >
              <Clapperboard className="h-3.5 w-3.5" />
              <span>Mở Studio sản xuất</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* Source Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0b1022]/85 p-4">
          <div>
            <p className="text-xs font-medium text-[#00F5FF]">
              Rạp chiếu 12 chương · {project.vietnameseTitle}
            </p>
            <h1 className="font-display text-xl font-bold text-[#EAF6FF]">
              Trình chiếu phim NEXUS – THE FUTURE (05:00)
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setSourceMode('studio');
              }}
              className={`rounded-xl border px-3 py-2 font-semibold transition ${
                sourceMode === 'studio'
                  ? 'border-[#00F5FF] bg-[#00F5FF]/20 text-[#00F5FF]'
                  : 'border-white/15 bg-white/5 text-slate-300'
              }`}
            >
              Bản dựng Film Studio ({completedCount}/12 cảnh)
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setIntegratedMissing(false);
                setSourceMode('integrated_path');
              }}
              className={`rounded-xl border px-3 py-2 font-semibold transition ${
                sourceMode === 'integrated_path'
                  ? 'border-[#e9c78c] bg-[#e9c78c]/20 text-[#e9c78c]'
                  : 'border-white/15 bg-white/5 text-slate-300'
              }`}
            >
              Tệp gốc Nexus_phim/assets/film.mp4
            </button>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 font-semibold text-[#EAF6FF] hover:border-[#A855F7]/60">
              <Upload className="h-3.5 w-3.5 text-[#A855F7]" />
              <span>{localFileName ? `Tệp: ${localFileName}` : 'Chọn tệp MP4 từ máy'}</span>
              <input
                type="file"
                accept="video/mp4,video/webm,.mp4,.webm"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  if (localFileUrl) URL.revokeObjectURL(localFileUrl);
                  const url = URL.createObjectURL(f);
                  setLocalFileUrl(url);
                  setLocalFileName(f.name);
                  setIsPlaying(false);
                  setCurrentTime(0);
                  setSourceMode('local_file');
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        </div>

        {/* Theater Screen Container */}
        <div
          ref={theaterRef}
          className="space-y-3 rounded-2xl border border-white/15 bg-[#070b18] p-4 shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
        >
          <div className="relative aspect-video overflow-hidden rounded-xl border border-white/10 bg-black">
            {sourceMode === 'studio' ? (
              studioVideoUrl ? (
                <video
                  ref={videoRef}
                  playsInline
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-[#060b19] p-6 text-center">
                  <Film className="h-12 w-12 text-slate-500" />
                  <h2 className="mt-3 font-display text-lg font-bold text-[#EAF6FF]">
                    Phân cảnh {String(currentChapter.sceneNumber).padStart(2, '0')}:{' '}
                    {currentChapter.title}
                  </h2>
                  <p className="mt-1 max-w-lg text-xs leading-relaxed text-slate-400">
                    Phân cảnh này chưa có video clip. Bạn có thể mở Nexus AI Film Studio để tải clip
                    từ Veo / Kling AI, hoặc chuyển sang chọn tệp{' '}
                    <code className="font-mono text-[#00F5FF]">film.mp4</code> từ máy tính.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenFilmStudio}
                    className="mt-4 rounded-xl bg-[#00F5FF] px-4 py-2 text-xs font-bold text-[#050510]"
                  >
                    Tải video clip cho Phân cảnh {String(currentChapter.sceneNumber).padStart(2, '0')}
                  </button>
                </div>
              )
            ) : sourceMode === 'integrated_path' && integratedMissing ? (
              <div className="flex h-full w-full flex-col items-center justify-center bg-[#060b19] p-6 text-center">
                <Film className="h-12 w-12 text-amber-400" />
                <p className="mt-3 font-display text-base font-bold text-[#EAF6FF]">
                  Không tìm thấy tệp{' '}
                  <code className="font-mono text-[#00F5FF]">Nexus_phim/assets/film.mp4</code> trong
                  gói Preview
                </p>
                <p className="mt-1 max-w-lg text-xs text-slate-400">
                  Khi tích hợp tệp <code className="font-mono">film.mp4</code> vào thư mục dự án{' '}
                  <code className="font-mono">NHOM21_DETAI</code>, trình phát này sẽ nạp tự động đúng
                  12 mốc chương.
                </p>
              </div>
            ) : (
              <video
                ref={videoRef}
                playsInline
                src={
                  sourceMode === 'local_file'
                    ? localFileUrl ?? undefined
                    : 'Nexus_phim/assets/film.mp4'
                }
                onLoadedMetadata={() => {
                  const d = videoRef.current?.duration;
                  if (d && Number.isFinite(d)) setIntegratedDuration(d);
                }}
                onTimeUpdate={() => {
                  if (videoRef.current) setCurrentTime(videoRef.current.currentTime);
                }}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onError={() => {
                  if (sourceMode === 'integrated_path') setIntegratedMissing(true);
                }}
                className="h-full w-full object-contain"
              />
            )}

            {/* Realistic Articulated 3D Human Actors Stage (createHuman3D) */}
            {actors3dEnabled && (
              <TheaterStage3D
                chapterNumber={currentChapter.sceneNumber}
                activeSpeaker={
                  activeDialogueCue?.speaker ?? activeSubtitle?.speaker ?? null
                }
                isPlaying={isPlaying}
              />
            )}

            {/* Vietnamese Subtitles Overlay */}
            {activeSubtitle && (
              <div className="pointer-events-none absolute inset-x-6 bottom-5 z-20 mx-auto max-w-3xl rounded-xl bg-black/82 px-5 py-2.5 text-center backdrop-blur-md">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#e9c78c]">
                  {activeSubtitle.speaker}
                </p>
                <p className="mt-0.5 text-sm font-medium leading-snug text-white sm:text-base">
                  {activeSubtitle.text}
                </p>
              </div>
            )}
          </div>

          {/* Scrub & Controls Bar */}
          <div className="space-y-2.5">
            <input
              type="range"
              min={0}
              max={durationLimit}
              step={0.1}
              value={Math.min(currentTime, durationLimit)}
              onChange={(e) => handleSeek(Number(e.target.value))}
              aria-label="Thanh tua thời gian phim"
              className="nexus-slider w-full"
            />
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="inline-flex items-center gap-2 rounded-xl bg-[#00F5FF] px-4 py-2 text-xs font-bold text-[#050510] hover:brightness-110 whitespace-nowrap"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                <span>{isPlaying ? 'Tạm dừng' : 'Phát phim'}</span>
              </button>

              <button
                type="button"
                onClick={() => setSubtitlesEnabled((s) => !s)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
                  subtitlesEnabled
                    ? 'border-[#e9c78c]/60 bg-[#e9c78c]/15 text-[#e9c78c]'
                    : 'border-white/15 bg-white/5 text-slate-400'
                }`}
              >
                <Subtitles className="h-4 w-4" />
                <span>{subtitlesEnabled ? 'Phụ đề: Bật' : 'Phụ đề: Tắt'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = !voiceEnabled;
                  setVoiceEnabled(next);
                  if (!next) {
                    lastSpokenCueRef.current = '';
                    stopVoicePlayback();
                  }
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
                  voiceEnabled
                    ? 'border-[#00F5FF]/60 bg-[#00F5FF]/15 text-[#00F5FF]'
                    : 'border-white/15 bg-white/5 text-slate-400'
                }`}
              >
                {voiceEnabled ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                <span>{voiceEnabled ? 'Giọng nói: Bật' : 'Giọng nói: Tắt'}</span>
              </button>

              <button
                type="button"
                onClick={() => setActors3dEnabled((a) => !a)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
                  actors3dEnabled
                    ? 'border-[#A855F7]/60 bg-[#A855F7]/20 text-[#d8b4fe]'
                    : 'border-white/15 bg-white/5 text-slate-400'
                }`}
              >
                <Users className="h-4 w-4" />
                <span>{actors3dEnabled ? 'Người 3D: Bật' : 'Người 3D: Tắt'}</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  aria-label="Tắt/bật âm thanh"
                  className="rounded-lg border border-white/15 bg-white/5 p-2 text-slate-200 hover:border-[#00F5FF]/50"
                >
                  {muted || volume === 0 ? (
                    <VolumeX className="h-4 w-4 text-rose-300" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-[#00F5FF]" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={muted ? 0 : volume}
                  onChange={(e) => {
                    setMuted(false);
                    setVolume(Number(e.target.value));
                  }}
                  aria-label="Âm lượng phim"
                  className="nexus-slider w-24"
                />
              </div>

              <span className="ml-auto font-mono text-xs font-semibold tabular-nums text-[#e9c78c]">
                {formatTimecodeExact(currentTime)} / {formatTimecodeExact(durationLimit)}
              </span>

              <button
                type="button"
                onClick={handleToggleFullscreen}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#EAF6FF] hover:border-[#00F5FF]/50 whitespace-nowrap"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
                <span>{isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* 12 Chapters Grid */}
        <section className="space-y-3 rounded-2xl border border-white/10 bg-[#0b1022]/85 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[#EAF6FF]">
                Danh sách 12 chương phim (Theo hồ sơ PDF)
              </h2>
              <p className="text-xs text-slate-400">
                Chọn từng phân cảnh để nhảy trực tiếp tới mốc thời gian tương ứng trong bộ phim 5 phút.
              </p>
            </div>
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-[#EAF6FF] hover:border-[#00F5FF]/50 md:hidden"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Quay về Trang chủ</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {project.scenes.map((sc) => {
              const isActive = sc.sceneNumber === currentChapter.sceneNumber;
              const hasClip = sc.videoVersions.length > 0;
              return (
                <button
                  key={sc.sceneNumber}
                  type="button"
                  onClick={() => handleJumpChapter(sc)}
                  className={`flex flex-col justify-between rounded-xl border px-3.5 py-3 text-left text-xs transition ${
                    isActive
                      ? 'border-[#00F5FF] bg-[#00F5FF]/15 text-[#EAF6FF]'
                      : 'border-white/10 bg-[#050814]/80 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className={isActive ? 'font-bold text-[#00F5FF]' : 'text-[#e9c78c]'}>
                        Chương {String(sc.sceneNumber).padStart(2, '0')} · {sc.timecodeLabel}
                      </span>
                      <span>{sc.durationSec}s</span>
                    </div>
                    <strong className="mt-1 block font-display text-sm font-bold text-[#EAF6FF]">
                      {sc.title}
                    </strong>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] opacity-80">
                    <span>{sc.actTitle}</span>
                    {sourceMode === 'studio' && (
                      <span className={hasClip ? 'text-emerald-300' : 'text-amber-300'}>
                        {hasClip ? 'Có video' : 'Chưa có clip'}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
};
