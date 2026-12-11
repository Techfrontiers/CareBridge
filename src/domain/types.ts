export type SignalSourceMode = 'idle' | 'live' | 'simulation';

export type ActiveTab = 'aac' | 'breathkin' | 'inspector' | 'privacy';

export type ValidationSeverity = 'ready' | 'warn' | 'blocked';

export interface ValidationState {
  code: number;
  label: string;
  hint: string;
  severity: ValidationSeverity;
  timestampMs: number;
}

export interface TimedSample {
  timestampMs: number;
  value: number;
  stable: boolean;
}

export interface MetricReading {
  value: number | null;
  confidence: number;
  stable: boolean;
  updatedAtMs: number | null;
}

export interface HrvReading {
  rmssd: number | null;
  sdnn: number | null;
  meanNn: number | null;
  confidence: number;
  stable: boolean;
  updatedAtMs: number | null;
}

export interface DetectionReading {
  detected: boolean;
  stable: boolean;
  updatedAtMs: number | null;
}

export interface ExpressionScoreItem {
  type: string;
  confidence: number;
}

export interface FaceLandmarkPoint {
  x: number;
  y: number;
}

export interface BiometricSnapshot {
  pulseRate: MetricReading;
  hrv: HrvReading;
  breathingRate: MetricReading;
  arterialTrace: TimedSample[];
  chestTrace: TimedSample[];
  abdomenTrace: TimedSample[];
  blinking: DetectionReading;
  talking: DetectionReading;
  expressions: ExpressionScoreItem[];
  dominantExpression: string;
  landmarks: FaceLandmarkPoint[];
  sessionStartedAtMs: number | null;
}

export interface ConsentConfig {
  cameraConsented: boolean;
  enableSdkTelemetry: boolean;
  privacyBlurVideo: boolean;
  soundEnabled: boolean;
  speechEnabled: boolean;
}

export type AacCategory = 'comfort' | 'caregiver' | 'breathing' | 'status';

export interface AacTile {
  id: string;
  title: string;
  spokenText: string;
  category: AacCategory;
  icon: string;
  urgent?: boolean;
  action?: 'open-breathkin' | 'call-caregiver';
}

export interface CaregiverLogEntry {
  id: string;
  timestampMs: number;
  tileId: string;
  title: string;
  spokenText: string;
  trigger: 'double-blink' | 'click';
  urgent?: boolean;
}

export type BreathingProtocolId = 'coherent' | 'box' | 'unwind' | 'free';

export interface BreathingAnalysis {
  diaphragmaticPercent: number;
  chestPercent: number;
  balanceLabel:
    | 'Warming Up'
    | 'Diaphragmatic-Led (Deep)'
    | 'Balanced Chest & Belly'
    | 'Chest-Led (Shallow)';
  coachingTip: string;
  phase: 'inhale' | 'exhale' | 'steady';
  chestLevel: number;
  abdomenLevel: number;
  hasSufficientData: boolean;
}

export interface WarmupProgress {
  pulsePercent: number;
  breathingPercent: number;
  hrvPercent: number;
  elapsedSeconds: number;
}
