import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Pause, Play, RotateCcw, Wind } from 'lucide-react';
import { analyzeBreathingTraces } from '../domain/breathingAnalyzer';
import { BREATHING_PROTOCOLS, evaluatePacer } from '../domain/pacerEngine';
import type { BiometricSnapshot, BreathingProtocolId } from '../domain/types';
import {
  getLocalizedBreathingAnalysis,
  TRANSLATIONS,
  type Language,
} from '../i18n/translations';

interface BreathKinStudioViewProps {
  lang: Language;
  snapshot: BiometricSnapshot;
  protocolId: BreathingProtocolId;
  pacerRunning: boolean;
  onChangeProtocol: (id: BreathingProtocolId) => void;
  onTogglePacer: () => void;
  onResetSession: () => void;
}

export const BreathKinStudioView: React.FC<BreathKinStudioViewProps> = ({
  lang,
  snapshot,
  protocolId,
  pacerRunning,
  onChangeProtocol,
  onTogglePacer,
  onResetSession,
}) => {
  const t = TRANSLATIONS[lang].breathkin;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pacerElapsedMs, setPacerElapsedMs] = useState(0);
  const lastTickRef = useRef<number | null>(null);

  const analysis = useMemo(
    () => analyzeBreathingTraces(snapshot.chestTrace, snapshot.abdomenTrace),
    [snapshot.chestTrace, snapshot.abdomenTrace],
  );
  const locAnalysis = getLocalizedBreathingAnalysis(analysis, lang);

  useEffect(() => {
    setPacerElapsedMs(0);
    lastTickRef.current = null;
  }, [protocolId]);

  useEffect(() => {
    if (!pacerRunning) {
      lastTickRef.current = null;
      return;
    }
    lastTickRef.current = performance.now();
    // 10 Hz React update; GPU CSS transitions keep ring motion silky 60fps
    // without starving the SmartSpectra camera pipeline on the main thread.
    const id = window.setInterval(() => {
      const now = performance.now();
      if (lastTickRef.current !== null) {
        const dt = Math.min(250, now - lastTickRef.current);
        setPacerElapsedMs((prev) => prev + dt);
      }
      lastTickRef.current = now;
    }, 100);
    return () => window.clearInterval(id);
  }, [pacerRunning]);

  const pacer = useMemo(
    () => evaluatePacer(protocolId, pacerElapsedMs),
    [protocolId, pacerElapsedMs],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth || 720;
    const height = canvas.clientHeight || 240;
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    const rows = 4;
    for (let r = 1; r < rows; r++) {
      const y = (height / rows) * r;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    const cols = 8;
    for (let c = 1; c < cols; c++) {
      const x = (width / cols) * c;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    const drawSeries = (
      samples: Array<{ value: number }>,
      color: string,
      bandTop: number,
      bandHeight: number,
    ) => {
      if (samples.length < 2) return;
      let min = Infinity;
      let max = -Infinity;
      for (const s of samples) {
        if (s.value < min) min = s.value;
        if (s.value > max) max = s.value;
      }
      const span = Math.max(max - min, 0.05);
      const pad = 14;
      const usableH = bandHeight - pad * 2;

      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < samples.length; i++) {
        const x = (i / (samples.length - 1)) * (width - 16) + 8;
        const norm = (samples[i].value - min) / span;
        const y = bandTop + pad + (1 - norm) * usableH;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    drawSeries(snapshot.chestTrace, '#0F766E', 0, height / 2);
    drawSeries(snapshot.abdomenTrace, '#4338CA', height / 2, height / 2);

    ctx.strokeStyle = '#CBD5E1';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = '600 11px Inter, Segoe UI, sans-serif';
    ctx.fillStyle = '#0F766E';
    ctx.fillText(
      lang === 'th' ? 'ช่วงหน้าอก (UPPER CHEST)' : 'UPPER CHEST (breathing.upperTrace)',
      12,
      18,
    );
    ctx.fillStyle = '#4338CA';
    ctx.fillText(
      lang === 'th'
        ? 'กระบังลม / หน้าท้อง (DIAPHRAGM)'
        : 'DIAPHRAGM / ABDOMEN (breathing.lowerTrace)',
      12,
      height / 2 + 18,
    );
  }, [lang, snapshot.chestTrace, snapshot.abdomenTrace]);

  const chestRingScale = 0.72 + analysis.chestLevel * 0.32;
  const abdomenRingScale = 0.72 + analysis.abdomenLevel * 0.36;
  const pacerRingScale = 0.55 + pacer.targetExpansion * 0.45;

  return (
    <div className="space-y-5">
      {/* Header & Protocol Selector */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DCE4EE] bg-white p-4 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <Wind className="h-5 w-5 text-teal-700" />
            <h2 className="text-base font-bold text-slate-900">{t.title}</h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">{t.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onTogglePacer}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              pacerRunning
                ? 'bg-teal-700 text-white hover:bg-teal-800'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {pacerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {pacerRunning ? t.pausePacer : t.startPacer}
          </button>

          <button
            type="button"
            onClick={() => {
              setPacerElapsedMs(0);
              onResetSession();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t.resetSession}
          </button>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-[11px] font-semibold text-teal-800">
            <Eye className="h-3.5 w-3.5" />
            {t.doubleBlinkHint}
          </span>
        </div>
      </div>

      {/* Protocol Pills */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {(Object.keys(BREATHING_PROTOCOLS) as BreathingProtocolId[]).map((id) => {
          const proto = t.protocols[id];
          const selected = id === protocolId;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChangeProtocol(id)}
              className={`rounded-xl border p-3.5 text-left transition ${
                selected
                  ? 'border-teal-600 bg-teal-50/70 shadow-sm'
                  : 'border-[#DCE4EE] bg-white hover:border-teal-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-900">{proto.name}</span>
                <span className="tabular-nums rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-teal-800 ring-1 ring-slate-200">
                  {proto.targetBpmLabel}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600">{proto.subtitle}</p>
            </button>
          );
        })}
      </div>

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-8">
          <div className="rounded-2xl border border-[#DCE4EE] bg-white p-4 shadow-sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{t.oscilloscopeTitle}</h3>
                <p className="text-xs text-slate-500">{t.oscilloscopeSubtitle}</p>
              </div>
              <span className="tabular-nums rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700">
                {t.rateLabel}:{' '}
                {snapshot.breathingRate.value !== null
                  ? `${snapshot.breathingRate.value.toFixed(1)} br/min`
                  : t.calibrating30s}
              </span>
            </div>

            <canvas
              ref={canvasRef}
              className="h-64 w-full rounded-xl border border-slate-200"
              aria-label={t.oscilloscopeTitle}
            />
          </div>

          <div className="rounded-2xl border border-[#DCE4EE] bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {t.balanceTitle}
                </div>
                <div className="mt-0.5 text-lg font-bold text-slate-900">
                  {locAnalysis.balanceLabel}
                </div>
              </div>
              <div className="tabular-nums flex items-center gap-4 text-sm font-bold">
                <span className="text-teal-700">
                  {t.chestLabel} {analysis.chestPercent}%
                </span>
                <span className="text-indigo-700">
                  {t.diaphragmLabel} {analysis.diaphragmaticPercent}%
                </span>
              </div>
            </div>

            <div className="mt-3 flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="bg-teal-600 transition-all duration-300"
                style={{ width: `${analysis.chestPercent}%` }}
              />
              <div
                className="bg-indigo-600 transition-all duration-300"
                style={{ width: `${analysis.diaphragmaticPercent}%` }}
              />
            </div>

            <p className="mt-3 text-sm text-slate-600">{locAnalysis.coachingTip}</p>
          </div>
        </div>

        <div className="space-y-4 xl:col-span-4">
          <div className="rounded-2xl border border-[#DCE4EE] bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900">{t.guidedTitle}</h3>
            <p className="mt-0.5 text-xs text-slate-500">{t.guidedSubtitle}</p>

            <div className="relative mx-auto my-5 flex h-56 w-56 items-center justify-center">
              <div
                className="absolute rounded-full border-2 border-dashed border-teal-400/80 bg-teal-50/40 transition-transform duration-150"
                style={{
                  width: '196px',
                  height: '196px',
                  transform: `scale(${pacerRingScale})`,
                }}
              />
              <div
                className="absolute top-6 rounded-full border-2 border-teal-700 bg-teal-100/50 transition-transform duration-150"
                style={{
                  width: '92px',
                  height: '92px',
                  transform: `scale(${chestRingScale})`,
                }}
              />
              <div
                className="absolute bottom-6 rounded-full border-2 border-indigo-700 bg-indigo-100/50 transition-transform duration-150"
                style={{
                  width: '104px',
                  height: '104px',
                  transform: `scale(${abdomenRingScale})`,
                }}
              />

              <div className="relative z-10 rounded-xl bg-white/90 px-3.5 py-2 text-center shadow-sm ring-1 ring-slate-200">
                <div className="text-xs font-bold uppercase tracking-wide text-teal-800">
                  {t.pacerPhases[pacer.phase]}
                </div>
                {protocolId !== 'free' && (
                  <div className="tabular-nums text-2xl font-extrabold text-slate-900">
                    {pacer.secondsRemaining}s
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-2.5">
                <div className="text-slate-500">{t.cycles}</div>
                <div className="tabular-nums mt-0.5 text-base font-bold text-slate-900">
                  {pacer.cycleCount}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-2.5">
                <div className="text-slate-500">{t.pulse}</div>
                <div className="tabular-nums mt-0.5 text-base font-bold text-slate-900">
                  {snapshot.pulseRate.value !== null ? Math.round(snapshot.pulseRate.value) : '—'}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-2.5">
                <div className="text-slate-500">{t.hrv}</div>
                <div className="tabular-nums mt-0.5 text-base font-bold text-slate-900">
                  {snapshot.hrv.rmssd !== null ? `${Math.round(snapshot.hrv.rmssd)}ms` : '—'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
