import { describe, expect, it } from 'vitest';
import { evaluatePacer } from '../src/domain/pacerEngine';

describe('pacerEngine', () => {
  it('evaluates Coherent Calm 5.5s inhale / 5.5s exhale phases', () => {
    const inhale = evaluatePacer('coherent', 2000);
    expect(inhale.phase).toBe('inhale');
    expect(inhale.targetExpansion).toBeGreaterThan(0.2);
    expect(inhale.targetExpansion).toBeLessThanOrEqual(1);

    const exhale = evaluatePacer('coherent', 7500);
    expect(exhale.phase).toBe('exhale');
    expect(exhale.cycleCount).toBe(0);

    const secondCycle = evaluatePacer('coherent', 12_000);
    expect(secondCycle.cycleCount).toBe(1);
  });

  it('evaluates Box 4-4-4-4 hold phases', () => {
    expect(evaluatePacer('box', 5000).phase).toBe('hold-in');
    expect(evaluatePacer('box', 14_000).phase).toBe('hold-out');
  });

  it('returns observe phase in Free Observation mode', () => {
    const free = evaluatePacer('free', 9000);
    expect(free.phase).toBe('observe');
    expect(free.secondsRemaining).toBe(0);
  });
});
