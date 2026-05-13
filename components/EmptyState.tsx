"use client";

interface Props {
  onStart: () => void;
  isStarting: boolean;
}

/** EmptyState — large CTA shown when no stream is active and no error is present. */
export default function EmptyState({ onStart, isStarting }: Props) {
  return (
    <div className="absolute inset-0 grid place-items-center p-6 pointer-events-none">
      <div className="pointer-events-auto text-center max-w-md animate-fade-in">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-violet-500/20 ring-1 ring-cyan-400/30 grid place-items-center">
          <svg viewBox="0 0 24 24" className="w-8 h-8 text-cyan-300" fill="none" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" />
          </svg>
        </div>
        <h2 className="mt-5 text-2xl font-semibold tracking-tight">Ready when you are</h2>
        <p className="mt-2 text-sm text-slate-400">
          Start your camera, choose a shape, then click <span className="text-slate-200 font-medium">Float</span> to pop a
          window that stays on top while you record.
        </p>
        <button
          type="button"
          onClick={onStart}
          disabled={isStarting}
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-br from-cyan-400 to-violet-500 text-slate-950 font-semibold shadow-lg shadow-cyan-500/30 hover:shadow-cyan-500/50 hover:brightness-110 active:scale-[0.98] transition disabled:opacity-60 disabled:cursor-wait"
        >
          {isStarting ? (
            <>
              <Spinner />
              Starting…
            </>
          ) : (
            <>
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
              Start camera
            </>
          )}
        </button>
        <p className="mt-3 text-[11px] text-slate-500">We never record or upload — everything is local to your browser.</p>
      </div>
    </div>
  );
}

function Spinner() {
  return (
    <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity="0.25" />
      <path d="M22 12a10 10 0 00-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
