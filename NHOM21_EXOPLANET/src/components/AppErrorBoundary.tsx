import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  public state: State = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Đã xảy ra lỗi hiển thị không mong muốn.',
    };
  }

  public render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050510] p-6 text-[#EAF6FF]">
        <div className="w-full max-w-md rounded-2xl border border-rose-400/35 bg-[#0b1022] p-6 text-center shadow-2xl">
          <h1 className="text-lg font-bold text-[#EAF6FF]">Ứng dụng tạm gặp sự cố</h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-xl bg-gradient-to-r from-[#A855F7] via-[#2563EB] to-[#00F5FF] px-5 py-2.5 text-xs font-bold text-[#050510]"
          >
            Tải lại ứng dụng
          </button>
        </div>
      </div>
    );
  }
}
