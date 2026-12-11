import { describe, expect, it } from 'vitest';
import {
  AutoOrientationStabilizer,
  estimateFaceTiltDegrees,
} from '../src/domain/orientationHelper';
import type { FaceLandmarkPoint } from '../src/domain/types';

function makeLandmarks(forehead: FaceLandmarkPoint, chin: FaceLandmarkPoint): FaceLandmarkPoint[] {
  const pts: FaceLandmarkPoint[] = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5 }));
  pts[10] = forehead;
  pts[152] = chin;
  return pts;
}

describe('orientationHelper', () => {
  it('estimates ~0° for an upright face (forehead above chin)', () => {
    const pts = makeLandmarks({ x: 0.5, y: 0.25 }, { x: 0.5, y: 0.75 });
    expect(estimateFaceTiltDegrees(pts)).toBeCloseTo(0, 1);
  });

  it('estimates +90° clockwise correction when face lies sideways with chin to the right', () => {
    const pts = makeLandmarks({ x: 0.25, y: 0.5 }, { x: 0.75, y: 0.5 });
    expect(estimateFaceTiltDegrees(pts)).toBeCloseTo(90, 1);
  });

  it('estimates -90° correction when face lies sideways with chin to the left', () => {
    const pts = makeLandmarks({ x: 0.75, y: 0.5 }, { x: 0.25, y: 0.5 });
    expect(estimateFaceTiltDegrees(pts)).toBeCloseTo(-90, 1);
  });

  it('estimates 180° correction for an upside-down face', () => {
    const pts = makeLandmarks({ x: 0.5, y: 0.75 }, { x: 0.5, y: 0.25 });
    expect(Math.abs(estimateFaceTiltDegrees(pts) ?? 0)).toBeCloseTo(180, 1);
  });

  it('ignores normal head tilt under 35° so rPPG frames remain undisturbed', () => {
    const stabilizer = new AutoOrientationStabilizer();
    // ~15° natural head tilt
    const slightTilt = makeLandmarks({ x: 0.5, y: 0.25 }, { x: 0.63, y: 0.75 });
    for (let i = 0; i < 10; i++) {
      const res = stabilizer.update(slightTilt, 1000 + i * 100);
      expect(res.changed).toBe(false);
    }
    expect(stabilizer.getAngleDeg()).toBe(0);
  });

  it('debounces 6 sideways frames, snaps to native cardinal 90°/270°, and enforces 4s cooldown', () => {
    const stabilizer = new AutoOrientationStabilizer();
    const sidewaysLeft = makeLandmarks({ x: 0.75, y: 0.5 }, { x: 0.25, y: 0.5 });

    for (let i = 0; i < 5; i++) {
      const res = stabilizer.update(sidewaysLeft, 1000 + i * 100);
      expect(res.changed).toBe(false);
    }

    const sixth = stabilizer.update(sidewaysLeft, 1600);
    expect(sixth.changed).toBe(true);
    expect(sixth.angleDeg).toBe(270);

    // Within 4000ms settle cooldown, further tilted frames do not re-trigger
    const duringCooldown = stabilizer.update(sidewaysLeft, 3500);
    expect(duringCooldown.changed).toBe(false);
  });
});
