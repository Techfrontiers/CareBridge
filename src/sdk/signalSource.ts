export interface NativeVideoFrame {
  width: number;
  height: number;
  rgba: Uint8Array;
}

export interface SignalSourceCallbacks {
  onDecodedMetrics: (decoded: Record<string, unknown>, timestampMs: number) => void;
  onValidation: (code: number, hint: string, timestampMs: number) => void;
  onProcessingStatus: (status: number) => void;
  onVideoFrame: (frame: NativeVideoFrame | null) => void;
  onInsight: (analysis: string, requestId: number) => void;
  onError: (code: number, message: string, retryable: boolean) => void;
}

export interface SignalStartOptions {
  apiKey: string;
  enableTelemetry: boolean;
  cameraDeviceId?: string;
  initialRotationDeg?: number;
}

export interface SignalSource {
  readonly kind: 'live' | 'simulation';
  start(options: SignalStartOptions, callbacks: SignalSourceCallbacks): Promise<void>;
  stop(): Promise<void>;
  destroy(): void;
  requestInsight(prompt: string): Promise<number>;
  setRotationDeg?(deg: number): void | Promise<void>;
  recoverFromError?(): Promise<void>;
}
