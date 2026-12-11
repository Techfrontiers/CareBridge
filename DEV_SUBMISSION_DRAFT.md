---
title: "CareBridge: Hands-Free Assistive Care & Chest-vs-Diaphragmatic Breathing Studio with Presage SmartSpectra"
published: true
tags: devchallenge, presagechallenge, accessibility, electron
---

*This is a submission for the [Presage SmartSpectra SDK Challenge: Round Two](https://dev.to/devteam/join-the-presage-smartspectra-sdk-challenge-round-two-3000-in-prizes-across-10-winners-196j).*

## What I Built

**CareBridge** is a contactless, consent-first desktop application built with Electron, React, TypeScript, and the **Presage SmartSpectra SDK (`@smartspectra/node-sdk`)**. It combines two complementary everyday assistive and wellbeing workflows in one calm, clinical-light interface (with instant **English / Thai** switching):

1. **Assistive Care (Blink-to-Speak AAC Board):** Designed for people with temporary or ongoing hand-mobility limitations—or anyone resting away from a keyboard. CareBridge scans large, high-contrast caregiver communication cards (*"Water Please"*, *"Adjust Position"*, *"Call Caregiver"*, *"Start Calm Breathing"*, *"Room Temperature"*, *"Quiet Rest"*, *"Feeling Comfortable"*, *"Want to Talk"*). A deliberate **double-blink** selects the highlighted card, speaks it aloud locally, and logs it in an ephemeral in-session Caregiver Log.
2. **BreathKin Studio (Chest vs. Diaphragmatic Breathing Biofeedback):** Leverages SmartSpectra's rare ability to stream **upper chest (`breathing.upperTrace`)** and **abdominal (`breathing.lowerTrace`)** breathing waveforms simultaneously. CareBridge plots both traces live on a dual oscilloscope, computes a real-time **Diaphragmatic Balance Ratio**, and pairs it with an animated Dual-Ring Torso visualizer and guided relaxation pacing (`Coherent 5.5s`, `Box 4-4-4-4`, `Evening 4-7-8`).
3. **Live Signal & Measurement Quality Inspector:** Surfaces live native 30 FPS camera preview with **1-click Privacy Blur**, **Auto-Upright** camera leveling from `478` face landmarks, warm-up progress, confidence scores, pulse rate, relative arterial pulse waveform shape *(explicitly labeled as a unitless relative waveform, not a blood pressure reading)*, HRV (`rmssd`), facial expression cues, SmartSpectra `validationStatus` framing hints, and optional on-demand SmartSpectra wellbeing tips via `sdk.requestInsight()`.

> **Non-Medical & Everyday Wellbeing Notice:** CareBridge is built strictly for hands-free assistive communication and everyday relaxation biofeedback. It is not a medical device and makes no diagnostic, treatment, or clinical claims.

## Demo

{% embed https://youtu.be/3EaQXc6deks %}

What you'll see in the live 2-minute demo (recorded with **Privacy Blur ON** and **SDK Telemetry OFF**):
- **0:00 – 0:25:** CareBridge launches with `LIVE SMARTSPECTRA SDK`, `Signal Ready`, `Auto 270°` upright correction, and hands-free auto-scanning AAC tiles.
- **0:45 – 1:10:** **Signal Inspector** showing native `360×640 • Native 30 fps • Privacy Blur ON`, `478 face landmarks tracked`, **Pulse `61.2 BPM` (Stable, 84% confidence)**, **Breathing `11.5 /min` (Stable, 70% confidence)**, live **Relative Arterial Pulse Waveform**, and a live on-demand **SmartSpectra Wellbeing Tip (`sdk.requestInsight()`)**.
- **1:20 – 2:04:** Hands-free **Double-Blink (`face.blinking`)** selecting *"Start Calm Breathing"* and *"Call Caregiver"* (`VIA HANDS-FREE DOUBLE-BLINK` in the Session Caregiver Log) alongside live **Pulse `59 BPM` (89% confidence)**, **Breathing `11.9 /min` (86% confidence)**, and **HRV `123 ms`**.

## Code

{% github Techfrontiers/CareBridge %}

Repository: [https://github.com/Techfrontiers/CareBridge](https://github.com/Techfrontiers/CareBridge)

Quick start (full instructions in `README.md`):
```bash
git clone https://github.com/Techfrontiers/CareBridge.git
cd CareBridge
npm install
cp .env.example .env   # add SMARTSPECTRA_API_KEY
npm run build && npm start
```
Unit tests (`npm run test`) verify all 6 pure domain modules across 22 Vitest test cases (`blinkDetector`, `breathingAnalyzer`, `signalAdapter`, `aacScanner`, `pacerEngine`, and `orientationHelper`).

## How It Responds to Human Signals

CareBridge runs `@smartspectra/node-sdk` **natively in Electron's main process** (`SmartSpectraSDK.useCamera` via MediaFoundation at 30 FPS), decoding protobuf packets in the renderer with `decodeMetrics` from `@smartspectra/node-sdk/messages` and requesting ten live metrics (`CHEST_BREATHING`, `ABDOMEN_BREATHING`, `BREATHING_RATE`, `FACE_LANDMARKS`, `BLINKING`, `TALKING`, `EXPRESSIONS`, `PULSE_RATE`, `ARTERIAL_PRESSURE_TRACE`, and `HRV`):

- **Deliberate Double-Blink (`face.blinking`):** A pure, unit-tested `BlinkGestureDetector` tracks rising edges with debounce (`140ms`), a configurable double-blink window (default `950ms`), and a `1100ms` cooldown so natural single involuntary blinks never misfire. Double-blinking selects the highlighted AAC card or toggles the BreathKin pacer hands-free.
- **Talking-Aware Pause (`face.talking`):** Whenever SmartSpectra detects the user is speaking, CareBridge immediately freezes AAC auto-scanning and stops active speech playback so the app never interrupts or talks over the user.
- **Auto-Upright Leveling (`face.landmarks` + Native `FrameTransform`):** Mobile webcams or bedside mounts are often placed sideways. CareBridge inspects `478` MediaPipe FaceMesh landmarks (`AutoOrientationStabilizer`) and automatically applies SmartSpectra's zero-overhead native C++ `FrameTransform` (`kRotate90CW` / `kRotate90CCW` / `kRotate180`) so breathing and expression accuracy stay high even when the camera is rotated.
- **Dual Chest & Diaphragm Waveforms (`breathing.upperTrace` + `breathing.lowerTrace`):** A pure `analyzeBreathingTraces` module compares mean-centered RMS amplitude over a rolling 12-second window to show whether breathing is *Diaphragmatic-Led (Deep)*, *Balanced Chest & Belly*, or *Chest-Led (Shallow)*, driving both the live dual-trace canvas and torso biofeedback rings.
- **Cardio & Measurement Quality (`cardio.*`, `validationStatus`):** Pulse rate, relative arterial pulse waveform shape, and HRV (`rmssd`) are displayed alongside warm-up indicators (~12s / ~30s / ~60s), confidence percentages, and live `validationStatus` readiness hints.

## Prize Categories

I am entering this submission for:
- **Best Accessibility or Wellbeing Use**

*(And automatically competing for **Best Overall Human-Sensing App**.)*

## Consent and Data Handling

Privacy and explicit user consent are built into CareBridge's core architecture:

- **Explicit Pre-Camera Consent Gate:** CareBridge always launches with the camera **OFF**. No camera stream or SmartSpectra session starts until the user reviews the consent notice and clicks **I Consent — Start Live Camera**.
- **Privacy Blur & Immediate Camera Stop:** A persistent top-bar badge (`LIVE SMARTSPECTRA SDK` vs `CAMERA OFF`) shows exact sensing status at all times. Users can toggle **Blur Preview** in one click to obscure their face on screen, and press `Esc` or click **Stop Camera (Esc)** to tear down the SDK and release the camera immediately.
- **Zero Video or Audio Storage:** Raw camera frames are processed only in volatile memory for real-time SmartSpectra sensing. CareBridge does not record video, capture photos, or access the microphone.
- **Ephemeral Local Session State & One-Click Wipe:** Caregiver logs and waveform ring buffers live strictly in session memory and can be erased in one click via **Wipe All Session Data** in **Privacy & Settings**.
- **Presage SDK Telemetry Disclosure (`enableTelemetry`):** Per Presage's Telemetry & Privacy documentation, SDK telemetry defaults to enabled in the raw SDK and transmits authenticated (non-anonymous) measurement-session summaries and device-readiness diagnostics (without raw video or physiological values). **CareBridge passes `enableTelemetry: false` by default** so nothing is transmitted unless the user explicitly opts in via the Consent Gate or **Privacy & Settings**, where this behavior is clearly disclosed.
- **Optional Cloud Insights:** `sdk.requestInsight()` is never called automatically; it only runs when the user explicitly clicks **Request Tip** in the Signal Inspector, and is framed strictly as a non-medical everyday relaxation note.
