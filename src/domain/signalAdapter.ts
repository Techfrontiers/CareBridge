import type {
  BiometricSnapshot,
  ExpressionScoreItem,
  FaceLandmarkPoint,
  TimedSample,
  ValidationState,
  WarmupProgress,
} from './types';

const MAX_ARTERIAL_SAMPLES = 180;
const MAX_BREATHING_SAMPLES = 240;

const PULSE_WARMUP_SEC = 12;
const BREATHING_WARMUP_SEC = 30;
const HRV_WARMUP_SEC = 60;

const EXPRESSION_LABELS: Record<number, string> = {
  0: 'Unspecified',
  1: 'Angry',
  2: 'Contempt',
  3: 'Disgust',
  4: 'Fear',
  5: 'Happy',
  6: 'Neutral',
  7: 'Sad',
  8: 'Surprise',
};

export function createEmptySnapshot(sessionStartedAtMs: number | null = null): BiometricSnapshot {
  return {
    pulseRate: { value: null, confidence: 0, stable: false, updatedAtMs: null },
    hrv: {
      rmssd: null,
      sdnn: null,
      meanNn: null,
      confidence: 0,
      stable: false,
      updatedAtMs: null,
    },
    breathingRate: { value: null, confidence: 0, stable: false, updatedAtMs: null },
    arterialTrace: [],
    chestTrace: [],
    abdomenTrace: [],
    blinking: { detected: false, stable: false, updatedAtMs: null },
    talking: { detected: false, stable: false, updatedAtMs: null },
    expressions: [],
    dominantExpression: 'Neutral',
    landmarks: [],
    sessionStartedAtMs,
  };
}

export function mapValidationCode(
  code: number,
  hint: string,
  timestampMs: number,
): ValidationState {
  const cleanHint = hint && hint.trim().length > 0 ? hint.trim() : '';

  switch (code) {
    case 0:
      return {
        code,
        label: 'Signal Ready',
        hint: cleanHint || 'Camera framing and lighting look good for live sensing.',
        severity: 'ready',
        timestampMs,
      };
    case 1:
      return {
        code,
        label: 'No Face Detected',
        hint: cleanHint || 'Center your face comfortably in front of the camera.',
        severity: 'blocked',
        timestampMs,
      };
    case 2:
      return {
        code,
        label: 'Multiple Faces',
        hint: cleanHint || 'Keep one person in frame for accurate personal sensing.',
        severity: 'warn',
        timestampMs,
      };
    case 3:
      return {
        code,
        label: 'Center Face',
        hint: cleanHint || 'Move slightly toward the center of the camera view.',
        severity: 'warn',
        timestampMs,
      };
    case 5:
      return {
        code,
        label: 'Too Dark',
        hint: cleanHint || 'Add soft front lighting so your face is clearly illuminated.',
        severity: 'warn',
        timestampMs,
      };
    case 6:
      return {
        code,
        label: 'Too Bright',
        hint: cleanHint || 'Reduce strong backlighting or glare behind you.',
        severity: 'warn',
        timestampMs,
      };
    case 7:
      return {
        code,
        label: 'Chest Not Visible',
        hint:
          cleanHint ||
          'Adjust camera slightly downward so shoulders and upper chest are visible for breathing detection.',
        severity: 'warn',
        timestampMs,
      };
    case 10:
      return {
        code,
        label: 'Camera Tuning',
        hint: cleanHint || 'Camera exposure is calibrating — hold steady for a moment.',
        severity: 'warn',
        timestampMs,
      };
    case 11:
      return {
        code,
        label: 'Low Frame Rate',
        hint: cleanHint || 'Camera frame rate dropped; close heavy video apps if possible.',
        severity: 'warn',
        timestampMs,
      };
    case 12:
      return {
        code,
        label: 'Hold Steady',
        hint: cleanHint || 'Reduce head and torso movement briefly to improve signal stability.',
        severity: 'warn',
        timestampMs,
      };
    case 13:
      return {
        code,
        label: 'Move Slightly Back',
        hint: cleanHint || 'Face is very close to the camera — sit back a little.',
        severity: 'warn',
        timestampMs,
      };
    case 14:
      return {
        code,
        label: 'Move Closer',
        hint: cleanHint || 'Sit slightly closer so facial and breathing signals stay clear.',
        severity: 'warn',
        timestampMs,
      };
    case 15:
      return {
        code,
        label: 'Face Too High',
        hint: cleanHint || 'Tilt the camera slightly upward or sit lower in frame.',
        severity: 'warn',
        timestampMs,
      };
    case 16:
      return {
        code,
        label: 'Face Too Low',
        hint: cleanHint || 'Tilt the camera slightly downward so your face is centered.',
        severity: 'warn',
        timestampMs,
      };
    case 17:
      return {
        code,
        label: 'Look Forward',
        hint: cleanHint || 'Face the camera directly for reliable blink and pulse sensing.',
        severity: 'warn',
        timestampMs,
      };
    default:
      return {
        code,
        label: 'Calibrating',
        hint: cleanHint || 'Adjusting signal quality.',
        severity: 'warn',
        timestampMs,
      };
  }
}

function asRecord(val: unknown): Record<string, unknown> | null {
  return val && typeof val === 'object' ? (val as Record<string, unknown>) : null;
}

function asArray(val: unknown): unknown[] {
  return Array.isArray(val) ? val : [];
}

function readNum(obj: Record<string, unknown>, ...keys: string[]): number | null {
  for (const key of keys) {
    const v = obj[key];
    if (typeof v === 'number' && Number.isFinite(v)) return v;
  }
  return null;
}

function readBool(obj: Record<string, unknown>, ...keys: string[]): boolean {
  for (const key of keys) {
    const v = obj[key];
    if (typeof v === 'boolean') return v;
  }
  return false;
}

function normalizeTimestampMs(rawTs: number | null, fallbackMs: number): number {
  if (rawTs === null || rawTs <= 0) return fallbackMs;
  // SmartSpectra protobuf timestamps are typically in microseconds (or seconds in some feeds)
  if (rawTs > 1e14) return Math.round(rawTs / 1000);
  if (rawTs > 1e11) return Math.round(rawTs);
  return fallbackMs;
}

function appendBounded(
  existing: TimedSample[],
  incoming: TimedSample[],
  maxLen: number,
): TimedSample[] {
  if (incoming.length === 0) return existing;
  const combined = existing.concat(incoming);
  if (combined.length <= maxLen) return combined;
  return combined.slice(combined.length - maxLen);
}

function parseTraceList(list: unknown[], fallbackMs: number): TimedSample[] {
  const out: TimedSample[] = [];
  for (let i = 0; i < list.length; i++) {
    const item = asRecord(list[i]);
    if (!item) continue;
    const value = readNum(item, 'value');
    if (value === null) continue;
    const rawTs = readNum(item, 'timestamp', 'time');
    out.push({
      timestampMs: normalizeTimestampMs(rawTs, fallbackMs + i),
      value,
      stable: readBool(item, 'stable'),
    });
  }
  return out;
}

function resolveExpressionName(rawType: unknown): string {
  if (typeof rawType === 'number') {
    return EXPRESSION_LABELS[rawType] ?? 'Neutral';
  }
  if (typeof rawType === 'string') {
    const clean = rawType.replace(/^EXPRESSION_TYPE_/i, '').toLowerCase();
    return clean.charAt(0).toUpperCase() + clean.slice(1);
  }
  return 'Neutral';
}

/**
 * Pure adapter that merges a decoded SmartSpectra protobuf `Metrics` object
 * into an immutable `BiometricSnapshot` with bounded waveform buffers.
 */
export function mergeDecodedMetrics(
  prev: BiometricSnapshot,
  decoded: Record<string, unknown>,
  nowMs: number,
): BiometricSnapshot {
  let pulseRate = prev.pulseRate;
  let hrv = prev.hrv;
  let breathingRate = prev.breathingRate;
  let arterialTrace = prev.arterialTrace;
  let chestTrace = prev.chestTrace;
  let abdomenTrace = prev.abdomenTrace;
  let blinking = prev.blinking;
  let talking = prev.talking;
  let expressions = prev.expressions;
  let dominantExpression = prev.dominantExpression;
  let landmarks = prev.landmarks;

  const cardio = asRecord(decoded.cardio);
  if (cardio) {
    const pulseList = asArray(cardio.pulseRate ?? cardio.pulse_rate);
    if (pulseList.length > 0) {
      const latest = asRecord(pulseList[pulseList.length - 1]);
      if (latest) {
        const val = readNum(latest, 'value');
        const conf = readNum(latest, 'confidence') ?? 0;
        const stable = readBool(latest, 'stable') || conf >= 40;
        if (val !== null && val > 0) {
          pulseRate = {
            value: Math.round(val * 10) / 10,
            confidence: Math.round(conf),
            stable,
            updatedAtMs: nowMs,
          };
        }
      }
    }

    const arterialList = asArray(
      cardio.arterialPressureTrace ?? cardio.arterial_pressure_trace,
    );
    if (arterialList.length > 0) {
      arterialTrace = appendBounded(
        arterialTrace,
        parseTraceList(arterialList, nowMs),
        MAX_ARTERIAL_SAMPLES,
      );
    }

    const hrvList = asArray(cardio.hrv);
    if (hrvList.length > 0) {
      const latest = asRecord(hrvList[hrvList.length - 1]);
      if (latest) {
        const rmssd = readNum(latest, 'rmssd');
        const sdnn = readNum(latest, 'sdnn');
        const meanNn = readNum(latest, 'meanNn', 'mean_nn');
        const conf = readNum(latest, 'confidence') ?? 0;
        const stable = readBool(latest, 'stable') || conf >= 50;
        if (rmssd !== null || sdnn !== null) {
          hrv = {
            rmssd: rmssd !== null ? Math.round(rmssd * 10) / 10 : prev.hrv.rmssd,
            sdnn: sdnn !== null ? Math.round(sdnn * 10) / 10 : prev.hrv.sdnn,
            meanNn: meanNn !== null ? Math.round(meanNn) : prev.hrv.meanNn,
            confidence: Math.round(conf),
            stable,
            updatedAtMs: nowMs,
          };
        }
      }
    }
  }

  const breathing = asRecord(decoded.breathing);
  if (breathing) {
    const rateList = asArray(breathing.rate);
    if (rateList.length > 0) {
      const latest = asRecord(rateList[rateList.length - 1]);
      if (latest) {
        const val = readNum(latest, 'value');
        const conf = readNum(latest, 'confidence') ?? 0;
        const stable = readBool(latest, 'stable') || conf >= 45;
        if (val !== null && val > 0) {
          breathingRate = {
            value: Math.round(val * 10) / 10,
            confidence: Math.round(conf),
            stable,
            updatedAtMs: nowMs,
          };
        }
      }
    }

    const upperList = asArray(breathing.upperTrace ?? breathing.upper_trace);
    if (upperList.length > 0) {
      chestTrace = appendBounded(
        chestTrace,
        parseTraceList(upperList, nowMs),
        MAX_BREATHING_SAMPLES,
      );
    }

    const lowerList = asArray(breathing.lowerTrace ?? breathing.lower_trace);
    if (lowerList.length > 0) {
      abdomenTrace = appendBounded(
        abdomenTrace,
        parseTraceList(lowerList, nowMs),
        MAX_BREATHING_SAMPLES,
      );
    }
  }

  const face = asRecord(decoded.face);
  if (face) {
    const blinkList = asArray(face.blinking);
    if (blinkList.length > 0) {
      const latest = asRecord(blinkList[blinkList.length - 1]);
      if (latest) {
        blinking = {
          detected: readBool(latest, 'detected'),
          stable: readBool(latest, 'stable'),
          updatedAtMs: nowMs,
        };
      }
    }

    const talkingList = asArray(face.talking);
    if (talkingList.length > 0) {
      const latest = asRecord(talkingList[talkingList.length - 1]);
      if (latest) {
        talking = {
          detected: readBool(latest, 'detected'),
          stable: readBool(latest, 'stable'),
          updatedAtMs: nowMs,
        };
      }
    }

    const exprList = asArray(face.expression ?? face.expressions);
    if (exprList.length > 0) {
      const latest = asRecord(exprList[exprList.length - 1]);
      if (latest) {
        const scoreList = asArray(latest.scores);
        const parsedScores: ExpressionScoreItem[] = [];
        for (const s of scoreList) {
          const sr = asRecord(s);
          if (!sr) continue;
          const conf = readNum(sr, 'confidence');
          if (conf === null) continue;
          const label = resolveExpressionName(sr.type);
          if (label === 'Unspecified') continue;
          parsedScores.push({
            type: label,
            confidence: Math.round(Math.max(0, Math.min(100, conf))),
          });
        }
        if (parsedScores.length > 0) {
          parsedScores.sort((a, b) => b.confidence - a.confidence);
          expressions = parsedScores;
          dominantExpression = parsedScores[0].type;
        }
      }
    }

    const landmarkList = asArray(face.landmarks);
    if (landmarkList.length > 0) {
      const latest = asRecord(landmarkList[landmarkList.length - 1]);
      if (latest) {
        const pts = asArray(latest.value);
        const parsedPts: FaceLandmarkPoint[] = [];
        for (const pt of pts) {
          const pr = asRecord(pt);
          if (!pr) continue;
          const x = readNum(pr, 'x');
          const y = readNum(pr, 'y');
          if (x !== null && y !== null) {
            parsedPts.push({ x, y });
          }
        }
        if (parsedPts.length > 0) {
          landmarks = parsedPts;
        }
      }
    }
  }

  return {
    pulseRate,
    hrv,
    breathingRate,
    arterialTrace,
    chestTrace,
    abdomenTrace,
    blinking,
    talking,
    expressions,
    dominantExpression,
    landmarks,
    sessionStartedAtMs: prev.sessionStartedAtMs ?? nowMs,
  };
}

export function getWarmupStatus(
  sessionStartedAtMs: number | null,
  snapshot: BiometricSnapshot,
  nowMs: number,
): WarmupProgress {
  if (sessionStartedAtMs === null) {
    return { pulsePercent: 0, breathingPercent: 0, hrvPercent: 0, elapsedSeconds: 0 };
  }
  const elapsedSeconds = Math.max(0, (nowMs - sessionStartedAtMs) / 1000);
  const pulsePercent = snapshot.pulseRate.stable
    ? 100
    : Math.min(99, Math.round((elapsedSeconds / PULSE_WARMUP_SEC) * 100));
  const breathingPercent = snapshot.breathingRate.stable
    ? 100
    : Math.min(99, Math.round((elapsedSeconds / BREATHING_WARMUP_SEC) * 100));
  const hrvPercent = snapshot.hrv.stable
    ? 100
    : Math.min(99, Math.round((elapsedSeconds / HRV_WARMUP_SEC) * 100));

  return {
    pulsePercent,
    breathingPercent,
    hrvPercent,
    elapsedSeconds: Math.floor(elapsedSeconds),
  };
}
