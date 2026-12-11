export interface CustomAudioPayload {
  mimeType: string;
  base64: string;
}

export interface NativeSpeakResult {
  ok: boolean;
  usedNative: boolean;
}

export interface NativeCameraInfo {
  id: string;
  name: string;
  facing: string;
}

export interface NativeSdkStartOptions {
  apiKey: string;
  requestedMetrics: number[];
  enableTelemetry: boolean;
  cameraId?: string;
  frameTransform: number;
}

export interface NativeVideoFramePayload {
  width: number;
  height: number;
  rgba: Uint8Array;
}

export interface CareBridgeHostApi {
  readonly isElectron: boolean;
  getEnvApiKey(): Promise<string>;
  openExternal(url: string): Promise<boolean>;
  listNativeCameras(): Promise<NativeCameraInfo[]>;
  sdkStart(opts: NativeSdkStartOptions): Promise<{ ok: boolean }>;
  sdkSetTransform(frameTransform: number): Promise<{ ok: boolean }>;
  sdkRecover(): Promise<{ ok: boolean }>;
  sdkStop(): Promise<{ ok: boolean }>;
  sdkRequestInsight(prompt: string): Promise<number>;
  onSdkStatus(cb: (status: number) => void): () => void;
  onSdkValidation(cb: (p: { code: number; timestampUs: number; hint: string }) => void): () => void;
  onSdkMetrics(cb: (p: { bytes: Uint8Array; timestampUs: number }) => void): () => void;
  onSdkInsight(cb: (p: { bytes: Uint8Array; requestId: number }) => void): () => void;
  onSdkError(cb: (p: { code: number; message: string; retryable: boolean }) => void): () => void;
  onSdkVideoFrame(cb: (p: NativeVideoFramePayload) => void): () => void;
  readCustomAudio(lang: 'en' | 'th', tileId: string): Promise<CustomAudioPayload | null>;
  speak(text: string, lang: 'en' | 'th'): Promise<NativeSpeakResult>;
  stopSpeech(): Promise<boolean>;
}

declare global {
  interface Window {
    carebridgeHost?: CareBridgeHostApi;
  }
}

export {};
