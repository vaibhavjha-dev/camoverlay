"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Shape } from "@/lib/types";

interface RenderOptions {
  shape: Shape;
  /** Horizontal mirror — selfie-style. */
  mirror: boolean;
}

export interface UsePictureInPictureResult {
  /** True if the browser advertises PiP support. */
  isSupported: boolean;
  /** True while the PiP window is on-screen. */
  isActive: boolean;
  /** Register the <video> the user sees — used as the canvas source. */
  setSourceVideo: (v: HTMLVideoElement | null) => void;
  /** Live-update render options (shape changes show up in PiP immediately). */
  setOptions: (opts: Partial<RenderOptions>) => void;
  /** Open the PiP window. Idempotent. */
  enable: () => Promise<void>;
  /** Close the PiP window. Idempotent. */
  disable: () => Promise<void>;
}

/**
 * usePictureInPicture — feed a shape-clipped canvas into the browser PiP window.
 *
 * Why the canvas indirection?
 *   The OS-level PiP window is always rectangular. If we PiP'd the raw <video>
 *   directly, the "circle" shape would only apply in-page, not in the floating
 *   window. By drawing each video frame into a canvas (with circular clip when
 *   requested) and pumping that canvas through `captureStream()`, we get a
 *   circular face cut-out in the actual PiP window — which is what creators see
 *   in their screen recordings.
 */
export function usePictureInPicture(): UsePictureInPictureResult {
  const [isActive, setIsActive] = useState(false);
  const [isSupported, setIsSupported] = useState(false);

  // Source video the user sees (the visible preview).
  const sourceVideoRef = useRef<HTMLVideoElement | null>(null);

  // Internal pipeline: canvas → captureStream → hidden <video> → requestPictureInPicture.
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bridgeVideoRef = useRef<HTMLVideoElement | null>(null);
  const capturedStreamRef = useRef<MediaStream | null>(null);

  // Drawing options (read inside the rAF loop via ref so updates are live).
  const optionsRef = useRef<RenderOptions>({ shape: "rectangle", mirror: true });
  const rafRef = useRef<number | null>(null);

  const stopRenderLoop = useCallback(() => {
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  // One-time setup: create the canvas + hidden bridge <video>.
  useEffect(() => {
    if (typeof document === "undefined") return;
    setIsSupported(!!document.pictureInPictureEnabled);

    canvasRef.current = document.createElement("canvas");

    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.autoplay = true;
    v.className = "pip-bridge-video";
    document.body.appendChild(v);
    bridgeVideoRef.current = v;

    const onLeave = () => {
      setIsActive(false);
      stopRenderLoop();
    };
    v.addEventListener("leavepictureinpicture", onLeave);

    return () => {
      v.removeEventListener("leavepictureinpicture", onLeave);
      stopRenderLoop();
      capturedStreamRef.current?.getTracks().forEach((t) => t.stop());
      capturedStreamRef.current = null;
      if (v.parentNode) v.parentNode.removeChild(v);
      bridgeVideoRef.current = null;
      canvasRef.current = null;
    };
  }, [stopRenderLoop]);

  /** Continuously copy frames from <video> → <canvas> with shape clip + mirror. */
  const startRenderLoop = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const draw = () => {
      const v = sourceVideoRef.current;
      const { shape, mirror } = optionsRef.current;

      // Wait until the source has dimensions.
      if (!v || v.readyState < 2 || !v.videoWidth) {
        rafRef.current = requestAnimationFrame(draw);
        return;
      }

      // Adjust canvas size to match the chosen shape.
      const target = shape === "circle" ? { w: 480, h: 480 } : { w: 640, h: 360 };
      if (canvas.width !== target.w || canvas.height !== target.h) {
        canvas.width = target.w;
        canvas.height = target.h;
      }

      ctx.save();
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Clip to a circle when requested. The PiP frame stays a rectangle,
      // but anything outside the circle is transparent (renders black on most
      // compositors — which still reads as a circular face in screen recordings).
      if (shape === "circle") {
        ctx.beginPath();
        ctx.arc(canvas.width / 2, canvas.height / 2, canvas.width / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
      }

      // Selfie mirror (does not affect the underlying MediaStream).
      if (mirror) {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }

      // Cover-fit the source video into the canvas (avoids letterboxing).
      const vw = v.videoWidth;
      const vh = v.videoHeight;
      const scale = Math.max(canvas.width / vw, canvas.height / vh);
      const dw = vw * scale;
      const dh = vh * scale;
      const dx = (canvas.width - dw) / 2;
      const dy = (canvas.height - dh) / 2;
      ctx.drawImage(v, dx, dy, dw, dh);

      ctx.restore();
      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
  }, []);

  const setSourceVideo = useCallback((v: HTMLVideoElement | null) => {
    sourceVideoRef.current = v;
  }, []);

  const setOptions = useCallback((opts: Partial<RenderOptions>) => {
    optionsRef.current = { ...optionsRef.current, ...opts };
  }, []);

  const enable = useCallback(async () => {
    const canvas = canvasRef.current;
    const bridge = bridgeVideoRef.current;
    if (!canvas || !bridge || !sourceVideoRef.current) return;
    if (!document.pictureInPictureEnabled) return;
    if (document.pictureInPictureElement) return; // already up

    try {
      // Prime canvas dims so captureStream emits frames immediately.
      const { shape } = optionsRef.current;
      const target = shape === "circle" ? { w: 480, h: 480 } : { w: 640, h: 360 };
      canvas.width = target.w;
      canvas.height = target.h;

      startRenderLoop();

      // First activation only: wire canvas → bridge <video>.
      if (!capturedStreamRef.current) {
        const captured = canvas.captureStream(30);
        capturedStreamRef.current = captured;
        bridge.srcObject = captured;
      }
      // play() must resolve before requestPictureInPicture.
      await bridge.play().catch(() => {});
      await bridge.requestPictureInPicture();
      setIsActive(true);
    } catch (err) {
      // Surface but don't throw — the UI can still recover.
      console.warn("Failed to enter PiP:", err);
      stopRenderLoop();
      setIsActive(false);
    }
  }, [startRenderLoop, stopRenderLoop]);

  const disable = useCallback(async () => {
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      }
    } catch {
      // ignored
    }
    stopRenderLoop();
    setIsActive(false);
  }, [stopRenderLoop]);

  return { isSupported, isActive, setSourceVideo, setOptions, enable, disable };
}
