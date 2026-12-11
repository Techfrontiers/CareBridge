import type { FaceLandmarkPoint } from './types';

export type RotationMode = 'auto' | 0 | 90 | 180 | 270;

export function normalize360(deg: number): number {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

export function normalize180(deg: number): number {
  let d = normalize360(deg);
  if (d > 180) d -= 360;
  return d;
}

/**
 * Estimates clockwise rotation in degrees needed to bring the detected face
 * upright, using SmartSpectra's 478-point MediaPipe FaceMesh landmarks.
 * Forehead (index 10) -> Chin (index 152) points straight down (+90° in screen
 * coordinates) when upright.
 */
export function estimateFaceTiltDegrees(landmarks: FaceLandmarkPoint[]): number | null {
  if (landmarks.length < 468) return null;

  const forehead = landmarks[10];
  const chin = landmarks[152];
  if (forehead && chin) {
    const dx = chin.x - forehead.x;
    const dy = chin.y - forehead.y;
    if (dx * dx + dy * dy > 1e-6) {
      const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
      return normalize180(90 - angleDeg);
    }
  }

  const leftEye = landmarks[33];
  const rightEye = landmarks[263];
  if (leftEye && rightEye) {
    const dx = rightEye.x - leftEye.x;
    const dy = rightEye.y - leftEye.y;
    if (dx * dx + dy * dy > 1e-6) {
      const eyeAngleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
      return normalize180(-eyeAngleDeg);
    }
  }

  return null;
}

export interface OrientationUpdateResult {
  angleDeg: number;
  changed: boolean;
  detectedTiltDeg: number | null;
}

// Cardinal-snap threshold: ignores natural head tilt (<35°) so rPPG stays untouched,
// while sideways (±90°) or upside-down (180°) cameras snap cleanly to native FrameTransform.
const CARDINAL_TILT_THRESHOLD_DEG = 35;
const REQUIRED_TILT_FRAMES = 6;
const SETTLE_COOLDOWN_MS = 4000;

/**
 * Pure debounced cardinal orientation stabilizer mapped 1:1 to SmartSpectra's
 * zero-overhead native C++ FrameTransform (0°, 90°, 180°, 270°).
 */
export class AutoOrientationStabilizer {
  private currentAngleDeg = 0;
  private consecutiveTilted = 0;
  private pendingDeltaSum = 0;
  private lastAdjustMs = -SETTLE_COOLDOWN_MS;

  public getAngleDeg(): number {
    return this.currentAngleDeg;
  }

  public setManualAngle(deg: number): void {
    this.currentAngleDeg = normalize360(Math.round(deg / 90) * 90);
    this.consecutiveTilted = 0;
    this.pendingDeltaSum = 0;
  }

  public reset(): void {
    this.currentAngleDeg = 0;
    this.consecutiveTilted = 0;
    this.pendingDeltaSum = 0;
    this.lastAdjustMs = -SETTLE_COOLDOWN_MS;
  }

  public update(landmarks: FaceLandmarkPoint[], nowMs: number): OrientationUpdateResult {
    const tilt = estimateFaceTiltDegrees(landmarks);
    if (tilt === null) {
      return { angleDeg: this.currentAngleDeg, changed: false, detectedTiltDeg: null };
    }

    if (Math.abs(tilt) < CARDINAL_TILT_THRESHOLD_DEG) {
      this.consecutiveTilted = 0;
      this.pendingDeltaSum = 0;
      return { angleDeg: this.currentAngleDeg, changed: false, detectedTiltDeg: tilt };
    }

    if (nowMs - this.lastAdjustMs < SETTLE_COOLDOWN_MS) {
      return { angleDeg: this.currentAngleDeg, changed: false, detectedTiltDeg: tilt };
    }

    this.consecutiveTilted += 1;
    this.pendingDeltaSum += tilt;

    if (this.consecutiveTilted < REQUIRED_TILT_FRAMES) {
      return { angleDeg: this.currentAngleDeg, changed: false, detectedTiltDeg: tilt };
    }

    const avgTilt = this.pendingDeltaSum / this.consecutiveTilted;
    const candidate = normalize360(Math.round((this.currentAngleDeg + avgTilt) / 90) * 90);

    this.consecutiveTilted = 0;
    this.pendingDeltaSum = 0;

    if (candidate === this.currentAngleDeg) {
      return { angleDeg: this.currentAngleDeg, changed: false, detectedTiltDeg: tilt };
    }

    this.currentAngleDeg = candidate;
    this.lastAdjustMs = nowMs;

    return {
      angleDeg: this.currentAngleDeg,
      changed: true,
      detectedTiltDeg: tilt,
    };
  }
}
