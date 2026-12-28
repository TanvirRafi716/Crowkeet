const { _electron: electron } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { LocalStore } = require('../electron/store.cjs');

const root = path.resolve(__dirname, '..');
const packaged = process.argv.includes('--packaged');
const profile = path.join(root, 'test-results', `screenshot-profile-${randomUUID()}`);
const captures = path.join(root, '.impeccable', 'review');
fs.mkdirSync(captures, { recursive: true });
const env = { ...process.env, PARAKEET_DATA_DIR: profile };
delete env.ELECTRON_RUN_AS_NODE; delete env.ELECTRON_RENDERER_URL;
let application, page, overlay;
const checks = [], errors = [];
const check = async (name, task) => { await task(); checks.push(name); console.log(`PASS ${name}`); };
const launch = async () => {
  application = await electron.launch({ executablePath: packaged ? path.join(root, 'release', 'win-unpacked', 'Crowkeet.exe') : require('electron'), args: packaged ? [] : [root], env, timeout: 30000 });
  page = await application.firstWindow();
  page.on('pageerror', error => errors.push(error.message));
  await page.waitForSelector('.titlebar');
};
const state = () => page.evaluate(() => window.parakeet.invoke('bootstrap'));
const settled = () => page.waitForFunction(async () => !(await window.parakeet.invoke('bootstrap')).sessions.some(session => session.messages.some(message => message.status === 'streaming')));
const restore = () => page.evaluate(() => window.parakeet.invoke('restoreMain'));
const take = async surface => {
  const before = (await state()).sessions.reduce((count, session) => count + session.messages.length, 0);
  await surface.getByRole('button', { name: 'Take SS', exact: true }).click();
  await page.waitForFunction(async count => {
    const result = await window.parakeet.invoke('bootstrap');
    return result.overlayVisible && result.sessions.reduce((sum, session) => sum + session.messages.length, 0) > count && !result.sessions.some(session => session.messages.some(message => message.status === 'streaming'));
  }, before);
  await surface.getByRole('button', { name: 'Take SS', exact: true }).waitFor({ state: 'visible' });
  await surface.waitForFunction(() => !document.querySelector('button[aria-label="Take SS"]')?.matches('[aria-busy="true"]') && ![...document.querySelectorAll('button')].some(button => button.textContent.includes('Take SS') && button.getAttribute('aria-busy') === 'true'));
};

(async () => {
  await launch();
  await check('a disconnected app rejects screenshot answers before capture or session creation', async () => {
    const result = await page.evaluate(async () => { try { await window.parakeet.invoke('answerScreen'); return ''; } catch (error) { return error.message; } });
    assert.match(result, /Connect your Gemini API key/);
    assert.equal((await state()).sessions.length, 0);
  });
  const encrypted = await application.evaluate(({ safeStorage }) => safeStorage.encryptString('synthetic-screenshot-key-never-sent-to-google').toString('base64'));
  await application.close(); application = null;
  const store = new LocalStore(profile);
  store.data.encryptedKey = encrypted;
  Object.assign(store.data.settings, { microphone: false, systemAudio: false, privateMode: false, structuredAnswers: false, displayId: 'synthetic-selected' });
  store.data.models = [{ id: 'gemini-screenshot-fixture', name: 'Synthetic screenshot model', methods: ['generateContent'] }];
  store.save();
  await launch();
  await page.getByRole('heading', { name: 'Prepare your session', exact: true }).waitFor();
  await application.evaluate(({ BrowserWindow, desktopCapturer, nativeImage, screen }) => {
    globalThis.__screenChecks = { captures: [], requests: [], failCapture: false, failProvider: false, delay: 100 };
    desktopCapturer.getSources = async () => {
      const fixture = globalThis.__screenChecks;
      fixture.captures.push(BrowserWindow.getAllWindows().map(window => ({ visible: window.isVisible(), role: window.webContents.getURL().includes('overlay=1') ? 'overlay' : 'main' })));
      await new Promise(resolve => setTimeout(resolve, fixture.delay));
      if (fixture.failCapture) throw new Error('Synthetic screen capture unavailable. Try Take SS again.');
      const image = value => nativeImage.createFromBitmap(Buffer.alloc(160 * 90 * 4, value), { width: 160, height: 90 });
      return [{ id: 'screen:wrong', display_id: 'synthetic-other', thumbnail: image(20) }, { id: 'screen:selected', display_id: String(screen.getPrimaryDisplay().id), thumbnail: image(220) }];
    };
    globalThis.fetch = async (url, options) => {
      if (!String(url).startsWith('https://generativelanguage.googleapis.com/')) throw new Error('Unexpected synthetic destination.');
      const fixture = globalThis.__screenChecks;
      fixture.requests.push(JSON.parse(options.body));
      if (fixture.failProvider) return new Response(JSON.stringify({ error: { message: 'Synthetic invalid key; reconnect Gemini.' } }), { status: 403 });
      const text = 'Synthetic screenshot answer: 42.';
      const event = value => `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: value }] } }] })}\n\n`;
      return new Response(new ReadableStream({ start(controller) {
        const encoder = new TextEncoder(); controller.enqueue(encoder.encode(event(text.slice(0, 10))));
        setTimeout(() => { controller.enqueue(encoder.encode(event(text.slice(10)))); controller.close(); }, fixture.delay);
      } }));
    };
  });
  await check('Take SS from preparation captures and answers with no session setup or audio capture', async () => {
    await page.screenshot({ path: path.join(captures, 'take-ss-prepare.png') });
    await page.getByRole('button', { name: 'Take SS', exact: true }).click();
    overlay = application.windows().find(window => window.url().includes('overlay=1')) || await application.waitForEvent('window', { predicate: window => window !== page });
    overlay.on('pageerror', error => errors.push(error.message));
    await overlay.getByText('Synthetic screenshot answer: 42.', { exact: true }).waitFor();
    await settled();
    const result = await state();
    assert.equal(result.sessions.length, 1); assert.equal(result.sessions[0].title, 'Screen questions');
    assert.deepEqual(result.sources, { microphone: 'off', system: 'off' });
    assert.equal(result.sessions[0].transcript.length, 0);
    assert.equal(result.sessions[0].messages[0].attachmentCount, 1);
    const fixture = await application.evaluate(() => globalThis.__screenChecks);
    assert.equal(fixture.captures.length, 1); assert.ok(fixture.captures[0].every(window => !window.visible));
    assert.equal(fixture.requests.length, 1);
    assert.equal(fixture.requests[0].contents.at(-1).parts[1].inlineData.mimeType, 'image/jpeg');
    assert.ok(fixture.requests[0].contents.at(-1).parts[1].inlineData.data.length > 100);
    assert.ok(await application.evaluate(({ nativeImage }) => nativeImage.createFromBuffer(Buffer.from(globalThis.__screenChecks.requests[0].contents.at(-1).parts[1].inlineData.data, 'base64')).toBitmap()[0] > 180), 'Capture must use the selected display instead of the first source.');
    await overlay.screenshot({ path: path.join(captures, 'take-ss-answer.png') });
  });
  const initialId = (await state()).activeId;
  await check('overlay and floating-bar Take SS reuse the session and keep controls inside the minimum window', async () => {
    await application.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find(window => window.webContents.getURL().includes('overlay=1')).setSize(420, 260));
    await take(overlay);
    const contained = await overlay.evaluate(() => ({ width: innerWidth, height: innerHeight, overflow: document.documentElement.scrollWidth > innerWidth, buttons: [...document.querySelectorAll('.overlay-actions button')].map(button => { const r = button.getBoundingClientRect(); return { name: button.textContent || button.getAttribute('aria-label'), x: r.x, right: r.right, bottom: r.bottom }; }) }));
    assert.equal(contained.overflow, false); assert.ok(contained.buttons.every(button => button.x >= 0 && button.right <= contained.width && button.bottom <= contained.height));
    await overlay.screenshot({ path: path.join(captures, 'take-ss-overlay-small.png') });
    await overlay.getByRole('button', { name: 'Minimize to floating bar', exact: true }).click();
    await overlay.getByRole('toolbar', { name: 'Crowkeet floating bar', exact: true }).waitFor();
    const fit = await overlay.getByRole('button', { name: 'Take SS', exact: true }).boundingBox();
    assert.ok(fit.x >= 0 && fit.x + fit.width <= 192);
    await overlay.screenshot({ path: path.join(captures, 'take-ss-floating-bar.png') });
    await take(overlay);
    await overlay.getByRole('button', { name: 'Open workspace', exact: true }).waitFor(); await settled();
    const result = await state(); assert.equal(result.activeId, initialId); assert.equal(result.sessions.length, 1);
    assert.equal(result.sessions[0].messages.filter(message => message.role === 'assistant').length, 3);
  });
  await check('workspace Take SS preserves a typed draft and manually attached screenshots', async () => {
    await restore();
    await page.getByRole('textbox', { name: 'Ask assistant', exact: true }).fill('Keep this question draft.');
    await page.getByRole('button', { name: 'Attach screenshot', exact: true }).click();
    await page.locator('.attachments img').waitFor();
    await take(page);
    await restore();
    assert.equal(await page.getByRole('textbox', { name: 'Ask assistant', exact: true }).inputValue(), 'Keep this question draft.');
    assert.equal(await page.locator('.attachments img').count(), 1);
    await page.screenshot({ path: path.join(captures, 'take-ss-workspace.png') });
  });
  await check('capture failure restores the workspace and creates no answer or provider request', async () => {
    const before = await state();
    const count = await application.evaluate(() => { globalThis.__screenChecks.failCapture = true; return globalThis.__screenChecks.requests.length; });
    await page.getByRole('button', { name: 'Take SS', exact: true }).click();
    await page.getByRole('alert').filter({ hasText: 'Synthetic screen capture unavailable.' }).waitFor();
    assert.equal(await application.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find(window => !window.webContents.getURL().includes('overlay=1')).isVisible()), true);
    assert.equal((await state()).sessions[0].messages.length, before.sessions[0].messages.length);
    assert.equal(await application.evaluate(() => globalThis.__screenChecks.requests.length), count);
    await page.screenshot({ path: path.join(captures, 'take-ss-capture-error.png') });
    await application.evaluate(() => { globalThis.__screenChecks.failCapture = false; });
  });
  await check('duplicate requests capture once and provider errors remain visible with retry available', async () => {
    const before = await application.evaluate(() => { globalThis.__screenChecks.delay = 800; return globalThis.__screenChecks.captures.length; });
    const results = await page.evaluate(() => Promise.allSettled([window.parakeet.invoke('answerScreen'), window.parakeet.invoke('answerScreen')]));
    assert.equal(results.filter(result => result.status === 'fulfilled').length, 1);
    await settled();
    assert.equal(await application.evaluate(() => globalThis.__screenChecks.captures.length), before + 1);
    await application.evaluate(() => { globalThis.__screenChecks.delay = 100; globalThis.__screenChecks.failProvider = true; });
    await take(overlay);
    await overlay.getByRole('alert').filter({ hasText: 'Synthetic invalid key' }).waitFor();
    await settled();
    assert.equal(await overlay.getByRole('button', { name: 'Take SS', exact: true }).isEnabled(), true);
    await overlay.screenshot({ path: path.join(captures, 'take-ss-provider-error.png') });
    await application.evaluate(() => { globalThis.__screenChecks.failProvider = false; });
  });
  await check('an ended session remains unchanged while Take SS opens a new screen-question session', async () => {
    const previous = (await state()).sessions[0];
    await page.evaluate(id => window.parakeet.invoke('endSession', { id }), previous.id);
    await page.getByRole('heading', { name: 'Your sessions' }).waitFor();
    await page.evaluate(() => window.parakeet.invoke('showOverlay'));
    await take(overlay);
    const result = await state(); assert.equal(result.sessions.length, 2); assert.notEqual(result.activeId, previous.id);
    assert.equal(result.sessions.find(session => session.id === previous.id).messages.length, previous.messages.length);
    assert.deepEqual(result.sources, { microphone: 'off', system: 'off' });
    const image = result.sessions[0].messages[0].screenshots[0];
    const saved = await page.evaluate(({ sessionId, id }) => window.parakeet.invoke('getScreenshot', { sessionId, id }), { sessionId: result.activeId, id: image.id });
    assert.match(saved.preview, /^data:image\/jpeg;base64,/);
  });
  assert.deepEqual(errors, []);
  await application.close(); application = null;
  const persisted = new LocalStore(profile);
  assert.equal(persisted.data.sessions.length, 2);
  for (const target of persisted.data.sessions) for (const message of target.messages) for (const image of message.screenshots || []) assert.ok(persisted.screenshot(target.id, image.id).preview);
  const report = { target: packaged ? 'packaged' : 'source', passed: checks.length, checks, rendererErrors: errors, providerCalls: 0, desktopCaptured: false, microphoneCaptured: false, limitation: 'Synthetic screen thumbnails and provider responses verify the complete click/capture/request/history path; physical displays and real Gemini vision quality are separate.', profile };
  fs.writeFileSync(path.join(root, 'test-results', packaged ? 'screenshot-packaged.json' : 'screenshot.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
})().catch(async error => {
  console.error(error);
  fs.writeFileSync(path.join(root, 'test-results', 'screenshot-failure.json'), JSON.stringify({ checks, errors, error: error.message, profile }, null, 2));
  if (application) {
    console.log(JSON.stringify(await application.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().map(window => ({ visible: window.isVisible(), bounds: window.getBounds(), url: window.webContents.getURL() }))).catch(() => []), null, 2));
    await overlay?.screenshot({ path: path.join(captures, 'take-ss-failure.png') }).catch(() => {});
    await application.close().catch(() => {});
  }
  process.exitCode = 1;
});
