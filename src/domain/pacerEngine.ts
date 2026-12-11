import type { BreathingProtocolId } from './types';

export interface BreathingProtocolDefinition {
  id: BreathingProtocolId;
  name: string;
  subtitle: string;
  targetBpmLabel: string;
  inhaleSec: number;
  holdInSec: number;
  exhaleSec: number;
  holdOutSec: number;
}

export interface PacerState {
  phase: 'inhale' | 'hold-in' | 'exhale' | 'hold-out' | 'observe';
  label: string;
  phaseProgress: number;
  targetExpansion: number;
  secondsRemaining: number;
  cycleCount: number;
}

export const BREATHING_PROTOCOLS: Record<BreathingProtocolId, BreathingProtocolDefinition> = {
  coherent: {
    id: 'coherent',
    name: 'Coherent Calm',
    subtitle: 'Smooth 5.5s inhale and 5.5s exhale for relaxed cadence',
    targetBpmLabel: '~5.5 br/min',
    inhaleSec: 5.5,
    holdInSec: 0,
    exhaleSec: 5.5,
    holdOutSec: 0,
  },
  box: {
    id: 'box',
    name: 'Box Pacing',
    subtitle: 'Balanced 4s inhale, 4s hold, 4s exhale, 4s pause',
    targetBpmLabel: '~3.8 br/min',
    inhaleSec: 4,
    holdInSec: 4,
    exhaleSec: 4,
    holdOutSec: 4,
  },
  unwind: {
    id: 'unwind',
    name: 'Evening Unwind',
    subtitle: '4s inhale, 7s gentle hold, 8s slow exhale',
    targetBpmLabel: '~3.2 br/min',
    inhaleSec: 4,
    holdInSec: 7,
    exhaleSec: 8,
    holdOutSec: 0,
  },
  free: {
    id: 'free',
    name: 'Free Observation',
    subtitle: 'Observe your natural chest and abdominal traces without a pacer',
    targetBpmLabel: 'Natural pace',
    inhaleSec: 0,
    holdInSec: 0,
    exhaleSec: 0,
    holdOutSec: 0,
  },
};

export function evaluatePacer(protocolId: BreathingProtocolId, elapsedMs: number): PacerState {
  const protocol = BREATHING_PROTOCOLS[protocolId];
  const cycleSec =
    protocol.inhaleSec + protocol.holdInSec + protocol.exhaleSec + protocol.holdOutSec;

  if (protocolId === 'free' || cycleSec <= 0) {
    return {
      phase: 'observe',
      label: 'Natural Rhythm',
      phaseProgress: 0,
      targetExpansion: 0.5,
      secondsRemaining: 0,
      cycleCount: 0,
    };
  }

  const safeElapsedSec = Math.max(0, elapsedMs / 1000);
  const cycleCount = Math.floor(safeElapsedSec / cycleSec);
  let pos = safeElapsedSec % cycleSec;

  if (pos < protocol.inhaleSec) {
    const progress = pos / protocol.inhaleSec;
    return {
      phase: 'inhale',
      label: 'Breathe In Gently',
      phaseProgress: progress,
      targetExpansion: 0.2 + 0.8 * progress,
      secondsRemaining: Math.ceil(protocol.inhaleSec - pos),
      cycleCount,
    };
  }
  pos -= protocol.inhaleSec;

  if (protocol.holdInSec > 0 && pos < protocol.holdInSec) {
    const progress = pos / protocol.holdInSec;
    return {
      phase: 'hold-in',
      label: 'Hold Softly',
      phaseProgress: progress,
      targetExpansion: 1,
      secondsRemaining: Math.ceil(protocol.holdInSec - pos),
      cycleCount,
    };
  }
  pos -= protocol.holdInSec;

  if (pos < protocol.exhaleSec) {
    const progress = pos / protocol.exhaleSec;
    return {
      phase: 'exhale',
      label: 'Exhale Slowly',
      phaseProgress: progress,
      targetExpansion: 1 - 0.8 * progress,
      secondsRemaining: Math.ceil(protocol.exhaleSec - pos),
      cycleCount,
    };
  }
  pos -= protocol.exhaleSec;

  const holdOutProgress = protocol.holdOutSec > 0 ? pos / protocol.holdOutSec : 1;
  return {
    phase: 'hold-out',
    label: 'Rest & Pause',
    phaseProgress: holdOutProgress,
    targetExpansion: 0.2,
    secondsRemaining: Math.ceil(Math.max(0, protocol.holdOutSec - pos)),
    cycleCount,
  };
}
