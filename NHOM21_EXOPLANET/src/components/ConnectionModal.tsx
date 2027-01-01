import React, { useState } from 'react';
import { X, Server, Terminal, RefreshCw, Sparkles, CheckCircle2, AlertTriangle } from 'lucide-react';

interface ConnectionModalProps {
  open: boolean;
  targetName: string;
  targetUrl: string;
  onClose: () => void;
  onOpenDanceStudio: () => void;
}

export const ConnectionModal: React.FC<ConnectionModalProps> = ({
  open,
  targetName,
  targetUrl,
  onClose,
  onOpenDanceStudio,
}) => {
  const [checking, setChecking] = useState(false);
  const [probeStatus, setProbeStatus] = useState<'idle' | 'online' | 'offline'>('idle');

  if (!open) return null;

  const handleProbeServer = async () => {
    setChecking(true);
    setProbeStatus('idle');
    // Browsers block mixed-content HTTP requests to localhost from HTTPS preview iframes
    if (typeof window !== 'undefined' && window.location.protocol === 'https:') {
      setProbeStatus('offline');
      setChecking(false);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 2500);
    try {
      await fetch('http://127.0.0.1:8765/', {
        mode: 'no-cors',
        signal: controller.signal,
      });
      setProbeStatus('online');
    } catch {
      setProbeStatus('offline');
    } finally {
      window.clearTimeout(timer);
      setChecking(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="nexus-conn-title"
    >
      <div className="relative w-full max-w-xl rounded-2xl border border-[#A855F7]/35 bg-[#0b1022]/95 p-6 text-[#EAF6FF] shadow-[0_0_50px_rgba(168,85,247,0.22)]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng hộp thoại"
          className="absolute right-4 top-4 rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:border-[#00F5FF]/50 hover:text-[#00F5FF]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start gap-3 pr-8">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#00F5FF]/40 bg-[#2563EB]/20 text-[#00F5FF]">
            <Server className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#00F5FF]">Kết nối hệ thống gốc NHOM21_DETAI</p>
            <h2 id="nexus-conn-title" className="font-display text-xl font-bold text-[#EAF6FF]">
              {targetName}
            </h2>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-amber-400/25 bg-amber-500/10 p-4 text-sm text-amber-100">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <div>
              <p className="font-semibold text-amber-200">
                Hệ thống Flask &amp; SQLite gốc chưa được kết nối trong bản Preview
              </p>
              <p className="mt-1 text-xs leading-relaxed text-amber-100/85">
                Phân hệ này thuộc máy chủ cục bộ <code className="font-mono-tabular text-[#00F5FF]">Nexus_Unified</code>{' '}
                tại <code className="font-mono-tabular">{targetUrl}</code> (gồm trụ sở 3D 7 tầng, 28 nhân sự và dữ liệu
                SQLite <code className="font-mono-tabular">nexus.db</code>). Ứng dụng Preview không tạo dữ liệu giả thay thế.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-white/10 bg-[#050510]/80 p-4 text-xs leading-relaxed text-slate-300">
          <div className="mb-2 flex items-center gap-2 font-semibold text-[#EAF6FF]">
            <Terminal className="h-4 w-4 text-[#A855F7]" />
            <span>Hướng dẫn khởi chạy hệ thống gốc trên máy tính (theo HUONG_DAN.txt)</span>
          </div>
          <ol className="list-decimal space-y-1.5 pl-4">
            <li>
              Chạy tệp <code className="font-mono-tabular text-[#00F5FF]">start_nexus.bat</code> tại thư mục gốc{' '}
              <code className="font-mono-tabular">NHOM21_DETAI</code>, hoặc chạy lệnh trong{' '}
              <code className="font-mono-tabular">Nexus_Unified</code>:
              <div className="mt-1 rounded-lg border border-white/10 bg-black/50 px-3 py-1.5 font-mono-tabular text-[11px] text-[#00F5FF]">
                .venv\Scripts\python.exe server.py
              </div>
            </li>
            <li>
              Sau khi máy chủ chạy tại <code className="font-mono-tabular">http://127.0.0.1:8765/</code>, bấm nút
              kiểm tra kết nối bên dưới hoặc truy cập trực tiếp trên trình duyệt cục bộ.
            </li>
          </ol>
        </div>

        {probeStatus === 'online' && (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-2.5 text-xs text-emerald-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>Đã phát hiện máy chủ cục bộ 127.0.0.1:8765 đang hoạt động.</span>
            </div>
            <a
              href={targetUrl}
              target="_top"
              rel="noreferrer"
              className="shrink-0 rounded-lg bg-emerald-400 px-3 py-1.5 font-semibold text-slate-950 transition hover:bg-emerald-300"
            >
              Truy cập ngay
            </a>
          </div>
        )}

        {probeStatus === 'offline' && (
          <div className="mt-3 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
            Chưa kết nối được tới <span className="font-mono-tabular">127.0.0.1:8765</span> từ trình duyệt hiện tại.
            Nếu bạn đang xem bản Preview trực tuyến, hãy chạy <code className="font-mono-tabular">start_nexus.bat</code>{' '}
            trên máy cá nhân để mở phân hệ SQLite.
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={handleProbeServer}
            disabled={checking}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-[#EAF6FF] transition hover:border-[#00F5FF]/50 hover:bg-white/10 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
            <span>{checking ? 'Đang kiểm tra...' : 'Kiểm tra 127.0.0.1:8765'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenDanceStudio();
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#A855F7] via-[#2563EB] to-[#00F5FF] px-4 py-2.5 text-xs font-bold text-[#050510] shadow-[0_0_24px_rgba(0,245,255,0.3)] transition hover:brightness-110"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Mở Nexus Dance Studio</span>
          </button>
        </div>
      </div>
    </div>
  );
};
