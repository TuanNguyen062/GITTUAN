import React, { useRef } from 'react';
import {
  Activity,
  Sliders,
  Sparkles,
  Sun,
  Video,
  Upload,
  Trash2,
  RotateCcw,
} from 'lucide-react';
import {
  AudioReactiveMetrics,
  DanceVideoMeta,
  StageMode,
  TrackItem,
  VisualizerStyle,
} from '../types/nexus';
import { VisualizerCanvas } from './VisualizerCanvas';
import { formatBytes } from '../services/audioMetadata';

interface StudioControlPanelProps {
  activeTrack: TrackItem | null;
  isPlaying: boolean;
  analyserRef: React.RefObject<AnalyserNode | null>;
  getMetrics: () => AudioReactiveMetrics;
  visualizerStyle: VisualizerStyle;
  visualizerEnabled: boolean;
  eqBands: [number, number, number, number, number];
  stageMode: StageMode;
  lightIntensity: number;
  syncOffsetMs: number;
  videoMeta: DanceVideoMeta | null;
  onChangeVisualizerStyle: (style: VisualizerStyle) => void;
  onToggleVisualizer: () => void;
  onChangeEqBand: (index: number, db: number) => void;
  onApplyEqPreset: (bands: [number, number, number, number, number]) => void;
  onChangeStageMode: (mode: StageMode) => void;
  onChangeLightIntensity: (value: number) => void;
  onChangeSyncOffset: (ms: number) => void;
  onUploadVideo: (file: File) => void;
  onDeleteVideo: () => void;
}

const EQ_LABELS = ['60Hz', '230Hz', '910Hz', '3.6k', '14k'];

const EQ_PRESETS: Array<{ name: string; bands: [number, number, number, number, number] }> = [
  { name: 'Cân bằng', bands: [0, 0, 0, 0, 0] },
  { name: 'K-Pop Stage', bands: [4, 2, 0, 3, 4] },
  { name: 'Bass Boost', bands: [7, 4, 0, -1, 1] },
  { name: 'Cyber Club', bands: [6, 1, -2, 3, 5] },
];

const STAGE_MODES: Array<{ id: StageMode; label: string; desc: string }> = [
  { id: 'neon', label: 'Neon Stage', desc: 'Tím & Cyan' },
  { id: 'concert', label: 'Cyber Concert', desc: 'Tia sáng Concert' },
  { id: 'hologram', label: 'Hologram Stage', desc: 'Lưới Hologram' },
  { id: 'galaxy', label: 'Galaxy Stage', desc: 'Vũ trụ ánh sao' },
  { id: 'dark', label: 'Dark Performance', desc: 'Tập trung vũ đạo' },
  { id: 'music_only', label: 'Music Only', desc: 'Chỉ Visualizer' },
];

export const StudioControlPanel: React.FC<StudioControlPanelProps> = ({
  activeTrack,
  isPlaying,
  analyserRef,
  getMetrics,
  visualizerStyle,
  visualizerEnabled,
  eqBands,
  stageMode,
  lightIntensity,
  syncOffsetMs,
  videoMeta,
  onChangeVisualizerStyle,
  onToggleVisualizer,
  onChangeEqBand,
  onApplyEqPreset,
  onChangeStageMode,
  onChangeLightIntensity,
  onChangeSyncOffset,
  onUploadVideo,
  onDeleteVideo,
}) => {
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const isSimulated = activeTrack?.source !== 'local';

  return (
    <aside className="flex h-full min-h-0 flex-col gap-4 overflow-y-auto rounded-2xl border border-white/10 bg-[#0b1022]/85 p-4 backdrop-blur-xl">
      {/* Audio Visualizer Box */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#00F5FF]" />
            <h2 className="font-display text-sm font-bold text-[#EAF6FF]">Audio Visualizer</h2>
          </div>
          <button
            type="button"
            onClick={onToggleVisualizer}
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
              visualizerEnabled
                ? 'border-[#00F5FF]/50 bg-[#00F5FF]/15 text-[#00F5FF]'
                : 'border-white/15 bg-white/5 text-slate-400'
            }`}
          >
            {visualizerEnabled ? 'Đang bật' : 'Đã tắt'}
          </button>
        </div>

        <p className="mt-1 text-[11px] text-slate-400">
          {isSimulated
            ? 'Trạng thái: Hiệu ứng ánh sáng mô phỏng (nguồn YouTube API)'
            : 'Trạng thái: Phân tích tần số Web Audio thời gian thực'}
        </p>

        <div className="mt-2 h-28 overflow-hidden rounded-xl border border-white/10 bg-[#050510]/90 p-2">
          <VisualizerCanvas
            style={visualizerStyle}
            enabled={visualizerEnabled}
            isPlaying={isPlaying}
            analyserRef={analyserRef}
            getMetrics={getMetrics}
            isSimulated={isSimulated}
          />
        </div>

        <div className="mt-2 grid grid-cols-3 gap-1.5">
          {(
            [
              ['bars', 'Cột tần số'],
              ['wave', 'Sóng đường'],
              ['circular', 'Vòng tròn'],
            ] as Array<[VisualizerStyle, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => onChangeVisualizerStyle(id)}
              className={`rounded-lg border py-1.5 text-[11px] font-semibold transition ${
                visualizerStyle === id
                  ? 'border-[#A855F7]/70 bg-[#A855F7]/25 text-[#EAF6FF]'
                  : 'border-white/10 bg-[#050510]/60 text-slate-400 hover:text-[#EAF6FF]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Equalizer */}
      <div className="border-t border-white/10 pt-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-[#A855F7]" />
            <h3 className="font-display text-sm font-bold text-[#EAF6FF]">Equalizer 5 dải</h3>
          </div>
          <button
            type="button"
            onClick={() => onApplyEqPreset([0, 0, 0, 0, 0])}
            className="text-[11px] font-medium text-slate-400 hover:text-[#00F5FF]"
          >
            Đặt lại
          </button>
        </div>

        <div className="mt-2 flex flex-wrap gap-1.5">
          {EQ_PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => onApplyEqPreset(preset.bands)}
              className="rounded-lg border border-white/10 bg-[#050510]/65 px-2 py-1 text-[11px] font-medium text-slate-300 transition hover:border-[#00F5FF]/45 hover:text-[#00F5FF]"
            >
              {preset.name}
            </button>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-5 gap-2 rounded-xl border border-white/10 bg-[#050510]/70 p-3">
          {EQ_LABELS.map((label, idx) => {
            const val = eqBands[idx] ?? 0;
            return (
              <div key={label} className="flex flex-col items-center gap-1.5">
                <span className="font-mono-tabular text-[10px] text-[#00F5FF]">
                  {val > 0 ? `+${val}` : val}dB
                </span>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={1}
                  value={val}
                  aria-label={`Equalizer ${label}`}
                  onChange={(e) => onChangeEqBand(idx, Number(e.target.value))}
                  className="nexus-slider h-20 w-4 [writing-mode:vertical-lr] [direction:rtl]"
                />
                <span className="font-mono-tabular text-[10px] text-slate-400">{label}</span>
              </div>
            );
          })}
        </div>
        {isSimulated && (
          <p className="mt-1.5 text-[11px] text-slate-500">
            Bộ lọc EQ Web Audio áp dụng trực tiếp khi phát nhạc cục bộ (MP3/WAV/OGG).
          </p>
        )}
      </div>

      {/* Stage Modes & Light Intensity */}
      <div className="border-t border-white/10 pt-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#FF2DAA]" />
          <h3 className="font-display text-sm font-bold text-[#EAF6FF]">Chế độ sân khấu</h3>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-1.5">
          {STAGE_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onChangeStageMode(m.id)}
              className={`rounded-xl border px-2.5 py-2 text-left transition ${
                stageMode === m.id
                  ? 'border-[#00F5FF]/70 bg-[#00F5FF]/15 text-[#EAF6FF]'
                  : 'border-white/10 bg-[#050510]/60 text-slate-400 hover:border-white/25 hover:text-[#EAF6FF]'
              }`}
            >
              <span className="block truncate text-xs font-semibold">{m.label}</span>
              <span className="block truncate text-[10px] opacity-80">{m.desc}</span>
            </button>
          ))}
        </div>

        <div className="mt-3">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-slate-300">
              <Sun className="h-3.5 w-3.5 text-[#00F5FF]" />
              <span>Cường độ ánh sáng</span>
            </span>
            <span className="font-mono-tabular text-[#00F5FF]">{lightIntensity}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={lightIntensity}
            onChange={(e) => onChangeLightIntensity(Number(e.target.value))}
            aria-label="Điều chỉnh cường độ ánh sáng sân khấu"
            className="nexus-slider mt-1.5 w-full"
          />
        </div>
      </div>

      {/* Video & Sync Controls */}
      <div className="border-t border-white/10 pt-3">
        <div className="flex items-center gap-2">
          <Video className="h-4 w-4 text-[#2563EB]" />
          <h3 className="font-display text-sm font-bold text-[#EAF6FF]">
            Video vũ đạo &amp; Đồng bộ
          </h3>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => videoInputRef.current?.click()}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#A855F7]/50 bg-[#A855F7]/15 px-3 py-2 text-xs font-semibold text-[#EAF6FF] transition hover:bg-[#A855F7]/25"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>{videoMeta ? 'Thay video MP4' : 'Tải lên nexus_dance.mp4'}</span>
          </button>

          {videoMeta && (
            <button
              type="button"
              onClick={onDeleteVideo}
              title="Xóa video vũ đạo"
              className="inline-flex items-center justify-center rounded-xl border border-rose-400/30 bg-rose-500/10 p-2 text-rose-300 transition hover:bg-rose-500/20"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <input
            ref={videoInputRef}
            type="file"
            accept=".mp4,.webm,.mov,.m4v,video/mp4,video/webm,video/quicktime"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                onUploadVideo(f);
                e.target.value = '';
              }
            }}
          />
        </div>

        {videoMeta && (
          <p className="mt-1.5 truncate text-[11px] text-slate-400">
            {videoMeta.name} · {formatBytes(videoMeta.size)}
          </p>
        )}

        <div className="mt-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300">Độ trễ đồng bộ video</span>
            <div className="flex items-center gap-1.5">
              <span className="font-mono-tabular text-[#00F5FF]">
                {syncOffsetMs > 0 ? `+${syncOffsetMs}` : syncOffsetMs} ms
              </span>
              {syncOffsetMs !== 0 && (
                <button
                  type="button"
                  onClick={() => onChangeSyncOffset(0)}
                  title="Đặt lại 0 ms"
                  className="text-slate-400 hover:text-[#EAF6FF]"
                >
                  <RotateCcw className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>
          <input
            type="range"
            min={-1000}
            max={1000}
            step={25}
            value={syncOffsetMs}
            onChange={(e) => onChangeSyncOffset(Number(e.target.value))}
            aria-label="Điều chỉnh độ trễ đồng bộ video"
            className="nexus-slider mt-1.5 w-full"
          />
        </div>
      </div>
    </aside>
  );
};
