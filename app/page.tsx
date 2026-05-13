"use client";

import { useEffect, useRef, useState } from "react";
import { useWebcam } from "@/hooks/useWebcam";
import { usePictureInPicture } from "@/hooks/usePictureInPicture";
import type { Shape } from "@/lib/types";
import Header from "@/components/Header";
import WebcamPreview from "@/components/WebcamPreview";
import ControlPanel from "@/components/ControlPanel";
import ErrorBanner from "@/components/ErrorBanner";
import EmptyState from "@/components/EmptyState";

/**
 * The main composition. Holds the small amount of UI state (shape, size, opacity)
 * and wires the two hooks together. PiP options are pushed down to the hook so
 * the canvas renderer can react live to shape changes.
 */
export default function HomePage() {
  const cam = useWebcam();
  const pip = usePictureInPicture();

  const [shape, setShape] = useState<Shape>("rectangle");
  const [size, setSize] = useState<number>(320);
  const [opacity, setOpacity] = useState<number>(1);

  const stageRef = useRef<HTMLDivElement>(null);

  // Wire the PiP renderer to the visible <video> element + current shape.
  useEffect(() => {
    pip.setSourceVideo(cam.videoRef.current);
  }, [pip, cam.videoRef, cam.stream]);

  useEffect(() => {
    pip.setOptions({ shape, mirror: true });
  }, [pip, shape]);

  // If the user stops the camera while PiP is open, close PiP too.
  useEffect(() => {
    if (!cam.isActive && pip.isActive) {
      void pip.disable();
    }
  }, [cam.isActive, pip]);

  const togglePip = async () => {
    if (pip.isActive) await pip.disable();
    else await pip.enable();
  };

  return (
    <main className="min-h-screen flex flex-col">
      <Header isActive={cam.isActive} isPiPActive={pip.isActive} />

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-4 lg:gap-6 p-4 lg:p-6">
        {/* Stage — the workbench where the preview can be dragged + resized */}
        <section
          ref={stageRef}
          className="relative rounded-3xl bg-slate-900/30 backdrop-blur-sm border border-slate-800/70 overflow-hidden min-h-[60vh] lg:min-h-[calc(100vh-7rem)]"
        >
          {/* Decorative grid */}
          <div
            aria-hidden
            className="absolute inset-0 opacity-[0.08]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(148,163,184,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.5) 1px, transparent 1px)",
              backgroundSize: "32px 32px",
            }}
          />

          {/* Empty / error states */}
          {!cam.isActive && !cam.error && (
            <EmptyState
              onStart={() => cam.start(cam.selectedDeviceId ?? undefined)}
              isStarting={cam.isStarting}
            />
          )}
          {cam.error && (
            <ErrorBanner
              error={cam.error}
              onRetry={() => cam.start(cam.selectedDeviceId ?? undefined)}
            />
          )}

          {/* The webcam preview (always mounted so the <video> ref persists) */}
          <WebcamPreview
            videoRef={cam.videoRef}
            shape={shape}
            size={size}
            opacity={opacity}
            isActive={cam.isActive}
            boundsRef={stageRef}
            onResize={setSize}
          />

          {/* Floating hint when PiP is open */}
          {pip.isActive && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 animate-fade-in px-3 py-1.5 rounded-full bg-violet-500/20 ring-1 ring-violet-400/40 backdrop-blur text-xs text-violet-100">
              Floating window is live — switch to any app to record.
            </div>
          )}
        </section>

        <ControlPanel
          shape={shape}
          setShape={setShape}
          size={size}
          setSize={setSize}
          opacity={opacity}
          setOpacity={setOpacity}
          cam={cam}
          pip={pip}
          onTogglePip={togglePip}
        />
      </div>
    </main>
  );
}
