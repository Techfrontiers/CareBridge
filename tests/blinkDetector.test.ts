import { describe, expect, it } from 'vitest';
import { BlinkGestureDetector } from '../src/domain/blinkDetector';

describe('BlinkGestureDetector', () => {
  it('does not trigger double-blink on a single involuntary blink', () => {
    const detector = new BlinkGestureDetector({ doubleBlinkWindowMs: 900 });
    const r1 = detector.push(true, 1000);
    const r2 = detector.push(true, 1060); // sustained frame while eyelid is closed
    const r3 = detector.push(false, 1120);
    const r4 = detector.push(false, 2200);

    expect(r1.singleBlink).toBe(true);
    expect(r1.doubleBlink).toBe(false);
    expect(r2.singleBlink).toBe(false);
    expect(r3.doubleBlink).toBe(false);
    expect(r4.pendingFirstBlink).toBe(false);
    expect(r4.blinksPerMinute).toBe(1);
  });

  it('triggers double-blink once when two rising edges occur within window', () => {
    const detector = new BlinkGestureDetector({ doubleBlinkWindowMs: 900, cooldownMs: 1000 });
    detector.push(true, 1000);
    detector.push(false, 1120);
    const second = detector.push(true, 1450);

    expect(second.singleBlink).toBe(true);
    expect(second.doubleBlink).toBe(true);
    expect(second.pendingFirstBlink).toBe(false);
    expect(second.blinksPerMinute).toBe(2);
  });

  it('enforces cooldown so a triple-blink does not fire twice', () => {
    const detector = new BlinkGestureDetector({ doubleBlinkWindowMs: 900, cooldownMs: 1100 });
    detector.push(true, 1000);
    detector.push(false, 1100);
    const second = detector.push(true, 1400);
    detector.push(false, 1500);
    const third = detector.push(true, 1800);

    expect(second.doubleBlink).toBe(true);
    expect(third.singleBlink).toBe(true);
    expect(third.doubleBlink).toBe(false);
  });

  it('expires rolling blink timestamps older than 60 seconds', () => {
    const detector = new BlinkGestureDetector();
    detector.push(true, 1000);
    detector.push(false, 1100);
    const later = detector.push(true, 65_000);

    expect(later.blinksPerMinute).toBe(1);
  });
});
