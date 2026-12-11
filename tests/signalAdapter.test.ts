import { describe, expect, it } from 'vitest';
import {
  createEmptySnapshot,
  getWarmupStatus,
  mapValidationCode,
  mergeDecodedMetrics,
} from '../src/domain/signalAdapter';

describe('signalAdapter', () => {
  it('maps SmartSpectra ValidationCodes including kChestNotVisible (7)', () => {
    const ok = mapValidationCode(0, '', 1000);
    expect(ok.severity).toBe('ready');

    const chest = mapValidationCode(7, '', 1000);
    expect(chest.label).toBe('Chest Not Visible');
    expect(chest.severity).toBe('warn');
    expect(chest.hint).toMatch(/shoulders|chest/i);

    const noFace = mapValidationCode(1, '', 1000);
    expect(noFace.severity).toBe('blocked');
  });

  it('merges cardio, breathing, and face metrics while bounding trace buffers', () => {
    let snap = createEmptySnapshot(1000);
    snap = mergeDecodedMetrics(
      snap,
      {
        cardio: {
          pulseRate: [{ value: 71.4, confidence: 85, stable: true, timestamp: 2_000_000 }],
          arterialPressureTrace: Array.from({ length: 220 }, (_, i) => ({
            value: Math.sin(i * 0.2),
            stable: true,
            timestamp: (2000 + i) * 1000,
          })),
          hrv: [{ rmssd: 54.2, sdnn: 61.1, meanNn: 840, confidence: 72, stable: true }],
        },
        breathing: {
          rate: [{ value: 6.2, confidence: 80, stable: true }],
          upperTrace: [{ value: 0.3, stable: true }],
          lowerTrace: [{ value: 0.9, stable: true }],
        },
        face: {
          blinking: [{ detected: true, stable: true }],
          talking: [{ detected: false, stable: true }],
          expression: [
            {
              stable: true,
              scores: [
                { type: 6, confidence: 30 },
                { type: 5, confidence: 82 },
              ],
            },
          ],
        },
      },
      2000,
    );

    expect(snap.pulseRate.value).toBe(71.4);
    expect(snap.pulseRate.stable).toBe(true);
    expect(snap.hrv.rmssd).toBe(54.2);
    expect(snap.breathingRate.value).toBe(6.2);
    expect(snap.arterialTrace.length).toBeLessThanOrEqual(180);
    expect(snap.chestTrace.length).toBe(1);
    expect(snap.abdomenTrace.length).toBe(1);
    expect(snap.blinking.detected).toBe(true);
    expect(snap.dominantExpression).toBe('Happy');

    const warmup = getWarmupStatus(1000, snap, 2000);
    expect(warmup.pulsePercent).toBe(100);
    expect(warmup.breathingPercent).toBe(100);
    expect(warmup.hrvPercent).toBe(100);
  });
});
