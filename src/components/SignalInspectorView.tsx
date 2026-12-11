import React, { useEffect, useRef } from 'react';
import { Activity, Camera, Compass, Eye, Mic, Sparkles } from 'lucide-react';
import type { RotationMode } from '../domain/orientationHelper';
import { getWarmupStatus } from '../domain/signalAdapter';
import type {
  BiometricSnapshot,
  SignalSourceMode,
  ValidationState,
} from '../domain/types';
import type { NativeVideoFrame } from '../sdk/signalSource';
import {
  getLocalizedValidation,
  translateExpression,
  TRANSLATIONS,
  type Language,
} from '../i18n/translations';

interface SignalInspectorViewProps {
  lang: Language;
  mode: SignalSourceMode;
  videoFrame: NativeVideoFrame | null;
  privacyBlur: boolean;
  rotationMode: RotationMode;
  appliedAngleDeg: number;
  snapshot: BiometricSnapshot;
  validation: ValidationState | null;
  blinksPerMinute: number;
  insightText: string | null;
  insightLoading: boolean;
  onSelectRotationMode: (mode: RotationMode) => void;
  onRequestInsight: () => void;
}

const ROTATION_OPTIONS: RotationMode[] = ['auto', 0, 90, 180, 270];

export const SignalInspectorView: React.FC<SignalInspectorViewProps> = ({
  lang,
  mode,
  videoFrame,
  privacyBlur,
  rotationMode,
  appliedAngleDeg,
  snapshot,
  validation,
  blinksPerMinute,
  insightText,
  insightLoading,
  onSelectRotationMode,
  onRequestInsight,
}) => {
  const t = TRANSLATIONS[lang].inspector;
  const locValidation = validation ? getLocalizedValidation(validation, lang) : null;
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const arterialCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !videoFrame) return;
    if (canvas.width !== videoFrame.width || canvas.height !== videoFrame.height) {
      canvas.width = videoFrame.width;
      canvas.height = videoFrame.height;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const imageData = ctx.createImageData(videoFrame.width, videoFrame.height);
    imageData.data.set(videoFrame.rgba);
    ctx.putImageData(imageData, 0, 0);
  }, [videoFrame]);

  useEffect(() => {
    const canvas = arterialCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth || 520;
    const height = canvas.clientHeight || 130;
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, width, height);

    const samples = snapshot.arterialTrace;
    if (samples.length < 2) {
      ctx.fillStyle = '#64748B';
      ctx.font = '500 12px Inter, Segoe UI, sans-serif';
      ctx.fillText(t.arterialWaiting, 16, height / 2);
      return;
    }

    let min = Infinity;
    let max = -Infinity;
    for (const s of samples) {
      if (s.value < min) min = s.value;
      if (s.value > max) max = s.value;
    }
    const span = Math.max(max - min, 0.05);

    ctx.strokeStyle = '#0D9488';
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < samples.length; i++) {
      const x = (i / (samples.length - 1)) * (width - 16) + 8;
      const norm = (samples[i].value - min) / span;
      const y = 14 + (1 - norm) * (height - 28);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }, [snapshot.arterialTrace, t.arterialWaiting]);

  const warmup = getWarmupStatus(snapshot.sessionStartedAtMs, snapshot, Date.now());
  const trackStatsLabel = videoFrame
    ? `${videoFrame.width}×${videoFrame.height} • Native 30 fps`
    : null;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Camera Preview, Orientation & Validation Readiness */}
        <div className="space-y-4 xl:col-span-5">
          <div className="rounded-2xl border border-[#DCE4EE] bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Camera className="h-4 w-4 text-teal-700" />
                <h2 className="text-sm font-bold text-slate-900">{t.cameraPreview}</h2>
              </div>
              <span className="tabular-nums text-xs text-slate-500">
                {trackStatsLabel ? `${trackStatsLabel} • ` : ''}
                {privacyBlur ? t.privacyBlurOn : t.liveLocalPreview}
              </span>
            </div>

            <div className="relative aspect-video overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
              {videoFrame ? (
                <div
                  className={`flex h-full w-full items-center justify-center ${
                    privacyBlur ? 'scale-105 blur-xl' : ''
                  }`}
                >
                  <canvas
                    ref={previewCanvasRef}
                    className="max-h-full max-w-full object-contain"
                    aria-label={t.cameraPreview}
                  />
                </div>
              ) : (
                <div className="flex h-full flex-col items-center justify-center p-6 text-center text-xs text-slate-500">
                  <Camera className="mb-2 h-8 w-8 text-slate-300" />
                  {mode === 'simulation' ? t.simNoWebcam : t.cameraOffHint}
                </div>
              )}

              {snapshot.landmarks.length > 0 && (
                <div className="absolute bottom-2 left-2 rounded-md bg-slate-900/75 px-2 py-0.5 text-[11px] font-medium text-white">
                  {snapshot.landmarks.length} {t.landmarksTracked}
                </div>
              )}
            </div>

            {/* Always-Upright Camera Leveling Controls */}
            <div className="mt-3 rounded-xl border border-teal-100 bg-teal-50/40 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-900">
                  <Compass className="h-3.5 w-3.5 text-teal-700" />
                  {t.orientationTitle}
                </span>
                <span className="tabular-nums text-[11px] font-semibold text-teal-800">
                  {rotationMode === 'auto'
                    ? `${t.autoActiveDesc} ${appliedAngleDeg}°`
                    : `${t.manualActiveDesc} ${appliedAngleDeg}°`}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {ROTATION_OPTIONS.map((opt) => {
                  const active = rotationMode === opt;
                  return (
                    <button
                      key={String(opt)}
                      type="button"
                      onClick={() => onSelectRotationMode(opt)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                        active
                          ? 'bg-teal-700 text-white shadow-sm'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {opt === 'auto' ? t.autoUpright : `${opt}°`}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
              <div className="text-xs font-semibold text-slate-800">{t.readinessTitle}</div>
              <p className="mt-1 text-xs text-slate-600">
                {locValidation ? `${locValidation.label} — ${locValidation.hint}` : t.readinessEmpty}
              </p>
            </div>
          </div>

          {/* Optional On-Demand SmartSpectra Insight */}
          <div className="rounded-2xl border border-[#DCE4EE] bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">{t.insightTitle}</h3>
              </div>
              <button
                type="button"
                onClick={onRequestInsight}
                disabled={mode === 'idle' || insightLoading}
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {insightLoading ? t.requesting : t.requestTip}
              </button>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">{t.insightDesc}</p>
            {insightText && (
              <div className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3 text-xs leading-relaxed text-indigo-950">
                {insightText}
              </div>
            )}
          </div>
        </div>

        {/* Right: Warm-up, Cardio Waveform, and Face Signals */}
        <div className="space-y-4 xl:col-span-7">
          <div className="rounded-2xl border border-[#DCE4EE] bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-teal-700" />
                <h2 className="text-sm font-bold text-slate-900">{t.warmupTitle}</h2>
              </div>
              <span className="tabular-nums text-xs text-slate-500">
                {t.elapsed}: {warmup.elapsedSeconds}s
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                {
                  title: t.pulseWarm,
                  value:
                    snapshot.pulseRate.value !== null
                      ? `${snapshot.pulseRate.value.toFixed(1)} BPM`
                      : '—',
                  conf: snapshot.pulseRate.confidence,
                  pct: warmup.pulsePercent,
                  stable: snapshot.pulseRate.stable,
                },
                {
                  title: t.breathingWarm,
                  value:
                    snapshot.breathingRate.value !== null
                      ? `${snapshot.breathingRate.value.toFixed(1)} /min`
                      : '—',
                  conf: snapshot.breathingRate.confidence,
                  pct: warmup.breathingPercent,
                  stable: snapshot.breathingRate.stable,
                },
                {
                  title: t.hrvWarm,
                  value:
                    snapshot.hrv.rmssd !== null ? `${snapshot.hrv.rmssd.toFixed(1)} ms` : '—',
                  conf: snapshot.hrv.confidence,
                  pct: warmup.hrvPercent,
                  stable: snapshot.hrv.stable,
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3"
                >
                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span>{item.title}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                        item.stable
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {item.stable ? t.stable : t.warming}
                    </span>
                  </div>
                  <div className="tabular-nums mt-1 text-lg font-bold text-slate-900">
                    {item.value}
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full bg-teal-600 transition-all duration-300"
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                  <div className="tabular-nums mt-1 text-[11px] text-slate-500">
                    {TRANSLATIONS[lang].aac.confidence}: {item.conf}%
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#DCE4EE] bg-white p-4 shadow-sm">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">{t.arterialTitle}</h3>
              <span className="text-[11px] font-medium text-amber-800">
                {t.arterialDisclaimer}
              </span>
            </div>
            <canvas
              ref={arterialCanvasRef}
              className="h-32 w-full rounded-xl border border-slate-200"
              aria-label={t.arterialTitle}
            />
          </div>

          <div className="rounded-2xl border border-[#DCE4EE] bg-white p-4 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900">{t.faceTitle}</h3>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
                <div className="flex items-center gap-2.5">
                  <Eye className="h-4 w-4 text-teal-700" />
                  <div>
                    <div className="text-xs font-semibold text-slate-800">{t.blinkDetection}</div>
                    <div className="tabular-nums text-[11px] text-slate-500">
                      {t.rollingRate}: {blinksPerMinute} {t.blinksPerMin}
                    </div>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    snapshot.blinking.detected
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {snapshot.blinking.detected ? t.blinkActive : t.openEyes}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
                <div className="flex items-center gap-2.5">
                  <Mic className="h-4 w-4 text-indigo-600" />
                  <div>
                    <div className="text-xs font-semibold text-slate-800">{t.talkingDetection}</div>
                    <div className="text-[11px] text-slate-500">{t.talkingSub}</div>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    snapshot.talking.detected
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {snapshot.talking.detected ? t.talkingActive : t.quiet}
                </span>
              </div>
            </div>

            <div className="mt-3 space-y-2">
              {snapshot.expressions.length === 0 ? (
                <div className="text-xs text-slate-500">{t.exprEmpty}</div>
              ) : (
                snapshot.expressions.slice(0, 5).map((item) => (
                  <div key={item.type} className="flex items-center gap-3 text-xs">
                    <span className="w-28 truncate font-medium text-slate-700">
                      {translateExpression(item.type, lang)}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-teal-600 transition-all duration-200"
                        style={{ width: `${item.confidence}%` }}
                      />
                    </div>
                    <span className="tabular-nums w-9 text-right font-semibold text-slate-700">
                      {item.confidence}%
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
