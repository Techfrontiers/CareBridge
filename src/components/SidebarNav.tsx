import React from 'react';
import { Activity, HandHeart, Radio, ShieldCheck, Wind } from 'lucide-react';
import type { ActiveTab, BiometricSnapshot } from '../domain/types';
import {
  translateExpression,
  TRANSLATIONS,
  type Language,
} from '../i18n/translations';

interface SidebarNavProps {
  lang: Language;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  snapshot: BiometricSnapshot;
  telemetryEnabled: boolean;
  blinksPerMinute: number;
}

const NAV_ICONS: Record<ActiveTab, React.FC<{ className?: string }>> = {
  aac: HandHeart,
  breathkin: Wind,
  inspector: Activity,
  privacy: ShieldCheck,
};

const TAB_ORDER: ActiveTab[] = ['aac', 'breathkin', 'inspector', 'privacy'];

export const SidebarNav: React.FC<SidebarNavProps> = ({
  lang,
  activeTab,
  onSelectTab,
  snapshot,
  telemetryEnabled,
  blinksPerMinute,
}) => {
  const t = TRANSLATIONS[lang].nav;

  return (
    <aside className="flex w-64 shrink-0 flex-col justify-between border-r border-[#DCE4EE] bg-white p-4">
      <nav className="space-y-1.5" aria-label="CareBridge sections">
        {TAB_ORDER.map((id) => {
          const active = activeTab === id;
          const Icon = NAV_ICONS[id];
          const item = t[id];
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left transition ${
                active
                  ? 'border border-teal-200 bg-teal-50/90 text-teal-900 shadow-sm'
                  : 'border border-transparent text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon
                className={`h-5 w-5 shrink-0 ${active ? 'text-teal-700' : 'text-slate-400'}`}
              />
              <div>
                <div className="text-sm font-semibold leading-tight">{item.label}</div>
                <div className="text-xs text-slate-500">{item.subtitle}</div>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Live Mini Telemetry Summary Card */}
      <div className="mt-6 rounded-xl border border-[#DCE4EE] bg-[#F8FAFC] p-3.5">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
            <Radio className="h-3.5 w-3.5 text-teal-600" />
            {t.liveSummary}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              telemetryEnabled
                ? 'bg-amber-100 text-amber-800'
                : 'bg-teal-100 text-teal-800'
            }`}
          >
            {telemetryEnabled ? t.telemetryOn : t.telemetryOff}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg border border-slate-200 bg-white p-2">
            <div className="text-[11px] text-slate-500">{t.pulse}</div>
            <div className="tabular-nums text-base font-bold text-slate-900">
              {snapshot.pulseRate.value !== null ? Math.round(snapshot.pulseRate.value) : '—'}
              <span className="ml-0.5 text-[10px] font-normal text-slate-500">bpm</span>
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-2">
            <div className="text-[11px] text-slate-500">{t.breathing}</div>
            <div className="tabular-nums text-base font-bold text-slate-900">
              {snapshot.breathingRate.value !== null
                ? snapshot.breathingRate.value.toFixed(1)
                : '—'}
              <span className="ml-0.5 text-[10px] font-normal text-slate-500">/m</span>
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-2">
            <div className="text-[11px] text-slate-500">{t.blinkRate}</div>
            <div className="tabular-nums text-sm font-semibold text-slate-800">
              {blinksPerMinute} <span className="text-[10px] font-normal text-slate-500">/min</span>
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-2">
            <div className="text-[11px] text-slate-500">{t.expression}</div>
            <div className="truncate text-sm font-semibold text-slate-800">
              {translateExpression(snapshot.dominantExpression, lang)}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};
