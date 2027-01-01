import React, { useEffect, useRef, useState } from 'react';
import {
  Upload,
  Repeat,
  RotateCcw,
  Maximize2,
  Video,
  Youtube,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import {
  AudioReactiveMetrics,
  DanceVideoMeta,
  StageMode,
  TrackItem,
  VisualizerStyle,
} from '../types/nexus';
import { StageCanvasBackdrop } from './StageCanvasBackdrop';
import { VisualizerCanvas } from './VisualizerCanvas';
import { formatTime } from '../services/audioMetadata';

interface StageViewportProps {
  stageContainerRef: React.RefObject<HTMLDivElement | null>;
  youtubeContainerRef: React.RefObject<HTMLDivElement | null>;
  analyserRef: React.RefObject<AnalyserNode | null>;
  getMetrics: () => AudioReactiveMetrics;
  activeTrack: TrackItem | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  stageMode: StageMode;
  lightIntensity: number;
  visualizerStyle: VisualizerStyle;
  visualizerEnabled: boolean;
  videoUrl: string | null;
  videoMeta: DanceVideoMeta | null;
  videoLoop: boolean;
  syncOffsetMs: number;
  onToggleVideoLoop: () => void;
  onUploadVideo: (file: File) => void;
  onFullscreenStage: () => void;
}

const STAGE_FRAME_STYLES: Record<StageMode, string> = {
  neon: 'border-[#A855F7]/60 shadow-[0_0_45px_rgba(168,85,247,0.28),inset_0_0_30px_rgba(0,245,255,0.12)]',
  concert: 'border-[#2563EB]/70 shadow-[0_0_50px_rgba(37,99,235,0.34),inset_0_0_35px_rgba(255,45,170,0.14)]',
  hologram: 'border-[#00F5FF]/70 shadow-[0_0_45px_rgba(0,245,255,0.3),inset_0_0_35px_rgba(0,245,255,0.16)]',
  galaxy: 'border-[#A855F7]/50 shadow-[0_0_45px_rgba(37,99,235,0.28)]',
  dark: 'border-white/15 shadow-none',
  music_only: 'border-[#FF2DAA]/55 shadow-[0_0_45px_rgba(255,45,170,0.24)]',
};

const STAGE_MODE_NAMES: Record<StageMode, string> = {
  neon: 'Neon Stage · Tím & Cyan',
  concert: 'Cyber Concert · Sân khấu Future',
  hologram: 'Hologram Stage · Trình chiếu Hologram',
  galaxy: 'Galaxy Stage · Không gian vũ trụ',
  dark: 'Dark Performance · Tập trung vũ đạo',
  music_only: 'Music Only · Chỉ phát nhạc & Visualizer',
};

export const StageViewport: React.FC<StageViewportProps> = ({
  stageContainerRef,
  youtubeContainerRef,
  analyserRef,
  getMetrics,
  activeTrack,
  isPlaying,
  currentTime,
  duration,
  stageMode,
  lightIntensity,
  visualizerStyle,
  visualizerEnabled,
  videoUrl,
  videoMeta,
  videoLoop,
  syncOffsetMs,
  onToggleVideoLoop,
  onUploadVideo,
  onFullscreenStage,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoUploadInputRef = useRef<HTMLInputElement | null>(null);
  const [stageViewPreference, setStageViewPreference] = useState<'choreo' | 'youtube'>('choreo');
  const [driftMs, setDriftMs] = useState(0);
  const [videoDuration, setVideoDuration] = useState(0);

  const isYouTube = activeTrack?.source === 'youtube';
  const showYouTubeStage = isYouTube && (stageViewPreference === 'youtube' || !videoUrl);

  // Synchronize HTML5 Dance Video with Audio Engine
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoUrl || stageMode === 'music_only') return;

    // Mute video whenever music source is active to prevent overlapping audio
    video.muted = true;
    video.loop = videoLoop;

    if (isPlaying) {
      if (video.paused) {
        void video.play().catch(() => {});
      }
    } else if (!video.paused) {
      video.pause();
    }
  }, [isPlaying, stageMode, videoLoop, videoUrl]);

  // Continuous drift correction for local audio <-> video sync
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoUrl || stageMode === 'music_only') {
      setDriftMs(0);
      return;
    }

    if (activeTrack?.source === 'local') {
      const targetRaw = Math.max(0, currentTime + syncOffsetMs / 1000);
      const vDur = video.duration || videoDuration;
      let expected = targetRaw;

      if (vDur > 0) {
        if (targetRaw >= vDur) {
          if (videoLoop) {
            expected = targetRaw % vDur;
          } else {
            expected = vDur;
            if (!video.paused) video.pause();
          }
        }
      }

      const diffSec = video.currentTime - expected;
      setDriftMs(Math.round(diffSec * 1000));

      const threshold = currentTime < 0.2 ? 0.08 : 0.28;
      if (Math.abs(diffSec) > threshold && Number.isFinite(expected)) {
        try {
          video.currentTime = expected;
        } catch {
          // ignore seek before ready
        }
      }
    } else {
      // YouTube sync is driven by official YT state (play/pause/seek delta)
      setDriftMs(0);
    }
  }, [
    activeTrack?.source,
    currentTime,
    syncOffsetMs,
    videoDuration,
    videoLoop,
    videoUrl,
    stageMode,
  ]);

  const handleReplayVideo = () => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = 0;
    if (isPlaying) {
      void video.play().catch(() => {});
    }
  };

  const handleVideoDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) onUploadVideo(file);
  };

  const syncStatusLabel = (() => {
    if (stageMode === 'music_only') return 'Chế độ chỉ phát nhạc';
    if (!videoUrl && isYouTube) return 'Trình phát YouTube IFrame chính thức';
    if (!videoUrl) return 'Đang chờ video vũ đạo';
    if (activeTrack?.source === 'local') {
      return Math.abs(driftMs) <= 280
        ? `Đồng bộ thời gian thực (${driftMs >= 0 ? '+' : ''}${driftMs} ms)`
        : `Đang hiệu chỉnh đồng bộ (${driftMs} ms)`;
    }
    return 'Đồng bộ trạng thái qua YouTube Player API';
  })();

  return (
    <section
      ref={stageContainerRef}
      className={`relative flex h-full min-h-[340px] flex-col justify-between overflow-hidden rounded-2xl border bg-[#050510] p-4 transition-all duration-300 ${STAGE_FRAME_STYLES[stageMode]}`}
    >
      {/* Dynamic Lighting & Particle Canvas */}
      <StageCanvasBackdrop
        mode={stageMode}
        intensity={lightIntensity}
        isPlaying={isPlaying}
        getMetrics={getMetrics}
      />

      {/* Hologram Scanline Overlay */}
      {stageMode === 'hologram' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden opacity-25"
        >
          <div className="animate-nexus-scan h-24 w-full bg-gradient-to-b from-transparent via-[#00F5FF]/35 to-transparent" />
        </div>
      )}

      {/* Stage Top Header Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#00F5FF]" />
          <span className="text-xs font-semibold text-[#EAF6FF]">
            {STAGE_MODE_NAMES[stageMode]}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {isYouTube && videoUrl && stageMode !== 'music_only' && (
            <div className="flex items-center rounded-lg border border-white/15 bg-[#050510]/80 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setStageViewPreference('choreo')}
                className={`rounded-md px-2.5 py-1 font-semibold transition ${
                  stageViewPreference === 'choreo'
                    ? 'bg-[#A855F7] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Video vũ đạo
              </button>
              <button
                type="button"
                onClick={() => setStageViewPreference('youtube')}
                className={`rounded-md px-2.5 py-1 font-semibold transition ${
                  stageViewPreference === 'youtube'
                    ? 'bg-[#FF2DAA] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                YouTube MV
              </button>
            </div>
          )}

          {videoUrl && stageMode !== 'music_only' && (
            <>
              <button
                type="button"
                onClick={handleReplayVideo}
                title="Phát lại video từ đầu"
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#050510]/75 px-2.5 py-1.5 text-[11px] font-medium text-[#EAF6FF] transition hover:border-[#00F5FF]/50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Phát lại</span>
              </button>

              <button
                type="button"
                onClick={onToggleVideoLoop}
                title="Bật/tắt lặp video vũ đạo"
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${
                  videoLoop
                    ? 'border-[#00F5FF]/60 bg-[#00F5FF]/15 text-[#00F5FF]'
                    : 'border-white/15 bg-[#050510]/75 text-slate-300 hover:text-[#EAF6FF]'
                }`}
              >
                <Repeat className="h-3.5 w-3.5" />
                <span>{videoLoop ? 'Lặp video: Bật' : 'Lặp video: Tắt'}</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onFullscreenStage}
            title="Toàn màn hình sân khấu (F)"
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#050510]/75 px-2.5 py-1.5 text-[11px] font-medium text-[#EAF6FF] transition hover:border-[#00F5FF]/50"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Toàn màn hình</span>
          </button>
        </div>
      </div>

      {/* Main Stage Viewport */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleVideoDrop}
        className="relative z-10 my-3 flex flex-1 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#04040d]/85"
      >
        {/* Official YouTube Player container (always mounted when YouTube track exists so audio/API never breaks) */}
        <div
          className={`absolute inset-0 transition-opacity duration-300 ${
            showYouTubeStage && stageMode !== 'music_only'
              ? 'z-20 opacity-100 pointer-events-auto'
              : 'z-0 opacity-0 pointer-events-none'
          }`}
        >
          <div ref={youtubeContainerRef} className="h-full w-full" />
        </div>

        {/* Music Only Mode */}
        {stageMode === 'music_only' ? (
          <div className="relative z-20 flex h-full w-full flex-col items-center justify-center gap-4 p-6">
            <div className="h-48 w-full max-w-xl sm:h-64">
              <VisualizerCanvas
                style={visualizerStyle}
                enabled={visualizerEnabled}
                isPlaying={isPlaying}
                analyserRef={analyserRef}
                getMetrics={getMetrics}
                isSimulated={activeTrack?.source !== 'local'}
              />
            </div>
            <div className="text-center">
              <p className="font-display text-2xl font-bold text-[#EAF6FF]">
                {activeTrack?.title ?? 'Chưa chọn bài hát'}
              </p>
              <p className="mt-1 text-sm text-[#00F5FF]">
                {activeTrack?.artist ?? 'Nexus Dance Studio'}
              </p>
            </div>
          </div>
        ) : videoUrl && !showYouTubeStage ? (
          /* Uploaded Choreography Video (nexus_dance.mp4) */
          <video
            ref={videoRef}
            src={videoUrl}
            playsInline
            muted
            loop={videoLoop}
            onLoadedMetadata={() => {
              setVideoDuration(videoRef.current?.duration ?? 0);
            }}
            className="relative z-10 h-full max-h-[54vh] w-full object-contain"
          />
        ) : !showYouTubeStage ? (
          /* Empty Video State */
          <div className="relative z-20 flex flex-col items-center justify-center px-6 py-10 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#A855F7]/45 bg-[#A855F7]/15 text-[#00F5FF] shadow-[0_0_28px_rgba(0,245,255,0.2)]">
              <Video className="h-8 w-8" />
            </div>
            <p className="mt-4 max-w-md font-display text-lg font-bold text-[#EAF6FF]">
              Chưa có video trình diễn. Hãy tải lên video vũ đạo của bạn.
            </p>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-400">
              Hỗ trợ video <code className="font-mono-tabular text-[#00F5FF]">nexus_dance.mp4</code>{' '}
              (từ Kling AI) hoặc tệp MP4/WebM trên máy tính. Video sẽ tự động đồng bộ nhịp với trình
              phát nhạc.
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => videoUploadInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#A855F7] via-[#2563EB] to-[#00F5FF] px-4 py-2.5 text-xs font-bold text-[#050510] shadow-[0_0_24px_rgba(0,245,255,0.3)] transition hover:brightness-110"
              >
                <Upload className="h-4 w-4" />
                <span>Tải lên video vũ đạo (MP4)</span>
              </button>

              {isYouTube && (
                <button
                  type="button"
                  onClick={() => setStageViewPreference('youtube')}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-[#EAF6FF] transition hover:border-[#FF2DAA]/50"
                >
                  <Youtube className="h-4 w-4 text-[#FF2DAA]" />
                  <span>Xem trình phát YouTube</span>
                </button>
              )}
            </div>
          </div>
        ) : null}

        <input
          ref={videoUploadInputRef}
          type="file"
          accept=".mp4,.webm,.mov,.m4v,video/mp4,video/webm,video/quicktime"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              onUploadVideo(file);
              e.target.value = '';
            }
          }}
        />
      </div>

      {/* Bottom Stage Info Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate font-display text-base font-bold text-[#EAF6FF]">
              {activeTrack?.title ?? 'Chưa chọn bài hát'}
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="truncate text-xs font-medium text-[#00F5FF]">
              {activeTrack?.artist ?? 'Nexus Dance Studio'}
            </span>
          </div>
          {videoMeta && (
            <p className="mt-0.5 truncate text-[11px] text-slate-400">
              Video vũ đạo: {videoMeta.name} ({formatTime(videoMeta.duration || videoDuration)})
              {duration > 0 && videoDuration > 0 && Math.abs(duration - videoDuration) > 2
                ? videoDuration < duration
                  ? videoLoop
                    ? ' · Ngắn hơn nhạc (tự lặp)'
                    : ' · Ngắn hơn nhạc (dừng khi hết video)'
                  : ' · Dài hơn nhạc (tự cắt theo nhạc)'
                : ''}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
          {activeTrack?.source === 'local' && videoUrl && Math.abs(driftMs) > 280 ? (
            <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5 text-[#00F5FF]" />
          )}
          <span className="font-mono-tabular text-[11px]">{syncStatusLabel}</span>
        </div>
      </div>
    </section>
  );
};
