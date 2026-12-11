import type {
  SignalSource,
  SignalSourceCallbacks,
  SignalStartOptions,
} from './signalSource';

export type SimBreathingStyle = 'diaphragmatic' | 'balanced' | 'chest';

/**
 * Clearly labeled synthetic signal generator used ONLY when the user explicitly
 * selects Simulation Mode (no camera / offline preview). Feeds the exact same
 * pure signal-processing pipeline as Live SmartSpectra Mode.
 */
export class SimulatorSignalController implements SignalSource {
  public readonly kind = 'simulation' as const;
  private timer: number | null = null;
  private callbacks: SignalSourceCallbacks | null = null;
  private startMs = 0;
  private breathingStyle: SimBreathingStyle = 'diaphragmatic';
  private talking = false;
  private expressionType = 6; // Neutral
  private blinkQueue: number[] = [];
  private requestCounter = 1;

  public setBreathingStyle(style: SimBreathingStyle): void {
    this.breathingStyle = style;
  }

  public setTalking(isTalking: boolean): void {
    this.talking = isTalking;
  }

  public setExpression(typeCode: number): void {
    this.expressionType = typeCode;
  }

  public triggerDoubleBlink(): void {
    const now = Date.now();
    // Schedule two distinct rising edges 320ms apart
    this.blinkQueue.push(now + 40, now + 380);
  }

  public async start(
    _options: SignalStartOptions,
    callbacks: SignalSourceCallbacks,
  ): Promise<void> {
    await this.stop();
    this.callbacks = callbacks;
    this.startMs = Date.now();
    callbacks.onVideoFrame(null);
    callbacks.onProcessingStatus(3); // kRunning
    callbacks.onValidation(0, 'Simulated signal active — no camera is running.', this.startMs);

    this.timer = window.setInterval(() => {
      this.emitTick();
    }, 60);
  }

  private emitTick(): void {
    if (!this.callbacks) return;
    const now = Date.now();
    const tSec = (now - this.startMs) / 1000;

    // Breathing frequency: slower when diaphragmatic (~6 br/min), faster when chest-led (~15 br/min)
    const breathHz =
      this.breathingStyle === 'diaphragmatic'
        ? 0.1
        : this.breathingStyle === 'balanced'
          ? 0.16
          : 0.25;
    const breathPhase = 2 * Math.PI * breathHz * tSec;

    const chestAmp =
      this.breathingStyle === 'diaphragmatic'
        ? 0.28
        : this.breathingStyle === 'balanced'
          ? 0.6
          : 0.95;
    const abdomenAmp =
      this.breathingStyle === 'diaphragmatic'
        ? 0.92
        : this.breathingStyle === 'balanced'
          ? 0.62
          : 0.26;

    const chestVal = Math.sin(breathPhase) * chestAmp + Math.sin(breathPhase * 2) * 0.04;
    const abdomenVal = Math.sin(breathPhase - 0.18) * abdomenAmp;

    // Pulse & relative arterial waveform
    const baseBpm =
      this.breathingStyle === 'diaphragmatic'
        ? 68
        : this.breathingStyle === 'balanced'
          ? 74
          : 83;
    const pulseBpm = baseBpm + Math.sin(tSec * 0.4) * 2.2;
    const pulseHz = pulseBpm / 60;
    const arterialVal =
      Math.sin(2 * Math.PI * pulseHz * tSec) * 0.75 +
      Math.sin(4 * Math.PI * pulseHz * tSec + 0.8) * 0.28;

    // Evaluate scheduled synthetic blink pulses (each lasts 110ms)
    this.blinkQueue = this.blinkQueue.filter((ts) => now - ts < 140);
    const blinkDetected = this.blinkQueue.some((ts) => now >= ts && now - ts < 110);

    const primaryConf = 78 + Math.round(Math.sin(tSec) * 6);
    const secondaryType = this.expressionType === 6 ? 5 : 6;

    const decoded: Record<string, unknown> = {
      cardio: {
        pulseRate: [
          {
            value: pulseBpm,
            confidence: 88,
            stable: tSec >= 2,
            timestamp: now * 1000,
          },
        ],
        arterialPressureTrace: [
          {
            value: arterialVal,
            confidence: 84,
            stable: true,
            timestamp: now * 1000,
          },
        ],
        hrv: [
          {
            rmssd: this.breathingStyle === 'diaphragmatic' ? 58.4 : 39.2,
            sdnn: this.breathingStyle === 'diaphragmatic' ? 66.1 : 46.5,
            meanNn: Math.round(60_000 / pulseBpm),
            confidence: 76,
            stable: tSec >= 4,
            timestamp: now * 1000,
          },
        ],
      },
      breathing: {
        rate: [
          {
            value: breathHz * 60,
            confidence: 86,
            stable: tSec >= 3,
            timestamp: now * 1000,
          },
        ],
        upperTrace: [{ value: chestVal, stable: true, timestamp: now * 1000 }],
        lowerTrace: [{ value: abdomenVal, stable: true, timestamp: now * 1000 }],
      },
      face: {
        blinking: [{ detected: blinkDetected, stable: true, timestamp: now * 1000 }],
        talking: [{ detected: this.talking, stable: true, timestamp: now * 1000 }],
        expression: [
          {
            stable: true,
            timestamp: now * 1000,
            scores: [
              { type: this.expressionType, confidence: primaryConf },
              { type: secondaryType, confidence: Math.max(8, 100 - primaryConf - 8) },
              { type: 8, confidence: 8 },
            ],
          },
        ],
      },
    };

    this.callbacks.onDecodedMetrics(decoded, now);
  }

  public async requestInsight(_prompt: string): Promise<number> {
    const id = this.requestCounter++;
    window.setTimeout(() => {
      this.callbacks?.onInsight(
        'Simulation tip: Your breathing waveform is steady and unhurried. In Live Mode, this button sends your request to Presage SmartSpectra Insights for an on-demand everyday wellbeing note.',
        id,
      );
    }, 350);
    return id;
  }

  public async stop(): Promise<void> {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    this.blinkQueue = [];
    this.callbacks?.onProcessingStatus(1); // kIdle
  }

  public destroy(): void {
    void this.stop();
    this.callbacks = null;
  }
}
