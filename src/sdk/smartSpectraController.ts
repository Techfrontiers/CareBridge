import { decodeMetrics } from '@smartspectra/node-sdk/messages';
import {
  angleToFrameTransform,
  CAREBRIDGE_REQUESTED_METRICS,
} from './smartSpectraConstants';
import type {
  SignalSource,
  SignalSourceCallbacks,
  SignalStartOptions,
} from './signalSource';

function readVarint(bytes: Uint8Array, offset: number): { value: number; next: number } | null {
  let result = 0;
  let shift = 0;
  let pos = offset;
  while (pos < bytes.length && shift <= 35) {
    const b = bytes[pos++];
    result += (b & 0x7f) * 2 ** shift;
    if ((b & 0x80) === 0) return { value: result, next: pos };
    shift += 7;
  }
  return null;
}

function extractInsightText(buf: Uint8Array): string {
  const decoder = new TextDecoder('utf-8', { fatal: false });
  const candidates: string[] = [];
  let pos = 0;

  while (pos < buf.length) {
    const tag = readVarint(buf, pos);
    if (!tag) break;
    pos = tag.next;
    const wireType = tag.value & 0x07;

    if (wireType === 0) {
      const v = readVarint(buf, pos);
      if (!v) break;
      pos = v.next;
    } else if (wireType === 1) {
      pos += 8;
    } else if (wireType === 5) {
      pos += 4;
    } else if (wireType === 2) {
      const len = readVarint(buf, pos);
      if (!len || len.next + len.value > buf.length) break;
      const slice = buf.subarray(len.next, len.next + len.value);
      pos = len.next + len.value;
      const text = decoder.decode(slice).trim();
      if (text.length >= 6 && /^[\x20-\x7E\u00A0-\uFFFF\r\n\t]+$/.test(text)) {
        candidates.push(text);
      }
    } else {
      break;
    }
  }

  if (candidates.length > 0) {
    candidates.sort((a, b) => b.length - a.length);
    return candidates[0];
  }
  const fallback = decoder.decode(buf).replace(/[^\x20-\x7E\r\n]/g, ' ').trim();
  return fallback.length >= 6 ? fallback : 'SmartSpectra insight received.';
}

/**
 * Native Electron Main-Process SmartSpectra controller.
 * Captures frames directly inside C++ MediaFoundation (`SmartSpectraSDK.useCamera`)
 * at a rock-solid 30 FPS with native C++ `FrameTransform` upright rotation, bypassing
 * Chromium's GPU `getImageData` readback and `MediaStreamTrackProcessor` bottlenecks.
 */
export class LiveSmartSpectraController implements SignalSource {
  public readonly kind = 'live' as const;
  private unsubs: Array<() => void> = [];
  private currentAngleDeg = 0;
  private active = false;

  public async setRotationDeg(deg: number): Promise<void> {
    const nextTransform = angleToFrameTransform(deg);
    const prevTransform = angleToFrameTransform(this.currentAngleDeg);
    this.currentAngleDeg = deg;
    if (!this.active || nextTransform === prevTransform || !window.carebridgeHost?.sdkSetTransform) {
      return;
    }
    await window.carebridgeHost.sdkSetTransform(nextTransform);
  }

  public async recoverFromError(): Promise<void> {
    if (!this.active || !window.carebridgeHost?.sdkRecover) return;
    await window.carebridgeHost.sdkRecover();
  }

  public async start(
    options: SignalStartOptions,
    callbacks: SignalSourceCallbacks,
  ): Promise<void> {
    await this.stop();

    const host = window.carebridgeHost;
    if (!host?.sdkStart) {
      throw new Error(
        'Native SmartSpectra capture requires running CareBridge inside Electron (Launch-CareBridge.bat or npm start).',
      );
    }

    const trimmedKey = options.apiKey.trim();
    if (!trimmedKey) {
      throw new Error(
        'A Presage SmartSpectra API key is required for Live Camera mode. Add it in Privacy & Settings or set SMARTSPECTRA_API_KEY in .env.',
      );
    }

    this.currentAngleDeg = options.initialRotationDeg ?? 0;

    this.unsubs = [
      host.onSdkStatus((status) => callbacks.onProcessingStatus(status)),
      host.onSdkValidation(({ code, hint }) => callbacks.onValidation(code, hint, Date.now())),
      host.onSdkMetrics(({ bytes }) => {
        try {
          const decoded = decodeMetrics(bytes) as unknown as Record<string, unknown>;
          callbacks.onDecodedMetrics(decoded, Date.now());
        } catch (err) {
          callbacks.onError(
            8,
            `Failed to decode SmartSpectra metrics packet: ${err instanceof Error ? err.message : String(err)}`,
            true,
          );
        }
      }),
      host.onSdkInsight(({ bytes, requestId }) => {
        try {
          callbacks.onInsight(extractInsightText(bytes), requestId);
        } catch {
          callbacks.onInsight('SmartSpectra insight received.', requestId);
        }
      }),
      host.onSdkError(({ code, message, retryable }) => {
        callbacks.onError(code, message, retryable);
      }),
      host.onSdkVideoFrame((frame) => {
        callbacks.onVideoFrame(frame);
      }),
    ];

    try {
      await host.sdkStart({
        apiKey: trimmedKey,
        requestedMetrics: [...CAREBRIDGE_REQUESTED_METRICS],
        enableTelemetry: options.enableTelemetry,
        cameraId: options.cameraDeviceId || undefined,
        frameTransform: angleToFrameTransform(this.currentAngleDeg),
      });
      this.active = true;
    } catch (err) {
      this.clearListeners();
      throw err;
    }
  }

  public async requestInsight(prompt: string): Promise<number> {
    if (!this.active || !window.carebridgeHost?.sdkRequestInsight) {
      throw new Error('Live SmartSpectra session is not active.');
    }
    return window.carebridgeHost.sdkRequestInsight(prompt);
  }

  private clearListeners(): void {
    for (const unsub of this.unsubs) {
      try {
        unsub();
      } catch {
        // Ignore cleanup errors
      }
    }
    this.unsubs = [];
  }

  public async stop(): Promise<void> {
    this.active = false;
    this.clearListeners();
    if (window.carebridgeHost?.sdkStop) {
      try {
        await window.carebridgeHost.sdkStop();
      } catch {
        // Ignore teardown errors when already stopped
      }
    }
  }

  public destroy(): void {
    void this.stop();
  }
}
