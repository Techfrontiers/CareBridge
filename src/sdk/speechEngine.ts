import type { Language } from '../i18n/translations';

let activeAudioEl: HTMLAudioElement | null = null;
let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctor();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Plays a gentle two-tone clinical chime immediately on AAC selection so the
 * user and caregiver get instant audio confirmation.
 */
export function playSelectionChime(urgent = false): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const freqs = urgent ? [659.25, 880] : [523.25, 659.25];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.09 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 0.24);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.26);
    });
  } catch {
    // Ignore audio context autoplay errors
  }
}

export function stopCareBridgeSpeech(): void {
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {
      // Ignore audio stop errors
    }
    activeAudioEl = null;
  }

  if (typeof window !== 'undefined') {
    if (window.carebridgeHost?.stopSpeech) {
      void window.carebridgeHost.stopSpeech().catch(() => {});
    }
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore synthesis cancel errors
      }
    }
  }
}

/**
 * Speaks an AAC caregiver message using a 3-layer offline-friendly strategy:
 * 1. Custom pre-generated Gemini TTS clip in `public/audio/{lang}/{tileId}.{wav,mp3,ogg,m4a}`
 * 2. Native Windows OneCore TTS via Electron IPC (`Microsoft Zira` EN / `Microsoft Pattara` TH)
 * 3. Browser Web Speech API fallback
 */
export async function speakCareBridgeMessage(
  text: string,
  lang: Language,
  tileId?: string,
): Promise<void> {
  stopCareBridgeSpeech();

  // Layer 1: Check for drop-in Gemini TTS audio file (zero rebuild needed!)
  if (tileId && window.carebridgeHost?.readCustomAudio) {
    try {
      const clip = await window.carebridgeHost.readCustomAudio(lang, tileId);
      if (clip && clip.base64) {
        const audio = new Audio(`data:${clip.mimeType};base64,${clip.base64}`);
        activeAudioEl = audio;
        audio.onended = () => {
          if (activeAudioEl === audio) activeAudioEl = null;
        };
        await audio.play();
        return;
      }
    } catch {
      // Fall through to native TTS
    }
  }

  // Layer 2: Native Windows OneCore TTS (reliable in Electron even when Chromium speechSynthesis is silent)
  if (window.carebridgeHost?.speak) {
    try {
      const res = await window.carebridgeHost.speak(text, lang);
      if (res?.ok && res.usedNative) {
        return;
      }
    } catch {
      // Fall through to browser Web Speech API
    }
  }

  // Layer 3: Browser Web Speech API fallback
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
      window.speechSynthesis.resume();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang === 'th' ? 'th-TH' : 'en-US';
      utterance.rate = 0.96;
      const voices = window.speechSynthesis.getVoices();
      const prefix = lang === 'th' ? 'th' : 'en';
      const match = voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
      if (match) utterance.voice = match;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Ignore synthesis errors
    }
  }
}
