import { describe, expect, it } from 'vitest';
import { analyzeBreathingTraces } from '../src/domain/breathingAnalyzer';
import type { TimedSample } from '../src/domain/types';

function makeSineTrace(amplitude: number, count = 40): TimedSample[] {
  const out: TimedSample[] = [];
  for (let i = 0; i < count; i++) {
    out.push({
      timestampMs: 10_000 + i * 200,
      value: Math.sin((i / count) * Math.PI * 4) * amplitude,
      stable: true,
    });
  }
  return out;
}

describe('analyzeBreathingTraces', () => {
  it('returns Warming Up when there are too few samples', () => {
    const result = analyzeBreathingTraces([], []);
    expect(result.balanceLabel).toBe('Warming Up');
    expect(result.hasSufficientData).toBe(false);
  });

  it('identifies Diaphragmatic-Led (Deep) breathing when abdomen RMS dominates', () => {
    const chest = makeSineTrace(0.25);
    const abdomen = makeSineTrace(0.95);
    const result = analyzeBreathingTraces(chest, abdomen);

    expect(result.hasSufficientData).toBe(true);
    expect(result.balanceLabel).toBe('Diaphragmatic-Led (Deep)');
    expect(result.diaphragmaticPercent).toBeGreaterThanOrEqual(58);
    expect(result.chestPercent + result.diaphragmaticPercent).toBe(100);
  });

  it('identifies Chest-Led (Shallow) breathing when upper chest RMS dominates', () => {
    const chest = makeSineTrace(0.95);
    const abdomen = makeSineTrace(0.2);
    const result = analyzeBreathingTraces(chest, abdomen);

    expect(result.balanceLabel).toBe('Chest-Led (Shallow)');
    expect(result.chestPercent).toBeGreaterThanOrEqual(58);
  });

  it('identifies Balanced Chest & Belly breathing when amplitudes are similar', () => {
    const chest = makeSineTrace(0.6);
    const abdomen = makeSineTrace(0.62);
    const result = analyzeBreathingTraces(chest, abdomen);

    expect(result.balanceLabel).toBe('Balanced Chest & Belly');
  });
});
