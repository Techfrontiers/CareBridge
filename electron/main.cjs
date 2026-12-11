const { spawn } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { app, BrowserWindow, ipcMain, session, shell } = require('electron');
const { SmartSpectraSDK, CameraSelection } = require('@smartspectra/node-sdk');
const { bindSmartSpectraIpc } = require('@smartspectra/node-sdk/main');

const ALLOWED_EXTERNAL_HOSTS = new Set([
  'presagetech.com',
  'www.presagetech.com',
  'physiology.presagetech.com',
  'smartspectra.presagetech.com',
  'dev.to',
  'github.com',
]);

const AUDIO_EXTENSIONS = [
  { ext: 'wav', mime: 'audio/wav' },
  { ext: 'mp3', mime: 'audio/mpeg' },
  { ext: 'ogg', mime: 'audio/ogg' },
  { ext: 'm4a', mime: 'audio/mp4' },
];

let mainWin = null;
let activeSpeechProc = null;

// Serialized native C++ MediaFoundation SmartSpectra session state
let nativeSdk = null;
let lastStartConfig = null;
let lastVideoEmitMs = 0;
let sdkOpChain = Promise.resolve();

function stopActiveSpeechProcess() {
  if (activeSpeechProc) {
    try {
      activeSpeechProc.kill();
    } catch {
      // Process already exited
    }
    activeSpeechProc = null;
  }
}

function sendToRenderer(channel, payload) {
  if (mainWin && !mainWin.isDestroyed() && mainWin.webContents && !mainWin.webContents.isDestroyed()) {
    mainWin.webContents.send(channel, payload);
  }
}

/**
 * Converts SmartSpectra native `videoOutput` buffers (kRGB=0, kBGR=1, kRGBA=2, kBGRA=3)
 * with arbitrary row stride into a tight `width * height * 4` RGBA Uint8Array for canvas preview.
 */
function convertVideoToRgba(buf, width, height, stride, pixelFormat) {
  const rgba = new Uint8Array(width * height * 4);
  const bytesPerPixel = pixelFormat === 2 || pixelFormat === 3 ? 4 : 3;
  const swapRB = pixelFormat === 1 || pixelFormat === 3;

  let dst = 0;
  for (let y = 0; y < height; y++) {
    let src = y * stride;
    for (let x = 0; x < width; x++) {
      if (swapRB) {
        rgba[dst] = buf[src + 2];
        rgba[dst + 1] = buf[src + 1];
        rgba[dst + 2] = buf[src];
      } else {
        rgba[dst] = buf[src];
        rgba[dst + 1] = buf[src + 1];
        rgba[dst + 2] = buf[src + 2];
      }
      rgba[dst + 3] = bytesPerPixel === 4 ? buf[src + 3] : 255;
      src += bytesPerPixel;
      dst += 4;
    }
  }
  return rgba;
}

async function teardownNativeSdk() {
  const current = nativeSdk;
  nativeSdk = null;
  if (!current) return;
  try {
    await current.stopAsync();
  } catch {
    // Ignore stop errors during teardown
  }
  try {
    await current.destroy();
  } catch {
    // Ignore idempotent destroy errors
  }
}

async function startNativeSession(opts) {
  await teardownNativeSdk();

  const sdk = new SmartSpectraSDK({
    apiKey: String(opts.apiKey || '').trim(),
    requestedMetrics: Array.isArray(opts.requestedMetrics) ? opts.requestedMetrics : undefined,
    enableTelemetry: !!opts.enableTelemetry,
  });

  sdk.on('processingStatus', (status) => {
    sendToRenderer('carebridge:sdkStatus', status);
  });

  sdk.on('validationStatus', (code, timestampUs, hint) => {
    sendToRenderer('carebridge:sdkValidation', {
      code,
      timestampUs,
      hint: hint || '',
    });
  });

  sdk.on('metrics', (buf, timestampUs) => {
    sendToRenderer('carebridge:sdkMetrics', {
      bytes: new Uint8Array(buf),
      timestampUs,
    });
  });

  sdk.on('insight', (buf, requestId) => {
    sendToRenderer('carebridge:sdkInsight', {
      bytes: new Uint8Array(buf),
      requestId,
    });
  });

  sdk.on('error', (code, message, retryable) => {
    sendToRenderer('carebridge:sdkError', {
      code,
      message: message || 'SmartSpectra error',
      retryable: !!retryable,
    });
  });

  sdk.on('videoOutput', (buf, width, height, stride, pixelFormat) => {
    const now = Date.now();
    // Forward upright native preview frames at ~10 FPS to keep IPC ultra-light
    if (now - lastVideoEmitMs < 100) return;
    if (width <= 0 || height <= 0 || width > 2048 || height > 2048) return;
    lastVideoEmitMs = now;
    try {
      const rgba = convertVideoToRgba(buf, width, height, stride, pixelFormat);
      sendToRenderer('carebridge:sdkVideoFrame', { width, height, rgba });
    } catch {
      // Ignore malformed preview frame
    }
  });

  const selection =
    opts.cameraId && typeof opts.cameraId === 'string'
      ? CameraSelection.byId(opts.cameraId)
      : CameraSelection.default;

  sdk.useCamera(selection, {
    width: 640,
    height: 480,
    fps: 30,
    frameTransform: (opts.frameTransform | 0),
  });

  sdk.start();
  nativeSdk = sdk;
  lastStartConfig = { ...opts, frameTransform: opts.frameTransform | 0 };
}

function enqueueSdkOp(fn) {
  const next = sdkOpChain.then(fn, fn);
  sdkOpChain = next.then(
    () => {},
    () => {},
  );
  return next;
}

function loadDotEnvIfPresent() {
  const envPath = path.join(__dirname, '..', '.env');
  if (!fs.existsSync(envPath)) return;
  try {
    const raw = fs.readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let value = trimmed.slice(eqIdx + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (key && !process.env[key]) {
        process.env[key] = value;
      }
    }
  } catch {
    // Ignore malformed .env without logging secret values
  }
}

function checkUrlReachable(url) {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      res.resume();
      resolve(res.statusCode >= 200 && res.statusCode < 500);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(500, () => {
      req.destroy();
      resolve(false);
    });
  });
}

loadDotEnvIfPresent();

ipcMain.handle('carebridge:getEnvApiKey', () => {
  const key = (process.env.SMARTSPECTRA_API_KEY || '').trim();
  if (!key || key === 'your_presage_api_key_here') return '';
  return key;
});

ipcMain.handle('carebridge:openExternal', async (_event, rawUrl) => {
  if (typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' || !ALLOWED_EXTERNAL_HOSTS.has(parsed.hostname)) {
      return false;
    }
    await shell.openExternal(parsed.toString());
    return true;
  } catch {
    return false;
  }
});

ipcMain.handle('carebridge:listNativeCameras', () => {
  try {
    return SmartSpectraSDK.availableCameras().map((cam, idx) => ({
      id: cam.id,
      name: cam.name || `Camera ${idx + 1}`,
      facing: cam.facing || 'unknown',
    }));
  } catch {
    return [];
  }
});

ipcMain.handle('carebridge:sdkStart', (_event, opts) =>
  enqueueSdkOp(async () => {
    await startNativeSession(opts || {});
    return { ok: true };
  }),
);

ipcMain.handle('carebridge:sdkSetTransform', (_event, frameTransform) =>
  enqueueSdkOp(async () => {
    if (!nativeSdk || !lastStartConfig) return { ok: false };
    const nextTransform = frameTransform | 0;
    if (nextTransform === (lastStartConfig.frameTransform | 0)) return { ok: true };
    lastStartConfig = { ...lastStartConfig, frameTransform: nextTransform };
    await nativeSdk.stopAsync();
    const selection =
      lastStartConfig.cameraId && typeof lastStartConfig.cameraId === 'string'
        ? CameraSelection.byId(lastStartConfig.cameraId)
        : CameraSelection.default;
    nativeSdk.useCamera(selection, {
      width: 640,
      height: 480,
      fps: 30,
      frameTransform: nextTransform,
    });
    nativeSdk.start();
    return { ok: true };
  }),
);

ipcMain.handle('carebridge:sdkRecover', () =>
  enqueueSdkOp(async () => {
    if (!lastStartConfig) return { ok: false };
    await startNativeSession(lastStartConfig);
    return { ok: true };
  }),
);

ipcMain.handle('carebridge:sdkStop', () =>
  enqueueSdkOp(async () => {
    await teardownNativeSdk();
    return { ok: true };
  }),
);

ipcMain.handle('carebridge:sdkRequestInsight', (_event, prompt) => {
  if (!nativeSdk) {
    throw new Error('Live SmartSpectra session is not active.');
  }
  return nativeSdk.requestInsight(String(prompt || ''));
});

ipcMain.handle('carebridge:readCustomAudio', (_event, lang, tileId) => {
  if (lang !== 'en' && lang !== 'th') return null;
  if (typeof tileId !== 'string' || !/^[a-z0-9_-]{1,32}$/.test(tileId)) return null;

  const baseDir = path.join(__dirname, '..', 'public', 'audio', lang);
  for (const { ext, mime } of AUDIO_EXTENSIONS) {
    const candidate = path.join(baseDir, `${tileId}.${ext}`);
    if (fs.existsSync(candidate)) {
      try {
        const buf = fs.readFileSync(candidate);
        return { mimeType: mime, base64: buf.toString('base64') };
      } catch {
        return null;
      }
    }
  }
  return null;
});

ipcMain.handle('carebridge:stopSpeech', () => {
  stopActiveSpeechProcess();
  return true;
});

ipcMain.handle('carebridge:speak', (_event, rawText, lang) => {
  stopActiveSpeechProcess();
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return { ok: false, usedNative: false };
  }
  if (process.platform !== 'win32') {
    return { ok: false, usedNative: false };
  }

  const cleanText = rawText.trim().slice(0, 300);
  const targetLang = lang === 'th' ? 'th' : 'en';

  const psScript = `
$ErrorActionPreference = 'Stop'
$text = $env:CB_SPEECH_TEXT
$langPrefix = if ($env:CB_SPEECH_LANG -eq 'th') { 'th' } else { 'en' }
try {
  [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime] | Out-Null
  Add-Type -AssemblyName System.Runtime.WindowsRuntime
  $asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1'
  })[0]
  $synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
  $voice = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.Language -like "$langPrefix*" } | Select-Object -First 1
  if ($voice) { $synth.Voice = $voice }
  $op = $synth.SynthesizeTextToStreamAsync($text)
  $task = $asTask.MakeGenericMethod([Windows.Media.SpeechSynthesis.SpeechSynthesisStream]).Invoke($null, @($op))
  $task.Wait() | Out-Null
  $stream = $task.Result
  $netStream = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($stream)
  $ms = New-Object System.IO.MemoryStream
  $netStream.CopyTo($ms)
  $ms.Position = 0
  $player = New-Object System.Media.SoundPlayer $ms
  $player.PlaySync()
  $player.Dispose()
  $ms.Dispose()
  $synth.Dispose()
} catch {
  Add-Type -AssemblyName System.Speech
  $s = New-Object System.Speech.Synthesis.SpeechSynthesizer
  $s.Speak($text)
  $s.Dispose()
}
`.trim();

  const child = spawn(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', psScript],
    {
      env: {
        ...process.env,
        CB_SPEECH_TEXT: cleanText,
        CB_SPEECH_LANG: targetLang,
      },
      stdio: 'ignore',
      windowsHide: true,
    },
  );
  activeSpeechProc = child;
  child.on('exit', () => {
    if (activeSpeechProc === child) activeSpeechProc = null;
  });

  return { ok: true, usedNative: true };
});

async function createMainWindow() {
  session.defaultSession.setPermissionRequestHandler((wc, permission, callback, details) => {
    const url = (details && details.requestingUrl) || (wc && wc.getURL()) || '';
    const isTrustedOrigin =
      url.startsWith('file://') ||
      url.startsWith('http://localhost:5173') ||
      url.startsWith('http://127.0.0.1:5173');
    callback(permission === 'media' && isTrustedOrigin);
  });

  const win = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1024,
    minHeight: 700,
    show: true,
    backgroundColor: '#F4F7FA',
    title: 'CareBridge — Contactless Assistive Care & BreathKin Studio',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWin = win;

  win.once('ready-to-show', () => {
    win.show();
    win.moveTop();
    win.focus();
  });

  win.on('closed', () => {
    if (mainWin === win) mainWin = null;
    void enqueueSdkOp(teardownNativeSdk);
  });

  win.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL) => {
    console.error('[CareBridge did-fail-load]', errorCode, errorDescription, validatedURL);
  });

  win.webContents.on('console-message', (_event, level, message) => {
    if (level >= 2) {
      console.error('[CareBridge renderer]', message);
    }
  });

  // Ensures SmartSpectra cache preconfiguration runs once cleanly
  bindSmartSpectraIpc(win);

  const devUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173';
  const useDev = await checkUrlReachable(devUrl);
  if (useDev) {
    await win.loadURL(devUrl);
  } else {
    await win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

app.whenReady().then(() => {
  createMainWindow().catch((err) => {
    console.error('[CareBridge main error]', err);
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow().catch((err) => {
        console.error('[CareBridge main error]', err);
      });
    }
  });
});

app.on('before-quit', () => {
  stopActiveSpeechProcess();
  void enqueueSdkOp(teardownNativeSdk);
});

app.on('window-all-closed', () => {
  stopActiveSpeechProcess();
  void enqueueSdkOp(teardownNativeSdk);
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
