import React from 'react';
import { ArrowLeft } from 'lucide-react';

export type LegacyHqMode = 'director' | 'chairman';

interface LegacyHqViewProps {
  mode: LegacyHqMode;
  onSelectMode: (mode: LegacyHqMode) => void;
  onGoHome: () => void;
  onOpenUnifiedCompany: () => void;
  onOpenDanceStudio: () => void;
}

const HQ_EDITIONS: Record<
  LegacyHqMode,
  {
    title: string;
    src: string;
  }
> = {
  director: {
    title: 'Trụ sở – Giám đốc',
    src: '/assets/aistudio/Nexus_Headquarters_Giam_Doc_Hoan_Chinh_8d85473b.html',
  },
  chairman: {
    title: 'Văn phòng Chủ tịch',
    src: '/assets/aistudio/Nexus_Studio_Van_Hanh_Cap_Nhat_2abd4d3a.html',
  },
};

export const LegacyHqView: React.FC<LegacyHqViewProps> = ({
  mode,
  onSelectMode,
  onGoHome,
  onOpenUnifiedCompany,
  onOpenDanceStudio,
}) => {
  const active = HQ_EDITIONS[mode];

  return (
    <div className="flex h-screen flex-col bg-[#050510] text-[#EAF6FF]">
      <header className="flex shrink-0 items-center justify-between gap-8 border-b border-white/10 bg-[#070a18] px-6 py-3">
        <span className="font-display text-base font-bold tracking-tight text-[#EAF6FF] whitespace-nowrap shrink-0">
          Nexus Game Studio
        </span>

        <nav className="flex items-center gap-6 overflow-x-auto text-xs font-medium text-slate-300" aria-label="Điều hướng trụ sở">
          <button
            type="button"
            onClick={() => onSelectMode('director')}
            className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#a6f2d1] ${
              mode === 'director'
                ? 'border-b-2 border-[#a6f2d1] font-semibold text-[#a6f2d1]'
                : 'hover:text-[#EAF6FF]'
            }`}
          >
            Trụ sở Giám đốc
          </button>

          <button
            type="button"
            onClick={() => onSelectMode('chairman')}
            className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e9c78c] ${
              mode === 'chairman'
                ? 'border-b-2 border-[#e9c78c] font-semibold text-[#e9c78c]'
                : 'hover:text-[#EAF6FF]'
            }`}
          >
            Văn phòng Chủ tịch
          </button>

          <button
            type="button"
            onClick={onOpenUnifiedCompany}
            className="whitespace-nowrap shrink-0 pb-0.5 transition-colors hover:text-[#EAF6FF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#00F5FF]"
          >
            Trụ sở Hợp nhất 3D
          </button>

          <button
            type="button"
            onClick={onOpenDanceStudio}
            className="whitespace-nowrap shrink-0 pb-0.5 transition-colors hover:text-[#00F5FF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#00F5FF]"
          >
            Dance Studio
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-[#EAF6FF] whitespace-nowrap shrink-0 transition-colors hover:border-[#00F5FF]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00F5FF]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Trang chủ</span>
          </button>
        </div>
      </header>

      <main className="min-h-0 flex-1 bg-[#14171c]">
        <iframe
          key={active.src}
          src={active.src}
          title={active.title}
          className="h-full w-full border-0"
        />
      </main>
    </div>
  );
};
