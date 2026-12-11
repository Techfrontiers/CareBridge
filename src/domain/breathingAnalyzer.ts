import type { BreathingAnalysis, TimedSample } from './types';

const ANALYSIS_WINDOW_MS = 12_000;
const MIN_SAMPLES = 8;
const MIN_AMPLITUDE = 1e-4;

function sliceRecentWindow(samples: TimedSample[]): TimedSample[] {
  if (samples.length === 0) return [];
  const latestTs = samples[samples.length - 1].timestampMs;
  const cutoff = latestTs - ANALYSIS_WINDOW_MS;
  return samples.filter((s) => s.timestampMs >= cutoff);
}

function computeCenteredRms(values: number[]): number {
  if (values.length < 2) return 0;
  let sum = 0;
  for (const v of values) sum += v;
  const mean = sum / values.length;
  let sq = 0;
  for (const v of values) {
    const d = v - mean;
    sq += d * d;
  }
  return Math.sqrt(sq / values.length);
}

function normalizeLatestLevel(values: number[]): number {
  if (values.length < 2) return 0.5;
  let min = Infinity;
  let max = -Infinity;
  for (const v of values) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const span = max - min;
  if (span < MIN_AMPLITUDE) return 0.5;
  const latest = values[values.length - 1];
  return Math.max(0, Math.min(1, (latest - min) / span));
}

function detectInstantPhase(samples: TimedSample[]): 'inhale' | 'exhale' | 'steady' {
  if (samples.length < 6) return 'steady';
  const tail = samples.slice(-6);
  const firstAvg = (tail[0].value + tail[1].value + tail[2].value) / 3;
  const lastAvg = (tail[3].value + tail[4].value + tail[5].value) / 3;
  const delta = lastAvg - firstAvg;
  if (delta > 0.015) return 'inhale';
  if (delta < -0.015) return 'exhale';
  return 'steady';
}

/**
 * Compares SmartSpectra's simultaneous chest (`upperTrace`) and abdominal
 * (`lowerTrace`) breathing waveforms to provide everyday relaxation biofeedback.
 */
export function analyzeBreathingTraces(
  chestTrace: TimedSample[],
  abdomenTrace: TimedSample[],
): BreathingAnalysis {
  const recentChest = sliceRecentWindow(chestTrace);
  const recentAbdomen = sliceRecentWindow(abdomenTrace);

  if (recentChest.length < MIN_SAMPLES || recentAbdomen.length < MIN_SAMPLES) {
    return {
      diaphragmaticPercent: 50,
      chestPercent: 50,
      balanceLabel: 'Warming Up',
      coachingTip:
        'Keep your shoulders and upper torso comfortably framed while waveforms calibrate.',
      phase: 'steady',
      chestLevel: 0.5,
      abdomenLevel: 0.5,
      hasSufficientData: false,
    };
  }

  const chestValues = recentChest.map((s) => s.value);
  const abdomenValues = recentAbdomen.map((s) => s.value);
  const chestRms = computeCenteredRms(chestValues);
  const abdomenRms = computeCenteredRms(abdomenValues);
  const totalRms = chestRms + abdomenRms;

  if (totalRms < MIN_AMPLITUDE) {
    return {
      diaphragmaticPercent: 50,
      chestPercent: 50,
      balanceLabel: 'Warming Up',
      coachingTip: 'Take a slow, natural breath so CareBridge can calibrate chest and belly motion.',
      phase: 'steady',
      chestLevel: 0.5,
      abdomenLevel: 0.5,
      hasSufficientData: false,
    };
  }

  const diaphragmaticPercent = Math.round((abdomenRms / totalRms) * 100);
  const chestPercent = 100 - diaphragmaticPercent;

  let balanceLabel: BreathingAnalysis['balanceLabel'];
  let coachingTip: string;

  if (diaphragmaticPercent >= 58) {
    balanceLabel = 'Diaphragmatic-Led (Deep)';
    coachingTip = 'Calm belly-led breathing rhythm detected. Maintain a relaxed jaw and shoulders.';
  } else if (diaphragmaticPercent >= 42) {
    balanceLabel = 'Balanced Chest & Belly';
    coachingTip = 'Smooth balanced expansion across chest and lower ribs. Keep a steady exhale.';
  } else {
    balanceLabel = 'Chest-Led (Shallow)';
    coachingTip =
      'Upper chest is leading the breath. Try softening your shoulders and letting your lower ribs expand gently.';
  }

  // Prefer dominant trace for phase estimation
  const phase =
    abdomenRms >= chestRms
      ? detectInstantPhase(recentAbdomen)
      : detectInstantPhase(recentChest);

  return {
    diaphragmaticPercent,
    chestPercent,
    balanceLabel,
    coachingTip,
    phase,
    chestLevel: normalizeLatestLevel(chestValues),
    abdomenLevel: normalizeLatestLevel(abdomenValues),
    hasSufficientData: true,
  };
}
