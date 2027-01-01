import React, { useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  VolumeX,
  Music2,
  Keyboard,
  Loader2,
} from 'lucide-react';
import { RepeatMode, TrackItem } from '../types/nexus';
import { formatTime } from '../services/audioMetadata';

interface PlayerBarProps {
  activeTrack: TrackItem | null;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  onTogglePlayPause: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (seconds: number) => void;
  onChangeVolume: (volume: number) => void;
  onToggleMute: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
}

export const PlayerBar: React.FC<PlayerBarProps> = ({
  activeTrack,
  isPlaying,
  isLoading,
  currentTime,
  duration,
  volume,
  muted,
  shuffle,
  repeat,
  onTogglePlayPause,
  onPrev,
  onNext,
  onSeek,
  onChangeVolume,
  onToggleMute,
  onToggleShuffle,
  onCycleRepeat,
}) => {
  const [showShortcuts, setShowShortcuts] = useState(false);
  const safeDuration = duration > 0 ? duration : 0;
  const clampedCurrent = safeDuration > 0 ? Math.min(currentTime, safeDuration) : currentTime;

  return (
    <footer className="relative z-30 border-t border-white/10 bg-[#070a18]/95 px-3 py-2.5 backdrop-blur-xl sm:px-5">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-2 md:grid md:grid-cols-12 md:items-center md:gap-4">
        {/* Track Identity (Left) */}
        <div className="flex min-w-0 items-center gap-3 md:col-span-3">
          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-[#050510]">
            {activeTrack?.coverDataUrl ? (
              <img
                src={activeTrack.coverDataUrl}
                alt={activeTrack.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[#00F5FF]">
                <Music2 className="h-5 w-5" />
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold text-[#EAF6FF]">
              {activeTrack?.title ?? 'Chưa chọn bài hát'}
            </p>
            <p className="truncate text-xs text-slate-400">
              {activeTrack
                ? `${activeTrack.artist} · ${activeTrack.source === 'youtube' ? 'YouTube' : 'Tệp cục bộ'}`
                : 'Nexus Music Player'}
            </p>
          </div>
        </div>

        {/* Playback Controls + Seek Bar (Center) */}
        <div className="flex flex-col items-center gap-1.5 md:col-span-6">
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={onToggleShuffle}
              title="Phát ngẫu nhiên (Shuffle)"
              aria-label="Phát ngẫu nhiên"
              className={`rounded-lg p-1.5 transition ${
                shuffle ? 'text-[#00F5FF]' : 'text-slate-400 hover:text-[#EAF6FF]'
              }`}
            >
              <Shuffle className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onPrev}
              title="Bài trước (P)"
              aria-label="Bài trước"
              className="rounded-lg p-1.5 text-slate-200 transition hover:text-[#00F5FF]"
            >
              <SkipBack className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={onTogglePlayPause}
              title="Phát / Tạm dừng (Phím cách)"
              aria-label={isPlaying ? 'Tạm dừng' : 'Phát nhạc'}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-r from-[#A855F7] via-[#2563EB] to-[#00F5FF] text-[#050510] shadow-[0_0_22px_rgba(0,245,255,0.4)] transition hover:scale-105"
            >
              {isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : isPlaying ? (
                <Pause className="h-5 w-5 fill-current" />
              ) : (
                <Play className="ml-0.5 h-5 w-5 fill-current" />
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              title="Bài tiếp theo (N)"
              aria-label="Bài tiếp theo"
              className="rounded-lg p-1.5 text-slate-200 transition hover:text-[#00F5FF]"
            >
              <SkipForward className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={onCycleRepeat}
              title={
                repeat === 'one'
                  ? 'Lặp lại 1 bài'
                  : repeat === 'all'
                    ? 'Lặp lại danh sách phát'
                    : 'Tắt lặp lại'
              }
              aria-label="Chế độ lặp lại"
              className={`rounded-lg p-1.5 transition ${
                repeat !== 'off' ? 'text-[#FF2DAA]' : 'text-slate-400 hover:text-[#EAF6FF]'
              }`}
            >
              {repeat === 'one' ? (
                <Repeat1 className="h-4 w-4" />
              ) : (
                <Repeat className="h-4 w-4" />
              )}
            </button>
          </div>

          <div className="flex w-full max-w-xl items-center gap-2.5">
            <span className="w-10 text-right font-mono-tabular text-[11px] text-slate-400">
              {formatTime(clampedCurrent)}
            </span>
            <input
              type="range"
              min={0}
              max={safeDuration || 100}
              step={0.5}
              value={safeDuration > 0 ? clampedCurrent : 0}
              disabled={!activeTrack || safeDuration <= 0}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Thanh tua thời gian bài hát"
              className="nexus-slider flex-1"
            />
            <span className="w-10 font-mono-tabular text-[11px] text-slate-400">
              {safeDuration > 0 ? formatTime(safeDuration) : '--:--'}
            </span>
          </div>
        </div>

        {/* Volume & Keyboard Shortcuts (Right) */}
        <div className="relative flex items-center justify-end gap-2.5 md:col-span-3">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Bật âm thanh' : 'Tắt tiếng'}
            className="rounded-lg p-1.5 text-slate-300 transition hover:text-[#00F5FF]"
          >
            {muted || volume === 0 ? (
              <VolumeX className="h-4 w-4 text-rose-400" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>

          <input
            type="range"
            min={0}
            max={100}
            value={muted ? 0 : volume}
            onChange={(e) => onChangeVolume(Number(e.target.value))}
            aria-label="Điều chỉnh âm lượng"
            className="nexus-slider w-24 sm:w-28"
          />

          <span className="w-8 text-right font-mono-tabular text-[11px] text-slate-400">
            {muted ? '0%' : `${volume}%`}
          </span>

          <button
            type="button"
            onClick={() => setShowShortcuts((v) => !v)}
            title="Phím tắt điều khiển"
            aria-label="Xem phím tắt điều khiển"
            className="hidden rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-400 transition hover:border-[#00F5FF]/40 hover:text-[#00F5FF] sm:inline-flex"
          >
            <Keyboard className="h-4 w-4" />
          </button>

          {showShortcuts && (
            <div className="absolute bottom-12 right-0 z-50 w-64 rounded-xl border border-white/15 bg-[#0b1022] p-3 text-xs text-slate-300 shadow-2xl">
              <p className="mb-2 font-display font-bold text-[#00F5FF]">Phím tắt điều khiển</p>
              <ul className="space-y-1 text-[11px]">
                <li className="flex justify-between">
                  <span>Phát / Tạm dừng</span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono-tabular">Space</kbd>
                </li>
                <li className="flex justify-between">
                  <span>Tua lùi / tới 5s</span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono-tabular">← / →</kbd>
                </li>
                <li className="flex justify-between">
                  <span>Tăng / giảm âm lượng</span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono-tabular">↑ / ↓</kbd>
                </li>
                <li className="flex justify-between">
                  <span>Bài trước / tiếp</span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono-tabular">P / N</kbd>
                </li>
                <li className="flex justify-between">
                  <span>Tắt tiếng / Toàn màn hình</span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono-tabular">M / F</kbd>
                </li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </footer>
  );
};
