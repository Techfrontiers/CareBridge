import type {
  BreathingAnalysis,
  BreathingProtocolId,
  ValidationState,
} from '../domain/types';

export type Language = 'en' | 'th';

export interface AacTileText {
  title: string;
  spokenText: string;
}

export const TRANSLATIONS = {
  en: {
    brandSubtitle: 'Assistive Care & BreathKin Studio',
    nonMedicalTagline: 'Everyday wellbeing & hands-free communication • Not a medical device',
    statusLive: 'LIVE SMARTSPECTRA SDK',
    statusSim: 'SIMULATION — NOT LIVE CAMERA',
    statusOff: 'CAMERA OFF',
    blurPreview: 'Blur Preview',
    previewBlurred: 'Preview Blurred',
    stopCamera: 'Stop Camera (Esc)',
    startSensing: 'Start Sensing',
    rotate90: 'Rotate 90°',
    autoUprightShort: 'Auto-Upright',

    nav: {
      aac: { label: 'Assistive Care', subtitle: 'Blink-to-Speak AAC' },
      breathkin: { label: 'BreathKin Studio', subtitle: 'Chest vs Diaphragm' },
      inspector: { label: 'Signal Inspector', subtitle: 'Live SDK & Quality' },
      privacy: { label: 'Privacy & Settings', subtitle: 'Consent & API Key' },
      liveSummary: 'Live Summary',
      telemetryOn: 'Telemetry ON',
      telemetryOff: 'Telemetry OFF',
      pulse: 'Pulse',
      breathing: 'Breathing',
      blinkRate: 'Blink Rate',
      expression: 'Expression',
    },

    consent: {
      title: 'Camera Consent & Data Handling',
      subtitle: 'CareBridge keeps your camera off until you explicitly consent.',
      close: 'Close',
      whatProcessed: 'What CareBridge processes in real time:',
      bullet1:
        'Live camera frames are processed in memory by the Presage SmartSpectra SDK to detect blinking, talking, facial expression cues, chest/abdomen breathing motion, pulse rate, relative arterial pulse waveform, and HRV.',
      bullet2:
        'Zero raw video recording: CareBridge never saves video, photos, or audio to disk. You can stop the camera instantly anytime with the top-bar button or Esc.',
      bullet3:
        'Caregiver communication logs and waveform buffers remain ephemeral in local memory only and can be wiped in one click.',
      telemetryTitle: 'Optional: Share Presage SDK Diagnostic Telemetry (Default: OFF)',
      telemetryDesc:
        'When disabled (enableTelemetry: false), the SDK transmits no session summaries or readiness reports. If enabled, Presage receives authenticated (non-anonymous) session performance and device-readiness diagnostics without raw video or physiological values.',
      nonMedicalTitle: 'Everyday Wellbeing & Assistive Notice:',
      nonMedicalBody:
        'CareBridge is designed solely for hands-free assistive communication and everyday breathing relaxation. It is not a medical device and does not diagnose, treat, cure, or inform medical decisions.',
      trySim: 'Try Guided Simulation (No Camera)',
      addApiKeyFirst: 'Add API Key First',
      consentLive: 'I Consent — Start Live Camera',
    },

    aac: {
      alertTitle: 'Caregiver Assistance Requested',
      alertSubtitle: 'Triggered hands-free from the CareBridge communication board.',
      acknowledge: 'Acknowledge',
      autoScanOn: 'Hands-Free Auto-Scan ON',
      autoScanPaused: 'Auto-Scan Paused',
      scanSpeed: 'Scan Speed',
      doubleBlinkConfirmed: 'Double-Blink Confirmed!',
      firstBlinkDetected: '1st Blink Detected — Blink Again to Select',
      doubleBlinkPrompt: 'Double-Blink to Select Tile',
      userSpeakingPaused: 'User Speaking — Scan Paused',
      listeningSpeech: 'Listening for Speech Cue',
      doubleBlinkToSpeak: 'Double-Blink to Speak',
      comfortTitle: 'Live Comfort & Readiness Strip',
      comfortSubtitle:
        'Everyday comfort indicators — informational only, not for clinical diagnosis.',
      pulseRate: 'Pulse Rate',
      breathingRate: 'Breathing Rate',
      hrvRmssd: 'HRV (RMSSD)',
      expressionCue: 'Expression Cue',
      warmingUp: 'Warming up',
      confidence: 'Confidence',
      window60s: '~60s window',
      speakingDetected: 'Speaking detected',
      quiet: 'Quiet',
      logTitle: 'Session Caregiver Log',
      logSubtitle: 'Stored in memory only for this session.',
      clear: 'Clear',
      logEmpty:
        'Double-blink on any highlighted tile (or click a tile) to speak aloud and log a caregiver message.',
      viaBlink: 'Via Hands-Free Double-Blink',
      viaClick: 'Via Direct Tap',
      testVoice: 'Test Voice',
      testVoicePhrase: 'CareBridge voice output is ready.',
      reconnectCamera: 'Reconnect Camera',
    },

    aacTiles: {
      water: { title: 'Water Please', spokenText: 'I would like a sip of water, please.' },
      pillow: {
        title: 'Adjust Position',
        spokenText: 'Could you please help adjust my pillow or seating position?',
      },
      caregiver: {
        title: 'Call Caregiver',
        spokenText: 'Please come over when you have a moment. I need assistance.',
      },
      breathing: {
        title: 'Start Calm Breathing',
        spokenText: 'I would like to start a guided calm breathing session.',
      },
      temperature: {
        title: 'Room Temperature',
        spokenText: 'The room temperature feels a bit uncomfortable. Could we adjust it?',
      },
      quiet: {
        title: 'Quiet Rest',
        spokenText: 'I would like some quiet time to rest my eyes for a few minutes.',
      },
      comfortable: {
        title: 'Feeling Comfortable',
        spokenText: 'I am feeling comfortable right now. Thank you.',
      },
      speak: {
        title: 'Want to Talk',
        spokenText: 'I have something I would like to share with you.',
      },
    } as Record<string, AacTileText>,

    breathkin: {
      title: 'BreathKin — Chest vs. Diaphragmatic Biofeedback Studio',
      subtitle:
        "Visualizes SmartSpectra's simultaneous upper chest and lower abdominal breathing traces for everyday calm breathing practice.",
      pausePacer: 'Pause Pacer',
      startPacer: 'Start Pacer',
      resetSession: 'Reset Session',
      doubleBlinkHint: 'Double-Blink toggles Pacer hands-free',
      oscilloscopeTitle: 'Real-Time Dual Breathing Oscilloscope',
      oscilloscopeSubtitle:
        'Live chest vs. diaphragmatic expansion waveforms streamed from SmartSpectra SDK',
      rateLabel: 'Rate',
      calibrating30s: 'Calibrating (~30s)',
      balanceTitle: 'Diaphragmatic Balance Ratio',
      chestLabel: 'Chest',
      diaphragmLabel: 'Diaphragm',
      guidedTitle: 'Guided Pacing & Torso Rings',
      guidedSubtitle:
        'Follow the outer pacer ring while watching your live chest (teal) and belly (indigo) motion.',
      cycles: 'Cycles',
      pulse: 'Pulse',
      hrv: 'HRV',
      protocols: {
        coherent: {
          name: 'Coherent Calm',
          subtitle: 'Smooth 5.5s inhale and 5.5s exhale for relaxed cadence',
          targetBpmLabel: '~5.5 br/min',
        },
        box: {
          name: 'Box Pacing',
          subtitle: 'Balanced 4s inhale, 4s hold, 4s exhale, 4s pause',
          targetBpmLabel: '~3.8 br/min',
        },
        unwind: {
          name: 'Evening Unwind',
          subtitle: '4s inhale, 7s gentle hold, 8s slow exhale',
          targetBpmLabel: '~3.2 br/min',
        },
        free: {
          name: 'Free Observation',
          subtitle: 'Observe your natural chest and abdominal traces without a pacer',
          targetBpmLabel: 'Natural pace',
        },
      } as Record<BreathingProtocolId, { name: string; subtitle: string; targetBpmLabel: string }>,
      pacerPhases: {
        inhale: 'Breathe In Gently',
        'hold-in': 'Hold Softly',
        exhale: 'Exhale Slowly',
        'hold-out': 'Rest & Pause',
        observe: 'Natural Rhythm',
      },
    },

    inspector: {
      cameraPreview: 'Camera & Framing Preview',
      privacyBlurOn: 'Privacy Blur ON',
      liveLocalPreview: 'Live Local Preview',
      simNoWebcam: 'Simulation Mode active — no webcam stream is opened.',
      cameraOffHint:
        'Camera is off. Click "Start Sensing" in the top bar after reviewing consent.',
      landmarksTracked: 'face landmarks tracked',
      orientationTitle: 'Always-Upright Camera Leveling',
      autoUpright: 'Auto-Upright',
      autoActiveDesc: 'Auto-Upright active • Straightened by',
      manualActiveDesc: 'Manual lock • Rotated by',
      readinessTitle: 'SmartSpectra Measurement Readiness',
      readinessEmpty:
        'Start sensing to receive real-time lighting, framing, and chest-visibility hints.',
      insightTitle: 'Optional SmartSpectra Wellbeing Tip',
      requestTip: 'Request Tip',
      requesting: 'Requesting...',
      insightDesc:
        'Calls sdk.requestInsight() only when you explicitly click this button. General relaxation guidance only — never medical advice.',
      warmupTitle: 'Signal Warm-Up & Confidence Telemetry',
      elapsed: 'Elapsed',
      pulseWarm: 'Pulse (~12s)',
      breathingWarm: 'Breathing (~30s)',
      hrvWarm: 'HRV RMSSD (~60s)',
      stable: 'Stable',
      warming: 'Warming',
      arterialTitle: 'Relative Arterial Pulse Waveform',
      arterialDisclaimer: 'Unitless relative shape — NOT a blood pressure reading',
      arterialWaiting: 'Waiting for relative arterial pulse waveform samples...',
      faceTitle: 'Instant Face Signals (Blinking, Talking & Expressions)',
      blinkDetection: 'Blink Detection',
      rollingRate: 'Rolling rate',
      blinksPerMin: 'blinks/min',
      blinkActive: 'BLINK',
      openEyes: 'Open',
      talkingDetection: 'Talking Detection',
      talkingSub: 'Auto-pauses AAC scan & TTS',
      talkingActive: 'TALKING',
      quiet: 'Quiet',
      exprEmpty: 'Expression confidence scores appear once sensing is active.',
    },

    privacy: {
      apiTitle: 'Presage SmartSpectra API Key',
      apiSubtitle:
        'Kept in memory only during this session or read from local .env (never committed to Git).',
      getApiKey: 'Get Presage API Key',
      apiPlaceholder: 'Paste your Presage SmartSpectra API key...',
      loadedFromEnv: 'Loaded automatically from your local .env file.',
      promoHint:
        'Tip: Challenge participants can redeem promo code PRESAGEDEV26 at physiology.presagetech.com for 2 free months of Premium.',
      cameraTitle: 'Camera, Orientation & Blink Sensitivity',
      cameraSubtitle:
        'Choose your webcam and keep sideways or tilted mobile cameras automatically upright.',
      refreshCameras: 'Refresh Cameras',
      webcamDevice: 'Webcam Device',
      defaultCamera: 'System Default Front Camera',
      orientationMode: 'Camera Orientation (Always Upright)',
      blinkWindow: 'Double-Blink Timing Window',
      blinkHint: 'Increase slightly if you prefer slower deliberate double-blinks.',
      consentTitle: 'Consent, SDK Telemetry & Data Handling',
      consentSubtitle:
        "Transparent privacy controls aligned with Presage's Telemetry & Privacy documentation.",
      telemetryLabel: 'Enable Presage SDK Telemetry (enableTelemetry) — Default: OFF',
      telemetryBody:
        'By default, CareBridge passes enableTelemetry: false so the SDK transmits zero session summaries or readiness reports. If you opt in, Presage receives authenticated (non-anonymous) performance and device-readiness diagnostics (no raw video or measured vitals). Changes apply on the next live camera start.',
      speechLabel: 'Spoken Voice Output (Local Browser Speech Synthesis)',
      speechBody:
        "Reads selected AAC caregiver cards aloud locally using your operating system's built-in speech engine. Automatically pauses whenever SmartSpectra detects you are talking.",
      nonMedicalLead: 'Non-Medical Notice:',
      nonMedicalText:
        'CareBridge supports hands-free assistive communication and everyday relaxation biofeedback only. It is not FDA-cleared and must not be used for medical diagnosis, treatment, or clinical decisions.',
      wipeAll: 'Wipe All Session Data',
    },

    simBar: {
      label: 'Guided Simulation Controls (Synthetic Signals — No Camera Active):',
      triggerBlink: 'Trigger Double-Blink',
      stopTalking: 'Stop Talking',
      simTalking: 'Simulate Talking',
      breathMode: 'Breath Mode',
      cycleExpr: 'Cycle Expression',
    },

    expressions: {
      Neutral: 'Neutral',
      Happy: 'Happy',
      Surprise: 'Surprise',
      Sad: 'Sad',
      Angry: 'Angry',
      Fear: 'Fear',
      Disgust: 'Disgust',
      Contempt: 'Contempt',
      Unspecified: 'Unspecified',
    } as Record<string, string>,
  },

  th: {
    brandSubtitle: 'ระบบสื่อสารไร้มือจับและฝึกหายใจ BreathKin',
    nonMedicalTagline: 'เพื่อการสื่อสารช่วยเหลือและผ่อนคลายประจำวัน • ไม่ใช่อุปกรณ์ทางการแพทย์',
    statusLive: 'เชื่อมต่อ SMARTSPECTRA SDK สด',
    statusSim: 'โหมดจำลอง — ไม่ได้เปิดกล้องจริง',
    statusOff: 'ปิดกล้องอยู่',
    blurPreview: 'เบลอภาพกล้อง',
    previewBlurred: 'เบลอภาพอยู่',
    stopCamera: 'หยุดกล้อง (Esc)',
    startSensing: 'เริ่มตรวจจับ',
    rotate90: 'หมุนภาพ 90°',
    autoUprightShort: 'ปรับภาพตรงอัตโนมัติ',

    nav: {
      aac: { label: 'สื่อสารช่วยเหลือ (AAC)', subtitle: 'กะพริบตาเพื่อพูด' },
      breathkin: { label: 'ฝึกหายใจ BreathKin', subtitle: 'แยกคลื่นอก-ท้อง' },
      inspector: { label: 'ตรวจสอบสัญญาณสด', subtitle: 'กล้องและคุณภาพสัญญาณ' },
      privacy: { label: 'ความเป็นส่วนตัวและตั้งค่า', subtitle: 'การยินยอมและ API Key' },
      liveSummary: 'สรุปสัญญาณสด',
      telemetryOn: 'Telemetry เปิด',
      telemetryOff: 'Telemetry ปิด',
      pulse: 'ชีพจร',
      breathing: 'หายใจ',
      blinkRate: 'กะพริบตา',
      expression: 'สีหน้า',
    },

    consent: {
      title: 'ขอความยินยอมเปิดกล้องและการจัดการข้อมูล',
      subtitle: 'CareBridge จะปิดกล้องไว้เสมอจนกว่าคุณจะกดยินยอมด้วยตนเอง',
      close: 'ปิด',
      whatProcessed: 'สิ่งที่ CareBridge ประมวลผลแบบเรียลไทม์:',
      bullet1:
        'ภาพจากกล้องถูกประมวลผลในหน่วยความจำด้วย Presage SmartSpectra SDK เพื่อตรวจจับการกะพริบตา การพูด สีหน้า การขยับหน้าอก/หน้าท้อง ชีพจร คลื่นชีพจรสัมพัทธ์ และ HRV',
      bullet2:
        'ไม่มีการบันทึกวิดีโอ: CareBridge ไม่บันทึกไฟล์วิดีโอ ภาพถ่าย หรือเสียงลงเครื่อง และคุณสามารถกดหยุดกล้องได้ทันทีทุกเมื่อด้วยปุ่มด้านบนหรือปุ่ม Esc',
      bullet3:
        'บันทึกข้อความถึงผู้ดูแลและกราฟคลื่นเก็บไว้เฉพาะในหน่วยความจำชั่วคราวของรอบนี้เท่านั้น และล้างทิ้งได้ในคลิกเดียว',
      telemetryTitle: 'ตัวเลือกเพิ่มเติม: แชร์ข้อมูลสถิติวินิจฉัยของ Presage SDK (ค่าเริ่มต้น: ปิด)',
      telemetryDesc:
        'เมื่อปิดไว้ (enableTelemetry: false) ตัว SDK จะไม่ส่งสรุปรอบการใช้งานหรือรายงานความพร้อมอุปกรณ์ออกไปเลย แต่หากเปิด ระบบจะส่งข้อมูลประสิทธิภาพแบบผูกกับบัญชี (ไม่ระบุตัวตนไม่ได้) โดยไม่มีภาพวิดีโอหรือค่าสัญญาณร่างกาย',
      nonMedicalTitle: 'ข้อชี้แจงด้านสุขภาวะและการช่วยเหลือประจำวัน:',
      nonMedicalBody:
        'CareBridge ออกแบบมาเพื่อการสื่อสารแบบไร้มือจับและการฝึกหายใจผ่อนคลายประจำวันเท่านั้น ไม่ใช่อุปกรณ์ทางการแพทย์ และไม่สามารถใช้วินิจฉัย รักษา หรือตัดสินใจทางการแพทย์ได้',
      trySim: 'ทดลองโหมดจำลอง (ไม่เปิดกล้อง)',
      addApiKeyFirst: 'ใส่ API Key ก่อน',
      consentLive: 'ยินยอม — เริ่มเปิดกล้องสด',
    },

    aac: {
      alertTitle: 'มีการกดเรียกผู้ดูแล',
      alertSubtitle: 'ส่งคำขอแบบไร้มือจับจากกระดานสื่อสาร CareBridge',
      acknowledge: 'รับทราบแล้ว',
      autoScanOn: 'สแกนเลือกอัตโนมัติ: เปิด',
      autoScanPaused: 'สแกนอัตโนมัติ: หยุดชั่วคราว',
      scanSpeed: 'ความเร็วสแกน',
      doubleBlinkConfirmed: 'ยืนยันการกะพริบตา 2 ครั้งแล้ว!',
      firstBlinkDetected: 'ตรวจพบกะพริบครั้งที่ 1 — กะพริบอีกครั้งเพื่อเลือก',
      doubleBlinkPrompt: 'กะพริบตา 2 ครั้งติดกันเพื่อเลือกการ์ด',
      userSpeakingPaused: 'กำลังพูด — หยุดสแกนชั่วคราว',
      listeningSpeech: 'พร้อมตรวจจับจังหวะการพูด',
      doubleBlinkToSpeak: 'กะพริบตา 2 ครั้งเพื่อพูด',
      comfortTitle: 'แถบความสบายและความพร้อมสัญญาณสด',
      comfortSubtitle: 'ข้อมูลเพื่อความผ่อนคลายประจำวันเท่านั้น ไม่ใช่การวินิจฉัยโรค',
      pulseRate: 'อัตราชีพจร',
      breathingRate: 'อัตราการหายใจ',
      hrvRmssd: 'ค่า HRV (RMSSD)',
      expressionCue: 'สีหน้าปัจจุบัน',
      warmingUp: 'กำลังวัดค่า',
      confidence: 'ความเชื่อมั่น',
      window60s: 'ใช้เวลา ~60 วิ',
      speakingDetected: 'ตรวจพบการพูด',
      quiet: 'เงียบ',
      logTitle: 'บันทึกข้อความถึงผู้ดูแล',
      logSubtitle: 'เก็บชั่วคราวในหน่วยความจำรอบนี้เท่านั้น',
      clear: 'ล้างรายการ',
      logEmpty:
        'กะพริบตา 2 ครั้งตอนกรอบไฮไลต์อยู่ที่การ์ด (หรือคลิกการ์ด) เพื่อให้แอปอ่านออกเสียงและบันทึกข้อความถึงผู้ดูแล',
      viaBlink: 'สั่งด้วย Double-Blink ไร้มือจับ',
      viaClick: 'สั่งด้วยการกดเลือก',
      testVoice: 'ทดสอบเสียง',
      testVoicePhrase: 'ระบบเสียงของแคร์บริดจ์พร้อมใช้งานแล้วครับ',
      reconnectCamera: 'เชื่อมต่อกล้องใหม่',
    },

    aacTiles: {
      water: { title: 'ขอน้ำดื่มหน่อย', spokenText: 'ขอน้ำดื่มหน่อยครับ' },
      pillow: {
        title: 'ช่วยปรับหมอน/ท่านั่ง',
        spokenText: 'ช่วยปรับหมอนหรือท่านั่งให้สบายขึ้นหน่อยครับ',
      },
      caregiver: {
        title: 'เรียกผู้ดูแล',
        spokenText: 'รบกวนผู้ดูแลช่วยมาดูหน่อยครับ ต้องการความช่วยเหลือ',
      },
      breathing: {
        title: 'เริ่มฝึกหายใจผ่อนคลาย',
        spokenText: 'อยากเริ่มฝึกหายใจผ่อนคลายครับ',
      },
      temperature: {
        title: 'ปรับอุณหภูมิห้อง',
        spokenText: 'อุณหภูมิห้องไม่ค่อยสบายตัวครับ รบกวนช่วยปรับแอร์หรือพัดลมหน่อย',
      },
      quiet: {
        title: 'ขอพักสายตาเงียบๆ',
        spokenText: 'ขอพักสายตาเงียบๆ สักครู่นะครับ',
      },
      comfortable: {
        title: 'ตอนนี้สบายดี',
        spokenText: 'ตอนนี้รู้สึกสบายดีครับ ขอบคุณครับ',
      },
      speak: {
        title: 'มีเรื่องอยากบอก',
        spokenText: 'มีเรื่องอยากคุยด้วยครับ',
      },
    } as Record<string, AacTileText>,

    breathkin: {
      title: 'BreathKin — สตูดิโอฝึกหายใจแยกคลื่นอกและกระบังลม',
      subtitle:
        'แสดงคลื่นการขยับหน้าอกและหน้าท้องพร้อมกันจาก SmartSpectra SDK เพื่อช่วยฝึกหายใจลึกผ่อนคลายประจำวัน',
      pausePacer: 'หยุดจังหวะนำ',
      startPacer: 'เริ่มจังหวะนำ',
      resetSession: 'เริ่มรอบใหม่',
      doubleBlinkHint: 'กะพริบตา 2 ครั้งเพื่อสั่งเริ่ม/หยุดแบบไร้มือจับ',
      oscilloscopeTitle: 'กราฟคลื่นการหายใจ 2 เส้นแบบเรียลไทม์',
      oscilloscopeSubtitle: 'เปรียบเทียบการขยับหน้าอก (สีเขียว) กับกระบังลม/หน้าท้อง (สีน้ำเงิน)',
      rateLabel: 'อัตราหายใจ',
      calibrating30s: 'กำลังปรับเทียบ (~30 วิ)',
      balanceTitle: 'สัดส่วนการหายใจด้วยกระบังลม',
      chestLabel: 'หน้าอก',
      diaphragmLabel: 'กระบังลม/ท้อง',
      guidedTitle: 'วงแหวนนำจังหวะและการขยับลำตัว',
      guidedSubtitle:
        'หายใจตามวงแหวนประด้านนอก พร้อมดูวงหน้าอก (สีเขียว) และท้อง (สีน้ำเงิน) ขยับตามจริง',
      cycles: 'จำนวนรอบ',
      pulse: 'ชีพจร',
      hrv: 'HRV',
      protocols: {
        coherent: {
          name: 'หายใจสมดุล (Coherent)',
          subtitle: 'เข้า 5.5 วิ และออก 5.5 วิ อย่างนุ่มนวล',
          targetBpmLabel: '~5.5 ครั้ง/นาที',
        },
        box: {
          name: 'หายใจแบบกล่อง (Box)',
          subtitle: 'เข้า 4 วิ • กลั้น 4 วิ • ออก 4 วิ • พัก 4 วิ',
          targetBpmLabel: '~3.8 ครั้ง/นาที',
        },
        unwind: {
          name: 'ผ่อนคลายก่อนพัก (4-7-8)',
          subtitle: 'เข้า 4 วิ • กลั้นเบาๆ 7 วิ • ผ่อนออกช้าๆ 8 วิ',
          targetBpmLabel: '~3.2 ครั้ง/นาที',
        },
        free: {
          name: 'สังเกตธรรมชาติ',
          subtitle: 'ดูกราฟหน้าอกและท้องตามจังหวะหายใจจริงโดยไม่มีตัวนำ',
          targetBpmLabel: 'ตามธรรมชาติ',
        },
      } as Record<BreathingProtocolId, { name: string; subtitle: string; targetBpmLabel: string }>,
      pacerPhases: {
        inhale: 'หายใจเข้าช้าๆ',
        'hold-in': 'กลั้นลมหายใจเบาๆ',
        exhale: 'ผ่อนลมหายใจออกช้าๆ',
        'hold-out': 'พักจังหวะ',
        observe: 'จังหวะธรรมชาติ',
      },
    },

    inspector: {
      cameraPreview: 'ภาพกล้องและการจัดกรอบ',
      privacyBlurOn: 'เปิดเบลอความเป็นส่วนตัวอยู่',
      liveLocalPreview: 'ภาพสดเฉพาะบนเครื่องนี้',
      simNoWebcam: 'กำลังใช้โหมดจำลอง — ไม่มีการเปิดกล้องเว็บแคม',
      cameraOffHint: 'ปิดกล้องอยู่ กดปุ่ม "เริ่มตรวจจับ" ด้านบนหลังอ่านข้อตกลงยินยอม',
      landmarksTracked: 'จุดโครงหน้ากำลังติดตามอยู่',
      orientationTitle: 'ระบบตั้งภาพตรงอัตโนมัติ (ไม่ว่ากล้องจะเอียงแค่ไหน)',
      autoUpright: 'ตั้งภาพตรงอัตโนมัติ',
      autoActiveDesc: 'ปรับภาพตรงอัตโนมัติ • หมุนแก้ให้แล้ว',
      manualActiveDesc: 'ล็อกมุมกล้องเอง • หมุนไว้ที่',
      readinessTitle: 'ความพร้อมของสัญญาณ SmartSpectra',
      readinessEmpty: 'เริ่มตรวจจับเพื่อดูคำแนะนำเรื่องแสง ระยะหน้า และการมองเห็นช่วงอกแบบเรียลไทม์',
      insightTitle: 'คำแนะนำผ่อนคลายจาก SmartSpectra (ตัวเลือกเสริม)',
      requestTip: 'ขอคำแนะนำ',
      requesting: 'กำลังขอคำแนะนำ...',
      insightDesc:
        'เรียกใช้ sdk.requestInsight() เฉพาะเมื่อคุณกดปุ่มนี้เท่านั้น เป็นคำแนะนำผ่อนคลายทั่วไป ไม่ใช่คำแนะนำทางการแพทย์',
      warmupTitle: 'ระยะอุ่นเครื่องและความเชื่อมั่นของสัญญาณ',
      elapsed: 'ผ่านไปแล้ว',
      pulseWarm: 'ชีพจร (~12 วิ)',
      breathingWarm: 'การหายใจ (~30 วิ)',
      hrvWarm: 'HRV RMSSD (~60 วิ)',
      stable: 'เสถียรแล้ว',
      warming: 'กำลังวัดค่า',
      arterialTitle: 'กราฟคลื่นชีพจรหลอดเลือดสัมพัทธ์',
      arterialDisclaimer: 'รูปคลื่นสัมพัทธ์ไม่มีหน่วย — ไม่ใช่ค่าความดันโลหิต',
      arterialWaiting: 'กำลังรอข้อมูลคลื่นชีพจรสัมพัทธ์...',
      faceTitle: 'สัญญาณใบหน้าแบบทันที (กะพริบตา, การพูด และสีหน้า)',
      blinkDetection: 'การตรวจจับการกะพริบตา',
      rollingRate: 'อัตราเฉลี่ย',
      blinksPerMin: 'ครั้ง/นาที',
      blinkActive: 'กะพริบตา!',
      openEyes: 'ลืมตาปกติ',
      talkingDetection: 'การตรวจจับการพูด',
      talkingSub: 'หยุดสแกน AAC และเสียงพูดอัตโนมัติ',
      talkingActive: 'กำลังพูด',
      quiet: 'เงียบ',
      exprEmpty: 'คะแนนสีหน้าจะแสดงเมื่อเริ่มตรวจจับ',
    },

    privacy: {
      apiTitle: 'Presage SmartSpectra API Key',
      apiSubtitle: 'เก็บในหน่วยความจำรอบนี้หรืออ่านจากไฟล์ .env ในเครื่อง (ไม่ถูกอัปโหลดขึ้น Git)',
      getApiKey: 'รับ Presage API Key',
      apiPlaceholder: 'วาง Presage SmartSpectra API Key ของคุณที่นี่...',
      loadedFromEnv: 'โหลดอัตโนมัติจากไฟล์ .env ในเครื่องแล้ว',
      promoHint:
        'ทิป: ผู้เข้าแข่งขันสามารถใช้โค้ด PRESAGEDEV26 ที่ physiology.presagetech.com เพื่อรับ Premium ฟรี 2 เดือน',
      cameraTitle: 'ตั้งค่ากล้อง การหมุนภาพตรง และความไวกะพริบตา',
      cameraSubtitle: 'เลือกกล้องและเปิดระบบปรับภาพให้ตั้งตรงเสมอแม้จะวางมือถือเอียงหรือตะแคง',
      refreshCameras: 'รีเฟรชรายชื่อกล้อง',
      webcamDevice: 'อุปกรณ์กล้อง',
      defaultCamera: 'กล้องหน้าเริ่มต้นของระบบ',
      orientationMode: 'ทิศทางภาพกล้อง (ให้ตั้งตรงเสมอ)',
      blinkWindow: 'ช่วงเวลากะพริบตา 2 ครั้ง (Double-Blink)',
      blinkHint: 'เพิ่มเวลาขึ้นเล็กน้อยหากต้องการกะพริบตา 2 ครั้งแบบช้าๆ สบายๆ',
      consentTitle: 'ความยินยอม, SDK Telemetry และการจัดการข้อมูล',
      consentSubtitle: 'การควบคุมความเป็นส่วนตัวที่โปร่งใสตามเอกสาร Telemetry & Privacy ของ Presage',
      telemetryLabel: 'เปิดใช้ Presage SDK Telemetry (enableTelemetry) — ค่าเริ่มต้น: ปิด',
      telemetryBody:
        'ค่าเริ่มต้น CareBridge ตั้ง enableTelemetry: false เพื่อให้ SDK ไม่ส่งข้อมูลสถิติรอบการใช้งานออกไปยังเซิร์ฟเวอร์ หากคุณเลือกเปิด Presage จะได้รับข้อมูลประสิทธิภาพและความพร้อมอุปกรณ์แบบผูกบัญชี (ไม่มีวิดีโอหรือค่าสัญญาณร่างกาย) มีผลเมื่อกดเริ่มกล้องครั้งถัดไป',
      speechLabel: 'เสียงอ่านข้อความออกลำโพง (Speech Synthesis ในเครื่อง)',
      speechBody:
        'อ่านข้อความจากการ์ด AAC ออกเสียงด้วยระบบเสียงในเครื่อง และจะหยุดพูดอัตโนมัติทันทีเมื่อ SmartSpectra ตรวจพบว่าคุณกำลังพูด',
      nonMedicalLead: 'ข้อชี้แจงไม่ใช่อุปกรณ์ทางการแพทย์:',
      nonMedicalText:
        'CareBridge ใช้เพื่อการสื่อสารช่วยเหลือแบบไร้มือจับและการฝึกหายใจผ่อนคลายประจำวันเท่านั้น ไม่ใช่เครื่องมือแพทย์และห้ามใช้เพื่อวินิจฉัยหรือรักษาโรค',
      wipeAll: 'ล้างข้อมูลเซสชันทั้งหมด',
    },

    simBar: {
      label: 'แถบควบคุมโหมดจำลอง (สัญญาณสังเคราะห์ — ไม่ได้เปิดกล้องจริง):',
      triggerBlink: 'จำลอง Double-Blink',
      stopTalking: 'หยุดจำลองการพูด',
      simTalking: 'จำลองว่ากำลังพูด',
      breathMode: 'โหมดหายใจ',
      cycleExpr: 'สลับสีหน้า',
    },

    expressions: {
      Neutral: 'ปกติ/นิ่ง',
      Happy: 'ยิ้ม/มีความสุข',
      Surprise: 'ประหลาดใจ',
      Sad: 'เศร้า',
      Angry: 'ตึงเครียด/ขมวดคิ้ว',
      Fear: 'กังวล',
      Disgust: 'ไม่สบายใจ',
      Contempt: 'เฉยเมย',
      Unspecified: 'ไม่ระบุ',
    } as Record<string, string>,
  },
};

export function translateExpression(raw: string, lang: Language): string {
  return TRANSLATIONS[lang].expressions[raw] ?? raw;
}

export function getLocalizedValidation(
  v: ValidationState,
  lang: Language,
): { label: string; hint: string } {
  if (lang === 'en') {
    return { label: v.label, hint: v.hint };
  }
  const map: Record<number, { label: string; hint: string }> = {
    0: { label: 'สัญญาณพร้อมแล้ว', hint: 'แสงและมุมกล้องดีมาก พร้อมรับสัญญาณสด' },
    1: { label: 'ไม่พบใบหน้า', hint: 'ขยับใบหน้าให้อยู่กลางกรอบกล้อง' },
    2: { label: 'พบหลายใบหน้า', hint: 'ให้อยู่ในกรอบกล้องเพียง 1 คนเพื่อความแม่นยำ' },
    3: { label: 'ใบหน้าไม่อยู่กลางจอ', hint: 'ขยับหน้ามาตรงกลางกรอบกล้องเล็กน้อย' },
    5: { label: 'แสงมืดเกินไป', hint: 'เพิ่มแสงสว่างด้านหน้าเพื่อให้เห็นใบหน้าชัดขึ้น' },
    6: { label: 'แสงสว่างเกินไป', hint: 'ลดแสงย้อนหลังหรือแสงจ้าด้านหลัง' },
    7: {
      label: 'มองไม่เห็นช่วงอก',
      hint: 'ขยับกล้องให้เห็นไหล่และหน้าอกส่วนบนเพื่อตรวจจับการหายใจ',
    },
    10: { label: 'กำลังปรับแสงกล้อง', hint: 'นั่งนิ่งสักครู่ กล้องกำลังปรับสมดุลแสง' },
    11: {
      label: 'เฟรมเรตต่ำ',
      hint: 'ใช้โหมดกล้องที่ส่งภาพอย่างน้อย 25 เฟรมต่อวินาที (เช่น Iriun / USB)',
    },
    12: { label: 'ขยับตัวมากเกินไป', hint: 'นั่งนิ่งๆ สักครู่เพื่อให้สัญญาณเสถียรขึ้น' },
    13: { label: 'ใกล้กล้องเกินไป', hint: 'ขยับถอยออกจากกล้องเล็กน้อย' },
    14: { label: 'ไกลกล้องเกินไป', hint: 'ขยับเข้ามาใกล้กล้องอีกนิด' },
    15: { label: 'ใบหน้าอยู่สูงเกินไป', hint: 'เงยกล้องขึ้นเล็กน้อยหรือลดระดับตัวลง' },
    16: { label: 'ใบหน้าอยู่ต่ำเกินไป', hint: 'ก้มกล้องลงเล็กน้อยให้หน้าอยู่กลางจอ' },
    17: { label: 'หันหน้าตรง', hint: 'หันหน้าเข้าหากล้องตรงๆ เพื่อจับการกะพริบตาและชีพจร' },
  };
  return map[v.code] ?? { label: 'กำลังปรับเทียบ', hint: v.hint };
}

export function getLocalizedBreathingAnalysis(
  analysis: BreathingAnalysis,
  lang: Language,
): { balanceLabel: string; coachingTip: string } {
  if (lang === 'en') {
    return { balanceLabel: analysis.balanceLabel, coachingTip: analysis.coachingTip };
  }
  switch (analysis.balanceLabel) {
    case 'Diaphragmatic-Led (Deep)':
      return {
        balanceLabel: 'หายใจลึกด้วยกระบังลม (ดีมาก)',
        coachingTip: 'จังหวะหายใจลงท้องผ่อนคลายดีมาก ปล่อยไหล่และกรามให้สบายต่อไปครับ',
      };
    case 'Balanced Chest & Belly':
      return {
        balanceLabel: 'สมดุลทั้งหน้าอกและท้อง',
        coachingTip: 'การขยายตัวของอกและซี่โครงล่างสมดุลดี ลองผ่อนลมหายใจออกช้าๆ ยาวๆ',
      };
    case 'Chest-Led (Shallow)':
      return {
        balanceLabel: 'หายใจตื้นที่ช่วงอก',
        coachingTip: 'ช่วงอกขยับนำอยู่ ลองปล่อยไหล่ลงสบายๆ แล้วค่อยๆ หายใจลงไปที่ซี่โครงล่างและหน้าท้อง',
      };
    default:
      return {
        balanceLabel: 'กำลังปรับเทียบคลื่นหายใจ',
        coachingTip: 'นั่งให้กล้องเห็นไหล่และช่วงอกสบายๆ สักครู่เพื่อให้คลื่นอกและท้องเริ่มแสดงผล',
      };
  }
}
