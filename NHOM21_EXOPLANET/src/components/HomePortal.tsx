import React, { useRef, useState } from 'react';
import {
  Disc3,
  Building2,
  Film,
  Play,
  Pause,
  Maximize2,
  Volume2,
  VolumeX,
  ArrowRight,
  Layers,
  Database,
  ShieldCheck,
  Terminal,
  ExternalLink,
  Clapperboard,
  Sparkles,
  SkipBack,
  SkipForward,
  Subtitles,
  Download,
  FileCode2,
} from 'lucide-react';
import { formatTime } from '../services/audioMetadata';
import { createInitialFilmProjectState } from '../services/nexusFilmData';

interface HomePortalProps {
  ambientEnabled: boolean;
  onToggleAmbient: () => void;
  onOpenCompany: () => void;
  onOpenDirectorHq: () => void;
  onOpenChairmanHq: () => void;
  onOpenDanceStudio: () => void;
  onOpenFilmStudio: () => void;
  onOpenTheaterPlayer: () => void;
  onOpenAnimatedMovie3D: () => void;
  onOpenExoplanet: () => void;
  onRequestConnectionModal: (name: string, url: string) => void;
}

const OFFICIAL_FILM_STATE = createInitialFilmProjectState();
const OFFICIAL_SCENES = OFFICIAL_FILM_STATE.scenes;
const OFFICIAL_TOTAL_DURATION = OFFICIAL_SCENES.reduce(
  (sum, sc) => sum + sc.durationSec,
  0
);

export const HomePortal: React.FC<HomePortalProps> = ({
  ambientEnabled,
  onToggleAmbient,
  onOpenCompany,
  onOpenDirectorHq,
  onOpenChairmanHq,
  onOpenDanceStudio,
  onOpenFilmStudio,
  onOpenTheaterPlayer,
  onOpenAnimatedMovie3D,
  onOpenExoplanet,
  onRequestConnectionModal,
}) => {
  const filmRef = useRef<HTMLVideoElement | null>(null);
  const autoAdvanceRef = useRef(false);
  const [filmPlaying, setFilmPlaying] = useState(false);
  const [sceneLocalTime, setSceneLocalTime] = useState(0);
  const [sceneClipDuration, setSceneClipDuration] = useState(0);
  const [filmMuted, setFilmMuted] = useState(false);
  const [filmCaptionsOn, setFilmCaptionsOn] = useState(true);
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);

  const activeScene = OFFICIAL_SCENES[activeSceneIndex] ?? OFFICIAL_SCENES[0];
  const activeClipUrl = `/assets/scenes/scene_${String(activeScene.sceneNumber).padStart(2, '0')}.mp4`;

  // Map clip local time onto the official scene timeline duration
  const scaledLocalTime =
    sceneClipDuration > 0
      ? (sceneLocalTime / sceneClipDuration) * activeScene.durationSec
      : sceneLocalTime;
  const globalFilmTime = Math.min(
    OFFICIAL_TOTAL_DURATION,
    activeScene.startSec + scaledLocalTime
  );
  const progressPct =
    OFFICIAL_TOTAL_DURATION > 0
      ? Math.max(0, Math.min(100, (globalFilmTime / OFFICIAL_TOTAL_DURATION) * 100))
      : 0;

  // Match active Vietnamese dialogue subtitle inside the current scene
  const activeDialogue = (() => {
    if (!filmCaptionsOn || activeScene.dialogues.length === 0) return null;
    const found = activeScene.dialogues.find(
      (d) =>
        scaledLocalTime >= d.offsetSec &&
        scaledLocalTime <= d.offsetSec + d.durationSec + 0.5
    );
    return found ?? (scaledLocalTime < 1.2 ? activeScene.dialogues[0] : null);
  })();

  const jumpToScene = (index: number, shouldPlay = true) => {
    const clamped = Math.max(0, Math.min(OFFICIAL_SCENES.length - 1, index));
    autoAdvanceRef.current = shouldPlay;
    setActiveSceneIndex(clamped);
    setSceneLocalTime(0);
    setSceneClipDuration(0);
  };

  const handleSceneClick = (_seconds: number, index: number) => {
    if (index === activeSceneIndex) {
      const video = filmRef.current;
      if (video) {
        video.currentTime = 0;
        void video.play().catch(() => {});
      }
      return;
    }
    jumpToScene(index, true);
  };

  const toggleFilmPlay = () => {
    const video = filmRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  const handleFilmToggleMute = () => {
    const next = !filmMuted;
    setFilmMuted(next);
    if (filmRef.current) {
      filmRef.current.muted = next;
    }
  };

  const handleFilmFullscreen = () => {
    const video = filmRef.current;
    if (!video) return;
    if (video.requestFullscreen) {
      void video.requestFullscreen().catch(() => {});
    }
  };

  const handleFilmTimeUpdate = () => {
    const video = filmRef.current;
    if (!video) return;
    setSceneLocalTime(video.currentTime);
  };

  const handleFilmLoadedMetadata = () => {
    const video = filmRef.current;
    if (!video) return;
    setSceneClipDuration(Number.isFinite(video.duration) ? video.duration : 0);
    video.muted = filmMuted;
    if (autoAdvanceRef.current) {
      autoAdvanceRef.current = false;
      void video.play().catch(() => {});
    }
  };

  const handleFilmEnded = () => {
    if (activeSceneIndex < OFFICIAL_SCENES.length - 1) {
      jumpToScene(activeSceneIndex + 1, true);
    } else {
      setFilmPlaying(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050510] text-[#EAF6FF]">
      {/* Subtle ambient background gradients */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-[#A855F7]/12 blur-[120px]" />
        <div className="absolute right-0 top-10 h-[28rem] w-[28rem] rounded-full bg-[#2563EB]/14 blur-[130px]" />
        <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-[#00F5FF]/8 blur-[120px]" />
      </div>

      {/* Top Navigation Bar */}
      <header className="relative z-10 border-b border-white/10 bg-[#050510]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#A855F7] via-[#2563EB] to-[#00F5FF] font-display text-lg font-extrabold text-[#050510] shadow-[0_0_20px_rgba(0,245,255,0.35)]">
              N
            </div>
            <div>
              <strong className="block font-display text-base font-bold tracking-tight text-[#EAF6FF] whitespace-nowrap">
                NEXUS GAME STUDIO
              </strong>
              <span className="block text-xs text-slate-400">
                Đề tài Nhóm 21 · Cổng thông tin &amp; Điều hành 3D
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleAmbient}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition whitespace-nowrap ${
                ambientEnabled
                  ? 'border-[#00F5FF]/50 bg-[#00F5FF]/15 text-[#00F5FF]'
                  : 'border-white/15 bg-white/5 text-slate-300 hover:border-white/30 hover:text-[#EAF6FF]'
              }`}
            >
              {ambientEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span>{ambientEnabled ? 'Nhạc nền: Bật' : 'Nhạc nền: Tắt'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenCompany}
              className="inline-flex items-center gap-2 rounded-xl border border-[#e9c78c]/45 bg-[#e9c78c]/15 px-4 py-2 text-xs font-semibold text-[#e9c78c] transition hover:bg-[#e9c78c]/25 whitespace-nowrap"
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>Trụ sở Nexus 3D (Công ty)</span>
            </button>

            <button
              type="button"
              onClick={onOpenExoplanet}
              className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/65 bg-cyan-500/20 px-4 py-2 text-xs font-bold text-cyan-200 transition hover:bg-cyan-400 hover:text-slate-950 whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>EXOPLANET: LOST FRONTIER (3D)</span>
            </button>

            <button
              type="button"
              onClick={onOpenAnimatedMovie3D}
              className="inline-flex items-center gap-2 rounded-xl border border-[#FF2DAA]/55 bg-[#FF2DAA]/18 px-4 py-2 text-xs font-bold text-[#ff85cb] transition hover:bg-[#FF2DAA]/30 whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Phim Hoạt Hình 3D Mới</span>
            </button>

            <button
              type="button"
              onClick={onOpenFilmStudio}
              className="inline-flex items-center gap-2 rounded-xl border border-[#00F5FF]/45 bg-[#00F5FF]/15 px-4 py-2 text-xs font-semibold text-[#00F5FF] transition hover:bg-[#00F5FF]/25 whitespace-nowrap"
            >
              <Clapperboard className="h-3.5 w-3.5" />
              <span>Nexus AI Film Studio</span>
            </button>

            <button
              type="button"
              onClick={onOpenDanceStudio}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#A855F7] via-[#2563EB] to-[#00F5FF] px-4 py-2 text-xs font-bold text-[#050510] shadow-[0_0_24px_rgba(168,85,247,0.4)] transition hover:brightness-110 whitespace-nowrap"
            >
              <Disc3 className="h-4 w-4" />
              <span>Nexus Dance Studio</span>
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
        {/* Hero Section */}
        <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0b1022]/80 p-6 backdrop-blur-xl sm:p-8 lg:col-span-7">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#00F5FF]">
                NEXUS – THE FUTURE · CỔNG TRANG CHỦ NHOM21_DETAI
              </p>
              <h1 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight text-[#EAF6FF] sm:text-5xl [text-wrap:balance]">
                Trụ sở Nexus Game Studio
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
                Hệ thống mô phỏng và điều hành trụ sở 3D gồm 7 tầng, 28 nhân viên, tích hợp đầy đủ quy
                trình giao việc, duyệt hồ sơ, họp tiến độ, báo cáo điều hành và đồng bộ dữ liệu tập trung
                qua SQLite, kết hợp trung tâm giải trí trình diễn vũ đạo K-pop tương lai Nexus Dance Studio.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onOpenCompany}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#e9c78c] px-5 py-3 text-sm font-bold text-[#1f1c16] shadow-[0_0_24px_rgba(233,199,140,0.28)] transition hover:bg-[#f5d8a4] whitespace-nowrap"
                >
                  <Building2 className="h-4 w-4" />
                  <span>Vào Trụ sở Nexus (Chủ tịch &amp; Giám đốc)</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenDanceStudio}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#FF2DAA] via-[#A855F7] to-[#00F5FF] px-5 py-3 text-sm font-bold text-[#050510] shadow-[0_0_30px_rgba(168,85,247,0.35)] transition hover:brightness-110 whitespace-nowrap"
                >
                  <Disc3 className="h-4 w-4" />
                  <span>Vào Nexus Dance Studio</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={onOpenFilmStudio}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#00F5FF]/50 bg-[#00F5FF]/15 px-5 py-3 text-sm font-bold text-[#00F5FF] transition hover:bg-[#00F5FF]/25 whitespace-nowrap"
                >
                  <Clapperboard className="h-4 w-4" />
                  <span>Xưởng phim NEXUS – THE FUTURE</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenAnimatedMovie3D}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00F5FF] via-[#2563EB] to-[#A855F7] px-5 py-3 text-sm font-bold text-[#050510] shadow-[0_0_28px_rgba(0,245,255,0.35)] transition hover:brightness-110 whitespace-nowrap"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Xem Phim Hoạt Hình 3D Mới</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={onOpenTheaterPlayer}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-medium text-[#EAF6FF] transition hover:border-[#A855F7]/60 hover:bg-white/10 whitespace-nowrap"
                >
                  <Film className="h-4 w-4 text-[#A855F7]" />
                  <span>Rạp chiếu 12 chương (05:00)</span>
                </button>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-3 border-t border-white/10 pt-6 sm:grid-cols-3">
              <div className="rounded-xl border border-white/10 bg-[#050510]/70 p-3.5">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Layers className="h-3.5 w-3.5 text-[#00F5FF]" />
                  <span>Kiến trúc trụ sở</span>
                </div>
                <strong className="mt-1 block font-display text-lg font-bold text-[#EAF6FF]">
                  7 tầng · 28 nhân sự
                </strong>
                <span className="text-xs text-slate-400">Mô hình 3D tương tác trực tiếp</span>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#050510]/70 p-3.5">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Database className="h-3.5 w-3.5 text-[#A855F7]" />
                  <span>Lưu trữ hợp nhất</span>
                </div>
                <strong className="mt-1 block font-display text-lg font-bold text-[#EAF6FF]">
                  SQLite &amp; IndexedDB
                </strong>
                <span className="text-xs text-slate-400">Đồng bộ nhân sự và thư viện nhạc</span>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#050510]/70 p-3.5">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#FF2DAA]" />
                  <span>Khởi chạy độc lập</span>
                </div>
                <strong className="mt-1 block font-display text-lg font-bold text-[#EAF6FF]">
                  Không cần API key
                </strong>
                <span className="text-xs text-slate-400">Vận hành ổn định trên trình duyệt</span>
              </div>
            </div>
          </div>

          {/* Right Info & Quick Launch Guide Panel (from HUONG_DAN.txt & start_nexus.bat) */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#A855F7]/25 bg-gradient-to-b from-[#111732]/90 to-[#090d1e]/95 p-6 backdrop-blur-xl lg:col-span-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#A855F7]">
                <Terminal className="h-4 w-4" />
                <span>Hướng dẫn khởi chạy &amp; Kiến trúc gốc</span>
              </div>
              <h2 className="mt-2 font-display text-xl font-bold text-[#EAF6FF]">
                Truy cập nhanh hệ sinh thái Nexus
              </h2>

              <div className="mt-4 space-y-3 text-xs leading-relaxed text-slate-300">
                <div className="rounded-xl border border-white/10 bg-[#050510]/70 p-3.5">
                  <p className="font-semibold text-[#00F5FF]">1. Khởi chạy bản đầy đủ (Flask + SQLite)</p>
                  <p className="mt-1 text-slate-300">
                    Chạy tệp <code className="font-mono-tabular text-[#EAF6FF]">start_nexus.bat</code> tại
                    thư mục gốc <code className="font-mono-tabular">NHOM21_DETAI</code> hoặc chạy{' '}
                    <code className="font-mono-tabular">.venv\Scripts\python.exe server.py</code> trong{' '}
                    <code className="font-mono-tabular">Nexus_Unified</code>.
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#050510]/70 p-3.5">
                  <p className="font-semibold text-[#A855F7]">2. Trải nghiệm ngay Nexus Dance Studio</p>
                  <p className="mt-1 text-slate-300">
                    Phân hệ sân khấu vũ đạo K-pop tương lai đã hoạt động độc lập ngay trên trình duyệt với
                    YouTube IFrame API, tải nhạc MP3/WAV/OGG, đồng bộ video MP4 và Audio Visualizer thời gian thực.
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#050510]/70 p-3.5">
                  <p className="font-semibold text-[#FF2DAA]">3. Vận hành Trụ sở 3D trực tiếp</p>
                  <p className="mt-1 text-slate-300">
                    Hệ thống Trụ sở 3D 7 tầng, 28 nhân viên, quy trình Chủ tịch &amp; Giám đốc đã hoạt động
                    trực tiếp trên trình duyệt và sẵn sàng kết nối đồng bộ cổng{' '}
                    <code className="font-mono-tabular">127.0.0.1:8765</code>.
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenDanceStudio}
              className="mt-5 flex w-full items-center justify-between rounded-xl border border-[#00F5FF]/35 bg-[#00F5FF]/10 px-4 py-3 text-left text-sm font-semibold text-[#00F5FF] transition hover:bg-[#00F5FF]/20"
            >
              <span>Khởi động Sân khấu Cyber Stage ngay</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>

        {/* Video Section: Nexus – The Future */}
        <section
          id="future-film"
          className="rounded-2xl border border-white/10 bg-[#0b1022]/80 p-6 backdrop-blur-xl"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#00F5FF]">Phim giới thiệu · 01</p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#EAF6FF]">
                Nexus – The Future
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Phim minh họa toàn cảnh trụ sở và quy trình sản xuất Nexus Game Studio.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenFilmStudio}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00F5FF] to-[#2563EB] px-3.5 py-2 text-xs font-bold text-[#050510] transition hover:brightness-110"
              >
                <Clapperboard className="h-3.5 w-3.5" />
                <span>Mở Xưởng sản xuất phim</span>
              </button>
              <button
                type="button"
                onClick={onOpenTheaterPlayer}
                className="inline-flex items-center gap-2 rounded-xl border border-[#A855F7]/50 bg-[#A855F7]/15 px-3.5 py-2 text-xs font-semibold text-[#EAF6FF] transition hover:bg-[#A855F7]/25"
              >
                <Film className="h-3.5 w-3.5 text-[#A855F7]" />
                <span>Rạp chiếu 12 chương</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onRequestConnectionModal('Nexus – The Future (Trình phát gốc)', 'http://127.0.0.1:8765/future/')
                }
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-[#EAF6FF] transition hover:border-[#00F5FF]/50"
              >
                <span>Máy chủ gốc (8765/future)</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="relative mt-4 overflow-hidden rounded-xl border border-white/10 bg-[#050510]">
            <video
              key={activeClipUrl}
              ref={filmRef}
              controls
              playsInline
              preload="auto"
              muted={filmMuted}
              src={activeClipUrl}
              onTimeUpdate={handleFilmTimeUpdate}
              onLoadedMetadata={handleFilmLoadedMetadata}
              onEnded={handleFilmEnded}
              onPlay={() => setFilmPlaying(true)}
              onPause={() => setFilmPlaying(false)}
              className="aspect-video w-full bg-black"
            />
            {filmCaptionsOn && activeDialogue && (
              <div className="pointer-events-none absolute inset-x-4 bottom-12 flex justify-center sm:bottom-14">
                <div className="max-w-3xl rounded-xl border border-white/15 bg-[#050510]/85 px-4 py-2 text-center shadow-lg">
                  <span className="mr-2 text-xs font-bold text-[#00F5FF]">
                    {activeDialogue.speaker}:
                  </span>
                  <span className="text-xs leading-relaxed text-[#EAF6FF] sm:text-sm">
                    {activeDialogue.text}
                  </span>
                </div>
              </div>
            )}
            <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-[#050510]/85 to-transparent px-4 py-3 text-xs pointer-events-none">
              <span className="font-semibold text-[#EAF6FF]">
                Cảnh {String(activeScene.sceneNumber).padStart(2, '0')} / {OFFICIAL_SCENES.length} ·{' '}
                <span className="text-[#00F5FF]">{activeScene.title}</span>
              </span>
              <span className="font-mono-tabular text-[#e9c78c]">
                {formatTime(activeScene.startSec)} – {formatTime(activeScene.startSec + activeScene.durationSec)}
              </span>
            </div>
          </div>

          {/* Continuous 05:00 timeline progress bar */}
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#00F5FF] via-[#2563EB] to-[#A855F7] transition-all duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleFilmPlay}
              className="inline-flex items-center gap-2 rounded-xl bg-[#A855F7] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#9333EA]"
            >
              {filmPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{filmPlaying ? 'Tạm dừng' : 'Phát phim'}</span>
            </button>
            <button
              type="button"
              onClick={() => jumpToScene(activeSceneIndex - 1, true)}
              disabled={activeSceneIndex === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#EAF6FF] transition hover:border-[#00F5FF]/40 disabled:cursor-not-allowed disabled:opacity-40"
              title="Cảnh trước"
            >
              <SkipBack className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Cảnh trước</span>
            </button>
            <button
              type="button"
              onClick={() => jumpToScene(activeSceneIndex + 1, true)}
              disabled={activeSceneIndex >= OFFICIAL_SCENES.length - 1}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#EAF6FF] transition hover:border-[#00F5FF]/40 disabled:cursor-not-allowed disabled:opacity-40"
              title="Cảnh tiếp"
            >
              <span className="hidden sm:inline">Cảnh tiếp</span>
              <SkipForward className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleFilmToggleMute}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#EAF6FF] transition hover:border-[#00F5FF]/40"
            >
              {filmMuted ? <VolumeX className="h-3.5 w-3.5 text-slate-400" /> : <Volume2 className="h-3.5 w-3.5 text-[#00F5FF]" />}
              <span className="hidden sm:inline">{filmMuted ? 'Đang tắt tiếng' : 'Âm thanh'}</span>
            </button>
            <button
              type="button"
              onClick={() => setFilmCaptionsOn((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                filmCaptionsOn
                  ? 'border-[#00F5FF]/50 bg-[#00F5FF]/15 text-[#00F5FF]'
                  : 'border-white/15 bg-white/5 text-slate-300 hover:border-white/30'
              }`}
            >
              <Subtitles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Phụ đề</span>
            </button>
            <button
              type="button"
              onClick={handleFilmFullscreen}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-[#EAF6FF] transition hover:border-[#00F5FF]/40"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Toàn màn hình</span>
            </button>
            <span className="ml-auto font-mono-tabular text-xs font-semibold text-[#00F5FF]">
              {formatTime(globalFilmTime)} / {formatTime(OFFICIAL_TOTAL_DURATION)}
            </span>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#EAF6FF]">
              Danh sách 12 cảnh liên hoàn (tự động chuyển cảnh)
            </h3>
            <span className="text-xs text-slate-400">
              Chọn bất kỳ cảnh nào để phát ngay
            </span>
          </div>
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {OFFICIAL_SCENES.map((sc, idx) => {
              const active = idx === activeSceneIndex;
              return (
                <button
                  key={sc.sceneNumber}
                  type="button"
                  onClick={() => handleSceneClick(sc.startSec, idx)}
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                    active
                      ? 'border-[#00F5FF]/60 bg-[#00F5FF]/15 font-semibold text-[#00F5FF]'
                      : 'border-white/10 bg-[#050510]/60 text-slate-300 hover:border-white/25 hover:text-[#EAF6FF]'
                  }`}
                >
                  <span className="truncate">
                    <span className="mr-1.5 font-mono-tabular opacity-75">
                      {String(sc.sceneNumber).padStart(2, '0')}
                    </span>
                    {sc.title}
                  </span>
                  <span className="ml-2 shrink-0 font-mono-tabular text-[11px] opacity-80">
                    {formatTime(sc.startSec)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Subsystems Grid */}
        <section aria-label="Các phân hệ trong dự án">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#EAF6FF]">
                Các phân hệ của NHOM21_DETAI
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Toàn bộ hệ sinh thái điều hành 3D và giải trí tương tác của Nexus Game Studio.
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {/* Nexus Dance Studio - Active Upgraded Module */}
            <button
              type="button"
              onClick={onOpenDanceStudio}
              className="group flex flex-col justify-between rounded-2xl border border-[#A855F7]/50 bg-gradient-to-br from-[#191038]/90 via-[#0e1530]/90 to-[#071c2b]/90 p-5 text-left shadow-[0_0_32px_rgba(168,85,247,0.18)] transition hover:-translate-y-0.5 hover:border-[#00F5FF]/70"
            >
              <div>
                <span className="text-xs font-semibold text-[#00F5FF]">
                  Giải trí · Sân khấu Cyber Stage (Sẵn sàng)
                </span>
                <strong className="mt-1.5 block font-display text-lg font-bold text-[#EAF6FF] group-hover:text-[#00F5FF]">
                  Nexus Dance Studio
                </strong>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  Sân khấu LED K-pop tương lai, tích hợp YouTube API (NEON · A2O LITE), thư viện nhạc
                  IndexedDB, đồng bộ video vũ đạo MP4 và Audio Visualizer thời gian thực.
                </p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#00F5FF]">
                <span>Mở sân khấu ngay</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </button>

            {/* Nexus Unified */}
            <button
              type="button"
              onClick={onOpenCompany}
              className="group flex flex-col justify-between rounded-2xl border border-[#e9c78c]/45 bg-gradient-to-br from-[#201912]/90 via-[#121424]/90 to-[#0b1022]/90 p-5 text-left shadow-[0_0_28px_rgba(233,199,140,0.12)] transition hover:-translate-y-0.5 hover:border-[#e9c78c]/80"
            >
              <div>
                <span className="text-xs font-semibold text-[#e9c78c]">
                  Hệ thống chính · Trụ sở 3D (Sẵn sàng)
                </span>
                <strong className="mt-1.5 block font-display text-lg font-bold text-[#EAF6FF] group-hover:text-[#e9c78c]">
                  Nexus Unified · Điều hành hợp nhất
                </strong>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  Vận hành đầy đủ chức năng Chủ tịch &amp; Giám đốc, trụ sở 3D 7 tầng, 28 nhân viên,
                  giao việc, duyệt hồ sơ, họp tiến độ, xuất CSV &amp; Daily Brief ngay trong ứng dụng.
                </p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#e9c78c]">
                <span>Mở Trụ sở Nexus 3D ngay</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </button>

            {/* NEXUS AI FILM STUDIO */}
            <button
              type="button"
              onClick={onOpenFilmStudio}
              className="group flex flex-col justify-between rounded-2xl border border-[#00F5FF]/50 bg-gradient-to-br from-[#081d2c]/95 via-[#0c142d]/90 to-[#140e2e]/90 p-5 text-left shadow-[0_0_32px_rgba(0,245,255,0.16)] transition hover:-translate-y-0.5 hover:border-[#00F5FF]"
            >
              <div>
                <span className="text-xs font-semibold text-[#00F5FF]">
                  Hồ sơ PDF 19 trang · 12 phân cảnh · 45 góc máy
                </span>
                <strong className="mt-1.5 block font-display text-lg font-bold text-[#EAF6FF] group-hover:text-[#00F5FF]">
                  NEXUS AI FILM STUDIO
                </strong>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  Xưởng sản xuất phim 3D UE5 NEXUS – THE FUTURE (05:00): quản lý kịch bản, nhân vật,
                  storyboard 45 shot, ghép clip Veo/Kling, thu âm tiếng Việt &amp; xuất phim.
                </p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#00F5FF]">
                <span>Mở Xưởng làm phim AI</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </button>

            {/* Phim Hoạt Hình 3D Chuyển Động Thời Gian Thực */}
            <button
              type="button"
              onClick={onOpenExoplanet}
              className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/65 bg-cyan-500/20 px-4 py-2 text-xs font-bold text-cyan-200 transition hover:bg-cyan-400 hover:text-slate-950 whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>EXOPLANET: LOST FRONTIER (3D)</span>
            </button>

            <button
              type="button"
              onClick={onOpenAnimatedMovie3D}
              className="group flex flex-col justify-between rounded-2xl border border-[#00F5FF]/65 bg-gradient-to-br from-[#071f33]/95 via-[#0f1436]/95 to-[#220f38]/95 p-5 text-left shadow-[0_0_32px_rgba(0,245,255,0.22)] transition hover:-translate-y-0.5 hover:border-[#00F5FF]"
            >
              <div>
                <span className="text-xs font-semibold text-[#ff85cb]">
                  Phim 3D Mới · Three.js Thời gian thực · 8 Chương
                </span>
                <strong className="mt-1.5 block font-display text-lg font-bold text-[#EAF6FF] group-hover:text-[#00F5FF]">
                  NEXUS: KỶ NGUYÊN ÁNH SÁNG 3D
                </strong>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  Phim hoạt hình 3D chuyển động thực sự bằng WebGL: nhân vật 3D bước đi, phát biểu,
                  xe bay 2050, quả cầu hologram, đảo bay tái sinh và 5 vũ công K-pop biểu diễn.
                </p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#00F5FF]">
                <span>Phát phim 3D ngay (Có xoay góc 360°)</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </button>

            {/* Nexus - The Future 12-Chapter Theater */}
            <button
              type="button"
              onClick={onOpenTheaterPlayer}
              className="group flex flex-col justify-between rounded-2xl border border-[#2563EB]/45 bg-[#0b1022]/85 p-5 text-left transition hover:-translate-y-0.5 hover:border-[#00F5FF]/60"
            >
              <div>
                <span className="text-xs font-semibold text-[#60A5FA]">Trình chiếu 12 chương · 05:00</span>
                <strong className="mt-1.5 block font-display text-lg font-bold text-[#EAF6FF] group-hover:text-[#00F5FF]">
                  Rạp chiếu NEXUS – THE FUTURE
                </strong>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  Trình phát phim 12 chương theo đúng mốc sceneStarts (00:00–05:00), hỗ trợ phụ đề
                  tiếng Việt đồng bộ, bản dựng từ Studio hoặc nạp film.mp4.
                </p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#60A5FA]">
                <span>Mở Rạp chiếu 12 chương</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </button>

            {/* Trụ sở – Giám đốc */}
            <button
              type="button"
              onClick={onOpenDirectorHq}
              className="group flex flex-col justify-between rounded-2xl border border-[#a6f2d1]/45 bg-gradient-to-br from-[#0e211b]/95 via-[#0c1622]/90 to-[#0b1022]/90 p-5 text-left shadow-[0_0_26px_rgba(166,242,209,0.12)] transition hover:-translate-y-0.5 hover:border-[#a6f2d1]/80"
            >
              <div>
                <span className="text-xs font-semibold text-[#a6f2d1]">
                  Bản Giám đốc · Sẵn sàng
                </span>
                <strong className="mt-1.5 block font-display text-lg font-bold text-[#EAF6FF] group-hover:text-[#a6f2d1]">
                  Trụ sở – Giám đốc
                </strong>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  Điều hành trực tiếp bởi Giám đốc: lọc 7 phòng ban, tìm nhân sự, sửa/hủy việc chờ,
                  duyệt đề xuất và xuất báo cáo CSV.
                </p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#a6f2d1]">
                <span>Mở Trụ sở Giám đốc ngay</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </button>

            {/* Văn phòng Chủ tịch */}
            <button
              type="button"
              onClick={onOpenChairmanHq}
              className="group flex flex-col justify-between rounded-2xl border border-[#e9c78c]/45 bg-gradient-to-br from-[#231b10]/95 via-[#151420]/90 to-[#0b1022]/90 p-5 text-left shadow-[0_0_26px_rgba(233,199,140,0.14)] transition hover:-translate-y-0.5 hover:border-[#e9c78c]/85"
            >
              <div>
                <span className="text-xs font-semibold text-[#e9c78c]">
                  Bản Chủ tịch · Sẵn sàng
                </span>
                <strong className="mt-1.5 block font-display text-lg font-bold text-[#EAF6FF] group-hover:text-[#e9c78c]">
                  Văn phòng Chủ tịch
                </strong>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  Không gian điều hành của Chủ tịch Phạm Đức Việt: quy trình 5 công đoạn, họp tiến độ,
                  bảng điều hành ưu tiên &amp; duyệt hồ sơ.
                </p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#e9c78c]">
                <span>Mở Văn phòng Chủ tịch ngay</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </button>
          </div>
        </section>
      </main>

      <footer className="relative z-10 mt-10 border-t border-white/10 py-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-slate-400 sm:px-6 lg:px-8">
          <span>
            NHOM21_DETAI · Nexus Game Studio · Toàn bộ thông tin gốc được bảo toàn và sẵn sàng tích hợp
            vào Nexus_Unified (127.0.0.1:8765).
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/exports/nexus_all_code.txt"
              download="nexus_all_code.txt"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-semibold text-[#EAF6FF] transition hover:border-[#00F5FF]/50 hover:text-[#00F5FF] whitespace-nowrap"
            >
              <FileCode2 className="h-3.5 w-3.5 text-[#00F5FF]" />
              <span>Tải gộp mã nguồn (.txt)</span>
            </a>
            <a
              href="/exports/nexus_all_in_one.html"
              download="nexus_all_in_one.html"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#A855F7]/45 bg-[#A855F7]/15 px-3 py-1.5 font-semibold text-[#e9d5ff] transition hover:bg-[#A855F7]/25 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 text-[#c084fc]" />
              <span>Tải bản 1 file (.html)</span>
            </a>
            <button
              type="button"
              onClick={onOpenDanceStudio}
              className="ml-1 font-semibold text-[#00F5FF] hover:underline whitespace-nowrap"
            >
              Đi tới Nexus Dance Studio
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
