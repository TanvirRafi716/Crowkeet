const { _electron: electron } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');

const root = path.resolve(__dirname, '..');
const packaged = process.argv.includes('--packaged');
const profile = path.join(root, 'test-results', `provider-profile-${randomUUID()}`);
const captures = path.join(root, '.impeccable', 'review');
fs.mkdirSync(captures, { recursive: true });
const env = { ...process.env, PARAKEET_DATA_DIR: profile };
delete env.ELECTRON_RUN_AS_NODE; delete env.ELECTRON_RENDERER_URL;
let application, page, overlay;
const checks = [], errors = [];
const check = async (name, task) => { await task(); checks.push(name); console.log(`PASS ${name}`); };
const launch = async () => {
  application = await electron.launch({ executablePath: packaged ? path.join(root, 'release', 'win-unpacked', 'Crowkeet.exe') : require('electron'), args: packaged ? [] : [root], env, timeout: 30000 });
  page = await application.firstWindow(); page.on('pageerror', error => errors.push(error.message)); await page.waitForSelector('.titlebar');
};
const state = () => page.evaluate(() => window.parakeet.invoke('bootstrap'));
const restore = () => page.evaluate(() => window.parakeet.invoke('restoreMain'));
const settled = () => page.waitForFunction(async () => !(await window.parakeet.invoke('bootstrap')).sessions.some(session => session.messages.some(message => message.status === 'streaming')));
const option = async (name, value) => { await page.getByRole('combobox', { name, exact: true }).click(); await page.getByRole('option', { name: value, exact: true }).click(); };
const fixtures = async () => {
  await application.evaluate(({ desktopCapturer, nativeImage }) => {
    globalThis.__providerFixtures = { requests: [], transcriptions: 0 };
    desktopCapturer.getSources = async () => [{ id: 'fixture', display_id: '', thumbnail: nativeImage.createFromBitmap(Buffer.alloc(160 * 90 * 4, 220), { width: 160, height: 90 }) }];
    globalThis.fetch = async (url, options) => {
      if (!String(url).startsWith('https://fixture.example/')) throw new Error('Unexpected provider test destination.');
      const fixture = globalThis.__providerFixtures;
      if (String(url) === 'https://fixture.example/openai/v1/models') return Response.json({ data: [{ id: 'org/vision-model' }, { id: 'other-model' }] });
      if (String(url).endsWith('/audio/transcriptions')) {
        fixture.transcriptions++;
        const file = options.body.get('file');
        fixture.requests.push({ url, audio: true, mime: file.type, model: options.body.get('model'), bytes: file.size });
        return Response.json({ text: fixture.transcriptions === 1 ? 'What is six times seven?' : 'Thank you.' });
      }
      const body = JSON.parse(options.body);
      const anthropic = String(url).endsWith('/messages');
      fixture.requests.push({ url, body });
      const instructions = anthropic ? body.system : body.messages[0].content;
      const detector = String(instructions).includes('Determine if this speech');
      const response = detector ? JSON.stringify({ detected: true, question: 'What is six times seven?' }) : 'Synthetic provider answer: 42.';
      const payload = text => anthropic ? { type: 'content_block_delta', delta: { type: 'text_delta', text } } : { choices: [{ delta: { content: text } }] };
      return new Response(new ReadableStream({ start(controller) {
        const encoder = new TextEncoder();
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload(response.slice(0, 15)))}\n\n`));
        setTimeout(() => { controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload(response.slice(15)))}\n\n`)); controller.close(); }, 200);
      } }));
    };
  });
};

(async () => {
  await launch(); await fixtures();
  let firstId, secondId;
  await check('presets fill the provider endpoints, clear unsaved keys and separate speech from answers', async () => {
    await page.getByRole('button', { name: 'Connect another provider', exact: true }).click();
    assert.equal(await page.getByRole('combobox', { name: 'Provider preset' }).count(), 1);
    const key = page.getByRole('textbox', { name: 'Provider API key', exact: true });
    for (const [name, url, model, speech] of [
      ['Groq', 'https://api.groq.com/openai/v1', 'llama-3.3-70b-versatile', 'whisper-large-v3-turbo'],
      ['OpenAI', 'https://api.openai.com/v1', 'gpt-4.1-mini', 'whisper-1'],
      ['Claude', 'https://api.anthropic.com/v1', 'claude-sonnet-4-6'],
      ['DeepSeek', 'https://api.deepseek.com', 'deepseek-v4-flash'],
      ['OpenRouter', 'https://openrouter.ai/api/v1', 'openai/gpt-4.1-mini'],
    ]) {
      await key.fill('synthetic-preset-key');
      await option('Provider preset', name);
      assert.equal(await key.inputValue(), '');
      assert.equal(await page.getByRole('textbox', { name: 'Base URL', exact: true }).inputValue(), url);
      assert.equal(await page.getByRole('textbox', { name: 'Provider model ID', exact: true }).inputValue(), model);
      const field = page.getByRole('textbox', { name: 'Transcription model ID', exact: true });
      if (speech) assert.equal(await field.inputValue(), speech);
      else assert.equal(await field.count(), 0);
    }
    await page.getByRole('button', { name: 'Cancel provider edit' }).click();
  });
  await check('first-run UI saves an encrypted custom provider and selects Whisper without a Gemini key', async () => {
    await page.getByRole('button', { name: 'Connect another provider', exact: true }).click();
    await page.getByRole('textbox', { name: 'Base URL', exact: true }).fill('https://fixture.example/openai/v1');
    await page.getByRole('textbox', { name: 'Provider API key', exact: true }).fill('synthetic-provider-secret-first');
    await page.getByRole('button', { name: 'Load models', exact: true }).click();
    await page.getByRole('button', { name: /^Available models/ }).click();
    await page.getByRole('option', { name: 'org/vision-model', exact: true }).click();
    assert.equal(await page.getByRole('textbox', { name: 'Provider model ID', exact: true }).inputValue(), 'org/vision-model');
    assert.equal(await page.getByRole('textbox', { name: 'Provider name', exact: true }).inputValue(), 'fixture.example');
    await page.getByRole('textbox', { name: 'Provider name', exact: true }).fill('Fixture OpenAI');
    await page.getByLabel('Use this provider for transcription too', { exact: true }).check();
    await page.getByRole('button', { name: 'Save and use provider', exact: true }).click();
    await page.getByRole('heading', { name: 'Prepare your session', exact: true }).waitFor();
    const result = await state(); firstId = result.providers[0].id;
    assert.equal(result.geminiConnected, false); assert.equal(result.connected, true);
    assert.equal(result.settings.answerProviderId, firstId); assert.equal(result.settings.transcriptionProviderId, firstId);
    assert.equal(JSON.stringify(result).includes('synthetic-provider-secret'), false);
    assert.equal(fs.readFileSync(path.join(profile, 'workspace.json'), 'utf8').includes('synthetic-provider-secret'), false);
    assert.equal(await application.evaluate(() => globalThis.__providerFixtures.requests.length), 0, 'Saving must not make a network request.');
  });
  await page.evaluate(() => window.parakeet.invoke('settings', { structuredAnswers: false, microphone: true, systemAudio: false, privateMode: false }));
  await check('Take SS routes its image to the selected OpenAI-compatible provider', async () => {
    await page.getByRole('button', { name: 'Take SS', exact: true }).click();
    overlay = application.windows().find(window => window.url().includes('overlay=1')) || await application.waitForEvent('window', { predicate: window => window !== page });
    overlay.on('pageerror', error => errors.push(error.message));
    await overlay.getByText('Synthetic provider answer: 42.', { exact: true }).waitFor(); await settled();
    const request = await application.evaluate(() => globalThis.__providerFixtures.requests[0]);
    assert.equal(request.url, 'https://fixture.example/openai/v1/chat/completions');
    assert.match(request.body.messages.at(-1).content[1].image_url.url, /^data:image\/jpeg;base64,/);
    assert.equal((await state()).sessions[0].messages.at(-1).providerName, 'Fixture OpenAI');
    await overlay.screenshot({ path: path.join(captures, 'providers-screenshot.png') });
  });
  await restore();
  await page.getByRole('button', { name: 'Back to sessions', exact: true }).click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await check('Settings saves a second provider and switches answer routing independently of transcription', async () => {
    await page.getByRole('button', { name: 'Add provider', exact: true }).click();
    await page.getByRole('textbox', { name: 'Provider name', exact: true }).fill('Fixture Anthropic');
    await option('API format', 'Anthropic Messages');
    await page.getByRole('textbox', { name: 'Base URL', exact: true }).fill('https://fixture.example/anthropic/v1');
    await page.getByRole('textbox', { name: 'Provider model ID', exact: true }).fill('claude-fixture');
    await page.getByRole('textbox', { name: 'Provider API key', exact: true }).fill('synthetic-provider-secret-second');
    await page.getByRole('button', { name: 'Save and use provider', exact: true }).click();
    await page.getByRole('button', { name: 'Edit Fixture Anthropic', exact: true }).waitFor();
    const result = await state(); secondId = result.providers.find(provider => provider.name === 'Fixture Anthropic').id;
    assert.equal(result.providers.length, 2); assert.equal(result.settings.answerProviderId, secondId); assert.equal(result.settings.transcriptionProviderId, firstId);
    await page.getByRole('button', { name: 'Test Fixture Anthropic', exact: true }).click();
    await page.getByRole('status').filter({ hasText: 'Fixture Anthropic returned an answer.' }).waitFor();
    await page.screenshot({ path: path.join(captures, 'providers-settings.png') });
    const last = await application.evaluate(() => globalThis.__providerFixtures.requests.at(-1));
    assert.equal(last.url, 'https://fixture.example/anthropic/v1/messages');
  });
  await check('changing a provider destination requires a new key and never exposes the saved key', async () => {
    const current = (await state()).providers.find(provider => provider.id === firstId);
    const message = await page.evaluate(async provider => { try { await window.parakeet.invoke('saveProvider', { ...provider, baseUrl: 'https://fixture.example/changed/v1', key: '' }); return ''; } catch (error) { return error.message; } }, current);
    assert.match(message, /Re-enter the API key/);
    assert.equal((await state()).providers.find(provider => provider.id === firstId).baseUrl, current.baseUrl);
    await page.setViewportSize({ width: 760, height: 640 });
    await page.getByRole('heading', { name: 'Answer providers', exact: true }).scrollIntoViewIfNeeded();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.screenshot({ path: path.join(captures, 'providers-settings-narrow.png') });
    await page.setViewportSize({ width: 1080, height: 728 });
  });
  await check('synthetic microphone audio becomes Whisper text and an automatic answer without Gemini', async () => {
    await page.evaluate(() => {
      window.__providerContexts = []; window.__providerStreams = [];
      navigator.mediaDevices.getUserMedia = async () => {
        const context = new AudioContext({ sampleRate: 16000 }); const destination = context.createMediaStreamDestination(); const oscillator = context.createOscillator();
        oscillator.connect(destination); oscillator.start(); await context.resume(); window.__providerContexts.push(context); window.__providerStreams.push(destination.stream); return destination.stream;
      };
    });
    await page.getByRole('button', { name: 'New session', exact: true }).click();
    await page.getByRole('button', { name: 'General', exact: true }).click();
    await page.getByRole('button', { name: 'Start session', exact: true }).click();
    await page.getByRole('heading', { name: 'General session', exact: true }).waitFor();
    await page.locator('.transcript-turn').getByText('What is six times seven?', { exact: true }).waitFor({ timeout: 20000 });
    await page.locator('.answer-pane').getByText('Synthetic provider answer: 42.', { exact: true }).waitFor({ timeout: 15000 });
    await page.getByRole('button', { name: 'Stop answer', exact: true }).waitFor({ state: 'hidden' });
    const result = await state(), current = result.sessions.find(session => session.id === result.activeId);
    assert.equal(result.geminiConnected, false); assert.equal(current.transcript[0].source, 'microphone');
    assert.equal(current.transcript[0].text, 'What is six times seven?');
    assert.equal(current.messages.at(-1).providerName, 'Fixture Anthropic');
    const requests = await application.evaluate(() => globalThis.__providerFixtures.requests);
    assert.ok(requests.some(request => request.audio && request.url === 'https://fixture.example/openai/v1/audio/transcriptions' && request.mime === 'audio/wav' && request.bytes > 128000));
    await overlay.getByRole('button', { name: 'Pause listening', exact: true }).click();
    await page.waitForFunction(async () => Object.values((await window.parakeet.invoke('bootstrap')).sources).every(status => status === 'off'));
    assert.ok(await page.evaluate(() => window.__providerStreams.every(stream => stream.getTracks().every(track => track.readyState === 'ended'))));
    await overlay.screenshot({ path: path.join(captures, 'providers-transcription.png') });
    await page.evaluate(() => Promise.all(window.__providerContexts.map(context => context.close())));
  });
  await application.close(); application = null; await launch();
  await check('restart restores both encrypted connections and the separate answer/transcription selections', async () => {
    const result = await state(); assert.equal(result.providers.length, 2); assert.ok(result.providers.every(provider => provider.connected && provider.remembered));
    assert.equal(result.settings.answerProviderId, secondId); assert.equal(result.settings.transcriptionProviderId, firstId); assert.equal(result.connected, true); assert.equal(result.geminiConnected, false);
    assert.equal(JSON.stringify(result).includes('synthetic-provider-secret'), false);
    await page.getByRole('heading', { name: 'Prepare your session', exact: true }).waitFor();
  });
  assert.deepEqual(errors, []); await application.close(); application = null;
  const report = { target: packaged ? 'packaged' : 'source', passed: checks.length, checks, rendererErrors: errors, externalProviderCalls: 0, physicalAudioCaptured: false, desktopCaptured: false, limitation: 'Synthetic provider responses and generated oscillator audio verify routing, protocol payloads, encryption and the full worklet/Whisper/automatic-answer flow. Actual vendor and local-server compatibility depends on their endpoints and models.', profile };
  fs.writeFileSync(path.join(root, 'test-results', packaged ? 'providers-packaged.json' : 'providers.json'), JSON.stringify(report, null, 2)); console.log(JSON.stringify(report, null, 2));
})().catch(async error => {
  console.error(error); fs.writeFileSync(path.join(root, 'test-results', 'providers-failure.json'), JSON.stringify({ checks, errors, error: error.message, profile }, null, 2));
  if (application) { await page.screenshot({ path: path.join(captures, 'providers-failure.png') }).catch(() => {}); await application.close().catch(() => {}); }
  process.exitCode = 1;
});
