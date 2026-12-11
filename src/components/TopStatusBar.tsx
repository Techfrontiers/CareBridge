import React from 'react';
import {
  Camera,
  CameraOff,
  Compass,
  Eye,
  EyeOff,
  Globe,
  HeartPulse,
  RotateCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type { RotationMode } from '../domain/orientationHelper';
import type { SignalSourceMode, ValidationState } from '../domain/types';
import {
  getLocalizedValidation,
  TRANSLATIONS,
  type Language,
} from '../i18n/translations';

interface TopStatusBarProps {
  lang: Language;
  mode: SignalSourceMode;
  validation: ValidationState | null;
  privacyBlur: boolean;
  rotationMode: RotationMode;
  appliedAngleDeg: number;
  onChangeLang: (lang: Language) => void;
  onTogglePrivacyBlur: () => void;
  onQuickRotate90: () => void;
  onEnableAutoUpright: () => void;
  onRequestStart: () => void;
  onStop: () => void;
}

export const TopStatusBar: React.FC<TopStatusBarProps> = ({
  lang,
  mode,
  validation,
  privacyBlur,
  rotationMode,
  appliedAngleDeg,
  onChangeLang,
  onTogglePrivacyBlur,
  onQuickRotate90,
  onEnableAutoUpright,
  onRequestStart,
  onStop,
}) => {
  const t = TRANSLATIONS[lang];
  const isRunning = mode !== 'idle';
  const locValidation = validation ? getLocalizedValidation(validation, lang) : null;

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE4EE] bg-white px-5 py-3">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm">
          <HeartPulse className="h-5 w-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-base font-bold tracking-tight text-slate-900">CareBridge</h1>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
              {t.brandSubtitle}
            </span>
          </div>
          <p className="text-xs text-slate-500">{t.nonMedicalTagline}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* EN / ไทย Language Switcher */}
        <div
          className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold"
          role="group"
          aria-label="Language switcher"
        >
          <Globe className="mx-1.5 h-3.5 w-3.5 text-slate-500" />
          <button
            type="button"
            onClick={() => onChangeLang('en')}
            className={`rounded-md px-2 py-1 transition ${
              lang === 'en'
                ? 'bg-teal-700 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => onChangeLang('th')}
            className={`rounded-md px-2 py-1 transition ${
              lang === 'th'
                ? 'bg-teal-700 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            ไทย
          </button>
        </div>

        {/* Source status pill */}
        {mode === 'live' && (
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-600" />
            {t.statusLive}
          </span>
        )}
        {mode === 'simulation' && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
            <Sparkles className="h-3.5 w-3.5" />
            {t.statusSim}
          </span>
        )}
        {mode === 'idle' && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            <CameraOff className="h-3.5 w-3.5" />
            {t.statusOff}
          </span>
        )}

        {/* Validation quality pill */}
        {isRunning && validation && locValidation && (
          <span
            title={locValidation.hint}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
              validation.severity === 'ready'
                ? 'border-teal-200 bg-teal-50 text-teal-800'
                : validation.severity === 'warn'
                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                  : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            {locValidation.label}
          </span>
        )}

        {/* Live Upright / Rotate 90° Controls */}
        {mode === 'live' && (
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={onEnableAutoUpright}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                rotationMode === 'auto'
                  ? 'border-teal-300 bg-teal-50 text-teal-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
              title={t.autoUprightShort}
            >
              <Compass className="h-3.5 w-3.5" />
              <span className="tabular-nums">
                {rotationMode === 'auto' ? `Auto ${appliedAngleDeg}°` : `${appliedAngleDeg}°`}
              </span>
            </button>
            <button
              type="button"
              onClick={onQuickRotate90}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              title={t.rotate90}
            >
              <RotateCw className="h-3.5 w-3.5" />
              90°
            </button>
          </div>
        )}

        {/* Quick Privacy Blur toggle */}
        <button
          type="button"
          onClick={onTogglePrivacyBlur}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          {privacyBlur ? (
            <EyeOff className="h-3.5 w-3.5 text-teal-700" />
          ) : (
            <Eye className="h-3.5 w-3.5" />
          )}
          {privacyBlur ? t.previewBlurred : t.blurPreview}
        </button>

        {/* Start / Stop button */}
        {isRunning ? (
          <button
            type="button"
            onClick={onStop}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-800"
          >
            <CameraOff className="h-3.5 w-3.5" />
            {t.stopCamera}
          </button>
        ) : (
          <button
            type="button"
            onClick={onRequestStart}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-800"
          >
            <Camera className="h-3.5 w-3.5" />
            {t.startSensing}
          </button>
        )}
      </div>
    </header>
  );
};
