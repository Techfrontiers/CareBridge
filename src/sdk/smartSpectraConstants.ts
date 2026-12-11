/**
 * Exact numeric MetricType values from `@smartspectra/node-sdk` v3.5.0.
 * Explicitly excludes unavailable metrics (3, 4, 5, 6, 7) which cause
 * `start()` to fail with `kConfigurationFailed`.
 */
export const CareBridgeMetricType = {
  CHEST_BREATHING: 0,
  ABDOMEN_BREATHING: 1,
  BREATHING_RATE: 2,
  FACE_LANDMARKS: 11,
  BLINKING: 12,
  TALKING: 13,
  EXPRESSIONS: 14,
  PULSE_RATE: 15,
  ARTERIAL_PRESSURE_TRACE: 16,
  HRV: 17,
} as const;

export const CAREBRIDGE_REQUESTED_METRICS: number[] = [
  CareBridgeMetricType.CHEST_BREATHING,
  CareBridgeMetricType.ABDOMEN_BREATHING,
  CareBridgeMetricType.BREATHING_RATE,
  CareBridgeMetricType.FACE_LANDMARKS,
  CareBridgeMetricType.BLINKING,
  CareBridgeMetricType.TALKING,
  CareBridgeMetricType.EXPRESSIONS,
  CareBridgeMetricType.PULSE_RATE,
  CareBridgeMetricType.ARTERIAL_PRESSURE_TRACE,
  CareBridgeMetricType.HRV,
];

/** Exact numeric FrameTransform values from `@smartspectra/node-sdk` v3.5.0. */
export const CareBridgeFrameTransform = {
  kNone: 0,
  kRotate90CW: 1,
  kRotate90CCW: 2,
  kRotate180: 3,
} as const;

export type CareBridgeFrameTransformValue =
  (typeof CareBridgeFrameTransform)[keyof typeof CareBridgeFrameTransform];

export function angleToFrameTransform(deg: number): CareBridgeFrameTransformValue {
  const norm = ((Math.round(deg / 90) * 90) % 360 + 360) % 360;
  if (norm === 90) return CareBridgeFrameTransform.kRotate90CW;
  if (norm === 180) return CareBridgeFrameTransform.kRotate180;
  if (norm === 270) return CareBridgeFrameTransform.kRotate90CCW;
  return CareBridgeFrameTransform.kNone;
}

export const ProcessingStatusLabel: Record<number, string> = {
  0: 'Uninitialized',
  1: 'Idle',
  2: 'Starting',
  3: 'Running',
  4: 'Stopping',
  5: 'Error',
};
