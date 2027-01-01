import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Clapperboard,
  Copy,
  Check,
  Disc3,
  Film,
  FileText,
  FolderKanban,
  Grid,
  Image as ImageIcon,
  Info,
  Layers,
  Loader2,
  Mic,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Upload,
  Users,
  Video,
  Wand2,
  AlertTriangle,
  CheckCircle2,
  Download,
} from 'lucide-react';
import {
  FilmAssetMeta,
  FilmProjectState,
  FilmServerCapabilities,
  FilmStudioTab,
  FilmVideoClipVersion,
  GeminiVoiceName,
} from '../types/film';
import {
  PDF_ACCEPTANCE_CHECKLIST,
  PDF_MUSIC_CUES,
  PDF_WORKFLOW_STEPS,
  buildSubtitlesFromScenes,
  createDefaultBuiltinClip,
  createInitialFilmProjectState,
} from '../services/nexusFilmData';
import {
  deleteFilmAsset,
  formatTimecodeExact,
  listFilmAssets,
  loadFilmAssetBlob,
  loadFilmProject,
  probeVideoMetadata,
  resetFilmDatabaseToPdf,
  resolveBuiltinAssetUrl,
  saveFilmAsset,
  saveFilmProject,
  dataUrlToBlob,
} from '../services/filmDb';
import { StoryboardVectorCard } from './film/FilmVisualSvg';
import { FilmTimelineAssembler } from './film/FilmTimelineAssembler';
import { film3dVoiceActing } from '../services/film3dVoiceActing';

interface FilmStudioProps {
  onGoHome: () => void;
  onOpenCompany: () => void;
  onOpenDanceStudio: () => void;
  onOpenTheaterPlayer: () => void;
  onOpenAnimatedMovie3D: () => void;
  onPlaybackStart?: () => void;
}

const STUDIO_TABS: Array<{
  id: FilmStudioTab;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Tổng quan dự án', icon: Layers },
  { id: 'script', label: 'Quản lý kịch bản', icon: FileText },
  { id: 'characters', label: 'Nhân vật & Bối cảnh', icon: Users },
  { id: 'storyboard', label: 'Storyboard (45 góc)', icon: Grid },
  { id: 'video', label: 'Sản xuất video AI', icon: Video },
  { id: 'post', label: 'Hậu kỳ phim (5p)', icon: Clapperboard },
  { id: 'assets', label: 'Quản lý tài nguyên', icon: FolderKanban },
];

const CAMERA_MOVES = [
  'Extreme wide',
  'Aerial tracking',
  'Aerial wide',
  'Low angle',
  'Dolly in',
  'Tracking',
  'Tilt up',
  'Wide',
  'Medium',
  'Close-up',
  'Over shoulder',
  'Two shot',
  'Orbit',
  'Fly-through',
  'Push in',
  'Pull back',
  'Insert',
  'Montage',
  'Reveal',
  'Reverse',
  'Full shot',
  'Fade',
  'Title card',
];

const VOICE_OPTIONS: Array<{ id: GeminiVoiceName; label: string }> = [
  { id: 'Charon', label: 'Charon (Nam trầm · Uy nghiêm)' },
  { id: 'Fenrir', label: 'Fenrir (Nam tự tin · Dứt khoát)' },
  { id: 'Puck', label: 'Puck (Trẻ trung · Năng động)' },
  { id: 'Kore', label: 'Kore (Nữ thông minh · Sắc sảo)' },
  { id: 'Zephyr', label: 'Zephyr (Nữ điện tử nhẹ · Chuẩn xác)' },
];

export const FilmStudio: React.FC<FilmStudioProps> = ({
  onGoHome,
  onOpenCompany,
  onOpenDanceStudio,
  onOpenTheaterPlayer,
  onOpenAnimatedMovie3D,
  onPlaybackStart,
}) => {
  const [activeTab, setActiveTab] = useState<FilmStudioTab>('overview');
  const [project, setProject] = useState<FilmProjectState>(() =>
    createInitialFilmProjectState()
  );
  const [loadingDb, setLoadingDb] = useState(true);
  const [capabilities, setCapabilities] = useState<FilmServerCapabilities | null>(null);
  const [assets, setAssets] = useState<FilmAssetMeta[]>([]);
  const [assetUrls, setAssetUrls] = useState<Record<string, string>>({});

  const [selectedSceneNum, setSelectedSceneNum] = useState<number>(1);
  const [storyboardFilterScene, setStoryboardFilterScene] = useState<number | 'all'>(1);
  const [assetKindFilter, setAssetKindFilter] = useState<'all' | 'image' | 'video' | 'audio'>('all');

  const [banner, setBanner] = useState<{
    type: 'info' | 'success' | 'warning' | 'error';
    text: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [dirty, setDirty] = useState<boolean>(false);

  // AI Copilot state
  const [aiBusy, setAiBusy] = useState<boolean>(false);
  const [clipLengthTarget, setClipLengthTarget] = useState<number>(8);
  const [aiShotPlan, setAiShotPlan] = useState<{
    summaryVi?: string;
    clips?: Array<{
      timeRange: string;
      cameraMove: string;
      actionVi: string;
      promptEn: string;
    }>;
  } | null>(null);
  const [aiDialogueAdvice, setAiDialogueAdvice] = useState<{
    pacingAssessmentVi?: string;
    estimatedTotalSpeechSec?: number;
    suggestions?: Array<{
      speaker: string;
      recommendedText: string;
      recommendedOffsetSec: number;
      recommendedDurationSec: number;
    }>;
  } | null>(null);

  // Video production upload state
  const [uploadToolSource, setUploadToolSource] =
    useState<FilmVideoClipVersion['sourceTool']>('Google Veo');
  const [isDraggingVideo, setIsDraggingVideo] = useState(false);
  const [voiceTestBusyId, setVoiceTestBusyId] = useState<string | null>(null);
  const [voiceTestUrl, setVoiceTestUrl] = useState<string | null>(null);

  const assetUrlsRef = useRef<Record<string, string>>({});
  assetUrlsRef.current = assetUrls;

  const notify = useCallback(
    (type: 'info' | 'success' | 'warning' | 'error', text: string) => {
      setBanner({ type, text });
    },
    []
  );

  const registerAssetUrl = useCallback((assetId: string, url: string) => {
    setAssetUrls((prev) => {
      if (prev[assetId] === url) return prev;
      return { ...prev, [assetId]: url };
    });
  }, []);

  // Load project + assets + capabilities on mount
  useEffect(() => {
    let mounted = true;
    const init = async () => {
      try {
        const [loadedProject, loadedAssets] = await Promise.all([
          loadFilmProject(),
          listFilmAssets(),
        ]);
        if (!mounted) return;
        setProject(loadedProject);
        setAssets(loadedAssets);

        // Preload image & video object URLs stored in IndexedDB + built-in scene videos
        const urls: Record<string, string> = {};
        loadedProject.scenes.forEach((sc) => {
          sc.videoVersions.forEach((v) => {
            const direct = resolveBuiltinAssetUrl(v.assetId);
            if (direct) urls[v.assetId] = direct;
          });
        });
        await Promise.all(
          loadedAssets.map(async (meta) => {
            const blob = await loadFilmAssetBlob(meta.id);
            if (blob) {
              urls[meta.id] = URL.createObjectURL(blob);
            }
          })
        );
        if (mounted) {
          setAssetUrls(urls);
        }
      } finally {
        if (mounted) setLoadingDb(false);
      }

      try {
        const resp = await fetch('/api/film/capabilities');
        if (resp.ok && mounted) {
          const cap = (await resp.json()) as FilmServerCapabilities;
          setCapabilities(cap);
        }
      } catch {
        // Ignore if offline
      }
    };
    void init();

    return () => {
      mounted = false;
      Object.values(assetUrlsRef.current).forEach((u) => {
        if (u.startsWith('blob:')) URL.revokeObjectURL(u);
      });
    };
  }, []);

  // Debounced auto-save when project state mutates
  const updateProject = useCallback(
    (updater: (prev: FilmProjectState) => FilmProjectState) => {
      setProject((prev) => {
        const next = updater(prev);
        void saveFilmProject(next).catch(() => {});
        return next;
      });
      setDirty(true);
    },
    []
  );

  const handleManualSave = async () => {
    try {
      await saveFilmProject(project);
      setDirty(false);
      notify('success', 'Đã lưu toàn bộ thay đổi dự án phim vào IndexedDB.');
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Không thể lưu dự án vào trình duyệt.'
      );
    }
  };

  const refreshAssetList = async () => {
    const list = await listFilmAssets();
    setAssets(list);
  };

  const handleCopyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
      notify('info', 'Đã sao chép prompt vào bộ nhớ tạm.');
    } catch {
      notify('warning', 'Trình duyệt chặn sao chép tự động; hãy chọn văn bản và nhấn Ctrl+C.');
    }
  };

  const selectedScene = useMemo(
    () =>
      project.scenes.find((s) => s.sceneNumber === selectedSceneNum) ?? project.scenes[0],
    [project.scenes, selectedSceneNum]
  );

  // Progress calculations (strictly factual, based on uploaded video clips!)
  const stats = useMemo(() => {
    const scenesWithVideo = project.scenes.filter((s) => s.videoVersions.length > 0).length;
    const totalClipDuration = project.scenes.reduce((sum, sc) => {
      const clipsDur = sc.videoVersions.reduce(
        (acc, v) => acc + Math.max(0, v.trimEndSec - v.trimStartSec),
        0
      );
      return sum + Math.min(sc.durationSec, clipsDur);
    }, 0);
    const totalDialogues = project.scenes.reduce((s, sc) => s + sc.dialogues.length, 0);
    const voicedDialogues = project.scenes.reduce(
      (s, sc) => s + sc.dialogues.filter((d) => Boolean(d.audioAssetId)).length,
      0
    );
    const totalShots = project.scenes.reduce((s, sc) => s + sc.shots.length, 0);
    const customShots = project.scenes.reduce(
      (s, sc) => s + sc.shots.filter((sh) => Boolean(sh.customImageAssetId)).length,
      0
    );
    return {
      scenesWithVideo,
      totalClipDuration,
      totalDialogues,
      voicedDialogues,
      totalShots,
      customShots,
    };
  }, [project.scenes]);

  // Upload handlers
  const handleUploadImageAsset = async (
    files: FileList | null,
    target:
      | { kind: 'poster' }
      | { kind: 'character'; characterId: string }
      | { kind: 'location'; locationId: string }
      | { kind: 'shot'; sceneNumber: number; shotId: string }
  ) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file.type.startsWith('image/')) {
      notify('warning', 'Vui lòng chọn tệp hình ảnh (PNG, JPG, WEBP).');
      return;
    }

    const assetId = `asset-img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    await saveFilmAsset(
      {
        id: assetId,
        kind: 'image',
        name: file.name,
        mimeType: file.type,
        size: file.size,
        sourceLabel: 'Ảnh tham chiếu tải lên',
        createdAt: Date.now(),
        linkedTarget:
          target.kind === 'poster'
            ? 'Poster phim'
            : target.kind === 'character'
              ? `Nhân vật ${target.characterId}`
              : target.kind === 'location'
                ? `Bối cảnh ${target.locationId}`
                : `Storyboard Cảnh ${target.sceneNumber}`,
      },
      file
    );
    const url = URL.createObjectURL(file);
    registerAssetUrl(assetId, url);
    await refreshAssetList();

    updateProject((prev) => {
      if (target.kind === 'poster') {
        return { ...prev, posterAssetId: assetId };
      }
      if (target.kind === 'character') {
        return {
          ...prev,
          characters: prev.characters.map((c) =>
            c.id === target.characterId
              ? { ...c, customImageAssetIds: [assetId, ...c.customImageAssetIds] }
              : c
          ),
        };
      }
      if (target.kind === 'location') {
        return {
          ...prev,
          locations: prev.locations.map((loc) =>
            loc.id === target.locationId ? { ...loc, customImageAssetId: assetId } : loc
          ),
        };
      }
      return {
        ...prev,
        scenes: prev.scenes.map((sc) =>
          sc.sceneNumber !== target.sceneNumber
            ? sc
            : {
                ...sc,
                shots: sc.shots.map((sh) =>
                  sh.id === target.shotId ? { ...sh, customImageAssetId: assetId } : sh
                ),
              }
        ),
      };
    });

    notify('success', `Đã lưu ảnh "${file.name}" vào thư viện tài nguyên.`);
  };

  const handleUploadSceneVideos = async (files: FileList | null, sceneNumber: number) => {
    if (!files || files.length === 0) return;
    let added = 0;

    for (const file of Array.from(files)) {
      if (!file.type.startsWith('video/') && !/\.(mp4|webm|mov)$/i.test(file.name)) {
        notify('warning', `Bỏ qua "${file.name}": chỉ hỗ trợ tệp video MP4/WebM.`);
        continue;
      }
      const meta = await probeVideoMetadata(file);
      const assetId = `asset-vid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      await saveFilmAsset(
        {
          id: assetId,
          kind: 'video',
          name: file.name,
          mimeType: file.type || 'video/mp4',
          size: file.size,
          durationSec: meta.durationSec,
          width: meta.width,
          height: meta.height,
          sourceLabel: uploadToolSource,
          createdAt: Date.now(),
          linkedTarget: `Phân cảnh ${String(sceneNumber).padStart(2, '0')}`,
        },
        file
      );
      const url = URL.createObjectURL(file);
      registerAssetUrl(assetId, url);

      const newClipId = `clip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      updateProject((prev) => ({
        ...prev,
        scenes: prev.scenes.map((sc) => {
          if (sc.sceneNumber !== sceneNumber) return sc;
          const nextOrder = sc.videoVersions.length;
          const newClip: FilmVideoClipVersion = {
            id: newClipId,
            sceneNumber,
            assetId,
            fileName: file.name,
            sourceTool: uploadToolSource,
            durationSec: meta.durationSec,
            width: meta.width,
            height: meta.height,
            trimStartSec: 0,
            trimEndSec: meta.durationSec,
            orderIndex: nextOrder,
            createdAt: Date.now(),
          };
          return {
            ...sc,
            activeVideoVersionId: sc.activeVideoVersionId || newClipId,
            videoVersions: [...sc.videoVersions, newClip],
          };
        }),
      }));
      added += 1;
    }

    if (added > 0) {
      await refreshAssetList();
      notify(
        'success',
        `Đã nhập ${added} video clip (${uploadToolSource}) vào Phân cảnh ${String(sceneNumber).padStart(2, '0')}.`
      );
    }
  };

  // AI Script Copilot calls (Gemini 4 Hydrogen)
  const handleRunScriptAi = async (
    mode: 'split_shots' | 'optimize_dialogue' | 'refine_prompt'
  ) => {
    setAiBusy(true);
    try {
      const resp = await fetch('/api/film/script-assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          sceneNumber: selectedScene.sceneNumber,
          sceneTitle: selectedScene.title,
          durationSec: selectedScene.durationSec,
          clipLengthSec: clipLengthTarget,
          visualSummary: selectedScene.visualSummary,
          englishPrompt: selectedScene.englishPrompt,
          masterStylePrompt: project.masterStylePrompt,
          negativePrompt: project.negativePrompt,
          dialogues: selectedScene.dialogues.map((d) => ({
            speaker: d.speaker,
            text: d.text,
          })),
        }),
      });
      const data = (await resp.json()) as {
        error?: string;
        fallback?: boolean;
        result?: Record<string, unknown>;
      };
      if (resp.ok && data.fallback) {
        notify(
          'info',
          data.error || 'Dịch vụ AI kịch bản đang tạm nghỉ; vui lòng thử lại sau ít phút.'
        );
        return;
      }
      if (!resp.ok || !data.result) {
        throw new Error(data.error || 'Lỗi gọi Gemini Script Copilot.');
      }

      if (mode === 'split_shots') {
        setAiShotPlan(data.result as typeof aiShotPlan);
        notify(
          'success',
          `AI đã chia Phân cảnh ${String(selectedScene.sceneNumber).padStart(2, '0')} thành các clip ${clipLengthTarget}s chuẩn Veo / Kling.`
        );
      } else if (mode === 'optimize_dialogue') {
        setAiDialogueAdvice(data.result as typeof aiDialogueAdvice);
        notify('success', 'AI đã hoàn tất phân tích nhịp đọc lời thoại tiếng Việt.');
      } else {
        const resObj = data.result as {
          refinedPromptEn?: string;
          directorTipsVi?: string[];
        };
        if (resObj.refinedPromptEn) {
          updateProject((prev) => ({
            ...prev,
            scenes: prev.scenes.map((sc) =>
              sc.sceneNumber === selectedScene.sceneNumber
                ? { ...sc, englishPrompt: resObj.refinedPromptEn! }
                : sc
            ),
          }));
          notify(
            'success',
            `Đã tối ưu prompt tiếng Anh cho Cảnh ${String(selectedScene.sceneNumber).padStart(2, '0')}. ${resObj.directorTipsVi?.[0] ?? ''}`
          );
        }
      }
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Không thể kết nối AI Biên kịch.'
      );
    } finally {
      setAiBusy(false);
    }
  };

  // Character Voice Sample TTS Test
  const handleTestCharacterVoice = async (charId: string) => {
    const ch = project.characters.find((c) => c.id === charId);
    if (!ch) return;
    setVoiceTestBusyId(charId);
    onPlaybackStart?.();
    try {
      const sampleText =
        ch.id === 'chairman'
          ? 'Một dự án có thể chậm lại. Nhưng trách nhiệm của chúng ta không được phép biến mất.'
          : ch.id === 'director'
            ? 'PROJECT FUTURE đã hoàn thành giai đoạn phát triển. Tôi sẽ phối hợp toàn bộ các phòng ban.'
            : ch.id === 'gialinh'
              ? 'NEXUS AI, khởi động môi trường mô phỏng PROJECT FUTURE.'
              : ch.id === 'nexus_ai'
                ? 'Chào buổi sáng. Toàn bộ 28 nhân viên đã sẵn sàng. Hệ thống Nexus chính thức bắt đầu ngày làm việc.'
                : 'Năm 2050. Khi trí tuệ nhân tạo kết hợp với sự sáng tạo và tinh thần đoàn kết, tương lai sẽ thành hiện thực.';

      const resp = await fetch('/api/film/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: sampleText,
          voice: ch.defaultVoice,
          style: ch.voiceStylePrompt,
        }),
      });
      const data = (await resp.json()) as {
        audioDataUrl?: string | null;
        fallback?: boolean;
        message?: string;
        error?: string;
      };
      if (resp.ok && (data.fallback || !data.audioDataUrl)) {
        film3dVoiceActing.setEnabled(true);
        film3dVoiceActing.setMuted(false);
        film3dVoiceActing.setVolume(0.95);
        film3dVoiceActing.speakCue(ch.name, sampleText);
        notify(
          'info',
          `Đang phát giọng đọc thử tiếng Việt qua trình duyệt cho ${ch.name} (${data.message || 'TTS đám mây tạm nghỉ'}).`
        );
        return;
      }
      if (!resp.ok || !data.audioDataUrl) {
        throw new Error(data.error || 'Lỗi tạo giọng thử TTS.');
      }

      const blob = dataUrlToBlob(data.audioDataUrl);
      if (voiceTestUrl) URL.revokeObjectURL(voiceTestUrl);
      const url = URL.createObjectURL(blob);
      setVoiceTestUrl(url);
      notify('success', `Đã tổng hợp giọng đọc thử cho ${ch.name} (${ch.defaultVoice}).`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Lỗi thử giọng Gemini TTS.');
    } finally {
      setVoiceTestBusyId(null);
    }
  };

  // Backup / Restore JSON
  const handleExportProjectJson = () => {
    const json = JSON.stringify(project, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NEXUS_THE_FUTURE_project_v${project.version}.nexusfilm.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('success', 'Đã tải xuống tệp sao lưu kịch bản & cấu hình dự án.');
  };

  const handleImportProjectJson = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    try {
      const text = await files[0].text();
      const parsed = JSON.parse(text) as FilmProjectState;
      if (!Array.isArray(parsed.scenes) || parsed.scenes.length !== 12) {
        throw new Error('Tệp dự án không hợp lệ hoặc thiếu đủ 12 phân cảnh.');
      }
      await saveFilmProject(parsed);
      setProject(parsed);
      notify('success', 'Đã khôi phục dữ liệu dự án từ tệp sao lưu.');
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Không thể đọc tệp sao lưu JSON.'
      );
    }
  };

  const handleResetToPdf = async () => {
    const fresh = await resetFilmDatabaseToPdf();
    Object.values(assetUrls).forEach((u) => URL.revokeObjectURL(u));
    setAssetUrls({});
    setAssets([]);
    setProject(fresh);
    setDirty(false);
    notify('info', 'Đã khôi phục toàn bộ kịch bản, 45 góc máy và thiết lập về chuẩn hồ sơ PDF.');
  };

  const posterSrc =
    (project.posterAssetId && assetUrls[project.posterAssetId]) || project.defaultPosterUrl;

  const fullCombinedScenePrompt = `${project.masterStylePrompt}\n\n[SCENE ${String(
    selectedScene.sceneNumber
  ).padStart(2, '0')} - ${selectedScene.title.toUpperCase()}]\n${
    selectedScene.englishPrompt
  }\n\n[NEGATIVE PROMPT]\n${project.negativePrompt}`;

  return (
    <div className="min-h-screen bg-[#050814] text-[#EAF6FF]">
      {/* Subtle futuristic studio ambient light */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-[#00F5FF]/8 blur-[140px]" />
        <div className="absolute bottom-0 right-1/4 h-96 w-96 rounded-full bg-[#A855F7]/8 blur-[140px]" />
      </div>

      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#050814]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-6 px-4 py-3 sm:px-6">
          <div className="font-display text-base font-bold tracking-tight text-[#EAF6FF] whitespace-nowrap shrink-0">
            NEXUS AI FILM STUDIO
          </div>

          <nav className="hidden items-center gap-6 text-xs font-medium text-slate-300 md:flex">
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-1.5 hover:text-[#00F5FF] whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Trang chủ</span>
            </button>
            <button
              type="button"
              onClick={onOpenCompany}
              className="inline-flex items-center gap-1.5 hover:text-[#e9c78c] whitespace-nowrap shrink-0"
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>Trụ sở 3D</span>
            </button>
            <button
              type="button"
              onClick={onOpenDanceStudio}
              className="inline-flex items-center gap-1.5 hover:text-[#A855F7] whitespace-nowrap shrink-0"
            >
              <Disc3 className="h-3.5 w-3.5" />
              <span>Dance Studio</span>
            </button>
            <button
              type="button"
              onClick={() => void handleManualSave()}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                dirty ? 'text-[#e9c78c] font-semibold' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Save className="h-3.5 w-3.5" />
              <span>{dirty ? 'Lưu thay đổi' : 'Đã lưu'}</span>
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenAnimatedMovie3D}
              className="inline-flex items-center gap-2 rounded-xl border border-[#FF2DAA]/55 bg-[#FF2DAA]/18 px-3.5 py-2 text-xs font-bold text-[#ff85cb] transition hover:bg-[#FF2DAA]/30 whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Phim Hoạt Hình 3D Mới</span>
            </button>
            <button
              type="button"
              onClick={onOpenTheaterPlayer}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#A855F7] via-[#2563EB] to-[#00F5FF] px-4 py-2 text-xs font-bold text-[#050510] shadow-[0_0_24px_rgba(0,245,255,0.28)] transition hover:brightness-110 whitespace-nowrap shrink-0"
            >
              <Film className="h-3.5 w-3.5" />
              <span>Xem phim (12 chương)</span>
            </button>
          </div>
        </div>
      </header>

      <div className="relative z-10 mx-auto flex max-w-[1440px] flex-col gap-5 px-4 py-5 sm:px-6 lg:flex-row">
        {/* Left Sidebar Navigation */}
        <aside className="w-full shrink-0 lg:w-64">
          <div className="sticky top-20 space-y-4 rounded-2xl border border-white/10 bg-[#0b1022]/85 p-3.5 backdrop-blur-xl">
            <div className="px-2">
              <p className="text-[11px] font-medium text-[#00F5FF]">Hồ sơ chính thức · NHOM21</p>
              <h1 className="font-display text-base font-bold text-[#EAF6FF]">
                NEXUS – THE FUTURE
              </h1>
              <p className="mt-0.5 text-xs text-slate-400">05:00 · 12 cảnh · 45 góc máy · 24 FPS</p>
            </div>

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-1">
              {STUDIO_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition whitespace-nowrap ${
                      active
                        ? 'bg-[#00F5FF]/15 text-[#00F5FF] border border-[#00F5FF]/45'
                        : 'border border-transparent text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Honest Resource Completeness Summary */}
            <div className="space-y-2 border-t border-white/10 px-2 pt-3 text-xs">
              <div className="flex items-center justify-between text-slate-300">
                <span>Phân cảnh có video</span>
                <span className="font-mono font-bold tabular-nums text-[#00F5FF]">
                  {stats.scenesWithVideo}/12
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-[#00F5FF] transition-all"
                  style={{ width: `${(stats.scenesWithVideo / 12) * 100}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-slate-400">
                <span>Thời lượng đã ghép</span>
                <span className="font-mono tabular-nums text-[#e9c78c]">
                  {formatTimecodeExact(stats.totalClipDuration)} / 05:00
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-400">
                <span>Thoại đã có âm thanh</span>
                <span className="font-mono tabular-nums">
                  {stats.voicedDialogues}/{stats.totalDialogues}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 border-t border-white/10 pt-3 md:hidden">
              <button
                type="button"
                onClick={onGoHome}
                className="flex-1 rounded-lg border border-white/15 px-2.5 py-2 text-xs"
              >
                Trang chủ
              </button>
              <button
                type="button"
                onClick={onOpenCompany}
                className="flex-1 rounded-lg border border-white/15 px-2.5 py-2 text-xs"
              >
                Trụ sở 3D
              </button>
              <button
                type="button"
                onClick={onOpenDanceStudio}
                className="flex-1 rounded-lg border border-white/15 px-2.5 py-2 text-xs"
              >
                Dance Studio
              </button>
            </div>
          </div>
        </aside>

        {/* Main Studio Workspace */}
        <main className="min-w-0 flex-1 space-y-5">
          {/* Status / Feedback Banner */}
          {banner && (
            <div
              className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs ${
                banner.type === 'success'
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                  : banner.type === 'error'
                    ? 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                    : banner.type === 'warning'
                      ? 'border-amber-400/40 bg-amber-500/15 text-amber-200'
                      : 'border-[#00F5FF]/40 bg-[#00F5FF]/15 text-[#EAF6FF]'
              }`}
            >
              <span>{banner.text}</span>
              <button
                type="button"
                onClick={() => setBanner(null)}
                className="shrink-0 underline opacity-80 hover:opacity-100"
              >
                Đóng
              </button>
            </div>
          )}

          {loadingDb ? (
            <div className="flex min-h-[360px] items-center justify-center rounded-2xl border border-white/10 bg-[#0b1022]/80">
              <Loader2 className="h-6 w-6 animate-spin text-[#00F5FF]" />
            </div>
          ) : (
            <>
              {/* 1. TỔNG QUAN DỰ ÁN */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* Hero Overview Split */}
                  <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
                    {/* Poster Card */}
                    <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0b1022]/85 p-4 lg:col-span-4">
                      <div className="relative aspect-[3/4] overflow-hidden rounded-xl border border-white/10 bg-[#050814]">
                        <img
                          src={posterSrc}
                          alt="Poster phim NEXUS – THE FUTURE"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050814] via-transparent to-[#050814]/55" />
                        <div className="pointer-events-none absolute inset-x-4 top-4 text-center">
                          <p className="text-[11px] font-semibold tracking-widest text-[#00F5FF]">
                            NEXUS GAME STUDIO · NHÓM 21
                          </p>
                          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-white">
                            {project.filmTitle}
                          </h2>
                          <p className="text-xs font-medium text-[#e9c78c]">
                            {project.vietnameseTitle}
                          </p>
                        </div>
                        <div className="pointer-events-none absolute inset-x-4 bottom-4 text-center text-[11px] text-slate-300">
                          05:00 · 12 Phân cảnh · Unreal Engine 5 Cinematic
                        </div>
                      </div>

                      <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#EAF6FF] transition hover:border-[#00F5FF]/50">
                        <Upload className="h-3.5 w-3.5 text-[#00F5FF]" />
                        <span>Thay poster riêng</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            void handleUploadImageAsset(e.target.files, { kind: 'poster' });
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>

                    {/* Info + Production Completeness */}
                    <div className="flex flex-col justify-between space-y-5 rounded-2xl border border-white/10 bg-[#0b1022]/85 p-6 lg:col-span-8">
                      <div className="space-y-4">
                        <div>
                          <p className="text-xs font-medium text-[#00F5FF]">
                            Hồ sơ sản xuất chính thức · NHOM21_DETAI
                          </p>
                          <h2 className="mt-1 font-display text-2xl font-bold text-[#EAF6FF] [text-wrap:balance]">
                            {project.filmTitle} — {project.vietnameseTitle}
                          </h2>
                          <p className="mt-2 text-sm leading-relaxed text-slate-300">
                            {project.logline}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                          <div className="rounded-xl border border-white/10 bg-[#050814]/80 p-3">
                            <span className="text-[11px] text-slate-400">Thời lượng chuẩn</span>
                            <strong className="mt-0.5 block font-mono text-base font-bold tabular-nums text-[#00F5FF]">
                              05:00 (300s)
                            </strong>
                          </div>
                          <div className="rounded-xl border border-white/10 bg-[#050814]/80 p-3">
                            <span className="text-[11px] text-slate-400">Video đã hoàn thành</span>
                            <strong className="mt-0.5 block font-mono text-base font-bold tabular-nums text-[#e9c78c]">
                              {formatTimecodeExact(stats.totalClipDuration)} · {stats.scenesWithVideo}/12 cảnh
                            </strong>
                          </div>
                          <div className="rounded-xl border border-white/10 bg-[#050814]/80 p-3">
                            <span className="text-[11px] text-slate-400">Định dạng mục tiêu</span>
                            <strong className="mt-0.5 block font-mono text-base font-bold tabular-nums text-[#EAF6FF]">
                              4K · 16:9 · 24fps
                            </strong>
                          </div>
                          <div className="rounded-xl border border-white/10 bg-[#050814]/80 p-3">
                            <span className="text-[11px] text-slate-400">Storyboard &amp; Thoại</span>
                            <strong className="mt-0.5 block font-mono text-base font-bold tabular-nums text-[#EAF6FF]">
                              {stats.totalShots} góc · {stats.voicedDialogues}/{stats.totalDialogues} TTS
                            </strong>
                          </div>
                        </div>

                        {/* Honest API Capability Transparency */}
                        <div className="rounded-xl border border-white/10 bg-[#050814]/85 p-4 text-xs leading-relaxed">
                          <div className="flex items-start gap-2.5">
                            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#00F5FF]" />
                            <div className="space-y-1.5">
                              <p className="font-semibold text-[#EAF6FF]">
                                Trạng thái tính năng &amp; API AI thực tế
                              </p>
                              <p className="text-slate-300">
                                <span className="font-semibold text-emerald-300">Khả dụng ngay:</span>{' '}
                                Hồ sơ 12 phân cảnh &amp; 45 góc máy, bộ ảnh tham chiếu 3D chính thức,{' '}
                                {capabilities?.scriptAnalysisAvailable
                                  ? 'AI Biên kịch Gemini & Giọng nói tiếng Việt TTS, '
                                  : 'Công cụ sao chép prompt Veo/Kling AI, '}
                                tổng hợp nhạc nền/SFX WAV nguyên bản, tải lên video MP4/WebM nhiều phiên bản, timeline hậu kỳ 5 phút, xuất video &amp; trình chiếu 12 chương.
                              </p>
                              <p className="text-amber-200/90">
                                <span className="font-semibold">Cần khóa API trả phí:</span>{' '}
                                Gọi trực tiếp mô hình tạo ảnh/video/nhạc tự động (Imagen / Veo Omni / Lyria) yêu cầu khóa API trả phí. Khi chưa kích hoạt khóa trả phí, bạn sao chép prompt chuẩn UE5 từ từng cảnh để tạo clip bằng Google Veo hoặc Kling AI rồi tải lên trực tiếp vào phân cảnh tương ứng.
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setActiveTab('video')}
                          className="inline-flex items-center gap-2 rounded-xl bg-[#00F5FF] px-4 py-2.5 text-xs font-bold text-[#050510] hover:brightness-110"
                        >
                          <Video className="h-4 w-4" />
                          <span>Nhập video AI (Veo / Kling)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('script')}
                          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-[#EAF6FF] hover:border-[#00F5FF]/50"
                        >
                          <FileText className="h-4 w-4 text-[#A855F7]" />
                          <span>Biên tập kịch bản &amp; TTS</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('post')}
                          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-[#EAF6FF] hover:border-[#e9c78c]/50"
                        >
                          <Clapperboard className="h-4 w-4 text-[#e9c78c]" />
                          <span>Mở Timeline Hậu kỳ 5 phút</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 12 Scenes Status Grid */}
                  <section className="rounded-2xl border border-white/10 bg-[#0b1022]/85 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-lg font-bold text-[#EAF6FF]">
                        Danh sách 12 phân cảnh (00:00 – 05:00)
                      </h3>
                      <span className="text-xs text-slate-400">
                        Nhấn vào cảnh để mở trực tiếp trong Sản xuất video AI
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                      {project.scenes.map((sc) => {
                        const clipCount = sc.videoVersions.length;
                        const clipSec = sc.videoVersions.reduce(
                          (a, v) => a + Math.max(0, v.trimEndSec - v.trimStartSec),
                          0
                        );
                        const statusLabel =
                          clipCount === 0
                            ? 'Thiếu video clip'
                            : clipSec + 0.5 >= sc.durationSec
                              ? `Đủ clip (${clipSec.toFixed(0)}s/${sc.durationSec}s)`
                              : `Có ${clipCount} clip (${clipSec.toFixed(0)}s/${sc.durationSec}s)`;

                        return (
                          <button
                            key={sc.sceneNumber}
                            type="button"
                            onClick={() => {
                              setSelectedSceneNum(sc.sceneNumber);
                              setActiveTab('video');
                            }}
                            className="flex flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-[#050814]/80 p-4 text-left transition hover:border-[#00F5FF]/50"
                          >
                            <div>
                              {sc.referenceImageUrl && (
                                <div className="mb-3 aspect-video overflow-hidden rounded-lg border border-white/10 bg-black">
                                  <img
                                    src={sc.referenceImageUrl}
                                    alt={sc.title}
                                    loading="lazy"
                                    className="h-full w-full object-cover"
                                  />
                                </div>
                              )}
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-mono font-bold text-[#00F5FF]">
                                  Cảnh {String(sc.sceneNumber).padStart(2, '0')} · {sc.timecodeLabel}
                                </span>
                                <span className="text-[11px] text-slate-400">{sc.actTitle}</span>
                              </div>
                              <strong className="mt-1.5 block font-display text-sm font-bold text-[#EAF6FF]">
                                {sc.title}
                              </strong>
                              <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                                {sc.visualSummary}
                              </p>
                            </div>
                            <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-[11px]">
                              <span
                                className={
                                  clipCount === 0
                                    ? 'text-amber-300'
                                    : clipSec + 0.5 >= sc.durationSec
                                      ? 'text-emerald-300'
                                      : 'text-[#00F5FF]'
                                }
                              >
                                {statusLabel}
                              </span>
                              <span className="text-slate-400">{sc.shots.length} góc máy</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* 8-Step Workflow + 7-Item Acceptance Checklist */}
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                    <section className="rounded-2xl border border-white/10 bg-[#0b1022]/85 p-5">
                      <h3 className="font-display text-base font-bold text-[#EAF6FF]">
                        Quy trình 8 bước từ kịch bản đến phim (PDF trang 18)
                      </h3>
                      <div className="mt-3 space-y-2.5">
                        {PDF_WORKFLOW_STEPS.map((st) => (
                          <div
                            key={st.step}
                            className="flex gap-3 rounded-xl border border-white/10 bg-[#050814]/75 p-3 text-xs"
                          >
                            <span className="font-mono font-bold text-[#00F5FF]">{st.step}</span>
                            <div>
                              <strong className="block text-[#EAF6FF]">{st.title}</strong>
                              <p className="mt-0.5 text-slate-400">{st.detail}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>

                    <section className="space-y-4 rounded-2xl border border-white/10 bg-[#0b1022]/85 p-5">
                      <div>
                        <h3 className="font-display text-base font-bold text-[#EAF6FF]">
                          Checklist nghiệm thu bàn giao (PDF trang 19)
                        </h3>
                        <div className="mt-3 space-y-2">
                          {PDF_ACCEPTANCE_CHECKLIST.map((item) => {
                            const checked = Boolean(project.checklistDone[item.id]);
                            return (
                              <label
                                key={item.id}
                                className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-[#050814]/75 px-3 py-2.5 text-xs hover:border-[#00F5FF]/40"
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    updateProject((prev) => ({
                                      ...prev,
                                      checklistDone: {
                                        ...prev.checklistDone,
                                        [item.id]: !checked,
                                      },
                                    }))
                                  }
                                  className="h-4 w-4 accent-[#00F5FF]"
                                />
                                <span className={checked ? 'text-emerald-200' : 'text-slate-300'}>
                                  {item.label}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>

                      <div className="border-t border-white/10 pt-3">
                        <h4 className="font-display text-sm font-bold text-[#EAF6FF]">
                          Nhịp âm nhạc theo timeline
                        </h4>
                        <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                          {PDF_MUSIC_CUES.map((m) => (
                            <div
                              key={m.range}
                              className="flex items-center justify-between rounded-lg border border-white/10 bg-[#050814]/75 px-2.5 py-1.5 text-[11px]"
                            >
                              <span className="font-mono text-[#00F5FF]">{m.range}</span>
                              <span className="truncate text-slate-300">{m.mood}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </section>
                  </div>
                </div>
              )}

              {/* 2. QUẢN LÝ KỊCH BẢN */}
              {activeTab === 'script' && (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                  {/* Scene List */}
                  <div className="space-y-1.5 rounded-2xl border border-white/10 bg-[#0b1022]/85 p-3 lg:col-span-4">
                    <h2 className="px-2 py-1 font-display text-sm font-bold text-[#EAF6FF]">
                      12 phân cảnh chính thức
                    </h2>
                    {project.scenes.map((sc) => (
                      <button
                        key={sc.sceneNumber}
                        type="button"
                        onClick={() => {
                          setSelectedSceneNum(sc.sceneNumber);
                          setAiShotPlan(null);
                          setAiDialogueAdvice(null);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs transition ${
                          sc.sceneNumber === selectedSceneNum
                            ? 'border border-[#00F5FF]/50 bg-[#00F5FF]/15 text-[#00F5FF]'
                            : 'border border-transparent text-slate-300 hover:bg-white/5'
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="font-mono font-bold">
                            {String(sc.sceneNumber).padStart(2, '0')} · {sc.title}
                          </span>
                          <span className="block text-[11px] opacity-75">{sc.actTitle}</span>
                        </div>
                        <span className="ml-2 shrink-0 font-mono text-[11px] tabular-nums">
                          {sc.durationSec}s
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* Scene Script Editor */}
                  <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0b1022]/85 p-5 lg:col-span-8">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs text-[#00F5FF]">
                          Phân cảnh {String(selectedScene.sceneNumber).padStart(2, '0')} ·{' '}
                          {selectedScene.timecodeLabel}
                        </p>
                        <h2 className="font-display text-xl font-bold text-[#EAF6FF]">
                          {selectedScene.title}
                        </h2>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={aiBusy || !capabilities?.scriptAnalysisAvailable}
                          onClick={() => void handleRunScriptAi('optimize_dialogue')}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#A855F7]/50 bg-[#A855F7]/15 px-3 py-2 text-xs font-semibold text-[#EAF6FF] hover:bg-[#A855F7]/25 disabled:opacity-45"
                        >
                          {aiBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Wand2 className="h-3.5 w-3.5 text-[#A855F7]" />
                          )}
                          <span>AI Tối ưu nhịp thoại</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleManualSave()}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#00F5FF] px-3.5 py-2 text-xs font-bold text-[#050510]"
                        >
                          <Save className="h-3.5 w-3.5" />
                          <span>Lưu kịch bản</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <label className="sm:col-span-2 block">
                        <span className="mb-1 block text-xs text-slate-400">Tên phân cảnh</span>
                        <input
                          type="text"
                          value={selectedScene.title}
                          onChange={(e) =>
                            updateProject((prev) => ({
                              ...prev,
                              scenes: prev.scenes.map((sc) =>
                                sc.sceneNumber === selectedScene.sceneNumber
                                  ? { ...sc, title: e.target.value }
                                  : sc
                              ),
                            }))
                          }
                          className="w-full rounded-xl border border-white/15 bg-[#050814] px-3 py-2 text-xs text-[#EAF6FF]"
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1 block text-xs text-slate-400">Thời lượng (giây)</span>
                        <input
                          type="number"
                          min={5}
                          max={90}
                          value={selectedScene.durationSec}
                          onChange={(e) => {
                            const nextDur = Math.max(5, Math.min(90, Number(e.target.value) || 20));
                            updateProject((prev) => {
                              let cursor = 0;
                              const nextScenes = prev.scenes.map((sc) => {
                                const dur =
                                  sc.sceneNumber === selectedScene.sceneNumber
                                    ? nextDur
                                    : sc.durationSec;
                                const startSec = cursor;
                                const endSec = cursor + dur;
                                cursor = endSec;
                                return {
                                  ...sc,
                                  durationSec: dur,
                                  startSec,
                                  endSec,
                                  timecodeLabel: `${formatTimecodeExact(startSec)} – ${formatTimecodeExact(endSec)}`,
                                };
                              });
                              return {
                                ...prev,
                                targetDurationSec: cursor,
                                scenes: nextScenes,
                                subtitles: buildSubtitlesFromScenes(nextScenes),
                              };
                            });
                          }}
                          className="w-full rounded-xl border border-white/15 bg-[#050814] px-3 py-2 font-mono text-xs text-[#EAF6FF]"
                        />
                      </label>
                    </div>

                    <label className="block">
                      <span className="mb-1 block text-xs text-slate-400">
                        Hình ảnh &amp; Diễn biến
                      </span>
                      <textarea
                        rows={3}
                        value={selectedScene.visualSummary}
                        onChange={(e) =>
                          updateProject((prev) => ({
                            ...prev,
                            scenes: prev.scenes.map((sc) =>
                              sc.sceneNumber === selectedScene.sceneNumber
                                ? { ...sc, visualSummary: e.target.value }
                                : sc
                            ),
                          }))
                        }
                        className="w-full rounded-xl border border-white/15 bg-[#050814] p-3 text-xs leading-relaxed text-[#EAF6FF]"
                      />
                    </label>

                    <label className="block">
                      <span className="mb-1 block text-xs text-slate-400">
                        Ghi chú lời dẫn &amp; Ý đồ đạo diễn
                      </span>
                      <input
                        type="text"
                        value={selectedScene.narrationSummary}
                        onChange={(e) =>
                          updateProject((prev) => ({
                            ...prev,
                            scenes: prev.scenes.map((sc) =>
                              sc.sceneNumber === selectedScene.sceneNumber
                                ? { ...sc, narrationSummary: e.target.value }
                                : sc
                            ),
                          }))
                        }
                        className="w-full rounded-xl border border-white/15 bg-[#050814] px-3 py-2 text-xs text-[#EAF6FF]"
                      />
                    </label>

                    {/* Dialogue Lines */}
                    <div className="space-y-2.5 border-t border-white/10 pt-3">
                      <div className="flex items-center justify-between">
                        <h3 className="font-display text-sm font-bold text-[#EAF6FF]">
                          Lời thoại &amp; Lời dẫn tiếng Việt (tự đồng bộ phụ đề)
                        </h3>
                        <button
                          type="button"
                          onClick={() =>
                            updateProject((prev) => {
                              const nextScenes = prev.scenes.map((sc) =>
                                sc.sceneNumber === selectedScene.sceneNumber
                                  ? {
                                      ...sc,
                                      dialogues: [
                                        ...sc.dialogues,
                                        {
                                          id: `dlg-${Date.now()}`,
                                          speaker: 'Người dẫn chuyện',
                                          characterId: 'narrator',
                                          text: '',
                                          offsetSec: 1,
                                          durationSec: 5,
                                        },
                                      ],
                                    }
                                  : sc
                              );
                              return {
                                ...prev,
                                scenes: nextScenes,
                                subtitles: buildSubtitlesFromScenes(nextScenes),
                              };
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold hover:border-[#00F5FF]/50"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Thêm câu thoại</span>
                        </button>
                      </div>

                      {selectedScene.dialogues.map((dlg) => (
                        <div
                          key={dlg.id}
                          className="space-y-2 rounded-xl border border-white/10 bg-[#050814]/80 p-3 text-xs"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              value={dlg.characterId}
                              onChange={(e) => {
                                const ch = project.characters.find((c) => c.id === e.target.value);
                                updateProject((prev) => {
                                  const nextScenes = prev.scenes.map((sc) =>
                                    sc.sceneNumber !== selectedScene.sceneNumber
                                      ? sc
                                      : {
                                          ...sc,
                                          dialogues: sc.dialogues.map((d) =>
                                            d.id === dlg.id
                                              ? {
                                                  ...d,
                                                  characterId: e.target.value,
                                                  speaker: ch?.name.split('—')[0] || d.speaker,
                                                }
                                              : d
                                          ),
                                        }
                                  );
                                  return {
                                    ...prev,
                                    scenes: nextScenes,
                                    subtitles: buildSubtitlesFromScenes(nextScenes),
                                  };
                                });
                              }}
                              className="rounded-lg border border-white/15 bg-[#0b1022] px-2.5 py-1.5 text-xs text-[#e9c78c]"
                            >
                              {project.characters.map((ch) => (
                                <option key={ch.id} value={ch.id}>
                                  {ch.name}
                                </option>
                              ))}
                            </select>
                            <label className="flex items-center gap-1 text-[11px] text-slate-400">
                              <span>Bắt đầu (+s):</span>
                              <input
                                type="number"
                                min={0}
                                max={selectedScene.durationSec - 1}
                                value={dlg.offsetSec}
                                onChange={(e) => {
                                  const v = Math.max(0, Number(e.target.value) || 0);
                                  updateProject((prev) => {
                                    const nextScenes = prev.scenes.map((sc) =>
                                      sc.sceneNumber !== selectedScene.sceneNumber
                                        ? sc
                                        : {
                                            ...sc,
                                            dialogues: sc.dialogues.map((d) =>
                                              d.id === dlg.id ? { ...d, offsetSec: v } : d
                                            ),
                                          }
                                    );
                                    return {
                                      ...prev,
                                      scenes: nextScenes,
                                      subtitles: buildSubtitlesFromScenes(nextScenes),
                                    };
                                  });
                                }}
                                className="w-16 rounded-lg border border-white/15 bg-[#0b1022] px-2 py-1 font-mono text-xs text-[#EAF6FF]"
                              />
                            </label>
                            <label className="flex items-center gap-1 text-[11px] text-slate-400">
                              <span>Thời lượng (s):</span>
                              <input
                                type="number"
                                min={1}
                                max={selectedScene.durationSec}
                                value={dlg.durationSec}
                                onChange={(e) => {
                                  const v = Math.max(1, Number(e.target.value) || 3);
                                  updateProject((prev) => {
                                    const nextScenes = prev.scenes.map((sc) =>
                                      sc.sceneNumber !== selectedScene.sceneNumber
                                        ? sc
                                        : {
                                            ...sc,
                                            dialogues: sc.dialogues.map((d) =>
                                              d.id === dlg.id ? { ...d, durationSec: v } : d
                                            ),
                                          }
                                    );
                                    return {
                                      ...prev,
                                      scenes: nextScenes,
                                      subtitles: buildSubtitlesFromScenes(nextScenes),
                                    };
                                  });
                                }}
                                className="w-16 rounded-lg border border-white/15 bg-[#0b1022] px-2 py-1 font-mono text-xs text-[#EAF6FF]"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                updateProject((prev) => {
                                  const nextScenes = prev.scenes.map((sc) =>
                                    sc.sceneNumber !== selectedScene.sceneNumber
                                      ? sc
                                      : {
                                          ...sc,
                                          dialogues: sc.dialogues.filter((d) => d.id !== dlg.id),
                                        }
                                  );
                                  return {
                                    ...prev,
                                    scenes: nextScenes,
                                    subtitles: buildSubtitlesFromScenes(nextScenes),
                                  };
                                })
                              }
                              className="ml-auto rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                              title="Xóa câu thoại"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <textarea
                            rows={2}
                            value={dlg.text}
                            onChange={(e) => {
                              const txt = e.target.value;
                              updateProject((prev) => {
                                const nextScenes = prev.scenes.map((sc) =>
                                  sc.sceneNumber !== selectedScene.sceneNumber
                                    ? sc
                                    : {
                                        ...sc,
                                        dialogues: sc.dialogues.map((d) =>
                                          d.id === dlg.id ? { ...d, text: txt } : d
                                        ),
                                      }
                                );
                                return {
                                  ...prev,
                                  scenes: nextScenes,
                                  subtitles: buildSubtitlesFromScenes(nextScenes),
                                };
                              });
                            }}
                            className="w-full rounded-lg border border-white/10 bg-[#0b1022] p-2.5 text-xs text-[#EAF6FF]"
                          />
                        </div>
                      ))}
                    </div>

                    {aiDialogueAdvice && (
                      <div className="space-y-2 rounded-xl border border-[#A855F7]/40 bg-[#A855F7]/10 p-4 text-xs">
                        <strong className="block text-[#e9c78c]">
                          Đánh giá nhịp thoại (Gemini 4 Hydrogen) · Ước tính{' '}
                          {aiDialogueAdvice.estimatedTotalSpeechSec ?? '--'}s
                        </strong>
                        <p className="text-slate-200">{aiDialogueAdvice.pacingAssessmentVi}</p>
                        {aiDialogueAdvice.suggestions?.map((sg, i) => (
                          <div
                            key={i}
                            className="rounded-lg border border-white/10 bg-[#050814]/80 p-2.5"
                          >
                            <span className="font-semibold text-[#00F5FF]">{sg.speaker}</span> (
                            +{sg.recommendedOffsetSec}s, {sg.recommendedDurationSec}s):{' '}
                            <span className="text-slate-200">{sg.recommendedText}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* English AI Prompt Editor */}
                    <div className="space-y-2 border-t border-white/10 pt-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#00F5FF]">
                          Prompt AI — English (Hồ sơ PDF)
                        </span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={aiBusy || !capabilities?.scriptAnalysisAvailable}
                            onClick={() => void handleRunScriptAi('refine_prompt')}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold hover:border-[#00F5FF]/50 disabled:opacity-45"
                          >
                            <Sparkles className="h-3 w-3 text-[#00F5FF]" />
                            <span>AI Tinh chỉnh Prompt</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleCopyText(
                                `sc-prompt-${selectedScene.sceneNumber}`,
                                fullCombinedScenePrompt
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold hover:border-[#e9c78c]/50"
                          >
                            {copiedId === `sc-prompt-${selectedScene.sceneNumber}` ? (
                              <Check className="h-3 w-3 text-emerald-400" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            <span>Sao chép kèm Master Style</span>
                          </button>
                        </div>
                      </div>
                      <textarea
                        rows={4}
                        value={selectedScene.englishPrompt}
                        onChange={(e) =>
                          updateProject((prev) => ({
                            ...prev,
                            scenes: prev.scenes.map((sc) =>
                              sc.sceneNumber === selectedScene.sceneNumber
                                ? { ...sc, englishPrompt: e.target.value }
                                : sc
                            ),
                          }))
                        }
                        className="w-full rounded-xl border border-white/15 bg-[#050814] p-3 font-mono text-xs leading-relaxed text-slate-200"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* 3. NHÂN VẬT & BỐI CẢNH */}
              {activeTab === 'characters' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0b1022]/85 p-4">
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#EAF6FF]">
                        Bộ nhân vật &amp; Thiết lập giọng nói nhất quán (PDF trang 3)
                      </h2>
                      <p className="text-xs text-slate-400">
                        Khóa ngoại hình, trang phục, mã tham chiếu và thử giọng đọc tiếng Việt cho từng nhân vật.
                      </p>
                    </div>
                    {voiceTestUrl && (
                      <audio controls autoPlay src={voiceTestUrl} className="h-9 w-72" />
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {project.characters.map((ch) => {
                      const customUrl = ch.customImageAssetIds[0]
                        ? assetUrls[ch.customImageAssetIds[0]]
                        : undefined;
                      const imgUrl = customUrl || ch.defaultImageUrl;

                      return (
                        <div
                          key={ch.id}
                          className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#0b1022]/85 p-4 sm:flex-row"
                        >
                          <div className="w-full shrink-0 space-y-2 sm:w-40">
                            <div className="aspect-square overflow-hidden rounded-xl border border-white/10 bg-[#050814]">
                              {imgUrl ? (
                                <img
                                  src={imgUrl}
                                  alt={ch.name}
                                  referrerPolicy="no-referrer"
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <StoryboardVectorCard
                                  variant={
                                    ch.svgVariant === 'dancers'
                                      ? 'dance_group'
                                      : ch.svgVariant === 'team'
                                        ? 'team_wide'
                                        : 'char_chairman'
                                  }
                                />
                              )}
                            </div>
                            <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold hover:border-[#00F5FF]/50">
                              <Upload className="h-3 w-3 text-[#00F5FF]" />
                              <span>Tải ảnh tham chiếu</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  void handleUploadImageAsset(e.target.files, {
                                    kind: 'character',
                                    characterId: ch.id,
                                  });
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          </div>

                          <div className="min-w-0 flex-1 space-y-2.5 text-xs">
                            <div>
                              <span className="font-mono text-[11px] text-[#00F5FF]">
                                {ch.code} {ch.age ? `· ${ch.age}` : ''}
                              </span>
                              <h3 className="font-display text-base font-bold text-[#EAF6FF]">
                                {ch.name}
                              </h3>
                              <p className="text-[#e9c78c]">{ch.role}</p>
                            </div>

                            <label className="block">
                              <span className="text-[11px] text-slate-400">Trang phục nhất quán</span>
                              <input
                                type="text"
                                value={ch.outfit}
                                onChange={(e) =>
                                  updateProject((prev) => ({
                                    ...prev,
                                    characters: prev.characters.map((x) =>
                                      x.id === ch.id ? { ...x, outfit: e.target.value } : x
                                    ),
                                  }))
                                }
                                className="mt-1 w-full rounded-lg border border-white/10 bg-[#050814] px-2.5 py-1.5 text-xs text-slate-200"
                              />
                            </label>

                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              <label className="block">
                                <span className="text-[11px] text-slate-400">Giọng AI</span>
                                <select
                                  value={ch.defaultVoice}
                                  onChange={(e) =>
                                    updateProject((prev) => ({
                                      ...prev,
                                      characters: prev.characters.map((x) =>
                                        x.id === ch.id
                                          ? { ...x, defaultVoice: e.target.value as GeminiVoiceName }
                                          : x
                                      ),
                                    }))
                                  }
                                  className="mt-1 w-full rounded-lg border border-white/10 bg-[#050814] px-2 py-1.5 text-xs text-[#EAF6FF]"
                                >
                                  {VOICE_OPTIONS.map((vo) => (
                                    <option key={vo.id} value={vo.id}>
                                      {vo.label}
                                    </option>
                                  ))}
                                </select>
                              </label>
                              <div className="flex items-end">
                                <button
                                  type="button"
                                  disabled={
                                    voiceTestBusyId === ch.id || !capabilities?.ttsAvailable
                                  }
                                  onClick={() => void handleTestCharacterVoice(ch.id)}
                                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#00F5FF]/40 bg-[#00F5FF]/15 px-2.5 py-1.5 text-xs font-semibold text-[#00F5FF] hover:bg-[#00F5FF]/25 disabled:opacity-45"
                                >
                                  {voiceTestBusyId === ch.id ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <Mic className="h-3.5 w-3.5" />
                                  )}
                                  <span>Nghe thử TTS</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* 11 Environments */}
                  <section className="space-y-3 rounded-2xl border border-white/10 bg-[#0b1022]/85 p-5">
                    <h3 className="font-display text-lg font-bold text-[#EAF6FF]">
                      11 bối cảnh kiến trúc xuyên suốt phim
                    </h3>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                      {project.locations.map((loc) => {
                        const imgSrc =
                          (loc.customImageAssetId && assetUrls[loc.customImageAssetId]) ||
                          loc.defaultImageUrl;
                        const fallbackVariant =
                          loc.svgVariant === 'city' || loc.svgVariant === 'hq'
                            ? 'city_wide'
                            : loc.svgVariant === 'lobby'
                              ? 'lobby_doors'
                              : loc.svgVariant === 'dance_studio'
                                ? 'dance_group'
                                : loc.svgVariant === 'ai_center'
                                  ? 'planet_hologram'
                                  : loc.svgVariant === 'boardroom'
                                    ? 'boardroom_wide'
                                    : loc.svgVariant === 'virtual_world'
                                      ? 'virtual_world'
                                      : loc.svgVariant === 'auditorium'
                                        ? 'stage_wide'
                                        : 'dev_code';

                        return (
                          <div
                            key={loc.id}
                            className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#050814]/80 p-3.5"
                          >
                            <div>
                              <div className="aspect-video overflow-hidden rounded-lg border border-white/10 bg-[#09182c]">
                                {imgSrc ? (
                                  <img
                                    src={imgSrc}
                                    alt={loc.name}
                                    referrerPolicy="no-referrer"
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <StoryboardVectorCard variant={fallbackVariant} />
                                )}
                              </div>
                              <div className="mt-2.5 flex items-center justify-between text-[11px]">
                                <span className="font-mono text-[#00F5FF]">{loc.code}</span>
                                <span className="text-[#e9c78c]">{loc.floor}</span>
                              </div>
                              <strong className="mt-0.5 block font-display text-sm font-bold text-[#EAF6FF]">
                                {loc.name}
                              </strong>
                              <p className="mt-1 text-xs text-slate-400">{loc.description}</p>
                            </div>
                            <label className="mt-3 flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold hover:border-[#00F5FF]/50">
                              <ImageIcon className="h-3 w-3 text-[#00F5FF]" />
                              <span>Tải concept bối cảnh</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  void handleUploadImageAsset(e.target.files, {
                                    kind: 'location',
                                    locationId: loc.id,
                                  });
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                </div>
              )}

              {/* 4. STORYBOARD (45 GÓC MÁY) */}
              {activeTab === 'storyboard' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0b1022]/85 p-4">
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#EAF6FF]">
                        Storyboard &amp; Shot List (45 góc máy theo hồ sơ PDF)
                      </h2>
                      <p className="text-xs text-slate-400">
                        Chỉnh sửa chuyển động máy quay, sao chép prompt từng góc máy hoặc tải ảnh keyframe 16:9 thay thế.
                      </p>
                    </div>
                    <select
                      value={storyboardFilterScene}
                      onChange={(e) =>
                        setStoryboardFilterScene(
                          e.target.value === 'all' ? 'all' : Number(e.target.value)
                        )
                      }
                      className="rounded-xl border border-white/15 bg-[#050814] px-3 py-2 text-xs text-[#EAF6FF]"
                    >
                      <option value="all">Hiển thị toàn bộ 45 góc máy (12 cảnh)</option>
                      {project.scenes.map((sc) => (
                        <option key={sc.sceneNumber} value={sc.sceneNumber}>
                          Cảnh {String(sc.sceneNumber).padStart(2, '0')}: {sc.title} (
                          {sc.shots.length} góc)
                        </option>
                      ))}
                    </select>
                  </div>

                  {project.scenes
                    .filter(
                      (sc) =>
                        storyboardFilterScene === 'all' ||
                        sc.sceneNumber === storyboardFilterScene
                    )
                    .map((sc) => (
                      <section
                        key={sc.sceneNumber}
                        className="space-y-3 rounded-2xl border border-white/10 bg-[#0b1022]/85 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                          <h3 className="font-display text-base font-bold text-[#EAF6FF]">
                            Cảnh {String(sc.sceneNumber).padStart(2, '0')}: {sc.title}
                          </h3>
                          <span className="font-mono text-xs text-[#00F5FF]">
                            {sc.timecodeLabel} · {sc.shots.length} góc máy
                          </span>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                          {sc.shots.map((shot) => {
                            const customImg = shot.customImageAssetId
                              ? assetUrls[shot.customImageAssetId]
                              : undefined;
                            return (
                              <div
                                key={shot.id}
                                className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#050814]/85 p-3 text-xs"
                              >
                                <div className="space-y-2">
                                  <div className="aspect-video overflow-hidden rounded-lg border border-white/10 bg-[#09182c]">
                                    {customImg ? (
                                      <img
                                        src={customImg}
                                        alt={shot.description}
                                        referrerPolicy="no-referrer"
                                        className="h-full w-full object-cover"
                                      />
                                    ) : (
                                      <StoryboardVectorCard variant={shot.storyboardSvgType} />
                                    )}
                                  </div>
                                  <div className="flex items-center justify-between font-mono text-[11px] text-[#00F5FF]">
                                    <span>
                                      {String(shot.shotOrder).padStart(2, '0')} | {shot.timeRange}
                                    </span>
                                  </div>

                                  <select
                                    value={shot.cameraMove}
                                    onChange={(e) =>
                                      updateProject((prev) => ({
                                        ...prev,
                                        scenes: prev.scenes.map((s) =>
                                          s.sceneNumber !== sc.sceneNumber
                                            ? s
                                            : {
                                                ...s,
                                                shots: s.shots.map((item) =>
                                                  item.id === shot.id
                                                    ? { ...item, cameraMove: e.target.value }
                                                    : item
                                                ),
                                              }
                                        ),
                                      }))
                                    }
                                    className="w-full rounded-lg border border-white/15 bg-[#0b1022] px-2 py-1.5 text-xs font-semibold text-[#e9c78c]"
                                  >
                                    {CAMERA_MOVES.map((m) => (
                                      <option key={m} value={m}>
                                        {m}
                                      </option>
                                    ))}
                                  </select>

                                  <p className="text-slate-300">{shot.description}</p>
                                </div>

                                <div className="mt-3 flex gap-1.5 border-t border-white/10 pt-2.5">
                                  <label className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2 py-1.5 text-[11px] font-semibold hover:border-[#00F5FF]/50">
                                    <Upload className="h-3 w-3 text-[#00F5FF]" />
                                    <span>Thay ảnh</span>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      onChange={(e) => {
                                        void handleUploadImageAsset(e.target.files, {
                                          kind: 'shot',
                                          sceneNumber: sc.sceneNumber,
                                          shotId: shot.id,
                                        });
                                        e.target.value = '';
                                      }}
                                    />
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleCopyText(
                                        shot.id,
                                        `${shot.veoShotPrompt}\nNegative: ${project.negativePrompt}`
                                      )
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold hover:border-[#e9c78c]/50"
                                  >
                                    {copiedId === shot.id ? (
                                      <Check className="h-3 w-3 text-emerald-400" />
                                    ) : (
                                      <Copy className="h-3 w-3" />
                                    )}
                                    <span>Prompt</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </section>
                    ))}
                </div>
              )}

              {/* 5. SẢN XUẤT VIDEO AI */}
              {activeTab === 'video' && (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                  {/* Left: Scene Selector */}
                  <div className="space-y-1.5 rounded-2xl border border-white/10 bg-[#0b1022]/85 p-3 lg:col-span-4">
                    <h2 className="px-2 py-1 font-display text-sm font-bold text-[#EAF6FF]">
                      Chọn phân cảnh sản xuất
                    </h2>
                    {project.scenes.map((sc) => {
                      const hasClips = sc.videoVersions.length > 0;
                      return (
                        <button
                          key={sc.sceneNumber}
                          type="button"
                          onClick={() => {
                            setSelectedSceneNum(sc.sceneNumber);
                            setAiShotPlan(null);
                          }}
                          className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs transition ${
                            sc.sceneNumber === selectedSceneNum
                              ? 'border-[#00F5FF]/55 bg-[#00F5FF]/15 text-[#00F5FF]'
                              : 'border-transparent text-slate-300 hover:bg-white/5'
                          }`}
                        >
                          <div className="min-w-0">
                            <span className="block truncate font-semibold">
                              {String(sc.sceneNumber).padStart(2, '0')} · {sc.title}
                            </span>
                            <span className="font-mono text-[11px] opacity-75">
                              {sc.timecodeLabel} ({sc.durationSec}s)
                            </span>
                          </div>
                          {hasClips ? (
                            <CheckCircle2 className="ml-2 h-4 w-4 shrink-0 text-emerald-400" />
                          ) : (
                            <AlertTriangle className="ml-2 h-4 w-4 shrink-0 text-amber-400" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Right: Prompt + AI Shot Splitter + Video Upload & Versions */}
                  <div className="space-y-5 rounded-2xl border border-white/10 bg-[#0b1022]/85 p-5 lg:col-span-8">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs text-[#00F5FF]">
                          Phân cảnh {String(selectedScene.sceneNumber).padStart(2, '0')} ·{' '}
                          {selectedScene.timecodeLabel} · {selectedScene.shots.length} góc máy
                        </p>
                        <h2 className="font-display text-xl font-bold text-[#EAF6FF]">
                          {selectedScene.title}
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyText(
                            `full-${selectedScene.sceneNumber}`,
                            fullCombinedScenePrompt
                          )
                        }
                        className="inline-flex items-center gap-2 rounded-xl bg-[#e9c78c] px-4 py-2 text-xs font-bold text-[#1f1c16] hover:brightness-105"
                      >
                        {copiedId === `full-${selectedScene.sceneNumber}` ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>Sao chép Prompt chuẩn (Veo / Kling)</span>
                      </button>
                    </div>

                    {/* Linked Reference Previews */}
                    <div className="space-y-2">
                      <span className="text-xs font-semibold text-slate-300">
                        Ảnh tham chiếu đính kèm cho cảnh này:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {selectedScene.characterIds
                          .map((id) => project.characters.find((c) => c.id === id))
                          .filter((c): c is NonNullable<typeof c> => Boolean(c && (c.defaultImageUrl || c.customImageAssetIds[0])))
                          .map((ch) => {
                            const src =
                              (ch.customImageAssetIds[0] && assetUrls[ch.customImageAssetIds[0]]) ||
                              ch.defaultImageUrl!;
                            return (
                              <div
                                key={ch.id}
                                className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#050814] p-1.5 pr-3 text-xs"
                              >
                                <img
                                  src={src}
                                  alt={ch.name}
                                  className="h-10 w-10 rounded-lg object-cover"
                                />
                                <div>
                                  <strong className="block text-[11px] text-[#EAF6FF]">
                                    {ch.name}
                                  </strong>
                                  <span className="font-mono text-[10px] text-[#00F5FF]">
                                    {ch.code}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>

                    {/* Prompt + AI Shot Split Controls */}
                    <div className="space-y-2.5">
                      <textarea
                        rows={4}
                        value={selectedScene.englishPrompt}
                        onChange={(e) =>
                          updateProject((prev) => ({
                            ...prev,
                            scenes: prev.scenes.map((sc) =>
                              sc.sceneNumber === selectedScene.sceneNumber
                                ? { ...sc, englishPrompt: e.target.value }
                                : sc
                            ),
                          }))
                        }
                        className="w-full rounded-xl border border-white/15 bg-[#050814] p-3 font-mono text-xs leading-relaxed text-slate-200"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#050814]/80 p-3 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="text-slate-300">Độ dài mỗi clip Veo/Kling:</span>
                          <select
                            value={clipLengthTarget}
                            onChange={(e) => setClipLengthTarget(Number(e.target.value))}
                            className="rounded-lg border border-white/15 bg-[#0b1022] px-2.5 py-1 font-mono text-xs text-[#00F5FF]"
                          >
                            <option value={5}>5 giây / clip</option>
                            <option value={8}>8 giây / clip</option>
                            <option value={10}>10 giây / clip</option>
                          </select>
                        </div>
                        <button
                          type="button"
                          disabled={aiBusy || !capabilities?.scriptAnalysisAvailable}
                          onClick={() => void handleRunScriptAi('split_shots')}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#A855F7]/50 bg-[#A855F7]/20 px-3 py-1.5 font-semibold text-[#EAF6FF] hover:bg-[#A855F7]/30 disabled:opacity-45"
                        >
                          {aiBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Wand2 className="h-3.5 w-3.5 text-[#A855F7]" />
                          )}
                          <span>AI Chia prompt từng clip ngắn</span>
                        </button>
                      </div>

                      {aiShotPlan?.clips && (
                        <div className="space-y-2 rounded-xl border border-[#A855F7]/35 bg-[#A855F7]/10 p-3.5 text-xs">
                          <strong className="block text-[#e9c78c]">
                            Kế hoạch chia clip ({clipLengthTarget}s/clip) — {aiShotPlan.summaryVi}
                          </strong>
                          {aiShotPlan.clips.map((c, idx) => (
                            <div
                              key={idx}
                              className="space-y-1 rounded-lg border border-white/10 bg-[#050814]/85 p-2.5"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-mono font-bold text-[#00F5FF]">
                                  Clip {idx + 1} · {c.timeRange} · {c.cameraMove}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleCopyText(`ai-clip-${idx}`, c.promptEn)
                                  }
                                  className="inline-flex items-center gap-1 text-[11px] text-[#e9c78c] hover:underline"
                                >
                                  <Copy className="h-3 w-3" />
                                  <span>Chép prompt</span>
                                </button>
                              </div>
                              <p className="text-slate-300">{c.actionVi}</p>
                              <p className="font-mono text-[11px] text-slate-400">{c.promptEn}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Video Upload Dropzone */}
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDraggingVideo(true);
                      }}
                      onDragLeave={() => setIsDraggingVideo(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDraggingVideo(false);
                        void handleUploadSceneVideos(
                          e.dataTransfer.files,
                          selectedScene.sceneNumber
                        );
                      }}
                      className={`rounded-2xl border-2 border-dashed p-5 text-center transition ${
                        isDraggingVideo
                          ? 'border-[#00F5FF] bg-[#00F5FF]/10'
                          : 'border-white/15 bg-[#050814]/70'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-center gap-2 pb-3 text-xs">
                        <span className="text-slate-400">Nguồn video tải lên:</span>
                        {(['Google Veo', 'Kling AI', 'Máy tính / Khác'] as const).map((src) => (
                          <button
                            key={src}
                            type="button"
                            onClick={() => setUploadToolSource(src)}
                            className={`rounded-lg border px-2.5 py-1 font-semibold transition ${
                              uploadToolSource === src
                                ? 'border-[#00F5FF] bg-[#00F5FF]/20 text-[#00F5FF]'
                                : 'border-white/10 bg-white/5 text-slate-300'
                            }`}
                          >
                            {src}
                          </button>
                        ))}
                      </div>

                      <Upload className="mx-auto h-7 w-7 text-[#00F5FF]" />
                      <p className="mt-2 font-display text-sm font-bold text-[#EAF6FF]">
                        Kéo &amp; thả hoặc tải lên video cho Phân cảnh{' '}
                        {String(selectedScene.sceneNumber).padStart(2, '0')}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Hỗ trợ MP4 / WebM. Có thể tải nhiều clip ngắn (5s–10s) để ghép liên tiếp trên Timeline 5 phút.
                      </p>
                      <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#00F5FF] px-4 py-2 text-xs font-bold text-[#050510] hover:brightness-110">
                        <Plus className="h-3.5 w-3.5" />
                        <span>Chọn tệp video từ máy tính</span>
                        <input
                          type="file"
                          accept="video/mp4,video/webm,video/quicktime,.mp4,.webm"
                          multiple
                          className="hidden"
                          onChange={(e) => {
                            void handleUploadSceneVideos(
                              e.target.files,
                              selectedScene.sceneNumber
                            );
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>

                    {/* Uploaded / Built-in Video Versions */}
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-display text-sm font-bold text-[#EAF6FF]">
                          Các phiên bản clip của phân cảnh ({selectedScene.videoVersions.length})
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            const builtin = createDefaultBuiltinClip(
                              selectedScene.sceneNumber,
                              selectedScene.durationSec
                            );
                            const direct = resolveBuiltinAssetUrl(builtin.assetId);
                            if (direct) registerAssetUrl(builtin.assetId, direct);
                            updateProject((prev) => ({
                              ...prev,
                              scenes: prev.scenes.map((sc) => {
                                if (sc.sceneNumber !== selectedScene.sceneNumber) return sc;
                                const exists = sc.videoVersions.some(
                                  (v) => v.assetId === builtin.assetId
                                );
                                if (exists) return sc;
                                return {
                                  ...sc,
                                  videoVersions: [
                                    { ...builtin, orderIndex: sc.videoVersions.length },
                                    ...sc.videoVersions.map((x, idx) => ({
                                      ...x,
                                      orderIndex: idx + 1,
                                    })),
                                  ],
                                };
                              }),
                            }));
                            notify(
                              'success',
                              `Đã nạp lại video dựng sẵn cho Phân cảnh ${String(selectedScene.sceneNumber).padStart(2, '0')}.`
                            );
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-[#00F5FF] hover:border-[#00F5FF]/50"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Nạp clip dựng sẵn 24fps</span>
                        </button>
                      </div>
                      {selectedScene.videoVersions.length === 0 ? (
                        <p className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-3 text-xs text-amber-200">
                          Phân cảnh {String(selectedScene.sceneNumber).padStart(2, '0')} hiện chưa có
                          video. Bạn có thể bấm "Nạp clip dựng sẵn 24fps" hoặc tải lên clip từ Google Veo / Kling AI tại đây.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          {selectedScene.videoVersions.map((ver) => {
                            const vidUrl =
                              assetUrls[ver.assetId] ?? resolveBuiltinAssetUrl(ver.assetId) ?? undefined;
                            return (
                              <div
                                key={ver.id}
                                className="space-y-2 rounded-xl border border-white/10 bg-[#050814]/85 p-3 text-xs"
                              >
                                <div className="aspect-video overflow-hidden rounded-lg bg-black">
                                  {vidUrl ? (
                                    <video
                                      controls
                                      playsInline
                                      src={vidUrl}
                                      className="h-full w-full object-contain"
                                    />
                                  ) : (
                                    <div className="flex h-full items-center justify-center text-slate-500">
                                      Đang nạp video...
                                    </div>
                                  )}
                                </div>
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <strong className="block truncate text-[#EAF6FF]">
                                      {ver.fileName}
                                    </strong>
                                    <span className="text-[11px] text-slate-400">
                                      {ver.sourceTool} · {ver.durationSec.toFixed(1)}s ·{' '}
                                      {ver.width ?? 1280}×{ver.height ?? 720}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    {vidUrl && (
                                      <a
                                        href={vidUrl}
                                        download={ver.fileName}
                                        className="rounded-lg p-1.5 text-slate-400 hover:bg-[#00F5FF]/15 hover:text-[#00F5FF]"
                                        title="Tải xuống MP4"
                                      >
                                        <Download className="h-3.5 w-3.5" />
                                      </a>
                                    )}
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        if (!ver.assetId.startsWith('builtin:')) {
                                          await deleteFilmAsset(ver.assetId).catch(() => {});
                                          if (assetUrls[ver.assetId]?.startsWith('blob:')) {
                                            URL.revokeObjectURL(assetUrls[ver.assetId]);
                                          }
                                        }
                                        updateProject((prev) => ({
                                          ...prev,
                                          scenes: prev.scenes.map((sc) =>
                                            sc.sceneNumber !== selectedScene.sceneNumber
                                              ? sc
                                              : {
                                                  ...sc,
                                                  videoVersions: sc.videoVersions
                                                    .filter((x) => x.id !== ver.id)
                                                    .map((x, idx) => ({ ...x, orderIndex: idx })),
                                                }
                                          ),
                                        }));
                                        await refreshAssetList();
                                        notify('info', `Đã gỡ clip "${ver.fileName}" khỏi phân cảnh.`);
                                      }}
                                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                                      title="Gỡ phiên bản này"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* 6. HẬU KỲ PHIM (TIMELINE 5 PHÚT) */}
              {activeTab === 'post' && (
                <FilmTimelineAssembler
                  project={project}
                  capabilities={capabilities}
                  assetUrls={assetUrls}
                  onRegisterAssetUrl={registerAssetUrl}
                  onUpdateProject={updateProject}
                  onNotify={notify}
                />
              )}

              {/* 7. QUẢN LÝ TÀI NGUYÊN */}
              {activeTab === 'assets' && (
                <div className="space-y-5">
                  {/* Backup & Restore Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0b1022]/85 p-4">
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#EAF6FF]">
                        Quản lý tài nguyên &amp; Sao lưu dự án
                      </h2>
                      <p className="text-xs text-slate-400">
                        Toàn bộ hình ảnh, video, âm thanh được lưu cục bộ trong IndexedDB; kịch bản và prompt có thể xuất/nhập dạng JSON.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleExportProjectJson}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#00F5FF] px-3.5 py-2 text-xs font-bold text-[#050510]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Xuất dự án (.json)</span>
                      </button>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold hover:border-[#00F5FF]/50">
                        <Upload className="h-3.5 w-3.5" />
                        <span>Khôi phục (.json)</span>
                        <input
                          type="file"
                          accept="application/json,.json"
                          className="hidden"
                          onChange={(e) => {
                            void handleImportProjectJson(e.target.files);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => void handleResetToPdf()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Khôi phục chuẩn PDF</span>
                      </button>
                    </div>
                  </div>

                  {/* Media Filter & Library */}
                  <section className="space-y-3 rounded-2xl border border-white/10 bg-[#0b1022]/85 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-base font-bold text-[#EAF6FF]">
                        Thư viện Media đã lưu ({assets.length} tệp)
                      </h3>
                      <div className="flex items-center gap-1 rounded-xl bg-[#050814] p-1 text-xs">
                        {(
                          [
                            ['all', 'Tất cả'],
                            ['video', 'Video'],
                            ['image', 'Hình ảnh'],
                            ['audio', 'Âm thanh'],
                          ] as const
                        ).map(([k, lbl]) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setAssetKindFilter(k)}
                            className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                              assetKindFilter === k
                                ? 'bg-[#00F5FF] text-[#050510]'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>

                    {assets.filter((a) => assetKindFilter === 'all' || a.kind === assetKindFilter)
                      .length === 0 ? (
                      <div className="rounded-xl border border-white/10 bg-[#050814]/70 p-6 text-center text-xs text-slate-400">
                        Chưa có tệp người dùng nào trong mục này. Bạn có thể tải ảnh ở Nhân vật/Storyboard, tải video ở Sản xuất video AI, hoặc tạo TTS/WAV ở Hậu kỳ phim.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                        {assets
                          .filter((a) => assetKindFilter === 'all' || a.kind === assetKindFilter)
                          .map((a) => {
                            const u = assetUrls[a.id];
                            return (
                              <div
                                key={a.id}
                                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#050814]/80 p-3 text-xs"
                              >
                                <div className="min-w-0 flex-1">
                                  <strong className="block truncate text-[#EAF6FF]">{a.name}</strong>
                                  <span className="text-[11px] text-slate-400">
                                    {a.kind.toUpperCase()} · {(a.size / 1024).toFixed(0)} KB ·{' '}
                                    {a.linkedTarget || a.sourceLabel}
                                  </span>
                                </div>
                                <div className="flex shrink-0 items-center gap-1.5">
                                  {u && (
                                    <a
                                      href={u}
                                      download={a.name}
                                      className="rounded-lg border border-white/15 p-1.5 text-[#00F5FF] hover:bg-white/5"
                                      title="Tải xuống"
                                    >
                                      <Download className="h-3.5 w-3.5" />
                                    </a>
                                  )}
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await deleteFilmAsset(a.id).catch(() => {});
                                      if (u) URL.revokeObjectURL(u);
                                      await refreshAssetList();
                                      notify('info', `Đã xóa tài nguyên "${a.name}".`);
                                    }}
                                    className="rounded-lg border border-white/15 p-1.5 text-rose-300 hover:bg-rose-500/20"
                                    title="Xóa tệp"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </section>

                  {/* Master Prompt Library */}
                  <section className="space-y-3 rounded-2xl border border-white/10 bg-[#0b1022]/85 p-5">
                    <h3 className="font-display text-base font-bold text-[#EAF6FF]">
                      Thư viện Prompt chuẩn UE5 (PDF trang 17)
                    </h3>
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                      <div className="space-y-2 rounded-xl border border-white/10 bg-[#050814]/80 p-3.5">
                        <div className="flex items-center justify-between text-xs">
                          <strong className="text-[#00F5FF]">Master Style Prompt</strong>
                          <button
                            type="button"
                            onClick={() =>
                              void handleCopyText('master-prompt', project.masterStylePrompt)
                            }
                            className="inline-flex items-center gap-1 text-[#e9c78c] hover:underline"
                          >
                            <Copy className="h-3 w-3" />
                            <span>Sao chép</span>
                          </button>
                        </div>
                        <textarea
                          rows={4}
                          value={project.masterStylePrompt}
                          onChange={(e) =>
                            updateProject((prev) => ({
                              ...prev,
                              masterStylePrompt: e.target.value,
                            }))
                          }
                          className="w-full rounded-lg border border-white/10 bg-[#0b1022] p-2.5 font-mono text-[11px] text-slate-300"
                        />
                      </div>

                      <div className="space-y-2 rounded-xl border border-white/10 bg-[#050814]/80 p-3.5">
                        <div className="flex items-center justify-between text-xs">
                          <strong className="text-rose-300">Negative Prompt</strong>
                          <button
                            type="button"
                            onClick={() =>
                              void handleCopyText('negative-prompt', project.negativePrompt)
                            }
                            className="inline-flex items-center gap-1 text-[#e9c78c] hover:underline"
                          >
                            <Copy className="h-3 w-3" />
                            <span>Sao chép</span>
                          </button>
                        </div>
                        <textarea
                          rows={4}
                          value={project.negativePrompt}
                          onChange={(e) =>
                            updateProject((prev) => ({
                              ...prev,
                              negativePrompt: e.target.value,
                            }))
                          }
                          className="w-full rounded-lg border border-white/10 bg-[#0b1022] p-2.5 font-mono text-[11px] text-slate-300"
                        />
                      </div>
                    </div>
                  </section>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};
