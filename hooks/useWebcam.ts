"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { WebcamError } from "@/lib/types";

export interface UseWebcamResult {
  /** Attach to the <video> element that should preview the stream. */
  videoRef: React.RefObject<HTMLVideoElement | null>;
  /** The active MediaStream (null when stopped). */
  stream: MediaStream | null;
  /** True while a stream is live. */
  isActive: boolean;
  /** True while getUserMedia is in flight. */
  isStarting: boolean;
  /** Normalised, human-readable error or null. */
  error: WebcamError | null;
  /** Available video input devices (labels populate after permission). */
  devices: MediaDeviceInfo[];
  /** Currently selected device id, if known. */
  selectedDeviceId: string | null;
  /** Begin capture. Optionally select a specific device. */
  start: (deviceId?: string) => Promise<void>;
  /** Tear down all tracks. */
  stop: () => void;
  /** Switch to another device — restarts the stream when one is active. */
  selectDevice: (deviceId: string) => void;
}

/**
 * useWebcam — owns the MediaStream lifecycle.
 *
 * Responsibilities:
 *  - Request `getUserMedia` and attach the resulting stream to a <video> ref.
 *  - Surface normalised errors (permission denied, no device, in-use, ...).
 *  - Enumerate available video inputs and react to `devicechange`.
 *  - Always stop tracks on unmount so the camera light goes off.
 */
export function useWebcam(): UseWebcamResult {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<WebcamError | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);

  // Keep a ref to the latest stream so unmount cleanup never sees a stale closure.
  useEffect(() => {
    streamRef.current = stream;
  }, [stream]);

  /** Probe the device list. Labels are blank until permission is granted at least once. */
  const refreshDevices = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.enumerateDevices) return;
    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      setDevices(all.filter((d) => d.kind === "videoinput"));
    } catch {
      // ignored — we still render the start button
    }
  }, []);

  /** Tear down current tracks. Safe to call when already stopped. */
  const stop = useCallback(() => {
    setStream((current) => {
      current?.getTracks().forEach((t) => t.stop());
      return null;
    });
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  /** Request a stream. Caller may pass a deviceId to target a specific camera. */
  const start = useCallback(
    async (deviceId?: string) => {
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        setError({
          type: "unsupported",
          message: "Your browser does not expose `getUserMedia`. Try a recent Chrome, Edge, or Safari.",
        });
        return;
      }
      setIsStarting(true);
      setError(null);
      try {
        // Stop the previous stream first so we never hold two camera handles at once.
        streamRef.current?.getTracks().forEach((t) => t.stop());

        const constraints: MediaStreamConstraints = {
          video: deviceId
            ? { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
            : { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
          audio: false,
        };

        const next = await navigator.mediaDevices.getUserMedia(constraints);
        setStream(next);

        // Remember which device the browser actually gave us (it may differ from `deviceId`).
        const usedId = next.getVideoTracks()[0]?.getSettings().deviceId ?? deviceId ?? null;
        if (usedId) setSelectedDeviceId(usedId);

        // Now that permission was granted, labels become visible — refresh.
        await refreshDevices();
      } catch (err: unknown) {
        const e = err as DOMException;
        if (e?.name === "NotAllowedError" || e?.name === "SecurityError") {
          setError({
            type: "permission_denied",
            message: "Camera permission was denied. Allow access in your browser's site settings and try again.",
          });
        } else if (e?.name === "NotFoundError" || e?.name === "OverconstrainedError") {
          setError({ type: "no_device", message: "No webcam was found. Plug one in and try again." });
        } else if (e?.name === "NotReadableError") {
          setError({
            type: "in_use",
            message: "Your webcam is busy — close other apps (Zoom, Meet, etc.) and retry.",
          });
        } else {
          setError({ type: "unknown", message: e?.message || "Couldn't access the webcam." });
        }
      } finally {
        setIsStarting(false);
      }
    },
    [refreshDevices],
  );

  /** Attach the latest stream to the <video> element whenever either changes. */
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (stream && v.srcObject !== stream) {
      v.srcObject = stream;
      // play() can reject on rapid remount — swallow; the next render will retry.
      v.play().catch(() => {});
    }
    if (!stream) v.srcObject = null;
  }, [stream]);

  /** Hard-stop on unmount so the device LED goes off and other tabs can use it. */
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  /** Enumerate once on mount and follow plug/unplug events. */
  useEffect(() => {
    refreshDevices();
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.addEventListener) return;
    const handler = () => refreshDevices();
    navigator.mediaDevices.addEventListener("devicechange", handler);
    return () => navigator.mediaDevices.removeEventListener("devicechange", handler);
  }, [refreshDevices]);

  const selectDevice = useCallback(
    (id: string) => {
      setSelectedDeviceId(id);
      // Only restart if the camera is already on — otherwise we just remember the choice.
      if (streamRef.current) void start(id);
    },
    [start],
  );

  return {
    videoRef,
    stream,
    isActive: !!stream,
    isStarting,
    error,
    devices,
    selectedDeviceId,
    start,
    stop,
    selectDevice,
  };
}
