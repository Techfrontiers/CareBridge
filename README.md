# CareBridge — Contactless Assistive Care & BreathKin Studio

**CareBridge** is a consent-first Electron desktop application built with the **Presage SmartSpectra SDK (`@smartspectra/node-sdk`)** for the **Presage SmartSpectra SDK Challenge: Round Two** (`#presagechallenge`).

- **Live Demo Video:** [https://youtu.be/3EaQXc6deks](https://youtu.be/3EaQXc6deks)
- **Public Repository:** [https://github.com/Techfrontiers/CareBridge](https://github.com/Techfrontiers/CareBridge)

CareBridge brings together three everyday assistive and wellbeing capabilities in one calm, clinical-light desktop experience:

1. **Hands-Free Bedside Assistive Communicator (Blink-to-Speak AAC):** Enables users with limited hand mobility to communicate comfort needs to caregivers without touching a mouse or keyboard — using deliberate double-blinks (`face.blinking`) to select auto-scanning speech cards, while automatically pausing scanning and speech output whenever speech (`face.talking`) is detected. Includes bilingual **English / Thai (`EN / ไทย`)** UI and local spoken voice support.
2. **BreathKin Chest-vs-Diaphragmatic Biofeedback Studio:** Visualizes SmartSpectra's simultaneous upper chest (`breathing.upperTrace`) and abdominal (`breathing.lowerTrace`) breathing traces on a live dual oscilloscope, computing a real-time **Diaphragmatic Balance Ratio** alongside guided everyday relaxation pacing (`Coherent 5.5s`, `Box 4-4-4-4`, `Evening 4-7-8`).
3. **Live SmartSpectra Signal & Measurement Quality Inspector:** Surfaces native C++ `videoOutput` upright camera preview with **1-click Privacy Blur**, **Auto-Upright** camera leveling from `478` face landmarks using native C++ `FrameTransform`, live pulse rate, relative arterial pulse waveform shape, HRV (`rmssd`), blink rate, facial expression cues, `validationStatus` framing hints, and optional on-demand SmartSpectra wellbeing tips via `sdk.requestInsight()`.

> **Non-Medical & Everyday Wellbeing Notice:** CareBridge is built strictly for hands-free assistive communication and everyday relaxation biofeedback. It is **not** a medical device, is not FDA-cleared, and does not diagnose, treat, cure, or inform medical decisions.

---

## Architecture Highlights

- **Native C++ MediaFoundation Capture (`electron/main.cjs`):** Runs `SmartSpectraSDK.useCamera(CameraSelection.byId(id), { width: 640, height: 480, fps: 30, frameTransform })` directly in the Electron main process for a steady 30 FPS hardware feed with zero Chromium GPU `getImageData` stalls.
- **Native C++ Auto-Upright (`FrameTransform`):** Pure `AutoOrientationStabilizer` inspects `478` MediaPipe FaceMesh landmarks (`face.landmarks`) to automatically detect sideways or upside-down cameras (e.g., mobile webcams placed horizontally) and applies zero-overhead native `kRotate90CW` / `kRotate90CCW` / `kRotate180` transforms.
- **Pure Unit-Tested Domain Layer (`src/domain/`):** Blink gesture detection, chest-vs-diaphragm RMS ratio, protobuf metric adaptation, AAC scan state, breathing pacer math, and orientation stabilization are pure TypeScript modules covered by 22 Vitest unit tests.

## Live SmartSpectra Signals Used

| Signal Family | SmartSpectra Metric(s) | How CareBridge Responds in Real Time |
| --- | --- | --- |
| **Blinking** | `MetricType.BLINKING` | Pure `BlinkGestureDetector` separates involuntary single blinks from deliberate double-blinks to select AAC tiles or toggle the BreathKin pacer hands-free, and tracks rolling blinks/min. |
| **Talking** | `MetricType.TALKING` | Immediately pauses AAC auto-scanning and cancels active speech output so CareBridge never talks over the user. |
| **Facial Expressions & Landmarks** | `MetricType.EXPRESSIONS`, `MetricType.FACE_LANDMARKS` | Displays live expression confidence cues, tracks `478` face landmarks, and drives Auto-Upright camera leveling. |
| **Chest & Abdomen Breathing** | `MetricType.CHEST_BREATHING`, `MetricType.ABDOMEN_BREATHING`, `MetricType.BREATHING_RATE` | Renders dual real-time `upperTrace` (chest) and `lowerTrace` (diaphragm) waveforms, drives the Dual-Ring Torso visualizer, and computes the Diaphragmatic Balance Ratio. |
| **Cardio Signals** | `MetricType.PULSE_RATE`, `MetricType.ARTERIAL_PRESSURE_TRACE`, `MetricType.HRV` | Displays live pulse rate, unitless relative arterial pulse waveform (not a blood pressure reading), and HRV (`rmssd`) with official warm-up progress and confidence gating. |
| **Readiness & Insights** | `validationStatus`, `requestInsight()` | Surfaces live lighting/framing/chest-visibility guidance and optional user-triggered relaxation observations. |

---

## Setup Instructions

### Prerequisites
- **Node.js 20+** (Node 24 LTS recommended)
- **Windows x64**, **macOS Apple Silicon**, or **Linux x64/arm64** with a webcam
- A **Presage SmartSpectra API key** from [physiology.presagetech.com](https://physiology.presagetech.com/auth/register) *(Round Two participants can redeem promo code `PRESAGEDEV26` for 2 free months of SmartSpectra Premium)*

### Install & Run

```bash
git clone https://github.com/Techfrontiers/CareBridge.git
cd CareBridge
npm install
```

Copy `.env.example` to `.env` and add your API key (never commit `.env`):

```bash
cp .env.example .env
# Edit .env and set SMARTSPECTRA_API_KEY=<your_key>
```

Build and launch the Electron desktop app:

```bash
npm run build
npm start
```

Or run in development mode (Vite + Electron):

```bash
npm run dev
```

### Verification Commands

```bash
npm run typecheck
npm run test
npm run build
```

> **Guided Simulation Mode:** Want to explore the UI before adding an API key? Select **Try Guided Simulation (No Camera)** in the Consent Gate. Simulation Mode is clearly labeled `SIMULATION — NOT LIVE CAMERA` and never opens the webcam.

---

## Consent, Privacy & SDK Telemetry

- **Camera Off by Default:** CareBridge never starts the camera until the user explicitly clicks **I Consent — Start Live Camera** in the Consent Gate.
- **Privacy Blur & Instant Stop:** Toggle **Blur Preview** in 1 click to obscure raw facial imagery during demos or bedside use, and press `Esc` or click **Stop Camera (Esc)** anytime to release the camera immediately.
- **Zero Video/Audio Storage:** Raw webcam frames remain in volatile memory only for live SmartSpectra processing. CareBridge never records video, images, or microphone audio.
- **SDK Telemetry Opt-Out by Default:** CareBridge passes `enableTelemetry: false` to `SmartSpectraSDK` by default so no session summaries or device-readiness reports are sent. Users may explicitly opt in via **Privacy & Settings**, with accurate disclosure that Presage telemetry uses authenticated (non-anonymous) requests containing session/readiness diagnostics without raw video or vitals.
- **One-Click Local Wipe:** Caregiver logs and waveform buffers stay strictly in session memory and can be cleared instantly from **Privacy & Settings**.
