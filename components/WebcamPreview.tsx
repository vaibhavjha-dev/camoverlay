"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { Shape } from "@/lib/types";

interface Props {
  videoRef: RefObject<HTMLVideoElement | null>;
  shape: Shape;
  /** Width in CSS pixels. Circle uses width = height; rectangle is 16:9. */
  size: number;
  /** 0..1 opacity. */
  opacity: number;
  /** When false, the preview is hidden. */
  isActive: boolean;
  /** The element whose bounds the preview is clamped to (the stage). */
  boundsRef: RefObject<HTMLDivElement | null>;
  /** Called when the user drags the corner handle. */
  onResize: (next: number) => void;
}

const MIN_SIZE = 160;
const MAX_SIZE = 800;

/**
 * WebcamPreview — the in-page preview surface. The user can:
 *  - Drag it anywhere inside the stage (clamped to bounds).
 *  - Resize it from the bottom-right corner handle.
 *  - See it as a circle or a 16:9 rectangle with adjustable opacity.
 *
 * The PiP window has its own canvas-based renderer; this preview is purely
 * visual / for layout purposes before "going floating".
 */
export default function WebcamPreview({
  videoRef,
  shape,
  size,
  opacity,
  isActive,
  boundsRef,
  onResize,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: 32, y: 32 });
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);

  // Held during a pointer-drag — refs avoid re-renders on every move.
  const dragOffset = useRef<{ x: number; y: number; startX: number; startY: number } | null>(null);
  const resizeOffset = useRef<{ startX: number; startSize: number } | null>(null);

  /** Re-clamp position after the container size or stage size changes. */
  useEffect(() => {
    const bounds = boundsRef.current?.getBoundingClientRect();
    const c = containerRef.current?.getBoundingClientRect();
    if (!bounds || !c) return;
    setPos((p) => ({
      x: Math.max(0, Math.min(p.x, bounds.width - c.width)),
      y: Math.max(0, Math.min(p.y, bounds.height - c.height)),
    }));
  }, [size, shape, boundsRef]);

  // ─── Drag ────────────────────────────────────────────────────────────────
  const onDragStart = useCallback(
    (e: React.PointerEvent) => {
      // Skip drag if the user grabbed the resize handle.
      if ((e.target as HTMLElement).dataset.handle === "resize") return;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      dragOffset.current = { startX: e.clientX, startY: e.clientY, x: pos.x, y: pos.y };
      setIsDragging(true);
    },
    [pos.x, pos.y],
  );

  const onDragMove = useCallback(
    (e: React.PointerEvent) => {
      if (!dragOffset.current) return;
      const bounds = boundsRef.current?.getBoundingClientRect();
      const c = containerRef.current?.getBoundingClientRect();
      if (!bounds || !c) return;
      const dx = e.clientX - dragOffset.current.startX;
      const dy = e.clientY - dragOffset.current.startY;
      let nx = dragOffset.current.x + dx;
      let ny = dragOffset.current.y + dy;
      // Clamp inside the stage so the preview can't be lost off-screen.
      nx = Math.max(0, Math.min(nx, bounds.width - c.width));
      ny = Math.max(0, Math.min(ny, bounds.height - c.height));
      setPos({ x: nx, y: ny });
    },
    [boundsRef],
  );

  const onDragEnd = useCallback((e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    dragOffset.current = null;
    setIsDragging(false);
  }, []);

  // ─── Resize ──────────────────────────────────────────────────────────────
  const onResizeStart = useCallback(
    (e: React.PointerEvent) => {
      e.stopPropagation();
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
      resizeOffset.current = { startX: e.clientX, startSize: size };
      setIsResizing(true);
    },
    [size],
  );

  const onResizeMove = useCallback(
    (e: React.PointerEvent) => {
      if (!resizeOffset.current) return;
      e.stopPropagation();
      const dx = e.clientX - resizeOffset.current.startX;
      const next = Math.min(MAX_SIZE, Math.max(MIN_SIZE, resizeOffset.current.startSize + dx));
      onResize(next);
    },
    [onResize],
  );

  const onResizeEnd = useCallback((e: React.PointerEvent) => {
    e.stopPropagation();
    (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    resizeOffset.current = null;
    setIsResizing(false);
  }, []);

  // Render size depends on shape: circle is 1:1, rectangle is 16:9.
  const width = size;
  const height = shape === "circle" ? size : Math.round(size * (9 / 16));

  return (
    <div
      ref={containerRef}
      // Always rendered so the <video> ref stays mounted (and the stream keeps flowing
      // into it). We just hide it when inactive — this avoids re-attach flicker.
      className="absolute select-none touch-none"
      style={{
        left: pos.x,
        top: pos.y,
        width,
        height,
        opacity: isActive ? opacity : 0,
        visibility: isActive ? "visible" : "hidden",
        transition: isDragging || isResizing ? "none" : "width 180ms ease, height 180ms ease, opacity 180ms ease",
      }}
      onPointerDown={onDragStart}
      onPointerMove={onDragMove}
      onPointerUp={onDragEnd}
      onPointerCancel={onDragEnd}
    >
      <div
        className={`relative w-full h-full overflow-hidden bg-black ring-1 ring-white/10 ${
          shape === "circle" ? "rounded-full" : "rounded-2xl"
        } ${isDragging ? "cursor-grabbing" : "cursor-grab"}`}
        style={{
          // Cyan glow + depth shadow.
          boxShadow:
            "0 0 0 1px rgba(34,211,238,0.15), 0 12px 30px rgba(2,6,23,0.6), 0 0 60px rgba(34,211,238,0.18)",
          transition: "border-radius 220ms ease",
        }}
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          // Mirror selfie-style. Doesn't affect the underlying MediaStream tracks.
          className="w-full h-full object-cover [transform:scaleX(-1)]"
        />

        {/* Subtle gradient overlay on hover/idle to imply interactivity */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-transparent to-white/5" />

        {/* Resize handle — bottom-right corner */}
        <button
          type="button"
          data-handle="resize"
          aria-label="Drag to resize"
          onPointerDown={onResizeStart}
          onPointerMove={onResizeMove}
          onPointerUp={onResizeEnd}
          onPointerCancel={onResizeEnd}
          className="absolute -bottom-1 -right-1 w-6 h-6 grid place-items-center rounded-full bg-slate-950 ring-2 ring-cyan-400 cursor-nwse-resize shadow-lg shadow-cyan-500/40 hover:scale-110 transition focus:outline-none focus:ring-cyan-300"
        >
          <svg viewBox="0 0 24 24" className="w-3 h-3 text-cyan-300 pointer-events-none" fill="currentColor">
            <path d="M22 22H17v-2h3v-3h2v5zM17 4h-3V2h5v5h-2V4zM4 7H2V2h5v2H4v3zm0 10h3v2H2v-5h2v3z" />
          </svg>
        </button>
      </div>
    </div>
  );
}
