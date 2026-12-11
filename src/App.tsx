import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Eye, Mic, Smile, Wind } from 'lucide-react';
import { AAC_TILES, getNextScanIndex } from './domain/aacScanner';
import { BlinkGestureDetector } from './domain/blinkDetector';
import {
  AutoOrientationStabilizer,
  normalize360,
  type RotationMode,
} from './domain/orientationHelper';
import { createEmptySnapshot, mapValidationCode, mergeDecodedMetrics } from './domain/signalAdapter';
import type {
  AacTile,
  ActiveTab,
  BiometricSnapshot,
  BreathingProtocolId,
  CaregiverLogEntry,
  ConsentConfig,
  SignalSourceMode,
  ValidationState,
} from './domain/types';
import { TRANSLATIONS, type Language } from './i18n/translations';
import { LiveSmartSpectraController } from './sdk/smartSpectraController';
import {
  SimulatorSignalController,
  type SimBreathingStyle,
} from './sdk/simulatorController';
import {
  playSelectionChime,
  speakCareBridgeMessage,
  stopCareBridgeSpeech,
} from './sdk/speechEngine';
import type { NativeCameraInfo } from './global';
import type { NativeVideoFrame, SignalSource } from './sdk/signalSource';
import { ConsentModal } from './components/ConsentModal';
import { TopStatusBar } from './components/TopStatusBar';
import { SidebarNav } from './components/SidebarNav';
import { CareBridgeAacView } from './components/CareBridgeAacView';
import { BreathKinStudioView } from './components/BreathKinStudioView';
import { SignalInspectorView } from './components/SignalInspectorView';
import { PrivacySettingsView } from './components/PrivacySettingsView';

const DEFAULT_CONSENT: ConsentConfig = {
  cameraConsented: false,
  enableSdkTelemetry: false,
  privacyBlurVideo: false,
  soundEnabled: true,
  speechEnabled: true,
};

export const App: React.FC = () => {
  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = window.localStorage.getItem('carebridge_lang');
      return saved === 'th' ? 'th' : 'en';
    } catch {
      return 'en';
    }
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>('aac');
  const [mode, setMode] = useState<SignalSourceMode>('idle');
  const [consentOpen, setConsentOpen] = useState(true);
  const [consent, setConsent] = useState<ConsentConfig>(DEFAULT_CONSENT);

  const [apiKey, setApiKey] = useState('');
  const [apiKeyFromEnv, setApiKeyFromEnv] = useState(false);
  const [cameras, setCameras] = useState<NativeCameraInfo[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState('');
  const [doubleBlinkWindowMs, setDoubleBlinkWindowMs] = useState(950);

  // Always-Upright orientation state (persists learned cardinal angle across launches)
  const [rotationMode, setRotationMode] = useState<RotationMode>('auto');
  const [appliedAngleDeg, setAppliedAngleDeg] = useState<number>(() => {
    try {
      const saved = Number(window.localStorage.getItem('carebridge_angle_deg'));
      return saved === 90 || saved === 180 || saved === 270 ? saved : 0;
    } catch {
      return 0;
    }
  });
  const orientationStabilizerRef = useRef(new AutoOrientationStabilizer());
  const rotationModeRef = useRef<RotationMode>(rotationMode);
  const appliedAngleRef = useRef<number>(appliedAngleDeg);

  const [snapshot, setSnapshot] = useState<BiometricSnapshot>(() => createEmptySnapshot(null));
  const [validation, setValidation] = useState<ValidationState | null>(null);
  const [videoFrame, setVideoFrame] = useState<NativeVideoFrame | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // AAC hands-free scanning state
  const [scanIndex, setScanIndex] = useState(0);
  const [isScanning, setIsScanning] = useState(true);
  const [scanIntervalMs, setScanIntervalMs] = useState(2600);
  const [caregiverAlertActive, setCaregiverAlertActive] = useState(false);
  const [logEntries, setLogEntries] = useState<CaregiverLogEntry[]>([]);

  // Blink detector state
  const blinkDetectorRef = useRef(new BlinkGestureDetector({ doubleBlinkWindowMs: 950 }));
  const [blinksPerMinute, setBlinksPerMinute] = useState(0);
  const [pendingFirstBlink, setPendingFirstBlink] = useState(false);
  const [lastDoubleBlinkMs, setLastDoubleBlinkMs] = useState<number | null>(null);

  // BreathKin pacer state
  const [protocolId, setProtocolId] = useState<BreathingProtocolId>('coherent');
  const [pacerRunning, setPacerRunning] = useState(true);

  // Optional SmartSpectra Insight state
  const [insightText, setInsightText] = useState<string | null>(null);
  const [insightLoading, setInsightLoading] = useState(false);

  // Simulation interactive controls
  const [simStyle, setSimStyle] = useState<SimBreathingStyle>('diaphragmatic');
  const [simTalking, setSimTalking] = useState(false);
  const [simExpr, setSimExpr] = useState(6);

  const sourceRef = useRef<SignalSource | null>(null);
  const activeTabRef = useRef<ActiveTab>(activeTab);
  const scanIndexRef = useRef<number>(scanIndex);
  const talkingRef = useRef<boolean>(false);
  const speechEnabledRef = useRef<boolean>(consent.speechEnabled);
  const langRef = useRef<Language>(lang);
  const autoRecoverCountRef = useRef<number>(0);
  const recoverTimerRef = useRef<number | null>(null);
  const startSourceRef = useRef<((targetMode: 'live' | 'simulation', isAutoRecover?: boolean) => Promise<void>) | null>(null);
  const latestSnapshotRef = useRef<BiometricSnapshot>(snapshot);
  const lastUiCommitMsRef = useRef<number>(0);
  const stableMetricsSinceMsRef = useRef<number | null>(null);

  useEffect(() => {
    langRef.current = lang;
    try {
      window.localStorage.setItem('carebridge_lang', lang);
    } catch {
      // Ignore storage errors
    }
  }, [lang]);

  useEffect(() => {
    rotationModeRef.current = rotationMode;
  }, [rotationMode]);

  useEffect(() => {
    appliedAngleRef.current = appliedAngleDeg;
    try {
      window.localStorage.setItem('carebridge_angle_deg', String(appliedAngleDeg));
    } catch {
      // Ignore storage errors
    }
  }, [appliedAngleDeg]);

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  useEffect(() => {
    scanIndexRef.current = scanIndex;
  }, [scanIndex]);

  useEffect(() => {
    speechEnabledRef.current = consent.speechEnabled;
  }, [consent.speechEnabled]);

  useEffect(() => {
    blinkDetectorRef.current.setDoubleBlinkWindowMs(doubleBlinkWindowMs);
  }, [doubleBlinkWindowMs]);

  const handleSelectRotationMode = useCallback((nextMode: RotationMode) => {
    setRotationMode(nextMode);
    if (nextMode !== 'auto') {
      const deg = normalize360(nextMode);
      orientationStabilizerRef.current.setManualAngle(deg);
      setAppliedAngleDeg(deg);
      void sourceRef.current?.setRotationDeg?.(deg);
    }
  }, []);

  const handleQuickRotate90 = useCallback(() => {
    const nextAngle = normalize360((Math.round(appliedAngleDeg / 90) * 90) + 90) as
      | 0
      | 90
      | 180
      | 270;
    handleSelectRotationMode(nextAngle);
  }, [appliedAngleDeg, handleSelectRotationMode]);

  // Load env API key from Electron main process if present
  useEffect(() => {
    let mounted = true;
    const loadEnvKey = async () => {
      if (window.carebridgeHost?.getEnvApiKey) {
        try {
          const envKey = await window.carebridgeHost.getEnvApiKey();
          if (mounted && envKey) {
            setApiKey(envKey);
            setApiKeyFromEnv(true);
          }
        } catch {
          // Ignore host bridge error in plain browser preview
        }
      }
    };
    void loadEnvKey();
    return () => {
      mounted = false;
    };
  }, []);

  const refreshCameras = useCallback(async () => {
    if (!window.carebridgeHost?.listNativeCameras) return;
    try {
      const nativeCams = await window.carebridgeHost.listNativeCameras();
      setCameras(nativeCams);
      if (!selectedCameraId && nativeCams.length > 0) {
        const preferred =
          nativeCams.find((c) => /iriun/i.test(c.name)) ??
          nativeCams.find((c) => !/manycam|virtual|obs/i.test(c.name)) ??
          nativeCams[0];
        if (preferred?.id) {
          setSelectedCameraId(preferred.id);
        }
      }
    } catch {
      // Ignore camera discovery errors outside Electron
    }
  }, [selectedCameraId]);

  useEffect(() => {
    void refreshCameras();
  }, [refreshCameras]);

  const speakText = useCallback((text: string, tileId?: string, urgent?: boolean) => {
    playSelectionChime(urgent);
    if (!speechEnabledRef.current) return;
    if (talkingRef.current) return;
    void speakCareBridgeMessage(text, langRef.current, tileId);
  }, []);

  const handleSelectTile = useCallback(
    (tile: AacTile, trigger: 'double-blink' | 'click') => {
      const loc = TRANSLATIONS[langRef.current].aacTiles[tile.id] ?? {
        title: tile.title,
        spokenText: tile.spokenText,
      };
      const entry: CaregiverLogEntry = {
        id: `${Date.now()}-${tile.id}`,
        timestampMs: Date.now(),
        tileId: tile.id,
        title: loc.title,
        spokenText: loc.spokenText,
        trigger,
        urgent: tile.urgent,
      };
      setLogEntries((prev) => [entry, ...prev].slice(0, 30));
      speakText(loc.spokenText, tile.id, tile.urgent);

      if (tile.action === 'call-caregiver') {
        setCaregiverAlertActive(true);
      } else if (tile.action === 'open-breathkin') {
        setActiveTab('breathkin');
        setPacerRunning(true);
      }
    },
    [speakText],
  );

  const stopSensing = useCallback(async () => {
    if (recoverTimerRef.current !== null) {
      window.clearTimeout(recoverTimerRef.current);
      recoverTimerRef.current = null;
    }
    stopCareBridgeSpeech();
    const active = sourceRef.current;
    sourceRef.current = null;
    if (active) {
      await active.stop();
      active.destroy();
    }
    setVideoFrame(null);
    setMode('idle');
    setValidation(null);
    setPendingFirstBlink(false);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mode !== 'idle') {
        void stopSensing();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, stopSensing]);

  useEffect(() => {
    return () => {
      const active = sourceRef.current;
      if (active) {
        active.destroy();
      }
    };
  }, []);

  useEffect(() => {
    if (activeTab !== 'aac' || !isScanning) return;
    const id = window.setInterval(() => {
      setScanIndex((prev) => getNextScanIndex(prev, AAC_TILES.length, talkingRef.current, true));
    }, scanIntervalMs);
    return () => window.clearInterval(id);
  }, [activeTab, isScanning, scanIntervalMs]);

  const startSource = useCallback(
    async (targetMode: 'live' | 'simulation', isAutoRecover = false) => {
      if (!isAutoRecover) {
        autoRecoverCountRef.current = 0;
        setErrorBanner(null);
      }
      await stopSensing();

      const now = Date.now();
      blinkDetectorRef.current.reset();
      const initialAngle =
        rotationModeRef.current === 'auto' ? appliedAngleRef.current : rotationModeRef.current;
      orientationStabilizerRef.current.setManualAngle(initialAngle);
      setBlinksPerMinute(0);
      setPendingFirstBlink(false);
      const fresh = createEmptySnapshot(now);
      latestSnapshotRef.current = fresh;
      lastUiCommitMsRef.current = 0;
      stableMetricsSinceMsRef.current = null;
      setSnapshot(fresh);

      const controller: SignalSource =
        targetMode === 'live'
          ? new LiveSmartSpectraController()
          : new SimulatorSignalController();

      sourceRef.current = controller;

      try {
        await controller.start(
          {
            apiKey,
            enableTelemetry: consent.enableSdkTelemetry,
            cameraDeviceId: selectedCameraId || undefined,
            initialRotationDeg: initialAngle,
          },
          {
            onDecodedMetrics: (decoded, tsMs) => {
              const prev = latestSnapshotRef.current;
              const next = mergeDecodedMetrics(prev, decoded, tsMs);
              latestSnapshotRef.current = next;

              if (stableMetricsSinceMsRef.current === null) {
                stableMetricsSinceMsRef.current = tsMs;
              } else if (tsMs - stableMetricsSinceMsRef.current > 15_000) {
                autoRecoverCountRef.current = 0;
              }

              const talkingChanged = prev.talking.detected !== next.talking.detected;
              talkingRef.current = next.talking.detected;

              if (next.talking.detected) {
                stopCareBridgeSpeech();
              }

              // Auto-Upright: snap sideways/upside-down cameras cleanly to native C++ FrameTransform
              if (rotationModeRef.current === 'auto' && next.landmarks.length >= 468) {
                const orient = orientationStabilizerRef.current.update(next.landmarks, tsMs);
                if (orient.changed) {
                  setAppliedAngleDeg(orient.angleDeg);
                  void sourceRef.current?.setRotationDeg?.(orient.angleDeg);
                }
              }

              const blinkResult = blinkDetectorRef.current.push(next.blinking.detected, tsMs);

              if (blinkResult.doubleBlink) {
                setLastDoubleBlinkMs(tsMs);
                if (activeTabRef.current === 'aac') {
                  const chosen = AAC_TILES[scanIndexRef.current];
                  if (chosen) {
                    window.setTimeout(() => handleSelectTile(chosen, 'double-blink'), 0);
                  }
                } else if (activeTabRef.current === 'breathkin') {
                  setPacerRunning((p) => !p);
                }
              }

              // Throttle React UI commits to ~12 Hz (80ms) unless an instant event occurred,
              // keeping the main thread free for steady 30 FPS SmartSpectra frame delivery.
              const shouldCommitNow =
                blinkResult.doubleBlink ||
                talkingChanged ||
                tsMs - lastUiCommitMsRef.current >= 80;

              if (shouldCommitNow) {
                lastUiCommitMsRef.current = tsMs;
                setSnapshot(next);
                setBlinksPerMinute(blinkResult.blinksPerMinute);
                setPendingFirstBlink(blinkResult.pendingFirstBlink);
              }
            },
            onValidation: (code, hint, tsMs) => {
              if (code === 0) {
                autoRecoverCountRef.current = 0;
                setErrorBanner(null);
              }
              setValidation(mapValidationCode(code, hint, tsMs));
            },
            onProcessingStatus: () => {
              // Status surfaced via mode + validation
            },
            onVideoFrame: (frame) => {
              setVideoFrame(frame);
            },
            onInsight: (analysis) => {
              setInsightText(analysis);
              setInsightLoading(false);
            },
            onError: (code, message) => {
              // Ignore harmless transient frame-timestamp jitter warnings without interrupting session
              if (code === 10 || code === 11) {
                return;
              }
              if (code === 14 && autoRecoverCountRef.current < 5) {
                autoRecoverCountRef.current += 1;
                setErrorBanner(
                  langRef.current === 'th'
                    ? `เฟรมเรตกล้องตกชั่วคราว — กำลังรีเซ็ตการรับสัญญาณ (ครั้งที่ ${autoRecoverCountRef.current}/5)...`
                    : `Temporary camera frame dip — resetting signal pipeline (attempt ${autoRecoverCountRef.current}/5)...`,
                );
                if (recoverTimerRef.current !== null) {
                  window.clearTimeout(recoverTimerRef.current);
                }
                recoverTimerRef.current = window.setTimeout(() => {
                  recoverTimerRef.current = null;
                  const active = sourceRef.current;
                  if (active?.recoverFromError) {
                    void active
                      .recoverFromError()
                      .then(() => setErrorBanner(null))
                      .catch(() => void startSourceRef.current?.('live', true));
                  } else {
                    void startSourceRef.current?.('live', true);
                  }
                }, 800);
                return;
              }
              const tip =
                code === 14
                  ? langRef.current === 'th'
                    ? ' แนะนำ: กดเชื่อมต่อกล้องใหม่ด้านขวา หรือเสียบสาย USB กับ Iriun Webcam'
                    : ' Tip: Click Reconnect Camera or use Iriun Webcam over USB.'
                  : '';
              setErrorBanner(`SmartSpectra SDK (${code}): ${message}${tip}`);
            },
          },
        );

        setErrorBanner(null);
        setMode(targetMode);
        setConsentOpen(false);
        if (targetMode === 'live') {
          setConsent((prev) => ({ ...prev, cameraConsented: true }));
        }
      } catch (err) {
        sourceRef.current = null;
        setMode('idle');
        setErrorBanner(
          err instanceof Error ? err.message : 'Unable to start sensing session.',
        );
      }
    },
    [
      apiKey,
      consent.enableSdkTelemetry,
      handleSelectTile,
      refreshCameras,
      selectedCameraId,
      stopSensing,
    ],
  );

  useEffect(() => {
    startSourceRef.current = startSource;
  }, [startSource]);

  const handleRequestInsight = useCallback(async () => {
    const active = sourceRef.current;
    if (!active) return;
    setInsightLoading(true);
    try {
      await active.requestInsight(
        langRef.current === 'th'
          ? 'Give a brief, gentle, non-medical everyday relaxation and breathing comfort observation in Thai based on the current session.'
          : 'Provide a brief, gentle, non-medical everyday relaxation and breathing comfort observation based on the current session.',
      );
    } catch (err) {
      setInsightLoading(false);
      setInsightText(
        err instanceof Error ? err.message : 'Unable to request SmartSpectra insight right now.',
      );
    }
  }, []);

  const handleWipeAllData = useCallback(() => {
    void stopSensing();
    blinkDetectorRef.current.reset();
    orientationStabilizerRef.current.reset();
    setAppliedAngleDeg(0);
    setRotationMode('auto');
    setSnapshot(createEmptySnapshot(null));
    setLogEntries([]);
    setCaregiverAlertActive(false);
    setInsightText(null);
    setErrorBanner(null);
    setBlinksPerMinute(0);
    setConsent((prev) => ({ ...prev, cameraConsented: false }));
  }, [stopSensing]);

  const handleOpenExternal = useCallback((url: string) => {
    if (window.carebridgeHost?.openExternal) {
      void window.carebridgeHost.openExternal(url);
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  }, []);

  const simController =
    sourceRef.current instanceof SimulatorSignalController ? sourceRef.current : null;
  const tSim = TRANSLATIONS[lang].simBar;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#F4F7FA] text-slate-900">
      <TopStatusBar
        lang={lang}
        mode={mode}
        validation={validation}
        privacyBlur={consent.privacyBlurVideo}
        rotationMode={rotationMode}
        appliedAngleDeg={appliedAngleDeg}
        onChangeLang={setLang}
        onTogglePrivacyBlur={() =>
          setConsent((prev) => ({ ...prev, privacyBlurVideo: !prev.privacyBlurVideo }))
        }
        onQuickRotate90={handleQuickRotate90}
        onEnableAutoUpright={() => handleSelectRotationMode('auto')}
        onRequestStart={() => setConsentOpen(true)}
        onStop={() => void stopSensing()}
      />

      {mode === 'simulation' && simController && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-200 bg-indigo-50 px-5 py-2 text-xs text-indigo-950">
          <span className="font-semibold">{tSim.label}</span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => simController.triggerDoubleBlink()}
              className="inline-flex items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1 font-semibold text-white hover:bg-teal-800"
            >
              <Eye className="h-3.5 w-3.5" />
              {tSim.triggerBlink}
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !simTalking;
                setSimTalking(next);
                simController.setTalking(next);
              }}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-semibold ${
                simTalking
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-indigo-200 bg-white text-indigo-800'
              }`}
            >
              <Mic className="h-3.5 w-3.5" />
              {simTalking ? tSim.stopTalking : tSim.simTalking}
            </button>
            <button
              type="button"
              onClick={() => {
                const nextStyle: SimBreathingStyle =
                  simStyle === 'diaphragmatic'
                    ? 'chest'
                    : simStyle === 'chest'
                      ? 'balanced'
                      : 'diaphragmatic';
                setSimStyle(nextStyle);
                simController.setBreathingStyle(nextStyle);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 font-semibold text-indigo-900 hover:bg-indigo-100"
            >
              <Wind className="h-3.5 w-3.5" />
              {tSim.breathMode}: {simStyle}
            </button>
            <button
              type="button"
              onClick={() => {
                const cycle = [6, 5, 8, 7];
                const nextExpr = cycle[(cycle.indexOf(simExpr) + 1) % cycle.length];
                setSimExpr(nextExpr);
                simController.setExpression(nextExpr);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 font-semibold text-indigo-900 hover:bg-indigo-100"
            >
              <Smile className="h-3.5 w-3.5" />
              {tSim.cycleExpr}
            </button>
          </div>
        </div>
      )}

      {errorBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-200 bg-rose-50 px-5 py-2.5 text-xs text-rose-900">
          <span className="inline-flex items-center gap-2 font-medium">
            <AlertTriangle className="h-4 w-4 text-rose-700" />
            {errorBanner}
          </span>
          <div className="flex items-center gap-2">
            {apiKey.trim().length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const active = sourceRef.current;
                  if (active?.recoverFromError) {
                    void active
                      .recoverFromError()
                      .then(() => setErrorBanner(null))
                      .catch(() => void startSource('live'));
                  } else {
                    void startSource('live');
                  }
                }}
                className="rounded-lg bg-teal-700 px-3 py-1 font-semibold text-white hover:bg-teal-800"
              >
                {TRANSLATIONS[lang].aac.reconnectCamera}
              </button>
            )}
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="rounded px-2 py-0.5 font-semibold text-rose-700 hover:bg-rose-100"
            >
              {lang === 'th' ? 'ปิด' : 'Dismiss'}
            </button>
          </div>
        </div>
      )}

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <SidebarNav
          lang={lang}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          snapshot={snapshot}
          telemetryEnabled={consent.enableSdkTelemetry}
          blinksPerMinute={blinksPerMinute}
        />

        <main className="flex-1 overflow-y-auto p-6">
          {activeTab === 'aac' && (
            <CareBridgeAacView
              lang={lang}
              snapshot={snapshot}
              validation={validation}
              scanIndex={scanIndex}
              isScanning={isScanning}
              scanIntervalMs={scanIntervalMs}
              pendingFirstBlink={pendingFirstBlink}
              lastDoubleBlinkMs={lastDoubleBlinkMs}
              caregiverAlertActive={caregiverAlertActive}
              logEntries={logEntries}
              onToggleScanning={() => setIsScanning((prev) => !prev)}
              onChangeScanInterval={setScanIntervalMs}
              onSelectTile={handleSelectTile}
              onAcknowledgeAlert={() => setCaregiverAlertActive(false)}
              onClearLog={() => setLogEntries([])}
              onTestVoice={() =>
                speakText(TRANSLATIONS[lang].aac.testVoicePhrase, 'water', false)
              }
            />
          )}

          {activeTab === 'breathkin' && (
            <BreathKinStudioView
              lang={lang}
              snapshot={snapshot}
              protocolId={protocolId}
              pacerRunning={pacerRunning}
              onChangeProtocol={setProtocolId}
              onTogglePacer={() => setPacerRunning((prev) => !prev)}
              onResetSession={() => setSnapshot(createEmptySnapshot(Date.now()))}
            />
          )}

          {activeTab === 'inspector' && (
            <SignalInspectorView
              lang={lang}
              mode={mode}
              videoFrame={videoFrame}
              privacyBlur={consent.privacyBlurVideo}
              rotationMode={rotationMode}
              appliedAngleDeg={appliedAngleDeg}
              snapshot={snapshot}
              validation={validation}
              blinksPerMinute={blinksPerMinute}
              insightText={insightText}
              insightLoading={insightLoading}
              onSelectRotationMode={handleSelectRotationMode}
              onRequestInsight={() => void handleRequestInsight()}
            />
          )}

          {activeTab === 'privacy' && (
            <PrivacySettingsView
              lang={lang}
              apiKey={apiKey}
              apiKeyFromEnv={apiKeyFromEnv}
              cameras={cameras}
              selectedCameraId={selectedCameraId}
              rotationMode={rotationMode}
              appliedAngleDeg={appliedAngleDeg}
              consent={consent}
              doubleBlinkWindowMs={doubleBlinkWindowMs}
              onChangeApiKey={(val) => {
                setApiKey(val);
                setApiKeyFromEnv(false);
              }}
              onSelectCamera={setSelectedCameraId}
              onSelectRotationMode={handleSelectRotationMode}
              onRefreshCameras={() => void refreshCameras()}
              onUpdateConsent={(patch) => setConsent((prev) => ({ ...prev, ...patch }))}
              onChangeDoubleBlinkWindow={setDoubleBlinkWindowMs}
              onWipeAllSessionData={handleWipeAllData}
              onOpenExternal={handleOpenExternal}
            />
          )}
        </main>
      </div>

      <ConsentModal
        lang={lang}
        open={consentOpen}
        hasApiKey={apiKey.trim().length > 0}
        enableTelemetry={consent.enableSdkTelemetry}
        onChangeLang={setLang}
        onToggleTelemetry={(enabled) =>
          setConsent((prev) => ({ ...prev, enableSdkTelemetry: enabled }))
        }
        onConsentLive={() => void startSource('live')}
        onStartSimulation={() => void startSource('simulation')}
        onOpenSettings={() => {
          setConsentOpen(false);
          setActiveTab('privacy');
        }}
        onClose={() => setConsentOpen(false)}
      />
    </div>
  );
};
