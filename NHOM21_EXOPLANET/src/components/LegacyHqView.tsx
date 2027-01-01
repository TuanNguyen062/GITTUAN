import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, MessageSquare, MessageSquareOff, Mic, MicOff, Sparkles } from 'lucide-react';
import { film3dVoiceActing } from '../services/film3dVoiceActing';
import { getRealWorldEventState } from '../services/realtimeEvents';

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
    speakerTag: string;
    greeting: (dayPhase: string) => string;
  }
> = {
  director: {
    title: 'Trụ sở – Giám đốc',
    src: '/assets/aistudio/Nexus_Headquarters_Giam_Doc_Hoan_Chinh_8d85473b.html',
    speakerTag: 'GIÁM ĐỐC',
    greeting: (phase) =>
      `Kính chào Giám đốc Đào Anh Tuấn đã bước vào Trụ sở Điều hành! Chúc anh một ${phase.toLowerCase()} điều hành thật hiệu quả.`,
  },
  chairman: {
    title: 'Văn phòng Chủ tịch',
    src: '/assets/aistudio/Nexus_Studio_Van_Hanh_Cap_Nhat_2abd4d3a.html',
    speakerTag: 'CHỦ TỊCH',
    greeting: (phase) =>
      `Kính chào Chủ tịch Phạm Đức Việt đã bước vào Văn phòng Chủ tịch! Chúc Chủ tịch một ${phase.toLowerCase()} tràn đầy năng lượng và quyết sách sáng suốt.`,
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
  const [greetingEnabled, setGreetingEnabled] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('nexus_hq_greetings_enabled');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('nexus_hq_voice_enabled');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const playGreeting = useCallback((targetMode: LegacyHqMode) => {
    const edition = HQ_EDITIONS[targetMode];
    const evt = getRealWorldEventState();
    const isDir = targetMode === 'director';
    const leaderName = isDir ? 'Giám đốc Đào Anh Tuấn' : 'Chủ tịch Phạm Đức Việt';
    const shortLeader = isDir ? 'Giám đốc Tuấn' : 'Chủ tịch Việt';
    film3dVoiceActing.setChannelEnabled('greeting', true);
    film3dVoiceActing.speakSequenceOnChannel(
      'greeting',
      [
        { speaker: 'GIA LINH', text: edition.greeting(evt.dayPhaseLabel) },
        {
          speaker: isDir ? 'NV_NU:Trâm' : 'NV_NU:Ngọc',
          text: `Toàn thể nhân viên kính chào ${leaderName} ạ!`,
        },
        {
          speaker: isDir ? 'NV_NAM:Tùng' : 'NV_NAM:Minh',
          text: `Tụi em chào ${shortLeader}, chúc anh một ngày làm việc thật hiệu quả ạ!`,
        },
      ],
      220
    );
  }, []);

  const playNarration = useCallback((targetMode: LegacyHqMode) => {
    const evt = getRealWorldEventState();
    const isDir = targetMode === 'director';
    film3dVoiceActing.setChannelEnabled('narration', true);
    film3dVoiceActing.speakCueOnChannel(
      'narration',
      'NEXUS AI',
      isDir
        ? `Đang mở không gian điều hành Trụ sở Giám đốc của Đào Anh Tuấn. Thời gian hiện tại là ${evt.timeLabel}, ${evt.dayPhaseLabel.toLowerCase()}.`
        : `Đang mở không gian Văn phòng Chủ tịch của Phạm Đức Việt. Thời gian hiện tại là ${evt.timeLabel}, ${evt.dayPhaseLabel.toLowerCase()}.`
    );
  }, []);

  useEffect(() => {
    film3dVoiceActing.setChannelEnabled('greeting', greetingEnabled);
  }, [greetingEnabled]);

  useEffect(() => {
    film3dVoiceActing.setChannelEnabled('narration', voiceEnabled);
  }, [voiceEnabled]);

  useEffect(() => {
    if (!greetingEnabled) return;
    playGreeting(mode);
    return () => {
      film3dVoiceActing.stopChannel('greeting');
    };
  }, [greetingEnabled, mode, playGreeting]);

  useEffect(() => {
    return () => {
      film3dVoiceActing.stop();
    };
  }, []);

  return (
    <div className="flex h-screen flex-col bg-[#050510] text-[#EAF6FF]">
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-white/10 bg-[#070a18] px-6 py-3">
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

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              const next = !greetingEnabled;
              setGreetingEnabled(next);
              try {
                window.localStorage.setItem('nexus_hq_greetings_enabled', String(next));
              } catch {
                // ignore storage errors
              }
              film3dVoiceActing.setChannelEnabled('greeting', next);
              if (!next) film3dVoiceActing.stopChannel('greeting');
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              greetingEnabled
                ? 'border-[#e9c78c]/60 bg-[#e9c78c]/15 text-[#fef3c7]'
                : 'border-rose-400/40 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20'
            }`}
          >
            {greetingEnabled ? (
              <MessageSquare className="h-3.5 w-3.5 text-[#e9c78c]" />
            ) : (
              <MessageSquareOff className="h-3.5 w-3.5 text-rose-300" />
            )}
            <span>Chào hỏi: {greetingEnabled ? 'Bật' : 'Tắt hẳn'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const next = !voiceEnabled;
              setVoiceEnabled(next);
              try {
                window.localStorage.setItem('nexus_hq_voice_enabled', String(next));
              } catch {
                // ignore storage errors
              }
              film3dVoiceActing.setChannelEnabled('narration', next);
              if (next) playNarration(mode);
              else film3dVoiceActing.stopChannel('narration');
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              voiceEnabled
                ? 'border-[#00F5FF]/55 bg-[#00F5FF]/15 text-[#EAF6FF]'
                : 'border-white/15 bg-white/5 text-slate-400 hover:text-[#EAF6FF]'
            }`}
          >
            {voiceEnabled ? <Mic className="h-3.5 w-3.5 text-[#00F5FF]" /> : <MicOff className="h-3.5 w-3.5" />}
            <span>Lồng tiếng: {voiceEnabled ? 'Bật' : 'Tắt'}</span>
          </button>
          {greetingEnabled && (
            <button
              type="button"
              onClick={() => playGreeting(mode)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#EAF6FF] whitespace-nowrap shrink-0 hover:border-[#e9c78c]/50"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#e9c78c]" />
              <span>Chào lại</span>
            </button>
          )}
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
