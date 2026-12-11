import React from 'react';
import {
  Camera,
  Compass,
  ExternalLink,
  KeyRound,
  ShieldCheck,
  Sliders,
  Trash2,
} from 'lucide-react';
import type { RotationMode } from '../domain/orientationHelper';
import type { ConsentConfig } from '../domain/types';
import type { NativeCameraInfo } from '../global';
import { TRANSLATIONS, type Language } from '../i18n/translations';

interface PrivacySettingsViewProps {
  lang: Language;
  apiKey: string;
  apiKeyFromEnv: boolean;
  cameras: NativeCameraInfo[];
  selectedCameraId: string;
  rotationMode: RotationMode;
  appliedAngleDeg: number;
  consent: ConsentConfig;
  doubleBlinkWindowMs: number;
  onChangeApiKey: (value: string) => void;
  onSelectCamera: (deviceId: string) => void;
  onSelectRotationMode: (mode: RotationMode) => void;
  onRefreshCameras: () => void;
  onUpdateConsent: (patch: Partial<ConsentConfig>) => void;
  onChangeDoubleBlinkWindow: (ms: number) => void;
  onWipeAllSessionData: () => void;
  onOpenExternal: (url: string) => void;
}

const ROTATION_OPTIONS: RotationMode[] = ['auto', 0, 90, 180, 270];

export const PrivacySettingsView: React.FC<PrivacySettingsViewProps> = ({
  lang,
  apiKey,
  apiKeyFromEnv,
  cameras,
  selectedCameraId,
  rotationMode,
  appliedAngleDeg,
  consent,
  doubleBlinkWindowMs,
  onChangeApiKey,
  onSelectCamera,
  onSelectRotationMode,
  onRefreshCameras,
  onUpdateConsent,
  onChangeDoubleBlinkWindow,
  onWipeAllSessionData,
  onOpenExternal,
}) => {
  const t = TRANSLATIONS[lang].privacy;
  const ti = TRANSLATIONS[lang].inspector;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Presage API Key Configuration */}
      <section className="rounded-2xl border border-[#DCE4EE] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-5 w-5 text-teal-700" />
            <div>
              <h2 className="text-base font-bold text-slate-900">{t.apiTitle}</h2>
              <p className="text-xs text-slate-500">{t.apiSubtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              onOpenExternal('https://physiology.presagetech.com/auth/register')
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
          >
            {t.getApiKey}
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-4 space-y-2">
          <label className="block text-xs font-semibold text-slate-700" htmlFor="api-key-input">
            SMARTSPECTRA_API_KEY
          </label>
          <input
            id="api-key-input"
            type="password"
            value={apiKey}
            onChange={(e) => onChangeApiKey(e.target.value)}
            placeholder={t.apiPlaceholder}
            className="w-full rounded-xl border border-slate-300 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
          />
          <p className="text-xs text-slate-500">
            {apiKeyFromEnv ? t.loadedFromEnv : t.promoHint}
          </p>
        </div>
      </section>

      {/* Camera, Always-Upright Orientation & Gesture Tuning */}
      <section className="rounded-2xl border border-[#DCE4EE] bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Camera className="h-5 w-5 text-teal-700" />
            <div>
              <h2 className="text-base font-bold text-slate-900">{t.cameraTitle}</h2>
              <p className="text-xs text-slate-500">{t.cameraSubtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRefreshCameras}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            {t.refreshCameras}
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label
              htmlFor="camera-select"
              className="block text-xs font-semibold text-slate-700"
            >
              {t.webcamDevice}
            </label>
            <select
              id="camera-select"
              value={selectedCameraId}
              onChange={(e) => onSelectCamera(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F8FAFC] px-3 py-2.5 text-sm text-slate-800"
            >
              <option value="">{t.defaultCamera}</option>
              {cameras.map((cam, index) => (
                <option key={cam.id || index} value={cam.id}>
                  {cam.name || `Camera ${index + 1}`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="blink-window"
              className="flex items-center justify-between text-xs font-semibold text-slate-700"
            >
              <span className="inline-flex items-center gap-1.5">
                <Sliders className="h-3.5 w-3.5 text-teal-700" />
                {t.blinkWindow}
              </span>
              <span className="tabular-nums text-teal-800">{doubleBlinkWindowMs} ms</span>
            </label>
            <input
              id="blink-window"
              type="range"
              min={650}
              max={1350}
              step={50}
              value={doubleBlinkWindowMs}
              onChange={(e) => onChangeDoubleBlinkWindow(Number(e.target.value))}
              className="mt-3 w-full accent-teal-700"
            />
            <p className="mt-1 text-[11px] text-slate-500">{t.blinkHint}</p>
          </div>
        </div>

        {/* Orientation Selector */}
        <div className="mt-4 rounded-xl border border-teal-100 bg-teal-50/40 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-900">
              <Compass className="h-4 w-4 text-teal-700" />
              {t.orientationMode}
            </span>
            <span className="tabular-nums text-xs font-semibold text-teal-800">
              {rotationMode === 'auto'
                ? `${ti.autoActiveDesc} ${appliedAngleDeg}°`
                : `${ti.manualActiveDesc} ${appliedAngleDeg}°`}
            </span>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {ROTATION_OPTIONS.map((opt) => (
              <button
                key={String(opt)}
                type="button"
                onClick={() => onSelectRotationMode(opt)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  rotationMode === opt
                    ? 'bg-teal-700 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {opt === 'auto' ? ti.autoUpright : `${opt}°`}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Consent, SDK Telemetry & Data Wipe */}
      <section className="rounded-2xl border border-[#DCE4EE] bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-teal-700" />
          <div>
            <h2 className="text-base font-bold text-slate-900">{t.consentTitle}</h2>
            <p className="text-xs text-slate-500">{t.consentSubtitle}</p>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3.5">
            <input
              type="checkbox"
              checked={consent.enableSdkTelemetry}
              onChange={(e) => onUpdateConsent({ enableSdkTelemetry: e.target.checked })}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700"
            />
            <div className="text-xs text-slate-600">
              <div className="font-semibold text-slate-900">{t.telemetryLabel}</div>
              <p className="mt-0.5 leading-relaxed">{t.telemetryBody}</p>
            </div>
          </label>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3.5">
            <input
              type="checkbox"
              checked={consent.speechEnabled}
              onChange={(e) => onUpdateConsent({ speechEnabled: e.target.checked })}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700"
            />
            <div className="text-xs text-slate-600">
              <div className="font-semibold text-slate-900">{t.speechLabel}</div>
              <p className="mt-0.5">{t.speechBody}</p>
            </div>
          </label>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <p className="max-w-xl text-xs text-slate-500">
            <strong>{t.nonMedicalLead}</strong> {t.nonMedicalText}
          </p>

          <button
            type="button"
            onClick={onWipeAllSessionData}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t.wipeAll}
          </button>
        </div>
      </section>
    </div>
  );
};
