import type { DesktopBridge } from './types';

const browserBridge: DesktopBridge = {
  isDesktop: false,
  invoke: async () => { throw new Error('Open the Windows desktop app to use this feature. Run npm run dev from the project folder.'); },
  onEvent: () => () => {},
  sendAudio: () => {},
};

export const bridge = window.parakeet || browserBridge;
