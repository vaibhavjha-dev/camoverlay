/**
 * Shape modes for the webcam preview.
 * - "rectangle": classic 16:9 rounded card
 * - "circle":    perfect circle (1:1) — also clipped into the PiP capture
 */
export type Shape = "circle" | "rectangle";

/** Standardised webcam errors surfaced to the UI. */
export type WebcamError =
  | { type: "permission_denied"; message: string }
  | { type: "no_device"; message: string }
  | { type: "in_use"; message: string }
  | { type: "unsupported"; message: string }
  | { type: "unknown"; message: string };

/** Size presets exposed in the control panel. */
export const SIZE_PRESETS = [
  { label: "S", value: 200 },
  { label: "M", value: 320 },
  { label: "L", value: 480 },
  { label: "XL", value: 640 },
] as const;
