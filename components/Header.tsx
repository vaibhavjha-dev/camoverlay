"use client";

interface Props {
  isActive: boolean;
  isPiPActive: boolean;
}

/**
 * Header — slim top bar with a logo mark and a live status pill.
 * The pill turns cyan when the camera is on and violet when PiP is open.
 */
export default function Header({ isActive, isPiPActive }: Props) {
  return (
    <header className="flex items-center justify-between px-4 lg:px-8 py-4 border-b border-slate-800/60 backdrop-blur-sm">
      <div className="flex items-center gap-3">
        <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-violet-500 grid place-items-center shadow-lg shadow-cyan-500/20">
          <span className="text-slate-950 font-black text-lg leading-none">C</span>
          <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-slate-950" />
        </div>
        <div>
          <h1 className="text-base lg:text-lg font-semibold tracking-tight">
            CamOverlay
          </h1>
          <p className="text-xs text-slate-500 hidden sm:block">
            Floating webcam for screen recording — no installs.
          </p>
        </div>
      </div>

      <StatusPill isActive={isActive} isPiPActive={isPiPActive} />
    </header>
  );
}

function StatusPill({ isActive, isPiPActive }: Props) {
  let label = "Idle";
  let dot = "bg-slate-500";
  let ring = "ring-slate-700";
  if (isPiPActive) {
    label = "Floating";
    dot = "bg-violet-400 animate-pulse";
    ring = "ring-violet-500/40";
  } else if (isActive) {
    label = "Live";
    dot = "bg-emerald-400 animate-pulse";
    ring = "ring-emerald-500/40";
  }
  return (
    <div
      className={`flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/70 ring-1 ${ring} text-xs font-medium`}
    >
      <span className={`w-2 h-2 rounded-full ${dot}`} />
      <span className="text-slate-200">{label}</span>
    </div>
  );
}
