import React from 'react';
import { AlertCircle, Camera, Globe, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { TRANSLATIONS, type Language } from '../i18n/translations';

interface ConsentModalProps {
  lang: Language;
  open: boolean;
  hasApiKey: boolean;
  enableTelemetry: boolean;
  onChangeLang: (lang: Language) => void;
  onToggleTelemetry: (enabled: boolean) => void;
  onConsentLive: () => void;
  onStartSimulation: () => void;
  onOpenSettings: () => void;
  onClose: () => void;
}

export const ConsentModal: React.FC<ConsentModalProps> = ({
  lang,
  open,
  hasApiKey,
  enableTelemetry,
  onChangeLang,
  onToggleTelemetry,
  onConsentLive,
  onStartSimulation,
  onOpenSettings,
  onClose,
}) => {
  if (!open) return null;
  const t = TRANSLATIONS[lang].consent;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="consent-modal-title"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-[#DCE4EE] bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h2 id="consent-modal-title" className="text-lg font-semibold text-slate-900">
                {t.title}
              </h2>
              <p className="text-sm text-slate-600">{t.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
              <Globe className="mx-1 h-3.5 w-3.5 text-slate-500" />
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`rounded px-2 py-0.5 ${
                  lang === 'en' ? 'bg-teal-700 text-white' : 'text-slate-600'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('th')}
                className={`rounded px-2 py-0.5 ${
                  lang === 'th' ? 'bg-teal-700 text-white' : 'text-slate-600'
                }`}
              >
                ไทย
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-2.5 py-1 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700"
            >
              {t.close}
            </button>
          </div>
        </div>

        <div className="mt-4 space-y-3 text-sm text-slate-700">
          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
            <p className="font-medium text-slate-900">{t.whatProcessed}</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-slate-600">
              <li>{t.bullet1}</li>
              <li>{t.bullet2}</li>
              <li>{t.bullet3}</li>
            </ul>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition hover:border-teal-300">
            <input
              type="checkbox"
              checked={enableTelemetry}
              onChange={(e) => onToggleTelemetry(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
            />
            <div className="text-xs leading-relaxed text-slate-600">
              <span className="font-semibold text-slate-900">{t.telemetryTitle}</span>
              <p className="mt-0.5">{t.telemetryDesc}</p>
            </div>
          </label>

          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <p>
              <strong>{t.nonMedicalTitle}</strong> {t.nonMedicalBody}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onStartSimulation}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <Sparkles className="h-4 w-4 text-indigo-600" />
            {t.trySim}
          </button>

          <div className="flex items-center gap-2.5">
            {!hasApiKey && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-sm font-medium text-teal-800 hover:bg-teal-100"
              >
                <Lock className="h-4 w-4" />
                {t.addApiKeyFirst}
              </button>
            )}
            <button
              type="button"
              onClick={onConsentLive}
              disabled={!hasApiKey}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <Camera className="h-4 w-4" />
              {t.consentLive}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
