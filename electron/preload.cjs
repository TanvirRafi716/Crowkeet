const { contextBridge, ipcRenderer } = require('electron');

const allowed = new Set([
  'bootstrap', 'connect', 'disconnect', 'refreshModels', 'settings', 'createSession',
  'openSession', 'updateSession', 'deleteSession', 'startLive', 'stopLive', 'stopSource',
  'endSession', 'ask', 'stopAnswer', 'prepareCapture', 'captureScreen', 'answerScreen', 'importDocument', 'exportSession',
  'copy', 'displays', 'toggleOverlay', 'showOverlay', 'controlListening', 'reportAudioError', 'restoreMain', 'external', 'dataFolder', 'openLink', 'window',
  'clearTranscript', 'importJob', 'deleteDocument', 'getScreenshot', 'stopVoice',
  'saveProvider', 'activateProvider', 'deleteProvider', 'testProvider', 'listProviderModels',
]);

contextBridge.exposeInMainWorld('parakeet', {
  isDesktop: true,
  invoke: async (method, payload) => {
    if (!allowed.has(method)) throw new Error('Unknown app action.');
    const result = await ipcRenderer.invoke('parakeet:invoke', { method, payload });
    if (!result.ok) throw new Error(result.error);
    return result.value;
  },
  onEvent: callback => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('parakeet:event', listener);
    return () => ipcRenderer.removeListener('parakeet:event', listener);
  },
  sendAudio: (source, bytes) => {
    if (['microphone', 'system'].includes(source) && bytes instanceof Uint8Array && bytes.length <= 64000) ipcRenderer.send('parakeet:audio', { source, bytes });
  },
});
