export interface BlinkDetectorConfig {
  /** Minimum ms between consecutive rising edges to suppress frame-level jitter. */
  minGapMs: number;
  /** Maximum ms between two blinks to classify as an intentional double-blink. */
  doubleBlinkWindowMs: number;
  /** Cooldown ms after firing a double-blink so triple blinks do not double-trigger. */
  cooldownMs: number;
  /** Rolling window ms for blink rate calculation. */
  rateWindowMs: number;
}

export interface BlinkPushResult {
  singleBlink: boolean;
  doubleBlink: boolean;
  blinksPerMinute: number;
  pendingFirstBlink: boolean;
}

const DEFAULT_CONFIG: BlinkDetectorConfig = {
  minGapMs: 140,
  doubleBlinkWindowMs: 950,
  cooldownMs: 1100,
  rateWindowMs: 60_000,
};

/**
 * Pure deterministic detector that separates natural single involuntary blinks
 * from deliberate double-blinks used for hands-free AAC and BreathKin control.
 */
export class BlinkGestureDetector {
  private config: BlinkDetectorConfig;
  private prevDetected = false;
  private lastEdgeMs: number | null = null;
  private firstBlinkMs: number | null = null;
  private cooldownUntilMs = 0;
  private blinkTimestamps: number[] = [];

  constructor(config?: Partial<BlinkDetectorConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  public setDoubleBlinkWindowMs(ms: number): void {
    const clamped = Math.max(550, Math.min(1500, Math.round(ms)));
    this.config = { ...this.config, doubleBlinkWindowMs: clamped };
  }

  public reset(): void {
    this.prevDetected = false;
    this.lastEdgeMs = null;
    this.firstBlinkMs = null;
    this.cooldownUntilMs = 0;
    this.blinkTimestamps = [];
  }

  public push(detected: boolean, timestampMs: number): BlinkPushResult {
    // Expire old timestamps for rolling blinks-per-minute calculation
    const cutoff = timestampMs - this.config.rateWindowMs;
    while (this.blinkTimestamps.length > 0 && this.blinkTimestamps[0] < cutoff) {
      this.blinkTimestamps.shift();
    }

    // Expire stale pending first blink
    if (
      this.firstBlinkMs !== null &&
      timestampMs - this.firstBlinkMs > this.config.doubleBlinkWindowMs
    ) {
      this.firstBlinkMs = null;
    }

    const isRisingEdge = !this.prevDetected && detected;
    this.prevDetected = detected;

    let singleBlink = false;
    let doubleBlink = false;

    if (isRisingEdge) {
      const gapOk =
        this.lastEdgeMs === null || timestampMs - this.lastEdgeMs >= this.config.minGapMs;

      if (gapOk) {
        this.lastEdgeMs = timestampMs;
        this.blinkTimestamps.push(timestampMs);
        singleBlink = true;

        if (timestampMs >= this.cooldownUntilMs) {
          if (
            this.firstBlinkMs !== null &&
            timestampMs - this.firstBlinkMs <= this.config.doubleBlinkWindowMs
          ) {
            doubleBlink = true;
            this.firstBlinkMs = null;
            this.cooldownUntilMs = timestampMs + this.config.cooldownMs;
          } else {
            this.firstBlinkMs = timestampMs;
          }
        }
      }
    }

    const pendingFirstBlink =
      this.firstBlinkMs !== null &&
      timestampMs - this.firstBlinkMs <= this.config.doubleBlinkWindowMs &&
      timestampMs >= this.cooldownUntilMs;

    return {
      singleBlink,
      doubleBlink,
      blinksPerMinute: this.blinkTimestamps.length,
      pendingFirstBlink,
    };
  }
}
