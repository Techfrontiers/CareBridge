import React from 'react';
import {
  Bed,
  Bell,
  CheckCircle2,
  Droplets,
  Eye,
  MessageSquare,
  Mic,
  Moon,
  Pause,
  Play,
  Thermometer,
  Trash2,
  Volume2,
  Wind,
} from 'lucide-react';
import { AAC_TILES } from '../domain/aacScanner';
import type {
  AacTile,
  BiometricSnapshot,
  CaregiverLogEntry,
  ValidationState,
} from '../domain/types';
import {
  getLocalizedValidation,
  translateExpression,
  TRANSLATIONS,
  type Language,
} from '../i18n/translations';

interface CareBridgeAacViewProps {
  lang: Language;
  snapshot: BiometricSnapshot;
  validation: ValidationState | null;
  scanIndex: number;
  isScanning: boolean;
  scanIntervalMs: number;
  pendingFirstBlink: boolean;
  lastDoubleBlinkMs: number | null;
  caregiverAlertActive: boolean;
  logEntries: CaregiverLogEntry[];
  onToggleScanning: () => void;
  onChangeScanInterval: (ms: number) => void;
  onSelectTile: (tile: AacTile, trigger: 'double-blink' | 'click') => void;
  onAcknowledgeAlert: () => void;
  onClearLog: () => void;
  onTestVoice: () => void;
}

function TileIcon({ name, className }: { name: string; className?: string }) {
  switch (name) {
    case 'droplets':
      return <Droplets className={className} />;
    case 'bed':
      return <Bed className={className} />;
    case 'bell':
      return <Bell className={className} />;
    case 'wind':
      return <Wind className={className} />;
    case 'thermometer':
      return <Thermometer className={className} />;
    case 'moon':
      return <Moon className={className} />;
    case 'check':
      return <CheckCircle2 className={className} />;
    default:
      return <MessageSquare className={className} />;
  }
}

export const CareBridgeAacView: React.FC<CareBridgeAacViewProps> = ({
  lang,
  snapshot,
  validation,
  scanIndex,
  isScanning,
  scanIntervalMs,
  pendingFirstBlink,
  lastDoubleBlinkMs,
  caregiverAlertActive,
  logEntries,
  onToggleScanning,
  onChangeScanInterval,
  onSelectTile,
  onAcknowledgeAlert,
  onClearLog,
  onTestVoice,
}) => {
  const t = TRANSLATIONS[lang].aac;
  const tileTexts = TRANSLATIONS[lang].aacTiles;
  const locValidation = validation ? getLocalizedValidation(validation, lang) : null;

  const isTalking = snapshot.talking.detected;
  const recentDoubleBlink =
    lastDoubleBlinkMs !== null && Date.now() - lastDoubleBlinkMs < 1500;

  return (
    <div className="space-y-5">
      {/* Urgent Caregiver Banner */}
      {caregiverAlertActive && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-rose-300 bg-rose-50 px-5 py-3.5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-600 text-white">
              <Bell className="h-5 w-5 animate-bounce" />
            </div>
            <div>
              <div className="text-sm font-bold text-rose-900">{t.alertTitle}</div>
              <div className="text-xs text-rose-700">{t.alertSubtitle}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onAcknowledgeAlert}
            className="rounded-xl bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
          >
            {t.acknowledge}
          </button>
        </div>
      )}

      {/* Hands-Free Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DCE4EE] bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onToggleScanning}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              isScanning
                ? 'bg-teal-700 text-white hover:bg-teal-800'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {isScanning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {isScanning ? t.autoScanOn : t.autoScanPaused}
          </button>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <span>{t.scanSpeed}</span>
            <input
              type="range"
              min={1800}
              max={4000}
              step={200}
              value={scanIntervalMs}
              onChange={(e) => onChangeScanInterval(Number(e.target.value))}
              className="w-28 accent-teal-700"
            />
            <span className="tabular-nums w-9 text-right font-semibold text-slate-800">
              {(scanIntervalMs / 1000).toFixed(1)}s
            </span>
          </label>

          <button
            type="button"
            onClick={onTestVoice}
            className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 transition hover:bg-teal-100"
          >
            <Volume2 className="h-3.5 w-3.5" />
            {t.testVoice}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
              recentDoubleBlink
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : pendingFirstBlink
                  ? 'border-teal-300 bg-teal-50 text-teal-800'
                  : 'border-slate-200 bg-slate-50 text-slate-600'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            {recentDoubleBlink
              ? t.doubleBlinkConfirmed
              : pendingFirstBlink
                ? t.firstBlinkDetected
                : t.doubleBlinkPrompt}
          </span>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              isTalking
                ? 'border-indigo-300 bg-indigo-50 text-indigo-800'
                : 'border-slate-200 bg-slate-50 text-slate-500'
            }`}
          >
            <Mic className="h-3.5 w-3.5" />
            {isTalking ? t.userSpeakingPaused : t.listeningSpeech}
          </span>
        </div>
      </div>

      {/* Main Split: 8-Tile AAC Board + Caregiver Comfort & Activity Column */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {AAC_TILES.map((tile, idx) => {
              const isHighlighted = idx === scanIndex;
              const loc = tileTexts[tile.id] ?? {
                title: tile.title,
                spokenText: tile.spokenText,
              };
              return (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => onSelectTile(tile, 'click')}
                  className={`group relative flex flex-col justify-between rounded-2xl border-2 p-5 text-left transition ${
                    isHighlighted
                      ? tile.urgent
                        ? 'border-rose-600 bg-rose-50/70 shadow-md ring-4 ring-rose-100'
                        : 'border-teal-700 bg-teal-50/70 shadow-md ring-4 ring-teal-100'
                      : 'border-[#DCE4EE] bg-white hover:border-teal-300 hover:bg-slate-50/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                        tile.urgent
                          ? 'bg-rose-100 text-rose-700'
                          : tile.category === 'breathing'
                            ? 'bg-indigo-100 text-indigo-700'
                            : 'bg-teal-100 text-teal-800'
                      }`}
                    >
                      <TileIcon name={tile.icon} className="h-6 w-6" />
                    </div>

                    {isHighlighted && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          tile.urgent ? 'bg-rose-700 text-white' : 'bg-teal-700 text-white'
                        }`}
                      >
                        {t.doubleBlinkToSpeak}
                      </span>
                    )}
                  </div>

                  <div className="mt-4">
                    <div className="text-lg font-bold text-slate-900">{loc.title}</div>
                    <p className="mt-1 text-sm text-slate-600">{loc.spokenText}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Side: Live Comfort Strip + Ephemeral Caregiver Log */}
        <div className="space-y-4 xl:col-span-4">
          <div className="rounded-2xl border border-[#DCE4EE] bg-white p-4 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900">{t.comfortTitle}</h2>
            <p className="mt-0.5 text-xs text-slate-500">{t.comfortSubtitle}</p>

            <div className="mt-3.5 grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
                <div className="text-xs text-slate-500">{t.pulseRate}</div>
                <div className="tabular-nums mt-0.5 text-xl font-bold text-slate-900">
                  {snapshot.pulseRate.value !== null
                    ? `${Math.round(snapshot.pulseRate.value)} BPM`
                    : t.warmingUp}
                </div>
                <div className="tabular-nums mt-1 text-[11px] text-slate-500">
                  {t.confidence}: {snapshot.pulseRate.confidence}%
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
                <div className="text-xs text-slate-500">{t.breathingRate}</div>
                <div className="tabular-nums mt-0.5 text-xl font-bold text-slate-900">
                  {snapshot.breathingRate.value !== null
                    ? `${snapshot.breathingRate.value.toFixed(1)} /min`
                    : t.warmingUp}
                </div>
                <div className="tabular-nums mt-1 text-[11px] text-slate-500">
                  {t.confidence}: {snapshot.breathingRate.confidence}%
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
                <div className="text-xs text-slate-500">{t.hrvRmssd}</div>
                <div className="tabular-nums mt-0.5 text-lg font-bold text-slate-900">
                  {snapshot.hrv.rmssd !== null ? `${snapshot.hrv.rmssd.toFixed(0)} ms` : '—'}
                </div>
                <div className="text-[11px] text-slate-500">{t.window60s}</div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
                <div className="text-xs text-slate-500">{t.expressionCue}</div>
                <div className="mt-0.5 text-lg font-bold text-slate-900">
                  {translateExpression(snapshot.dominantExpression, lang)}
                </div>
                <div className="text-[11px] text-slate-500">
                  {snapshot.talking.detected ? t.speakingDetected : t.quiet}
                </div>
              </div>
            </div>

            {locValidation && (
              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">{locValidation.label}:</span>{' '}
                {locValidation.hint}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#DCE4EE] bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Volume2 className="h-4 w-4 text-teal-700" />
                <h2 className="text-sm font-bold text-slate-900">{t.logTitle}</h2>
              </div>
              {logEntries.length > 0 && (
                <button
                  type="button"
                  onClick={onClearLog}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t.clear}
                </button>
              )}
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500">{t.logSubtitle}</p>

            <div className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
              {logEntries.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                  {t.logEmpty}
                </div>
              ) : (
                logEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className={`rounded-xl border p-3 text-xs ${
                      entry.urgent
                        ? 'border-rose-200 bg-rose-50/60'
                        : 'border-slate-200 bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">{entry.title}</span>
                      <span className="tabular-nums text-[11px] text-slate-500">
                        {new Date(entry.timestampMs).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600">{entry.spokenText}</p>
                    <div className="mt-1 text-[10px] font-medium uppercase tracking-wide text-teal-700">
                      {entry.trigger === 'double-blink' ? t.viaBlink : t.viaClick}
                    </div>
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
