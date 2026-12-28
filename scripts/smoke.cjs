const { _electron: electron } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const results = path.join(root, 'test-results');
const captures = path.join(root, '.impeccable/review');
const profile = path.join(results, `smoke-profile-${randomUUID()}`);
fs.mkdirSync(profile, { recursive: true }); fs.mkdirSync(captures, { recursive: true });
let app;
const errors = [];
const checks = [];
let captureProtection;
const startupWindows = [];
const minimizedWindows = [];
const env = { ...process.env, PARAKEET_DATA_DIR: profile };
delete env.ELECTRON_RUN_AS_NODE; delete env.ELECTRON_RENDERER_URL;

async function launch() {
  app = await electron.launch({ executablePath: require('electron'), args: [root], env, timeout: 30000 });
  const page = await app.firstWindow();
  page.on('pageerror', error => errors.push(error.message));
  await page.waitForSelector('.titlebar');
  await app.evaluate(({ BrowserWindow }) => new Promise(resolve => {
    const window = BrowserWindow.getAllWindows()[0];
    if (window.isVisible()) resolve(); else window.once('show', resolve);
  }));
  startupWindows.push(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().map(window => ({ role: window.webContents.getURL().includes('overlay=1') ? 'overlay' : 'main', visible: window.isVisible(), top: window.isAlwaysOnTop() }))));
  await page.getByRole('button', { name: 'Minimize', exact: true }).click();
  const overlay = app.windows().find(window => window.url().includes('overlay=1')) || await app.waitForEvent('window', { predicate: window => window !== page, timeout: 15000 });
  overlay.on('pageerror', error => errors.push(error.message));
  await overlay.getByRole('toolbar', { name: 'Crowkeet floating bar', exact: true }).waitFor();
  await app.evaluate(({ BrowserWindow }) => new Promise(resolve => {
    const window = BrowserWindow.getAllWindows().find(window => window.webContents.getURL().includes('overlay=1'));
    if (window.isVisible()) resolve(); else window.once('show', resolve);
  }));
  minimizedWindows.push(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().map(window => ({ role: window.webContents.getURL().includes('overlay=1') ? 'overlay' : 'main', visible: window.isVisible(), top: window.isAlwaysOnTop(), bounds: window.getBounds() }))));
  await overlay.screenshot({ path: path.join(captures, startupWindows.length === 1 ? 'floating-bar-light.png' : 'floating-bar-restored.png') });
  await overlay.getByRole('button', { name: 'Open Crowkeet', exact: true }).click();
  return page;
}

async function check(name, task) { await task(); checks.push(name); console.log(`PASS ${name}`); }
async function noHorizontalOverflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.body.scrollWidth <= innerWidth);
}
async function loadedLogo(page, color) {
  await page.waitForFunction(color => {
    const logo = document.querySelector('.brand-logo');
    return logo instanceof HTMLImageElement && logo.complete && logo.naturalWidth > 0 && logo.getAttribute('src').endsWith(`crowkeet-${color}.png`);
  }, color);
}

(async () => {
  let page = await launch();
  await check('floating workspace minimizes to a persistent logo bar and neither window has a taskbar entry', async () => {
    const windows = startupWindows[0];
    assert.equal(windows.find(window => window.role === 'main').visible, true);
    assert.equal(windows.find(window => window.role === 'main').top, true);
    assert.equal(minimizedWindows[0].find(window => window.role === 'main').visible, false);
    const dock = minimizedWindows[0].find(window => window.role === 'overlay');
    assert.equal(dock.visible, true); assert.equal(dock.top, true);
    assert.equal(dock.bounds.width, 192); assert.equal(dock.bounds.height, 56);
    const handles = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().map(window => {
      const handle = window.getNativeWindowHandle();
      return { role: window.webContents.getURL().includes('overlay=1') ? 'overlay' : 'main', handle: handle.readBigUInt64LE().toString() };
    }));
    const native = 'using System; using System.Runtime.InteropServices; public static class TaskbarStyle { [DllImport("user32.dll", EntryPoint="GetWindowLongPtrW")] public static extern IntPtr GetStyle(IntPtr hWnd, int index); }';
    const queries = handles.map(window => `$style = [TaskbarStyle]::GetStyle([IntPtr]([long]${window.handle}), -20).ToInt64(); [pscustomobject]@{ role = '${window.role}'; toolWindow = (($style -band 0x80) -ne 0); appWindow = (($style -band 0x40000) -ne 0) }`).join('\n');
    const script = `$ErrorActionPreference = 'Stop'\nAdd-Type -TypeDefinition '${native}'\n$results = @(\n${queries}\n)\nConvertTo-Json -InputObject $results -Compress`;
    const styles = JSON.parse(execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { encoding: 'utf8', timeout: 20000, windowsHide: true }));
    for (const style of styles) { assert.equal(style.toolWindow, true); assert.equal(style.appWindow, false); }
    await app.evaluate(({ BrowserWindow }) => new Promise(resolve => {
      const main = BrowserWindow.getAllWindows().find(window => !window.webContents.getURL().includes('overlay=1'));
      const dock = BrowserWindow.getAllWindows().find(window => window.webContents.getURL().includes('overlay=1'));
      dock.once('show', () => resolve());
      main.minimize();
    }));
    const floatingPage = app.windows().find(window => window.url().includes('overlay=1'));
    await floatingPage.getByRole('toolbar', { name: 'Crowkeet floating bar', exact: true }).waitFor();
    await floatingPage.getByRole('button', { name: 'Open Crowkeet', exact: true }).click();
  });
  await check('main process rejects a foreign Electron window at the IPC boundary', async () => {
    const response = await app.evaluate(async ({ BrowserWindow }) => {
      const foreign = new BrowserWindow({ show: false, webPreferences: { nodeIntegration: true, contextIsolation: false } });
      try {
        await foreign.loadURL('about:blank');
        return await foreign.webContents.executeJavaScript("require('electron').ipcRenderer.invoke('parakeet:invoke', {method: 'bootstrap'})");
      } finally { foreign.destroy(); }
    });
    assert.equal(response.ok, false); assert.match(response.error, /Untrusted/);
  });
  await check('API-key onboarding replaces account login', async () => {
    await page.getByRole('heading', { name: 'Your key. Your assistant.' }).waitFor();
    assert.equal(await page.title(), 'Crowkeet');
    await page.locator('.brand').getByText('Crowkeet', { exact: true }).waitFor();
    await loadedLogo(page, 'black');
    assert.equal(await page.getByText(/sign in|sign up|continue with google/i).count(), 0);
    await page.screenshot({ path: path.join(captures, 'connect.png') });
    await page.getByRole('textbox', { name: 'Gemini API key' }).fill('bad');
    await page.getByRole('button', { name: 'Connect to Gemini', exact: true }).click();
    await page.getByRole('alert').filter({ hasText: 'Enter a valid Gemini API key.' }).waitFor();
    await page.getByRole('textbox', { name: 'Gemini API key' }).fill('');
    await page.screenshot({ path: path.join(captures, 'connect-error.png') });
  });

  let id;
  await check('secure preload can create and recover a local session without a service', async () => {
    const session = await page.evaluate(async () => window.parakeet.invoke('createSession', { title: 'Desktop smoke test (synthetic)', mode: 'Coding', context: 'This is synthetic validation data, not a real meeting.', documents: [] }));
    id = session.id;
    await page.getByRole('button', { name: 'Open saved sessions' }).click();
    await page.getByRole('button', { name: /Desktop smoke test/ }).first().click();
    await page.getByRole('heading', { name: 'Desktop smoke test (synthetic)', exact: true }).waitFor();
    await page.getByRole('button', { name: 'Notes', exact: true }).click();
    assert.equal(await page.getByRole('button', { name: 'Notes', exact: true }).getAttribute('aria-pressed'), 'true');
    assert.equal(await page.getByRole('button', { name: 'Answers', exact: true }).getAttribute('aria-pressed'), 'false');
    await page.getByRole('textbox', { name: 'Session notes' }).fill('Notes saved through the real Electron IPC boundary.');
    await page.getByRole('button', { name: 'Answers', exact: true }).click();
    assert.equal(await page.getByRole('button', { name: 'Answers', exact: true }).getAttribute('aria-pressed'), 'true');
    await page.waitForFunction(async () => (await window.parakeet.invoke('bootstrap')).sessions[0].notes.includes('real Electron IPC'));
    const rejected = await page.evaluate(async () => { try { await window.parakeet.invoke('unlisted-channel'); return false; } catch { return true; } });
    assert.equal(rejected, true);
  });

  const encryptedKey = await app.evaluate(({ safeStorage }) => safeStorage.encryptString('synthetic-key-never-sent-to-google').toString('base64'));
  await app.close(); app = null;
  const file = path.join(profile, 'workspace.json');
  const workspace = JSON.parse(fs.readFileSync(file, 'utf8'));
  workspace.encryptedKey = encryptedKey;
  workspace.settings.privateMode = false;
  workspace.models = [{ id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash', methods: ['generateContent'] }, { id: 'gemini-3.5-transcribe-live', name: 'Gemini Transcribe Live', methods: ['bidiGenerateContent'] }];
  workspace.sessions[0].transcript = [{ id: randomUUID(), source: 'system', text: 'Synthetic question: How does a JavaScript closure work?', createdAt: new Date().toISOString() }, { id: randomUUID(), source: 'microphone', text: 'I would explain lexical scope with an example.', createdAt: new Date().toISOString() }];
  workspace.sessions[0].messages = [{ id: randomUUID(), role: 'user', text: 'Explain closures using an example. (Synthetic test)', createdAt: new Date().toISOString(), status: 'done' }, { id: randomUUID(), role: 'assistant', text: 'A **closure** is a function that keeps access to its surrounding lexical scope.\n\n```javascript\nfunction counter() {\n  let count = 0;\n  return () => ++count;\n}\nconst next = counter();\nnext(); // 1\nnext(); // 2\n```\n\nThe returned function retains `count` between calls. This answer is synthetic test data.', createdAt: new Date().toISOString(), status: 'done' }];
  fs.writeFileSync(file, JSON.stringify(workspace));

  page = await launch();
  await check('remembered-key startup and minimized logo bar preserve history without starting audio', async () => {
    assert.equal(startupWindows[1].find(window => window.role === 'main').visible, true);
    assert.equal(minimizedWindows[1].find(window => window.role === 'overlay').visible, true);
    const state = await page.evaluate(() => window.parakeet.invoke('bootstrap'));
    assert.equal(state.connected, true); assert.equal(state.activeId, null);
    assert.ok(Object.values(state.sources).every(status => status === 'off'));
    assert.equal(state.sessions.length, 1);
    const overlay = app.windows().find(window => window.url().includes('overlay=1'));
    await page.evaluate(() => window.parakeet.invoke('showOverlay'));
    await overlay.getByRole('button', { name: 'Start session', exact: true }).waitFor();
    await overlay.getByRole('button', { name: 'Open workspace', exact: true }).click();
  });
  await check('packaged audio worklet frames a synthetic oscillator without microphone access', async () => {
    const result = await page.evaluate(async () => {
      const context = new AudioContext({ sampleRate: 16000 });
      try {
        await context.audioWorklet.addModule(new URL('pcm-worklet.js', document.baseURI));
        const worklet = new AudioWorkletNode(context, 'parakeet-pcm');
        const oscillator = context.createOscillator(); const gain = context.createGain();
        oscillator.frequency.value = 440; gain.gain.value = 0;
        oscillator.connect(worklet); worklet.connect(gain); gain.connect(context.destination);
        const frame = new Promise((resolve, reject) => {
          const timeout = setTimeout(() => reject(new Error('AudioWorklet did not deliver a frame.')), 5000);
          worklet.port.onmessage = event => { clearTimeout(timeout); resolve({ length: event.data.buffer.byteLength, rms: event.data.rms, sampleRate: context.sampleRate }); };
        });
        oscillator.start(); await context.resume(); const result = await frame; oscillator.stop(); return result;
      } finally { await context.close(); }
    });
    assert.equal(result.length, 3200); assert.equal(result.sampleRate, 16000); assert.ok(result.rms > 0.1);
  });
  await check('encrypted synthetic credential restores without exposing key to the renderer', async () => {
    await page.getByRole('heading', { name: 'Prepare your session' }).waitFor();
    const bootstrap = await page.evaluate(() => window.parakeet.invoke('bootstrap'));
    assert.equal(bootstrap.connected, true);
    assert.ok(!JSON.stringify(bootstrap).includes('synthetic-key-never-sent-to-google'));
    await page.screenshot({ path: path.join(captures, 'desktop.png') });
  });

  await check('history search and session reopening show persisted transcript and markdown code', async () => {
    await page.getByRole('button', { name: 'Sessions', exact: true }).click();
    await page.getByRole('searchbox', { name: 'Search sessions' }).fill('no-match');
    await page.getByRole('heading', { name: 'No matching sessions' }).waitFor();
    await page.getByRole('searchbox', { name: 'Search sessions' }).fill('');
    await page.getByRole('button', { name: /Desktop smoke test/ }).first().click();
    await page.locator('.markdown pre').waitFor();
    assert.equal(await page.getByText('Other speaker', { exact: true }).count(), 1);
    await page.getByRole('button', { name: 'Copy answer', exact: true }).click();
    assert.match(await app.evaluate(({ clipboard }) => clipboard.readText()), /function counter/);
    assert.ok(await noHorizontalOverflow(page));
    await page.locator('.answer-pane .pane-body').evaluate(element => { element.scrollTop = 0; });
    await page.screenshot({ path: path.join(captures, 'live.png') });
  });

  await check('floating overlay is an actual always-on-top Electron window', async () => {
    await page.getByRole('button', { name: 'Floating overlay', exact: true }).click();
    const overlay = await (async () => {
      const existing = app.windows().find(window => window.url().includes('overlay=1'));
      if (existing) return existing;
      return await app.waitForEvent('window', { predicate: window => window !== page, timeout: 15000 });
    })();
    assert.ok(overlay);
    await overlay.locator('.markdown pre').waitFor();
    await overlay.locator('.brand').getByText('Crowkeet', { exact: true }).waitFor();
    await loadedLogo(overlay, 'white');
    const state = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().map(window => ({ top: window.isAlwaysOnTop(), url: window.webContents.getURL() })));
    assert.equal(state.find(window => window.url.includes('overlay=1')).top, true);
    await overlay.screenshot({ path: path.join(captures, 'overlay.png') });
    const actual = (await page.evaluate(() => window.parakeet.invoke('bootstrap'))).sessions.find(session => session.id === id);
    const longQuestion = { ...actual, messages: actual.messages.map(message => message.role === 'user' ? { ...message, text: `Synthetic long question: ${'ExplainDetailedContext'.repeat(900)}` } : message) };
    await app.evaluate(({ BrowserWindow }, session) => { for (const window of BrowserWindow.getAllWindows()) window.webContents.send('parakeet:event', { type: 'session', session }); }, longQuestion);
    await overlay.waitForFunction(() => document.querySelector('.overlay-question')?.textContent.length > 10000);
    await overlay.screenshot({ path: path.join(captures, 'overlay-long.png') });
    await app.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows().find(window => window.webContents.getURL().includes('overlay=1')).setSize(420, 260); });
    await overlay.waitForFunction(() => innerWidth === 420 && innerHeight === 260);
    const containment = await overlay.evaluate(() => ({
      answerHeight: document.querySelector('.overlay-answer').getBoundingClientRect().height,
      footerBottom: document.querySelector('.overlay-actions').getBoundingClientRect().bottom,
      height: innerHeight,
      overflows: document.documentElement.scrollWidth > innerWidth,
    }));
    assert.ok(containment.answerHeight >= 48); assert.ok(containment.footerBottom <= containment.height); assert.equal(containment.overflows, false);
    await overlay.screenshot({ path: path.join(captures, 'overlay-small.png') });
    await app.evaluate(({ BrowserWindow }, session) => {
      for (const window of BrowserWindow.getAllWindows()) window.webContents.send('parakeet:event', { type: 'session', session });
      BrowserWindow.getAllWindows().find(window => window.webContents.getURL().includes('overlay=1')).setSize(620, 480);
    }, actual);
    await overlay.getByRole('button', { name: 'Hide overlay' }).click();
    await page.evaluate(() => window.parakeet.invoke('restoreMain'));
  });

  await check('Windows capture protection applies exclusion to both app windows', async () => {
    const handles = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().map(window => {
      const handle = window.getNativeWindowHandle();
      return { role: window.webContents.getURL().includes('overlay=1') ? 'overlay' : 'main', handle: handle.length === 8 ? handle.readBigUInt64LE().toString() : String(handle.readUInt32LE()) };
    }));
    const affinity = () => {
      const native = 'using System; using System.Runtime.InteropServices; public static class CaptureAffinity { [DllImport("user32.dll", SetLastError = true)] public static extern bool GetWindowDisplayAffinity(IntPtr hWnd, out uint affinity); }';
      const queries = handles.map(window => `$flag = [uint32]0; if (-not [CaptureAffinity]::GetWindowDisplayAffinity([IntPtr]([long]${window.handle}), [ref]$flag)) { throw 'Windows did not return window capture affinity.' }; [pscustomobject]@{ role = '${window.role}'; affinity = $flag }`).join('\n');
      const script = `$ErrorActionPreference = 'Stop'\nAdd-Type -TypeDefinition '${native}'\n$results = @(\n${queries}\n)\nConvertTo-Json -InputObject $results -Compress`;
      return JSON.parse(execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { encoding: 'utf8', timeout: 20000, windowsHide: true }));
    };
    await page.evaluate(() => window.parakeet.invoke('settings', { privateMode: true }));
    const hiddenWindows = affinity();
    assert.equal(hiddenWindows.find(window => window.role === 'main').affinity, 0x11);
    // Windows defers the updated affinity of a hidden overlay until it is shown.
    await page.evaluate(() => window.parakeet.invoke('toggleOverlay'));
    // Keep both fixture windows visible while inspecting their native affinity.
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find(window => !window.webContents.getURL().includes('overlay=1')).showInactive());
    const protectedWindows = affinity();
    assert.equal(protectedWindows.length, 2);
    for (const window of protectedWindows) assert.equal(window.affinity, 0x11, `${window.role} must use WDA_EXCLUDEFROMCAPTURE`);
    await page.evaluate(() => window.parakeet.invoke('settings', { privateMode: false }));
    const unprotectedWindows = affinity();
    for (const window of unprotectedWindows) assert.equal(window.affinity, 0);
    await page.evaluate(() => window.parakeet.invoke('settings', { privateMode: true, overlayOpacity: 80 }));
    const translucentWindows = affinity();
    for (const window of translucentWindows) assert.equal(window.affinity, 0x11);
    await page.evaluate(() => window.parakeet.invoke('settings', { privateMode: false, overlayOpacity: 96 }));
    await page.evaluate(() => window.parakeet.invoke('toggleOverlay'));
    captureProtection = { hiddenWindows, protectedWindows, unprotectedWindows, translucentWindows, limitation: 'Native Windows affinity verified for visible windows, including an 80% opacity overlay. Windows defers updated hidden-overlay affinity until display. This does not validate every screen-sharing or recording application.' };
  });

  await check('settings, theme and narrow layout remain usable', async () => {
    await page.getByRole('button', { name: 'Back to sessions' }).click();
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await page.getByRole('heading', { name: 'AI models', exact: true }).waitFor();
    await page.getByRole('combobox', { name: 'App theme', exact: true }).click();
    await page.getByRole('option', { name: 'Dark', exact: true }).click();
    await page.waitForFunction(async () => (await window.parakeet.invoke('bootstrap')).settings.theme === 'dark');
    await loadedLogo(page, 'white');
    await page.locator('.workspace-scroll').evaluate(element => { element.scrollTop = 0; });
    await page.screenshot({ path: path.join(captures, 'settings.png') });
    await page.getByRole('button', { name: 'Minimize', exact: true }).click();
    const dock = app.windows().find(window => window.url().includes('overlay=1'));
    await dock.getByRole('toolbar', { name: 'Crowkeet floating bar', exact: true }).waitFor();
    await loadedLogo(dock, 'white');
    await dock.screenshot({ path: path.join(captures, 'floating-bar-dark.png') });
    await dock.getByRole('button', { name: 'Open settings', exact: true }).click();
    await page.getByRole('heading', { name: 'AI models', exact: true }).waitFor();
    await page.evaluate(() => window.parakeet.invoke('settings', { theme: 'system' }));
    await page.emulateMedia({ colorScheme: 'light' });
    await loadedLogo(page, 'black');
    await page.emulateMedia({ colorScheme: 'dark' });
    await loadedLogo(page, 'white');
    await page.evaluate(() => window.parakeet.invoke('settings', { theme: 'dark' }));
    await page.emulateMedia({ colorScheme: null });
    await page.getByRole('button', { name: 'New session', exact: true }).click();
    await page.setViewportSize({ width: 760, height: 640 });
    assert.ok(await noHorizontalOverflow(page));
    assert.equal(await page.locator('.workspace-scroll').evaluate(element => element.scrollTop), 0);
    await page.screenshot({ path: path.join(captures, 'narrow.png') });
  });

  await check('session delete requires confirmation and actually persists', async () => {
    await page.getByRole('button', { name: 'Sessions', exact: true }).click();
    await page.getByRole('button', { name: 'Delete Desktop smoke test (synthetic)', exact: true }).click();
    await page.getByRole('dialog', { name: 'Delete this session?' }).waitFor();
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    assert.equal((await page.evaluate(() => window.parakeet.invoke('bootstrap'))).sessions.length, 1);
    await page.getByRole('button', { name: 'Delete Desktop smoke test (synthetic)', exact: true }).click();
    await page.getByRole('button', { name: 'Delete session', exact: true }).click();
    await page.getByRole('heading', { name: 'Your first conversation starts here' }).waitFor();
    assert.equal((await page.evaluate(() => window.parakeet.invoke('bootstrap'))).sessions.length, 0);
  });

  await check('floating panel starts a session with a user gesture and queues microphone/system questions', async () => {
    await page.evaluate(() => window.parakeet.invoke('settings', { smartAutoAnswer: false }));
    // Only this isolated test process substitutes provider responses and synthetic audio.
    await app.evaluate(({ app }) => {
      const load = process.getBuiltinModule('module').createRequire(`${app.getAppPath()}/package.json`);
      const { LiveTranscriber } = load('./electron/gemini.cjs');
      globalThis.__workflowSources = {};
      globalThis.__workflowRequests = 0;
      LiveTranscriber.prototype.start = async function () {
        globalThis.__workflowSources[this.source] = this;
        this.onStatus({ source: this.source, status: 'listening' });
      };
      LiveTranscriber.prototype.send = function () {
        this.testFrames = (this.testFrames || 0) + 1;
        if (this.source === 'microphone' && this.testFrames === 4) this.onTranscript('Synthetic microphone question: explain a closure.', true);
      };
      LiveTranscriber.prototype.stop = async function () { this.active = false; };
      globalThis.fetch = async url => {
        if (!String(url).startsWith('https://generativelanguage.googleapis.com/')) throw new Error('Unexpected test request.');
        const number = ++globalThis.__workflowRequests;
        const event = text => `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] })}\n\n`;
        return new Response(new ReadableStream({ start(controller) {
          const encoder = new TextEncoder();
          controller.enqueue(encoder.encode(event(`Synthetic answer ${number}`)));
          setTimeout(() => { controller.enqueue(encoder.encode(event(' complete.'))); controller.close(); }, 2600);
        } }));
      };
    });
    await page.evaluate(() => {
      window.__workflowContexts = [];
      window.__workflowStreams = [];
      const syntheticStream = async () => {
        const context = new AudioContext({ sampleRate: 16000 });
        const destination = context.createMediaStreamDestination();
        const oscillator = context.createOscillator();
        oscillator.connect(destination); oscillator.start(); await context.resume();
        window.__workflowContexts.push(context); window.__workflowStreams.push(destination.stream);
        return destination.stream;
      };
      navigator.mediaDevices.getUserMedia = syntheticStream;
      navigator.mediaDevices.getDisplayMedia = async () => { window.__workflowGesture = navigator.userActivation.isActive; return syntheticStream(); };
    });
    await page.evaluate(() => window.parakeet.invoke('showOverlay'));
    const overlay = app.windows().find(window => window.url().includes('overlay=1'));
    await overlay.getByRole('button', { name: 'Start session', exact: true }).click();
    await page.getByRole('button', { name: 'Pause', exact: true }).waitFor();
    assert.equal(await page.evaluate(() => window.__workflowGesture), true);
    assert.equal(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find(window => !window.webContents.getURL().includes('overlay=1')).isVisible()), false);
    await overlay.getByLabel('Auto answer', { exact: true }).waitFor();
    assert.equal(await overlay.getByLabel('Auto answer', { exact: true }).isChecked(), true);
    await page.getByRole('button', { name: 'Stop answer', exact: true }).waitFor({ timeout: 15000 });
    await app.evaluate(() => globalThis.__workflowSources.system.onTranscript('Synthetic system question: explain lexical scope.', true));
    await page.getByText('Synthetic answer 2 complete.', { exact: true }).waitFor({ timeout: 20000 });
    await page.getByRole('button', { name: 'Stop answer', exact: true }).waitFor({ state: 'hidden' });
    const state = await page.evaluate(() => window.parakeet.invoke('bootstrap'));
    assert.equal(state.sessions[0].transcript.length, 2);
    assert.equal(state.sessions[0].messages.filter(message => message.role === 'assistant').length, 2);
    await overlay.getByText('Synthetic answer 2 complete.', { exact: true }).waitFor();
    await overlay.getByRole('button', { name: 'Minimize to floating bar', exact: true }).click();
    await overlay.getByRole('toolbar', { name: 'Crowkeet floating bar', exact: true }).waitFor();
    assert.equal((await page.evaluate(() => window.parakeet.invoke('bootstrap'))).sources.microphone, 'listening');
    await overlay.getByRole('button', { name: 'Show answers', exact: true }).click();
    await overlay.getByText('Synthetic answer 2 complete.', { exact: true }).waitFor();
    await overlay.getByRole('button', { name: 'Pause listening', exact: true }).click();
    await page.getByRole('button', { name: 'Start listening', exact: true }).waitFor();
    assert.equal(await page.evaluate(() => window.__workflowStreams.every(stream => stream.getTracks().every(track => track.readyState === 'ended'))), true);
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find(window => !window.webContents.getURL().includes('overlay=1')).hide());
    await overlay.getByRole('button', { name: 'Resume listening', exact: true }).click();
    await overlay.getByRole('button', { name: 'Pause listening', exact: true }).waitFor();
    await overlay.getByRole('button', { name: 'Pause listening', exact: true }).click();
    await page.getByRole('button', { name: 'Start listening', exact: true }).waitFor();
    await overlay.getByRole('button', { name: 'End session', exact: true }).click();
    await page.getByRole('heading', { name: 'Your sessions' }).waitFor({ timeout: 4000 });
    assert.equal(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find(w => !w.webContents.getURL().includes('overlay=1')).isVisible()), true);
    assert.equal((await page.evaluate(() => window.parakeet.invoke('bootstrap'))).overlayVisible, false);
    const menu = page.getByRole('navigation', { name: 'Main navigation' });
    await menu.getByRole('button', { name: 'Settings', exact: true }).click();
    await menu.getByRole('button', { name: 'New session', exact: true }).click();
    await page.getByRole('textbox', { name: 'Session name', exact: true }).waitFor();
    await page.evaluate(async () => { await window.parakeet.invoke('showOverlay'); await window.parakeet.invoke('showOverlay'); });
    assert.equal((await page.evaluate(() => window.parakeet.invoke('bootstrap'))).overlayVisible, true);
    await overlay.getByRole('button', { name: 'Hide overlay', exact: true }).click();
    assert.equal((await page.evaluate(() => window.parakeet.invoke('bootstrap'))).overlayVisible, false);
    await page.evaluate(() => Promise.all(window.__workflowContexts.map(context => context.close())));
  });

  assert.deepEqual(errors, []);
  await app.close(); app = null;
  const report = { passed: checks.length, checks, rendererErrors: errors, startupWindows, minimizedWindows, captureProtection, providerCalls: 0, limitations: ['All displayed conversation data is synthetic.', 'Real Gemini calls and microphone/system capture are covered separately or require device validation.', 'Native Windows capture exclusion does not guarantee protection in every sharing application.'], profile };
  fs.writeFileSync(path.join(results, 'smoke.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
})().catch(async error => {
  console.error(error);
  fs.writeFileSync(path.join(results, 'smoke-failure.json'), JSON.stringify({ checks, errors, error: error.message, profile }, null, 2));
  if (app) { try {
    const debug = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().map(window => ({ role: window.webContents.getURL().includes('overlay=1') ? 'overlay' : 'main', visible: window.isVisible(), bounds: window.getBounds() })));
    fs.writeFileSync(path.join(results, 'smoke-window-failure.json'), JSON.stringify(debug, null, 2));
    for (const page of app.windows()) await page.screenshot({ path: path.join(captures, page.url().includes('overlay=1') ? 'overlay-failure.png' : 'failure.png') }).catch(() => {});
    await app.close();
  } catch {} }
  process.exitCode = 1;
});
