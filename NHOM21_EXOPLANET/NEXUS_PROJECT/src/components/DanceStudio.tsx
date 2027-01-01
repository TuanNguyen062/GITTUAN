import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  WifiOff,
  AlertTriangle,
  CheckCircle2,
  X,
  ListMusic,
  Sliders,
  Tv2,
  Clapperboard,
} from 'lucide-react';
import {
  DanceVideoMeta,
  RepeatMode,
  StageMode,
  StudioSettings,
  SystemBanner,
  TrackItem,
  VisualizerStyle,
} from '../types/nexus';
import {
  DEFAULT_NEON_TRACK,
  createNeonCoverDataUrl,
  isSupportedAudioFile,
  isSupportedVideoFile,
  probeAudioFile,
  probeVideoFile,
} from '../services/audioMetadata';
import {
  buildYouTubeWatchUrl,
  extractYouTubeId,
  fetchYouTubeTrackMeta,
} from '../services/youtubeApi';
import {
  checkStorageHeadroom,
  DEFAULT_VIDEO_KEY,
  deleteDanceVideo,
  deleteLocalTrackFromDb,
  loadAllTracks,
  loadDanceVideo,
  saveDanceVideo,
  saveLocalAudioTrack,
  saveTracksMeta,
} from '../services/indexedDb';
import { useAudioEngine } from '../hooks/useAudioEngine';
import { PlaylistSidebar } from './PlaylistSidebar';
import { StageViewport } from './StageViewport';
import { StudioControlPanel } from './StudioControlPanel';
import { PlayerBar } from './PlayerBar';

interface DanceStudioProps {
  settings: StudioSettings;
  onUpdateSettings: (patch: Partial<StudioSettings>) => void;
  ambientEnabled: boolean;
  onToggleAmbient: () => void;
  onStudioPlaybackStart: () => void;
  onGoHome: () => void;
  onOpenCompany: () => void;
  onOpenFilmStudio: () => void;
}

type MobileTab = 'stage' | 'library' | 'controls';

export const DanceStudio: React.FC<DanceStudioProps> = ({
  settings,
  onUpdateSettings,
  ambientEnabled,
  onToggleAmbient,
  onStudioPlaybackStart,
  onGoHome,
  onOpenCompany,
  onOpenFilmStudio,
}) => {
  const [tracks, setTracks] = useState<TrackItem[]>([DEFAULT_NEON_TRACK]);
  const [isImportingAudio, setIsImportingAudio] = useState(false);
  const [isAddingYoutube, setIsAddingYoutube] = useState(false);
  const [videoMeta, setVideoMeta] = useState<DanceVideoMeta | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [banner, setBanner] = useState<SystemBanner | null>(null);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileTab>('stage');

  const studioRootRef = useRef<HTMLDivElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const sessionAudioBlobsRef = useRef<Map<string, Blob>>(new Map());
  const videoObjectUrlRef = useRef<string | null>(null);

  const showBanner = useCallback(
    (type: SystemBanner['type'], title: string, message: string) => {
      setBanner({ id: `${Date.now()}`, type, title, message });
    },
    []
  );

  // Network online/offline listeners
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      showBanner('success', 'Đã khôi phục Internet', 'Bạn có thể phát nhạc trực tuyến từ YouTube API.');
    };
    const handleOffline = () => {
      setIsOnline(false);
      showBanner(
        'warning',
        'Mất kết nối Internet',
        'Trình phát YouTube tạm ngừng khi ngoại tuyến. Các bài hát MP3/WAV/OGG và video đã lưu trong IndexedDB vẫn hoạt động bình thường.'
      );
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [showBanner]);

  // Fullscreen change listener
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Hydrate playlist and video from IndexedDB on mount
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const storedTracks = await loadAllTracks();
        if (!active) return;

        if (storedTracks.length === 0) {
          await saveTracksMeta([DEFAULT_NEON_TRACK]);
          setTracks([DEFAULT_NEON_TRACK]);
        } else {
          const hasDefault = storedTracks.some((t) => t.id === DEFAULT_NEON_TRACK.id);
          const merged = hasDefault ? storedTracks : [DEFAULT_NEON_TRACK, ...storedTracks];
          if (!hasDefault) await saveTracksMeta(merged);
          setTracks(merged);
        }
      } catch {
        setTracks([DEFAULT_NEON_TRACK]);
      }

      try {
        const storedVideo = await loadDanceVideo();
        if (!active || !storedVideo) return;
        const url = URL.createObjectURL(storedVideo.blob);
        videoObjectUrlRef.current = url;
        setVideoMeta(storedVideo.meta);
        setVideoUrl(url);
      } catch {
        // Bỏ qua nếu trình duyệt không truy cập được IndexedDB video
      }
    })();

    return () => {
      active = false;
      if (videoObjectUrlRef.current) {
        URL.revokeObjectURL(videoObjectUrlRef.current);
        videoObjectUrlRef.current = null;
      }
    };
  }, []);

  const handleSelectTrackId = useCallback(
    (trackId: string) => {
      onUpdateSettings({ activeTrackId: trackId });
    },
    [onUpdateSettings]
  );

  const handleTrackDurationDiscovered = useCallback((trackId: string, discoveredDuration: number) => {
    setTracks((prev) => {
      const next = prev.map((t) =>
        t.id === trackId ? { ...t, duration: discoveredDuration } : t
      );
      void saveTracksMeta(next).catch(() => {});
      return next;
    });
  }, []);

  const handleEngineError = useCallback(
    (title: string, message: string) => {
      showBanner('error', title, message);
    },
    [showBanner]
  );

  const engine = useAudioEngine({
    tracks,
    activeTrackId: settings.activeTrackId,
    volume: settings.volume,
    muted: settings.muted,
    shuffle: settings.shuffle,
    repeat: settings.repeat,
    eqBands: settings.eqBands,
    localSessionBlobs: sessionAudioBlobsRef.current,
    onSelectTrack: handleSelectTrackId,
    onTrackDurationDiscovered: handleTrackDurationDiscovered,
    onPlaybackStart: onStudioPlaybackStart,
    onError: handleEngineError,
  });

  // Upload multiple audio files (MP3, WAV, OGG)
  const handleUploadAudioFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      if (files.length === 0) return;

      setIsImportingAudio(true);
      const addedTracks: TrackItem[] = [];
      const errors: string[] = [];
      let quotaWarning = '';

      for (const file of files) {
        if (!isSupportedAudioFile(file)) {
          errors.push(`"${file.name}" không phải định dạng MP3, WAV hoặc OGG.`);
          continue;
        }

        try {
          const meta = await probeAudioFile(file);
          const id = `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
          const newTrack: TrackItem = {
            id,
            title: meta.title,
            artist: meta.artist,
            duration: meta.duration,
            source: 'local',
            fileName: file.name,
            mimeType: file.type || 'audio/mpeg',
            fileSize: file.size,
            coverDataUrl: meta.coverDataUrl,
            addedAt: Date.now(),
            order: tracks.length + addedTracks.length,
          };

          sessionAudioBlobsRef.current.set(id, file);

          const headroom = await checkStorageHeadroom(file.size);
          if (headroom.ok) {
            try {
              await saveLocalAudioTrack(newTrack, file);
            } catch {
              quotaWarning =
                'Bộ nhớ IndexedDB đã đầy, một số tệp chỉ phát tạm trong phiên làm việc hiện tại.';
            }
          } else {
            quotaWarning = headroom.message ?? 'Không đủ dung lượng lưu trữ lâu dài.';
          }

          addedTracks.push(newTrack);
        } catch (err) {
          errors.push(
            err instanceof Error ? err.message : `Không thể đọc tệp "${file.name}".`
          );
        }
      }

      if (addedTracks.length > 0) {
        setTracks((prev) => {
          const next = [...prev, ...addedTracks];
          void saveTracksMeta(next).catch(() => {});
          return next;
        });

        // If nothing is currently playing, select the first newly added track
        if (!engine.isPlaying) {
          onUpdateSettings({ activeTrackId: addedTracks[0].id });
        }
      }

      setIsImportingAudio(false);

      if (errors.length > 0) {
        showBanner('error', 'Một số tệp nhạc không hợp lệ', errors.join(' '));
      } else if (quotaWarning) {
        showBanner('warning', 'Cảnh báo dung lượng lưu trữ', quotaWarning);
      } else if (addedTracks.length > 0) {
        showBanner(
          'success',
          'Đã thêm bài hát vào thư viện',
          `Đã nạp thành công ${addedTracks.length} bài hát mới và lưu vào IndexedDB.`
        );
      }
    },
    [engine.isPlaying, onUpdateSettings, showBanner, tracks.length]
  );

  // Add & play a YouTube track by pasted URL or 11-char video ID
  const handleAddYoutubeUrl = useCallback(
    async (rawUrl: string): Promise<boolean> => {
      const videoId = extractYouTubeId(rawUrl);
      if (!videoId) {
        showBanner(
          'error',
          'Link YouTube không hợp lệ',
          'Vui lòng dán đường dẫn YouTube hợp lệ (watch?v=..., youtu.be/..., shorts/..., music.youtube.com).'
        );
        return false;
      }

      const existing = tracks.find(
        (t) => t.source === 'youtube' && t.youtubeId === videoId
      );
      if (existing) {
        onUpdateSettings({ activeTrackId: existing.id });
        void engine.playTrack(existing);
        showBanner(
          'info',
          'Bài hát đã có trong thư viện',
          `Đang phát lại "${existing.title}" từ YouTube.`
        );
        return true;
      }

      setIsAddingYoutube(true);
      try {
        const meta = await fetchYouTubeTrackMeta(videoId);
        const newTrack: TrackItem = {
          id: `yt-${videoId}`,
          title: meta.title,
          artist: meta.artist,
          duration: 0,
          source: 'youtube',
          youtubeId: videoId,
          youtubeUrl: buildYouTubeWatchUrl(videoId),
          coverDataUrl:
            meta.thumbnailUrl || createNeonCoverDataUrl(meta.title, meta.artist, 'neon'),
          addedAt: Date.now(),
          order: tracks.length,
        };

        setTracks((prev) => {
          if (prev.some((t) => t.source === 'youtube' && t.youtubeId === videoId)) {
            return prev;
          }
          const next = [...prev, newTrack];
          void saveTracksMeta(next).catch(() => {});
          return next;
        });

        onUpdateSettings({ activeTrackId: newTrack.id });
        if (navigator.onLine) {
          void engine.playTrack(newTrack);
          showBanner(
            'success',
            'Đã thêm bài hát YouTube',
            `Đang phát "${newTrack.title}" (${newTrack.artist}) và đã lưu vào danh sách.`
          );
        } else {
          showBanner(
            'warning',
            'Đã lưu link YouTube (ngoại tuyến)',
            `"${newTrack.title}" đã được thêm vào danh sách và sẽ phát khi có Internet.`
          );
        }
        return true;
      } catch {
        showBanner(
          'error',
          'Không thể thêm link YouTube',
          'Đã xảy ra sự cố khi đọc thông tin video. Vui lòng thử lại.'
        );
        return false;
      } finally {
        setIsAddingYoutube(false);
      }
    },
    [engine, onUpdateSettings, showBanner, tracks]
  );

  const handleDeleteTrack = useCallback(
    async (trackId: string) => {
      if (trackId === DEFAULT_NEON_TRACK.id) return;
      const deletingActive = engine.activeTrack?.id === trackId;
      if (deletingActive) {
        engine.stopAll();
      }
      sessionAudioBlobsRef.current.delete(trackId);
      setTracks((prev) => {
        const next = prev.filter((t) => t.id !== trackId);
        void saveTracksMeta(next).catch(() => {});
        if (deletingActive && next.length > 0) {
          onUpdateSettings({ activeTrackId: next[0].id });
        }
        return next;
      });
      await deleteLocalTrackFromDb(trackId).catch(() => {});
    },
    [engine, onUpdateSettings]
  );

  const handleMoveTrack = useCallback((trackId: string, direction: -1 | 1) => {
    setTracks((prev) => {
      const idx = prev.findIndex((t) => t.id === trackId);
      const targetIdx = idx + direction;
      if (idx === -1 || targetIdx < 0 || targetIdx >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, item);
      const reordered = copy.map((t, i) => ({ ...t, order: i }));
      void saveTracksMeta(reordered).catch(() => {});
      return reordered;
    });
  }, []);

  // Upload dance video (nexus_dance.mp4 or custom MP4/WebM)
  const handleUploadVideo = useCallback(
    async (file: File) => {
      if (!isSupportedVideoFile(file)) {
        showBanner(
          'error',
          'Định dạng video không hợp lệ',
          'Vui lòng chọn video MP4, WebM hoặc MOV tương thích với trình duyệt.'
        );
        return;
      }

      try {
        const probed = await probeVideoFile(file);
        const meta: DanceVideoMeta = {
          id: DEFAULT_VIDEO_KEY,
          name: file.name,
          mimeType: file.type || 'video/mp4',
          size: file.size,
          duration: probed.duration,
          updatedAt: Date.now(),
        };

        if (videoObjectUrlRef.current) {
          URL.revokeObjectURL(videoObjectUrlRef.current);
        }
        const nextUrl = URL.createObjectURL(file);
        videoObjectUrlRef.current = nextUrl;
        setVideoMeta(meta);
        setVideoUrl(nextUrl);

        const headroom = await checkStorageHeadroom(file.size);
        if (headroom.ok) {
          try {
            await saveDanceVideo(meta, file);
            showBanner(
              'success',
              'Đã nạp video vũ đạo',
              `Video "${file.name}" đã sẵn sàng đồng bộ cùng sân khấu và được lưu vào IndexedDB.`
            );
          } catch {
            showBanner(
              'warning',
              'Video chỉ phát trong phiên hiện tại',
              'Dung lượng IndexedDB không đủ để lưu video cỡ lớn. Video vẫn đồng bộ bình thường cho tới khi tải lại trang.'
            );
          }
        } else {
          showBanner('warning', 'Dung lượng trình duyệt hạn chế', headroom.message ?? '');
        }
      } catch (err) {
        showBanner(
          'error',
          'Không thể đọc tệp video',
          err instanceof Error ? err.message : 'Tệp video bị lỗi hoặc trình duyệt không hỗ trợ.'
        );
      }
    },
    [showBanner]
  );

  const handleDeleteVideo = useCallback(async () => {
    if (videoObjectUrlRef.current) {
      URL.revokeObjectURL(videoObjectUrlRef.current);
      videoObjectUrlRef.current = null;
    }
    setVideoUrl(null);
    setVideoMeta(null);
    await deleteDanceVideo().catch(() => {});
    showBanner('info', 'Đã gỡ video vũ đạo', 'Bạn có thể tải lên video MP4 mới bất kỳ lúc nào.');
  }, [showBanner]);

  const handleToggleFullscreen = useCallback((target: 'studio' | 'stage') => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
      return;
    }
    const el = target === 'stage' ? stageContainerRef.current : studioRootRef.current;
    if (el && el.requestFullscreen) {
      void el.requestFullscreen().catch(() => {});
    }
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        void engine.togglePlayPause();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        engine.seekTo(engine.currentTime + 5);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        engine.seekTo(Math.max(0, engine.currentTime - 5));
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        onUpdateSettings({ volume: Math.min(100, settings.volume + 5), muted: false });
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        onUpdateSettings({ volume: Math.max(0, settings.volume - 5) });
      } else if (e.key.toLowerCase() === 'm') {
        onUpdateSettings({ muted: !settings.muted });
      } else if (e.key.toLowerCase() === 'n') {
        engine.nextTrack();
      } else if (e.key.toLowerCase() === 'p') {
        engine.prevTrack();
      } else if (e.key.toLowerCase() === 'f') {
        handleToggleFullscreen('stage');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [engine, handleToggleFullscreen, onUpdateSettings, settings.muted, settings.volume]);

  const cycleRepeat = () => {
    const order: RepeatMode[] = ['off', 'all', 'one'];
    const idx = order.indexOf(settings.repeat);
    onUpdateSettings({ repeat: order[(idx + 1) % order.length] });
  };

  const handleChangeEqBand = (index: number, db: number) => {
    const next = [...settings.eqBands] as [number, number, number, number, number];
    next[index] = db;
    onUpdateSettings({ eqBands: next });
  };

  return (
    <div
      ref={studioRootRef}
      className="flex min-h-screen flex-col overflow-x-hidden bg-[#050510] text-[#EAF6FF]"
    >
      {/* Top Studio Header */}
      <header className="relative z-20 border-b border-white/10 bg-[#070a18]/90 px-3 py-2.5 backdrop-blur-xl sm:px-5">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#A855F7] via-[#2563EB] to-[#00F5FF] font-display text-base font-extrabold text-[#050510] shadow-[0_0_20px_rgba(0,245,255,0.35)]">
              N
            </div>
            <div>
              <h1 className="font-display text-sm font-extrabold tracking-wide text-[#EAF6FF] sm:text-base whitespace-nowrap">
                NEXUS DANCE STUDIO
              </h1>
              <p className="text-[11px] text-slate-400">
                {isOnline ? 'Trực tuyến' : 'Ngoại tuyến'} ·{' '}
                {engine.activeTrack?.source === 'youtube' ? 'YouTube API' : 'Nhạc cục bộ'} ·{' '}
                Sân khấu {settings.stageMode}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                engine.stopAll();
                onGoHome();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#EAF6FF] transition hover:border-[#00F5FF]/50 hover:bg-white/10 whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Trang chủ</span>
            </button>

            <button
              type="button"
              onClick={() => {
                engine.stopAll();
                onOpenCompany();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#EAF6FF] transition hover:border-[#A855F7]/50 hover:bg-white/10 whitespace-nowrap"
            >
              <Building2 className="h-3.5 w-3.5 text-[#A855F7]" />
              <span className="hidden sm:inline">Trụ sở Nexus 3D</span>
              <span className="sm:hidden">Trụ sở 3D</span>
            </button>

            <button
              type="button"
              onClick={() => {
                engine.stopAll();
                onOpenFilmStudio();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#00F5FF]/35 bg-[#00F5FF]/10 px-3 py-2 text-xs font-semibold text-[#00F5FF] transition hover:bg-[#00F5FF]/20 whitespace-nowrap"
            >
              <Clapperboard className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Film Studio</span>
              <span className="sm:hidden">Phim</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!ambientEnabled && engine.isPlaying) {
                  engine.pause();
                }
                onToggleAmbient();
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
                ambientEnabled
                  ? 'border-[#00F5FF]/50 bg-[#00F5FF]/15 text-[#00F5FF]'
                  : 'border-white/15 bg-white/5 text-slate-300 hover:text-[#EAF6FF]'
              }`}
            >
              {ambientEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span className="hidden md:inline">
                {ambientEnabled ? 'Nhạc nền: Bật' : 'Nhạc nền: Tắt'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleToggleFullscreen('studio')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#A855F7]/50 bg-[#A855F7]/15 px-3 py-2 text-xs font-semibold text-[#EAF6FF] transition hover:bg-[#A855F7]/30 whitespace-nowrap"
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">
                {isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Alert / Status Banner */}
      {(!isOnline || banner) && (
        <div className="relative z-20 mx-auto w-full max-w-[1600px] px-3 pt-2.5 sm:px-5">
          {banner ? (
            <div
              className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs ${
                banner.type === 'error'
                  ? 'border-rose-400/40 bg-rose-500/15 text-rose-100'
                  : banner.type === 'warning'
                    ? 'border-amber-400/40 bg-amber-500/15 text-amber-100'
                    : banner.type === 'success'
                      ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-100'
                      : 'border-[#00F5FF]/40 bg-[#00F5FF]/15 text-[#EAF6FF]'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {banner.type === 'success' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                )}
                <div>
                  <strong className="font-semibold">{banner.title}:</strong>{' '}
                  <span className="opacity-90">{banner.message}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBanner(null)}
                aria-label="Đóng thông báo"
                className="shrink-0 rounded-md p-1 opacity-75 hover:bg-white/10 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-2 text-xs text-amber-100">
              <WifiOff className="h-4 w-4 shrink-0 text-amber-300" />
              <span>
                Đang ngoại tuyến: Không thể phát YouTube trực tuyến, nhưng nhạc MP3/WAV/OGG và video vũ đạo
                lưu trong IndexedDB vẫn phát bình thường.
              </span>
            </div>
          )}
        </div>
      )}

      {/* Mobile & Tablet Segmented Switcher */}
      <div className="mx-auto w-full max-w-[1600px] px-3 pt-3 lg:hidden">
        <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-[#0b1022] p-1">
          <button
            type="button"
            onClick={() => setMobileTab('stage')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              mobileTab === 'stage'
                ? 'bg-gradient-to-r from-[#A855F7] to-[#2563EB] text-white'
                : 'text-slate-400 hover:text-[#EAF6FF]'
            }`}
          >
            <Tv2 className="h-3.5 w-3.5" />
            <span>Sân khấu</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('library')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              mobileTab === 'library'
                ? 'bg-gradient-to-r from-[#A855F7] to-[#2563EB] text-white'
                : 'text-slate-400 hover:text-[#EAF6FF]'
            }`}
          >
            <ListMusic className="h-3.5 w-3.5" />
            <span>Thư viện ({tracks.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('controls')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              mobileTab === 'controls'
                ? 'bg-gradient-to-r from-[#A855F7] to-[#2563EB] text-white'
                : 'text-slate-400 hover:text-[#EAF6FF]'
            }`}
          >
            <Sliders className="h-3.5 w-3.5" />
            <span>Hiệu ứng &amp; EQ</span>
          </button>
        </div>
      </div>

      {/* Main 3-Column Studio Workspace */}
      <main className="mx-auto grid w-full max-w-[1600px] flex-1 grid-cols-1 gap-4 p-3 sm:p-5 lg:grid-cols-[310px_minmax(0,1fr)_325px]">
        {/* Left Column: Playlist & Library */}
        <div
          className={`${
            mobileTab === 'library' ? 'block' : 'hidden'
          } min-h-[420px] lg:block lg:h-[calc(100vh-190px)]`}
        >
          <PlaylistSidebar
            tracks={tracks}
            activeTrackId={engine.activeTrack?.id ?? null}
            isPlaying={engine.isPlaying}
            isImporting={isImportingAudio}
            isAddingYoutube={isAddingYoutube}
            onSelectAndPlay={(track) => {
              onUpdateSettings({ activeTrackId: track.id });
              void engine.playTrack(track);
            }}
            onUploadFiles={handleUploadAudioFiles}
            onAddYoutubeUrl={handleAddYoutubeUrl}
            onDeleteTrack={handleDeleteTrack}
            onMoveTrack={handleMoveTrack}
          />
        </div>

        {/* Center Column: Cyber LED Stage */}
        <div
          className={`${
            mobileTab === 'stage' ? 'block' : 'hidden'
          } min-h-[420px] lg:block lg:h-[calc(100vh-190px)]`}
        >
          <StageViewport
            stageContainerRef={stageContainerRef}
            youtubeContainerRef={engine.youtubeContainerRef}
            analyserRef={engine.analyserRef}
            getMetrics={engine.getMetrics}
            activeTrack={engine.activeTrack}
            isPlaying={engine.isPlaying}
            currentTime={engine.currentTime}
            duration={engine.duration}
            stageMode={settings.stageMode}
            lightIntensity={settings.lightIntensity}
            visualizerStyle={settings.visualizerStyle}
            visualizerEnabled={settings.visualizerEnabled}
            videoUrl={videoUrl}
            videoMeta={videoMeta}
            videoLoop={settings.videoLoop}
            syncOffsetMs={settings.syncOffsetMs}
            onToggleVideoLoop={() => onUpdateSettings({ videoLoop: !settings.videoLoop })}
            onUploadVideo={handleUploadVideo}
            onFullscreenStage={() => handleToggleFullscreen('stage')}
          />
        </div>

        {/* Right Column: Visualizer, EQ, Stage Modes & Video Sync */}
        <div
          className={`${
            mobileTab === 'controls' ? 'block' : 'hidden'
          } min-h-[420px] lg:block lg:h-[calc(100vh-190px)]`}
        >
          <StudioControlPanel
            activeTrack={engine.activeTrack}
            isPlaying={engine.isPlaying}
            analyserRef={engine.analyserRef}
            getMetrics={engine.getMetrics}
            visualizerStyle={settings.visualizerStyle}
            visualizerEnabled={settings.visualizerEnabled}
            eqBands={settings.eqBands}
            stageMode={settings.stageMode}
            lightIntensity={settings.lightIntensity}
            syncOffsetMs={settings.syncOffsetMs}
            videoMeta={videoMeta}
            onChangeVisualizerStyle={(style: VisualizerStyle) =>
              onUpdateSettings({ visualizerStyle: style })
            }
            onToggleVisualizer={() =>
              onUpdateSettings({ visualizerEnabled: !settings.visualizerEnabled })
            }
            onChangeEqBand={handleChangeEqBand}
            onApplyEqPreset={(bands) => onUpdateSettings({ eqBands: bands })}
            onChangeStageMode={(mode: StageMode) => onUpdateSettings({ stageMode: mode })}
            onChangeLightIntensity={(val) => onUpdateSettings({ lightIntensity: val })}
            onChangeSyncOffset={(ms) => onUpdateSettings({ syncOffsetMs: ms })}
            onUploadVideo={handleUploadVideo}
            onDeleteVideo={handleDeleteVideo}
          />
        </div>
      </main>

      {/* Bottom Fixed Music Player Bar */}
      <PlayerBar
        activeTrack={engine.activeTrack}
        isPlaying={engine.isPlaying}
        isLoading={engine.isLoading}
        currentTime={engine.currentTime}
        duration={engine.duration}
        volume={settings.volume}
        muted={settings.muted}
        shuffle={settings.shuffle}
        repeat={settings.repeat}
        onTogglePlayPause={() => void engine.togglePlayPause()}
        onPrev={engine.prevTrack}
        onNext={engine.nextTrack}
        onSeek={engine.seekTo}
        onChangeVolume={(vol) => onUpdateSettings({ volume: vol, muted: vol === 0 ? true : false })}
        onToggleMute={() => onUpdateSettings({ muted: !settings.muted })}
        onToggleShuffle={() => onUpdateSettings({ shuffle: !settings.shuffle })}
        onCycleRepeat={cycleRepeat}
      />
    </div>
  );
};
