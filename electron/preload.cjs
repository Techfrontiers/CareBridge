const { contextBridge, ipcRenderer } = require('electron');

// Register Presage SmartSpectra preload bridge (kept for completeness).
require('@smartspectra/node-sdk/preload');

function subscribe(channel, callback) {
  const listener = (_event, payload) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => {
    ipcRenderer.removeListener(channel, listener);
  };
}

contextBridge.exposeInMainWorld('carebridgeHost', {
  isElectron: true,
  getEnvApiKey: () => ipcRenderer.invoke('carebridge:getEnvApiKey'),
  openExternal: (url) => ipcRenderer.invoke('carebridge:openExternal', url),
  listNativeCameras: () => ipcRenderer.invoke('carebridge:listNativeCameras'),
  sdkStart: (opts) => ipcRenderer.invoke('carebridge:sdkStart', opts),
  sdkSetTransform: (frameTransform) =>
    ipcRenderer.invoke('carebridge:sdkSetTransform', frameTransform),
  sdkRecover: () => ipcRenderer.invoke('carebridge:sdkRecover'),
  sdkStop: () => ipcRenderer.invoke('carebridge:sdkStop'),
  sdkRequestInsight: (prompt) => ipcRenderer.invoke('carebridge:sdkRequestInsight', prompt),
  onSdkStatus: (cb) => subscribe('carebridge:sdkStatus', cb),
  onSdkValidation: (cb) => subscribe('carebridge:sdkValidation', cb),
  onSdkMetrics: (cb) => subscribe('carebridge:sdkMetrics', cb),
  onSdkInsight: (cb) => subscribe('carebridge:sdkInsight', cb),
  onSdkError: (cb) => subscribe('carebridge:sdkError', cb),
  onSdkVideoFrame: (cb) => subscribe('carebridge:sdkVideoFrame', cb),
  readCustomAudio: (lang, tileId) =>
    ipcRenderer.invoke('carebridge:readCustomAudio', lang, tileId),
  speak: (text, lang) => ipcRenderer.invoke('carebridge:speak', text, lang),
  stopSpeech: () => ipcRenderer.invoke('carebridge:stopSpeech'),
});
