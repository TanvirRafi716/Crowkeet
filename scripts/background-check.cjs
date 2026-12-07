const { _electron: electron } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { productName, workspaceDirectory } = require('../electron/identity.cjs');
const { seedRememberedWorkspace, clearRememberedWorkspace } = require('./test-profile.cjs');

const root = path.resolve(__dirname, '..');
const results = path.join(root, 'test-results', `live-validation-${randomUUID()}`);
const sourceFile = path.join(workspaceDirectory(process.env.APPDATA), 'workspace.json');
const profile = path.join(results, 'profile');
fs.mkdirSync(profile, { recursive: true });
const fromSource = process.env.PARAKEET_TEST_SOURCE === '1';
const report = { startedAt: new Date().toISOString(), finishedAt: null, target: fromSource ? 'source' : 'packaged', checks: [], source: 'User key already saved by this app; synthetic content only.', realProviderCalls: true, microphoneCaptured: false, desktopCaptured: false };
const save = () => {
  fs.writeFileSync(path.join(results, 'report.json'), JSON.stringify(report, null, 2));
  fs.writeFileSync(path.join(root, 'test-results', 'live-validation-latest.json'), JSON.stringify(report, null, 2));
};
let application;
let original;

async function check(name, task) {
  const started = Date.now();
  try {
    const evidence = await task();
    report.checks.push({ name, passed: true, durationMs: Date.now() - started, evidence });
    console.log(`PASS ${name}`);
  } catch (error) {
    // Provider helpers redact credentials before errors cross the IPC boundary.
    report.checks.push({ name, passed: false, durationMs: Date.now() - started, error: String(error.message || error).slice(0, 800) });
    console.log(`FAIL ${name}: ${String(error.message || error).slice(0, 800)}`);
  }
  save();
}

function wavPCM(file) {
  const wav = fs.readFileSync(file);
  if (wav.toString('ascii', 0, 4) !== 'RIFF') throw new Error('Synthetic voice file is not a WAV.');
  let data;
  for (let offset = 12; offset + 8 <= wav.length;) {
    const name = wav.toString('ascii', offset, offset + 4);
    const size = wav.readUInt32LE(offset + 4);
    if (name === 'fmt ') {
      if (wav.readUInt16LE(offset + 8) !== 1 || wav.readUInt16LE(offset + 10) !== 1 || wav.readUInt32LE(offset + 12) !== 16000 || wav.readUInt16LE(offset + 22) !== 16) throw new Error('Synthetic speech must be PCM16, 16kHz, mono.');
    }
    if (name === 'data') data = wav.subarray(offset + 8, offset + 8 + size);
    offset += 8 + size + size % 2;
  }
  if (!data?.length) throw new Error('Synthetic speech contains no samples.');
  return data;
}

(async () => {
  original = JSON.parse(fs.readFileSync(sourceFile, 'utf8'));
  if (!original.encryptedKey) throw new Error('No saved Gemini key is available. Connect the key in the app first.');
  seedRememberedWorkspace(path.dirname(sourceFile), profile, { privateMode: false });
  const env = { ...process.env, PARAKEET_DATA_DIR: profile };
  delete env.ELECTRON_RUN_AS_NODE; delete env.ELECTRON_RENDERER_URL;
  application = await electron.launch({ executablePath: fromSource ? require('electron') : path.join(root, 'release/win-unpacked', `${productName}.exe`), args: fromSource ? [root] : [], env, timeout: 30000 });
  const page = await application.firstWindow();
  report.application = await application.evaluate(({ app }) => ({ name: app.getName(), version: app.getVersion() }));
  page.on('dialog', dialog => dialog.dismiss());
  await page.getByRole('heading', { name: 'Prepare your session' }).waitFor();
  await application.evaluate(({ BrowserWindow }) => { for (const window of BrowserWindow.getAllWindows()) window.hide(); });
  save();

  await check('Real Gemini key and model discovery', () => application.evaluate(async ({ app, safeStorage }) => {
    const load = process.getBuiltinModule('module').createRequire(`${app.getAppPath()}/package.json`);
    const workspace = JSON.parse(load('node:fs').readFileSync(load('node:path').join(app.getPath('userData'), 'workspace.json'), 'utf8'));
    const key = safeStorage.decryptString(Buffer.from(workspace.encryptedKey, 'base64'));
    const models = await load('./electron/gemini.cjs').listModels(key);
    return { modelCount: models.length, answerModel: workspace.settings.answerModel, liveModel: workspace.settings.liveModel, availableLiveModels: models.filter(model => model.methods.includes('bidiGenerateContent')).map(model => model.id) };
  }));

  await check('Real answer through packaged UI, IPC and Gemini streaming', async () => {
    await page.evaluate(() => window.parakeet.invoke('createSession', { title: 'Background validation (synthetic)' }));
    await page.getByRole('button', { name: 'Sessions', exact: true }).click();
    await page.getByRole('button', { name: /Background validation \(synthetic\)/ }).first().click();
    await page.getByRole('textbox', { name: 'Ask assistant', exact: true }).fill('This is a synthetic application test. Reply with the single word READY.');
    await page.getByRole('button', { name: 'Send question', exact: true }).click();
    await page.locator('.answer-meta').waitFor();
    await page.getByRole('button', { name: 'Stop answer', exact: true }).waitFor({ state: 'hidden', timeout: 90000 });
    const answer = await page.evaluate(async () => {
      const state = await window.parakeet.invoke('bootstrap');
      const answer = state.sessions[0].messages.findLast(message => message.role === 'assistant');
      return { text: answer.text, status: answer.status, error: answer.error };
    });
    if (answer.status !== 'done') throw new Error(answer.error || `Answer ended with ${answer.status}.`);
    if (!/READY/i.test(answer.text)) throw new Error('Gemini answered, but did not return the expected synthetic test word.');
    return { status: answer.status, response: answer.text.slice(0, 80) };
  });

  await check('Real Gemini vision with a synthetic image', async () => {
    const image = await page.evaluate(() => {
      const canvas = document.createElement('canvas'); canvas.width = 320; canvas.height = 140;
      const context = canvas.getContext('2d');
      context.fillStyle = '#ffffff'; context.fillRect(0, 0, 320, 140);
      context.fillStyle = '#000000'; context.font = 'bold 56px Arial'; context.fillText('4 + 5 = ?', 35, 90);
      return canvas.toDataURL('image/png').split(',')[1];
    });
    return await application.evaluate(async ({ app, safeStorage }, image) => {
      const load = process.getBuiltinModule('module').createRequire(`${app.getAppPath()}/package.json`);
      const workspace = JSON.parse(load('node:fs').readFileSync(load('node:path').join(app.getPath('userData'), 'workspace.json'), 'utf8'));
      const key = safeStorage.decryptString(Buffer.from(workspace.encryptedKey, 'base64'));
      const { generateAnswer } = load('./electron/gemini.cjs');
      const text = await generateAnswer({ key, model: workspace.settings.answerModel, body: { contents: [{ role: 'user', parts: [{ text: 'Solve the arithmetic shown in this synthetic test image. Reply with the number only.' }, { inlineData: { mimeType: 'image/png', data: image } }] }], generationConfig: { maxOutputTokens: 1024 } }, onText() {} });
      if (!/\b9\b/.test(text)) throw new Error('Vision call returned text but did not identify the expected answer.');
      return { model: workspace.settings.answerModel, expected: '9', response: text.slice(0, 80) };
    }, image);
  });

  await check('Real Gemini Live transcription of synthetic speech', async () => {
    const voiceFile = path.join(results, 'synthetic-speech.wav');
    report.syntheticSpeech = path.relative(root, voiceFile);
    const quoted = voiceFile.replace(/'/g, "''");
    const powershell = `Add-Type -AssemblyName System.Speech\n$testVoice = [System.Speech.Synthesis.SpeechSynthesizer]::new()\n$testFormat = [System.Speech.AudioFormat.SpeechAudioFormatInfo]::new(16000, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)\n$testVoice.SetOutputToWaveFile('${quoted}', $testFormat)\n$testVoice.Speak('This is a background audio test. The test number is forty two.')\n$testVoice.Dispose()`;
    execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', powershell], { stdio: 'pipe', timeout: 20000, windowsHide: true });
    const pcm = wavPCM(voiceFile);
    return await application.evaluate(async ({ app, safeStorage }, audio) => {
      const load = process.getBuiltinModule('module').createRequire(`${app.getAppPath()}/package.json`);
      const workspace = JSON.parse(load('node:fs').readFileSync(load('node:path').join(app.getPath('userData'), 'workspace.json'), 'utf8'));
      const key = safeStorage.decryptString(Buffer.from(workspace.encryptedKey, 'base64'));
      const { LiveTranscriber } = load('./electron/gemini.cjs');
      const finals = [];
      let resolveTranscript, rejectTranscript;
      const transcript = new Promise((resolve, reject) => { resolveTranscript = resolve; rejectTranscript = reject; });
      transcript.catch(() => {});
      const timeout = setTimeout(() => rejectTranscript(new Error('Gemini Live returned no complete synthetic test transcript within 40 seconds.')), 40000);
      const transcriber = new LiveTranscriber({ key, model: workspace.settings.liveModel, source: 'microphone', language: 'en-US', onTranscript: (text, final) => {
        if (!final) return;
        finals.push(text);
        if (/forty[ -]?two|42/i.test(finals.join(' '))) resolveTranscript(finals.join(' '));
      }, onStatus: status => { if (status.status === 'error') rejectTranscript(new Error(status.error)); } });
      try {
        await transcriber.start();
        const bytes = Buffer.from(audio, 'base64');
        for (let offset = 0; offset < bytes.length; offset += 3200) {
          transcriber.send(bytes.subarray(offset, offset + 3200));
          await new Promise(resolve => setTimeout(resolve, 100));
        }
        for (let index = 0; index < 10; index++) { transcriber.send(Buffer.alloc(3200)); await new Promise(resolve => setTimeout(resolve, 100)); }
        const text = await transcript;
        return { model: workspace.settings.liveModel, syntheticTranscript: text, sampleRate: 16000, channels: 1 };
      } finally { clearTimeout(timeout); await transcriber.stop(); }
    }, pcm.toString('base64'));
  });

  await check('Real test conversation persists locally', async () => {
    const state = await page.evaluate(() => window.parakeet.invoke('bootstrap'));
    const session = state.sessions[0];
    const file = JSON.parse(fs.readFileSync(path.join(profile, 'workspace.json'), 'utf8'));
    const saved = file.sessions.find(saved => saved.id === session.id);
    if (!saved?.messages.length) throw new Error('The real test conversation was not saved.');
    return { messages: saved.messages.length, syntheticSession: saved.title };
  });
  await check('Real Gemini structured answers, question detection and mock interviewer', () => application.evaluate(async ({ app, safeStorage }) => {
    const load = process.getBuiltinModule('module').createRequire(`${app.getAppPath()}/package.json`);
    const workspace = JSON.parse(load('node:fs').readFileSync(load('node:path').join(app.getPath('userData'), 'workspace.json'), 'utf8'));
    const key = safeStorage.decryptString(Buffer.from(workspace.encryptedKey, 'base64'));
    const { detectQuestion, answerRequest, generateAnswer } = load('./electron/gemini.cjs');
    const { parseAnswer } = load('./electron/structured.cjs');
    const { DEFAULTS } = load('./electron/store.cjs');
    const question = await detectQuestion({ key, model: workspace.settings.answerModel, speech: 'How does a JavaScript closure retain its lexical scope?' });
    const greeting = await detectQuestion({ key, model: workspace.settings.answerModel, speech: 'Hello. Thank you, that is all.' });
    if (!question.detected || greeting.detected) throw new Error('The real classifier did not distinguish the synthetic question from a greeting.');
    const session = { mode: 'Coding', context: 'Synthetic test.', documents: [], notes: '', transcript: [], messages: [], preferences: { ...DEFAULTS, structuredAnswers: true } };
    const raw = await generateAnswer({ key, model: workspace.settings.answerModel, body: answerRequest(session, DEFAULTS, 'Give a very short JavaScript closure example. Put the code in the code field.'), onText() {} });
    const parsed = parseAnswer(raw, true);
    if (!parsed.detail || !parsed.text || !parsed.detail.code) throw new Error('The real structured answer did not contain an answer and separate code.');
    const mock = { ...session, mockInterview: true, mode: 'Interview', company: 'Synthetic frontend role' };
    const interview = await generateAnswer({ key, model: workspace.settings.answerModel, body: answerRequest(mock, DEFAULTS, 'Begin the interview with one short question.'), onText() {} });
    if (!interview.trim()) throw new Error('The mock interviewer returned no question.');
    return { questionDetected: question.detected, greetingSkipped: !greeting.detected, structuredAnswer: true, separateCode: true, mockInterviewerResponded: true };
  }));
})().catch(error => {
  report.checks.push({ name: 'Background validation setup', passed: false, error: String(error.message || error).slice(0, 800) });
}).finally(async () => {
  if (application) await application.close().catch(() => {});
  clearRememberedWorkspace(profile);
  report.finishedAt = new Date().toISOString();
  report.passed = report.checks.filter(check => check.passed).length;
  report.failed = report.checks.filter(check => !check.passed).length;
  save();
  console.log(JSON.stringify(report, null, 2));
  process.exitCode = report.failed ? 1 : 0;
});
