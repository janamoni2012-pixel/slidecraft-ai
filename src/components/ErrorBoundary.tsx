import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected interface error occurred.',
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B162C] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl border border-slate-700 bg-slate-900 p-8 space-y-5">
            <p className="font-display text-lg font-bold text-white">SlideCraft AI</p>
            <h1 className="font-display text-2xl font-bold tracking-tight">
              Something interrupted the workspace
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">{this.state.message}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8] cursor-pointer"
              >
                Reload Workspace
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    window.localStorage.removeItem('slidecraft_active_deck_v1');
                  } catch {
                    // ignore
                  }
                  window.location.reload();
                }}
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                Reset Draft &amp; Reload
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
