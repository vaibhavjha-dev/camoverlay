"use client";

import type { WebcamError } from "@/lib/types";

interface Props {
  error: WebcamError;
  onRetry?: () => void;
}

/** ErrorBanner — centered, dismissible-via-retry banner for getUserMedia failures. */
export default function ErrorBanner({ error, onRetry }: Props) {
  const titleByType: Record<WebcamError["type"], string> = {
    permission_denied: "Camera permission needed",
    no_device: "No webcam detected",
    in_use: "Webcam is busy",
    unsupported: "Browser not supported",
    unknown: "Something went wrong",
  };

  return (
    <div className="absolute inset-0 grid place-items-center p-6 pointer-events-none">
      <div className="pointer-events-auto max-w-md w-full animate-fade-in rounded-2xl bg-rose-950/60 backdrop-blur border border-rose-500/30 p-5 shadow-2xl shadow-rose-900/40">
        <div className="flex items-start gap-3">
          <div className="shrink-0 mt-0.5 w-9 h-9 rounded-full bg-rose-500/20 grid place-items-center">
            <svg viewBox="0 0 24 24" className="w-5 h-5 text-rose-300" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-semibold text-rose-100">{titleByType[error.type]}</h3>
            <p className="mt-1 text-sm text-rose-200/80">{error.message}</p>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 text-xs font-medium transition"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0011.667 0l3.181-3.183m-4.991-2.696V9.348h-4.992" />
                </svg>
                Try again
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
