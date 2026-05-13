"use client";

import { SIZE_PRESETS, type Shape } from "@/lib/types";
import type { UseWebcamResult } from "@/hooks/useWebcam";
import type { UsePictureInPictureResult } from "@/hooks/usePictureInPicture";

interface Props {
  shape: Shape;
  setShape: (s: Shape) => void;
  size: number;
  setSize: (n: number) => void;
  opacity: number;
  setOpacity: (n: number) => void;
  cam: UseWebcamResult;
  pip: UsePictureInPictureResult;
  onTogglePip: () => void;
}

/**
 * ControlPanel — the floating sidebar of controls. Each section is a small
 * card so users can scan top-to-bottom: power → device → shape → size →
 * opacity → float.
 */
export default function ControlPanel({
  shape,
  setShape,
  size,
  setSize,
  opacity,
  setOpacity,
  cam,
  pip,
  onTogglePip,
}: Props) {
  return (
    <aside className="lg:sticky lg:top-4 lg:self-start w-full lg:max-w-[360px] flex flex-col gap-4">
      {/* Power */}
      <Card title="Camera">
        <div className="flex items-center gap-2">
          {cam.isActive ? (
            <button
              type="button"
              onClick={cam.stop}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 ring-1 ring-rose-500/30 text-rose-200 font-medium text-sm transition"
            >
              <SquareIcon /> Stop camera
            </button>
          ) : (
            <button
              type="button"
              onClick={() => cam.start(cam.selectedDeviceId ?? undefined)}
              disabled={cam.isStarting}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-br from-cyan-400 to-violet-500 text-slate-950 font-semibold text-sm shadow-lg shadow-cyan-500/30 hover:brightness-110 active:scale-[0.98] transition disabled:opacity-60 disabled:cursor-wait"
            >
              {cam.isStarting ? <Spinner /> : <PlayIcon />}
              {cam.isStarting ? "Starting…" : "Start camera"}
            </button>
          )}
        </div>
        {/* Device picker (visible when we know about >1 device) */}
        {cam.devices.length > 1 && (
          <label className="block mt-3 text-xs text-slate-400">
            <span className="block mb-1.5 font-medium text-slate-300">Source</span>
            <select
              value={cam.selectedDeviceId ?? ""}
              onChange={(e) => cam.selectDevice(e.target.value)}
              className="w-full appearance-none bg-slate-950/60 border border-slate-800 hover:border-slate-700 focus:border-cyan-400/60 focus:outline-none text-slate-200 text-sm rounded-lg px-3 py-2 transition"
            >
              {cam.devices.map((d) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label || `Camera ${d.deviceId.slice(0, 6)}`}
                </option>
              ))}
            </select>
          </label>
        )}
      </Card>

      {/* Shape */}
      <Card title="Shape">
        <div className="grid grid-cols-2 gap-2">
          <ShapeButton
            active={shape === "rectangle"}
            onClick={() => setShape("rectangle")}
            label="Rectangle"
            icon={
              <div className="w-6 h-3.5 rounded-md ring-2 ring-current" />
            }
          />
          <ShapeButton
            active={shape === "circle"}
            onClick={() => setShape("circle")}
            label="Circle"
            icon={<div className="w-5 h-5 rounded-full ring-2 ring-current" />}
          />
        </div>
      </Card>

      {/* Size */}
      <Card title="Size" trailing={<code className="text-[11px] text-slate-500">{size}px</code>}>
        <input
          type="range"
          min={160}
          max={800}
          step={1}
          value={size}
          onChange={(e) => setSize(Number(e.target.value))}
          className="w-full"
          aria-label="Preview size"
        />
        <div className="mt-3 grid grid-cols-4 gap-1.5">
          {SIZE_PRESETS.map((p) => {
            const isActive = size === p.value;
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => setSize(p.value)}
                className={`py-1.5 rounded-lg text-xs font-medium transition ${
                  isActive
                    ? "bg-cyan-400/15 text-cyan-200 ring-1 ring-cyan-400/40"
                    : "bg-slate-900/60 text-slate-400 ring-1 ring-slate-800 hover:text-slate-200 hover:ring-slate-700"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Opacity */}
      <Card title="Opacity" trailing={<code className="text-[11px] text-slate-500">{Math.round(opacity * 100)}%</code>}>
        <input
          type="range"
          min={0.2}
          max={1}
          step={0.01}
          value={opacity}
          onChange={(e) => setOpacity(Number(e.target.value))}
          className="w-full"
          aria-label="Preview opacity"
        />
      </Card>

      {/* Floating mode */}
      <Card title="Floating window">
        <button
          type="button"
          onClick={onTogglePip}
          disabled={!cam.isActive || !pip.isSupported}
          className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm transition disabled:opacity-50 disabled:cursor-not-allowed ${
            pip.isActive
              ? "bg-violet-500/15 ring-1 ring-violet-500/40 text-violet-200 hover:bg-violet-500/25"
              : "bg-slate-100 text-slate-950 hover:bg-white shadow-lg shadow-slate-100/10 active:scale-[0.98]"
          }`}
          title={
            !pip.isSupported
              ? "Picture-in-Picture isn't supported in this browser"
              : !cam.isActive
                ? "Start the camera first"
                : pip.isActive
                  ? "Close the floating window"
                  : "Pop the webcam into a floating window"
          }
        >
          <FloatIcon />
          {pip.isActive ? "Close floating window" : "Float on top"}
        </button>
        <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
          {pip.isSupported
            ? "Pops a small window that stays above other apps — ideal for screen recording."
            : "Picture-in-Picture isn't supported here. Try the latest Chrome, Edge, or Safari on desktop."}
        </p>
      </Card>

      <footer className="text-center text-[11px] text-slate-600 pt-1">
        Everything runs locally. Nothing leaves your browser.
      </footer>
    </aside>
  );
}

// ─── Building blocks ─────────────────────────────────────────────────────────

function Card({
  title,
  trailing,
  children,
}: {
  title: string;
  trailing?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl bg-slate-900/40 backdrop-blur border border-slate-800/80 p-4">
      <header className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</h3>
        {trailing}
      </header>
      {children}
    </section>
  );
}

function ShapeButton({
  active,
  onClick,
  label,
  icon,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  icon: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-center gap-2 py-3 rounded-xl ring-1 transition ${
        active
          ? "bg-cyan-400/10 ring-cyan-400/50 text-cyan-200"
          : "bg-slate-950/40 ring-slate-800 hover:ring-slate-700 text-slate-400 hover:text-slate-200"
      }`}
      aria-pressed={active}
    >
      <span className="text-current">{icon}</span>
      <span className="text-xs font-medium">{label}</span>
    </button>
  );
}

// ─── Icons ───────────────────────────────────────────────────────────────────

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

function SquareIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor">
      <rect x="6" y="6" width="12" height="12" rx="1.5" />
    </svg>
  );
}

function FloatIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2}>
      <rect x="3" y="4" width="18" height="14" rx="2.5" />
      <rect x="12" y="11" width="7" height="5" rx="1" fill="currentColor" stroke="none" />
    </svg>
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
