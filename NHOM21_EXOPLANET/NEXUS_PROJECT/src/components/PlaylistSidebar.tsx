import React, { useRef, useState } from 'react';
import {
  Search,
  Upload,
  Music2,
  Trash2,
  ArrowUp,
  ArrowDown,
  Youtube,
  HardDrive,
  X,
  Plus,
  Loader2,
} from 'lucide-react';
import { TrackItem } from '../types/nexus';
import { formatTime } from '../services/audioMetadata';
import { extractYouTubeId } from '../services/youtubeApi';

interface PlaylistSidebarProps {
  tracks: TrackItem[];
  activeTrackId: string | null;
  isPlaying: boolean;
  isImporting: boolean;
  isAddingYoutube?: boolean;
  onSelectAndPlay: (track: TrackItem) => void;
  onUploadFiles: (files: FileList | File[]) => void;
  onAddYoutubeUrl: (url: string) => Promise<boolean> | void;
  onDeleteTrack: (trackId: string) => void;
  onMoveTrack: (trackId: string, direction: -1 | 1) => void;
}

export const PlaylistSidebar: React.FC<PlaylistSidebarProps> = ({
  tracks,
  activeTrackId,
  isPlaying,
  isImporting,
  isAddingYoutube = false,
  onSelectAndPlay,
  onUploadFiles,
  onAddYoutubeUrl,
  onDeleteTrack,
  onMoveTrack,
}) => {
  const [query, setQuery] = useState('');
  const [youtubeInput, setYoutubeInput] = useState('');
  const [youtubeError, setYoutubeError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmitYoutube = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = youtubeInput.trim();
    if (!trimmed) {
      setYoutubeError('Hãy dán link YouTube hoặc mã video (11 ký tự).');
      return;
    }
    const videoId = extractYouTubeId(trimmed);
    if (!videoId) {
      setYoutubeError('Link YouTube chưa hợp lệ (hỗ trợ watch, youtu.be, shorts, music).');
      return;
    }
    setYoutubeError(null);
    const result = await onAddYoutubeUrl(trimmed);
    if (result !== false) {
      setYoutubeInput('');
    }
  };

  const normalizedQuery = query.trim().toLowerCase();
  const filteredTracks = normalizedQuery
    ? tracks.filter(
        (t) =>
          t.title.toLowerCase().includes(normalizedQuery) ||
          t.artist.toLowerCase().includes(normalizedQuery)
      )
    : tracks;

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onUploadFiles(e.dataTransfer.files);
    }
  };

  return (
    <aside className="flex h-full min-h-0 flex-col rounded-2xl border border-white/10 bg-[#0b1022]/85 p-4 backdrop-blur-xl">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-bold text-[#EAF6FF]">Thư viện âm nhạc</h2>
          <p className="text-xs text-slate-400">
            {tracks.length} bài hát · Lưu trên IndexedDB
          </p>
        </div>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isImporting}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#A855F7] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#9333EA] disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <Upload className="h-3.5 w-3.5" />
          <span>{isImporting ? 'Đang nạp...' : 'Thêm nhạc'}</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".mp3,.wav,.ogg,audio/mpeg,audio/wav,audio/ogg"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              onUploadFiles(e.target.files);
              e.target.value = '';
            }
          }}
        />
      </div>

      {/* YouTube URL Paste Form */}
      <form
        onSubmit={handleSubmitYoutube}
        className="mt-3 rounded-xl border border-[#FF2DAA]/25 bg-[#050510]/75 p-2.5"
      >
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor="nexus-youtube-url"
            className="flex items-center gap-1.5 text-[11px] font-semibold text-[#EAF6FF]"
          >
            <Youtube className="h-3.5 w-3.5 text-[#FF2DAA]" />
            <span>Dán link YouTube</span>
          </label>
          <span className="text-[10px] text-slate-500">Watch / Shorts / Music</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="relative min-w-0 flex-1">
            <input
              id="nexus-youtube-url"
              type="text"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              value={youtubeInput}
              onChange={(e) => {
                setYoutubeInput(e.target.value);
                if (youtubeError) setYoutubeError(null);
              }}
              placeholder="https://youtu.be/... hoặc link YouTube"
              aria-label="Dán đường dẫn YouTube"
              className="w-full rounded-lg border border-white/10 bg-[#0b1022] py-1.5 pl-2.5 pr-7 text-xs text-[#EAF6FF] placeholder:text-slate-500 focus:border-[#FF2DAA]/65 focus:outline-none"
            />
            {youtubeInput && (
              <button
                type="button"
                onClick={() => {
                  setYoutubeInput('');
                  setYoutubeError(null);
                }}
                aria-label="Xóa link YouTube"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-[#EAF6FF]"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={isAddingYoutube}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-gradient-to-r from-[#FF2DAA] to-[#A855F7] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:brightness-110 disabled:opacity-60 whitespace-nowrap"
          >
            {isAddingYoutube ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            <span>{isAddingYoutube ? 'Đang tải' : 'Phát'}</span>
          </button>
        </div>
        {youtubeError && (
          <p className="mt-1.5 text-[11px] leading-snug text-rose-300">{youtubeError}</p>
        )}
      </form>

      {/* Search bar */}
      <div className="relative mt-2.5">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm kiếm bài hát, nghệ sĩ..."
          aria-label="Tìm kiếm bài hát"
          className="w-full rounded-xl border border-white/10 bg-[#050510]/85 py-2 pl-9 pr-8 text-xs text-[#EAF6FF] placeholder:text-slate-500 focus:border-[#00F5FF]/60 focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Xóa từ khóa tìm kiếm"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#EAF6FF]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Drag & Drop Audio Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`mt-3 cursor-pointer rounded-xl border border-dashed p-3 text-center transition ${
          isDragging
            ? 'border-[#00F5FF] bg-[#00F5FF]/15 text-[#00F5FF]'
            : 'border-white/15 bg-[#050510]/55 text-slate-400 hover:border-[#A855F7]/60 hover:text-slate-200'
        }`}
      >
        <p className="text-xs font-medium">
          Kéo và thả nhiều tệp <span className="text-[#00F5FF]">MP3, WAV, OGG</span> vào đây
        </p>
        <p className="mt-0.5 text-[11px] text-slate-500">
          Hoặc bấm để chọn tệp từ thiết bị (tự đọc tên bài &amp; ảnh bìa)
        </p>
      </div>

      {/* Playlist items */}
      <div className="mt-3 flex-1 space-y-1.5 overflow-y-auto pr-1">
        {tracks.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#050510]/50 p-6 text-center">
            <Music2 className="h-8 w-8 text-slate-500" />
            <p className="mt-2 text-xs font-semibold text-slate-300">Danh sách phát đang trống</p>
            <p className="mt-1 text-[11px] text-slate-500">
              Hãy tải lên bài hát MP3, WAV hoặc OGG để bắt đầu trình diễn.
            </p>
          </div>
        ) : filteredTracks.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#050510]/50 p-4 text-center text-xs text-slate-400">
            Không tìm thấy bài hát phù hợp với "{query}".
          </div>
        ) : (
          filteredTracks.map((track) => {
            const isActive = track.id === activeTrackId;
            const globalIndex = tracks.findIndex((t) => t.id === track.id);
            return (
              <div
                key={track.id}
                className={`group flex items-center gap-2.5 rounded-xl border p-2 transition ${
                  isActive
                    ? 'border-[#00F5FF]/55 bg-gradient-to-r from-[#A855F7]/20 via-[#2563EB]/15 to-[#00F5FF]/10'
                    : 'border-transparent bg-[#050510]/55 hover:border-white/15 hover:bg-white/5'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectAndPlay(track)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                >
                  <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-[#050510]">
                    {track.coverDataUrl ? (
                      <img
                        src={track.coverDataUrl}
                        alt={track.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#00F5FF]">
                        <Music2 className="h-4 w-4" />
                      </div>
                    )}
                    {isActive && isPlaying && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 flex items-end justify-center gap-0.5 bg-black/45 pb-1.5"
                      >
                        <span className="h-3 w-0.5 animate-[nexus-eq-bar_0.65s_ease-in-out_infinite] bg-[#00F5FF]" />
                        <span className="h-4 w-0.5 animate-[nexus-eq-bar_0.5s_ease-in-out_0.15s_infinite] bg-[#FF2DAA]" />
                        <span className="h-2.5 w-0.5 animate-[nexus-eq-bar_0.75s_ease-in-out_0.3s_infinite] bg-[#A855F7]" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate text-xs font-semibold ${
                        isActive ? 'text-[#00F5FF]' : 'text-[#EAF6FF]'
                      }`}
                    >
                      {track.title}
                    </p>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                      <span className="truncate">{track.artist}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex shrink-0 items-center gap-1">
                        {track.source === 'youtube' ? (
                          <Youtube className="h-3 w-3 text-[#FF2DAA]" />
                        ) : (
                          <HardDrive className="h-3 w-3 text-[#00F5FF]" />
                        )}
                        <span>{track.source === 'youtube' ? 'YouTube' : 'Cục bộ'}</span>
                      </span>
                    </div>
                  </div>
                </button>

                <div className="flex shrink-0 items-center gap-1">
                  <span className="mr-1 font-mono-tabular text-[11px] text-slate-400">
                    {track.duration > 0 ? formatTime(track.duration) : '--:--'}
                  </span>

                  {!normalizedQuery && (
                    <div className="flex items-center gap-0.5 opacity-80 transition group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => onMoveTrack(track.id, -1)}
                        disabled={globalIndex <= 0}
                        aria-label={`Đưa ${track.title} lên trên`}
                        className="rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-[#EAF6FF] disabled:opacity-25"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveTrack(track.id, 1)}
                        disabled={globalIndex >= tracks.length - 1}
                        aria-label={`Đưa ${track.title} xuống dưới`}
                        className="rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-[#EAF6FF] disabled:opacity-25"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                    </div>
                  )}

                  {track.id !== 'default-neon-a2o-lite' && (
                    <button
                      type="button"
                      onClick={() => onDeleteTrack(track.id)}
                      aria-label={`Xóa ${track.title}`}
                      className="rounded-md p-1 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
