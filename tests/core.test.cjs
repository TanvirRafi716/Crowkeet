const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { EventEmitter } = require('node:events');
const { LocalStore, DEFAULTS, cleanSettings, sessionMarkdown } = require('../electron/store.cjs');
const { workspaceDirectory } = require('../electron/identity.cjs');
const { listModels, selectAnswerModel, readSSE, answerRequest, generateAnswer, LiveTranscriber, friendlyError } = require('../electron/gemini.cjs');

const temporary = () => fs.mkdtempSync(path.join(os.tmpdir(), 'parakeet-test-'));

test('Crowkeet selects existing profiles without moving them and keeps explicit profiles isolated', () => {
  const directory = temporary();
  try {
    const current = path.join(directory, 'Crowkeet');
    const previous = path.join(directory, 'Crowkeet AI');
    const legacy = path.join(directory, 'Parakeet Gemini');
    assert.equal(workspaceDirectory(directory), current);
    const store = new LocalStore(legacy);
    const session = store.create({ title: 'Preserved session' });
    store.data.encryptedKey = 'synthetic-encrypted-credential';
    store.save();
    const restored = new LocalStore(workspaceDirectory(directory));
    assert.equal(restored.session(session.id).title, 'Preserved session');
    assert.equal(restored.data.encryptedKey, 'synthetic-encrypted-credential');
    const previousStore = new LocalStore(previous);
    const previousSession = previousStore.create({ title: 'Crowkeet AI session' });
    previousStore.save();
    assert.equal(new LocalStore(workspaceDirectory(directory)).session(previousSession.id).title, 'Crowkeet AI session');
    assert.equal(workspaceDirectory(directory, path.join(directory, 'isolated-test')), path.join(directory, 'isolated-test'));
    new LocalStore(current).save();
    assert.equal(workspaceDirectory(directory), previous);
    fs.writeFileSync(path.join(current, 'workspace.json'), '');
    assert.equal(workspaceDirectory(directory), previous);
    fs.rmSync(path.join(current, 'workspace.json'));
    const currentStore = new LocalStore(current);
    currentStore.data.settings.theme = 'dark';
    currentStore.save();
    assert.equal(workspaceDirectory(directory), current);
  } finally { fs.rmSync(directory, { recursive: true, force: true }); }
});

test('local sessions survive a restart and export their transcript and answers', () => {
  const directory = temporary();
  try {
    const store = new LocalStore(directory);
    const session = store.create({ title: 'Interview', context: 'React engineer', documents: [{ name: 'cv.txt', text: 'Experience' }] });
    session.transcript.push({ source: 'system', text: 'Explain closures.', createdAt: new Date().toISOString() });
    session.messages.push({ role: 'assistant', text: 'A closure retains its lexical scope.' });
    store.update(session.id, { notes: 'Discuss lexical scope.' });
    const restored = new LocalStore(directory).session(session.id);
    assert.equal(restored.notes, 'Discuss lexical scope.');
    assert.match(sessionMarkdown(restored), /Explain closures/);
    assert.match(sessionMarkdown(restored), /retains its lexical scope/);
  } finally { fs.rmSync(directory, { recursive: true, force: true }); }
});

test('corrupt workspace is preserved as a backup instead of silently discarded', () => {
  const directory = temporary();
  try {
    fs.writeFileSync(path.join(directory, 'workspace.json'), 'broken JSON');
    const store = new LocalStore(directory);
    assert.match(store.warning, /backup/);
    assert.ok(fs.readdirSync(directory).some(name => name.startsWith('workspace-unreadable-')));
    assert.deepEqual(store.data.sessions, []);
  } finally { fs.rmSync(directory, { recursive: true, force: true }); }
});

test('settings clamp appearance and reject non-finite numbers, wrong types and path-like models', () => {
  assert.equal(cleanSettings({ overlayOpacity: 500 }).overlayOpacity, 100);
  assert.equal(cleanSettings({ fontSize: 1 }).fontSize, 12);
  assert.throws(() => cleanSettings({ fontSize: NaN }));
  assert.throws(() => cleanSettings({ privateMode: 'yes' }));
  assert.throws(() => cleanSettings({ answerModel: '../bad' }));
  assert.deepEqual(cleanSettings({ unknown: 'ignored' }), {});
});

test('structurally invalid JSON resets to a usable workspace and preserves the original backup', () => {
  const directory = temporary();
  try {
    fs.writeFileSync(path.join(directory, 'workspace.json'), JSON.stringify({ sessions: 'invalid', models: [] }));
    const store = new LocalStore(directory);
    assert.deepEqual(store.data.sessions, []);
    assert.match(store.warning, /backup/);
    assert.ok(store.create({ title: 'Recovered workspace' }).id);
  } finally { fs.rmSync(directory, { recursive: true, force: true }); }
});

test('session lookup rejects invalid IDs and deletion leaves other sessions intact', () => {
  const directory = temporary();
  try {
    const store = new LocalStore(directory);
    const first = store.create({ title: 'A' }); const second = store.create({ title: 'B' });
    assert.throws(() => store.session('../workspace.json'));
    store.delete(first.id);
    assert.equal(store.session(second.id).title, 'B');
    assert.throws(() => store.session(first.id), /no longer exists/);
  } finally { fs.rmSync(directory, { recursive: true, force: true }); }
});

test('SSE decoder handles split UTF-8, multiple events and an event without a trailing delimiter', async () => {
  const encoded = Buffer.from('data: {"text":"বাংলা"}\n\ndata: {"text":"two"}\n\ndata: {"text":"last"}');
  async function* chunks() { for (let index = 0; index < encoded.length; index += 3) yield encoded.subarray(index, index + 3); }
  const events = [];
  for await (const event of readSSE(chunks())) events.push(event);
  assert.deepEqual(events.map(event => event.text), ['বাংলা', 'two', 'last']);
});

test('model discovery paginates and sends the key only in a header', async () => {
  const requests = [];
  const models = await listModels('test-key', async (url, options) => {
    requests.push({ url: String(url), options });
    return Response.json({ models: [{ name: `models/gemini-${requests.length}`, supportedGenerationMethods: ['generateContent'] }], ...(requests.length === 1 ? { nextPageToken: 'page2' } : {}) });
  });
  assert.equal(models.length, 2);
  assert.ok(requests[1].url.includes('pageToken=page2'));
  assert.ok(requests.every(request => !request.url.includes('test-key') && request.options.headers['x-goog-api-key'] === 'test-key'));
});

test('SSE decoder accepts CRLF delimiters split across network chunks', async () => {
  const bytes = Buffer.from('data: {"n":1}\r\n\r\ndata: {"n":2}\r\n\r\n');
  async function* chunks() { for (const byte of bytes) yield new Uint8Array([byte]); }
  const result = [];
  for await (const event of readSSE(chunks())) result.push(event.n);
  assert.deepEqual(result, [1, 2]);
});

test('model discovery rejects invalid keys without storing a credential', async () => {
  await assert.rejects(listModels('test-key', async () => Response.json({ error: { message: 'API_KEY_INVALID test-key' } }, { status: 403 })), /rejected this key/);
});

test('retired initial answer model migrates to a current available model even if still listed', () => {
  const models = ['gemini-2.5-flash', 'gemini-3.5-flash-lite', 'gemini-3.5-flash'].map(id => ({ id, methods: ['generateContent'] }));
  assert.equal(selectAnswerModel(models, 'gemini-2.5-flash'), 'gemini-3.5-flash-lite');
  assert.equal(selectAnswerModel(models, 'gemini-3.5-flash'), 'gemini-3.5-flash');
});

test('answer payload includes both speaker sources, documents, context and screenshot data', () => {
  const session = { mode: 'Coding', context: 'Senior engineer', documents: [{ name: 'cv.txt', text: 'TypeScript' }], notes: 'Use examples', messages: [], transcript: [{ source: 'system', text: 'What is a closure?' }, { source: 'microphone', text: 'Let me explain.' }] };
  const request = answerRequest(session, DEFAULTS, 'Help answer.', [{ mimeType: 'image/jpeg', data: 'base64-image' }]);
  assert.match(request.systemInstruction.parts[0].text, /Senior engineer/);
  assert.match(request.systemInstruction.parts[0].text, /TypeScript/);
  assert.match(request.contents[0].parts[0].text, /Other speaker: What is a closure/);
  assert.match(request.contents[0].parts[0].text, /User: Let me explain/);
  assert.equal(request.contents[0].parts[1].inlineData.data, 'base64-image');
});

test('answer stream ignores thoughts and emits real response deltas', async () => {
  const deltas = [];
  const text = await generateAnswer({ key: 'key', model: 'gemini-test', body: {}, onText: text => deltas.push(text), fetcher: async () => new Response('data: {"candidates":[{"content":{"parts":[{"text":"hidden","thought":true},{"text":"Hello "}]}}]}\n\ndata: {"candidates":[{"content":{"parts":[{"text":"world"}]}}]}\n\n') });
  assert.equal(text, 'Hello world'); assert.deepEqual(deltas, ['Hello ', 'world']);
});

test('answer failures surface quota and empty response errors', async () => {
  await assert.rejects(generateAnswer({ key: 'key', model: 'test', body: {}, onText() {}, fetcher: async () => Response.json({ error: { message: 'RESOURCE_EXHAUSTED' } }, { status: 429 }) }), /quota/);
  await assert.rejects(generateAnswer({ key: 'key', model: 'test', body: {}, onText() {}, fetcher: async () => new Response('data: {"candidates":[]}\n\n') }), /no text/);
});

test('credential values are redacted from provider diagnostics', () => {
  const message = friendlyError(new Error('Failed secret-value at wss://example.com/?key=secret-value'), 'secret-value');
  assert.ok(!message.includes('secret-value'));
});

class FakeSocket extends EventEmitter {
  constructor() { super(); this.readyState = 1; this.bufferedAmount = 0; this.sent = []; }
  send(data) { this.sent.push(JSON.parse(data)); }
  close(code = 1000, reason = '') { this.readyState = 3; this.emit('close', code, Buffer.from(reason)); }
  terminate() { this.close(); }
}

test('Live setup uses dedicated transcription and speaker-specific final/interim events', async () => {
  const socket = new FakeSocket(); const turns = [];
  const transcriber = new LiveTranscriber({ key: 'secret', model: 'gemini-3.5-transcribe-live', source: 'system', language: 'bn-BD', onTranscript: (text, final) => turns.push({ text, final }), onStatus() {}, socketFactory: url => { assert.equal(new URL(url).hostname, 'generativelanguage.googleapis.com'); assert.equal(new URL(url).searchParams.get('key'), 'secret'); return socket; } });
  const pending = transcriber.start();
  socket.emit('open');
  assert.deepEqual(socket.sent[0].setup.generationConfig.responseModalities, ['TEXT']);
  assert.deepEqual(socket.sent[0].setup.inputAudioTranscription.languageCodes, ['bn-BD']);
  socket.emit('message', Buffer.from('{"setupComplete":{}}')); await pending;
  socket.emit('message', Buffer.from('{"serverContent":{"interimInputTranscription":{"text":"প্রশ্ন"}}}'));
  socket.emit('message', Buffer.from('{"serverContent":{"inputTranscription":{"text":"কীভাবে কাজ করে?"}}}'));
  assert.deepEqual(turns.map(turn => turn.final), [false, true]);
  transcriber.send(new Uint8Array([0, 1, 2, 3]));
  assert.equal(socket.sent.at(-1).realtimeInput.audio.mimeType, 'audio/pcm;rate=16000');
  await transcriber.stop();
});

test('native-audio fallback joins fragments without duplicating finalized turns', async () => {
  const socket = new FakeSocket(); const turns = [];
  const transcriber = new LiveTranscriber({ key: 'secret', model: 'gemini-native-audio', source: 'microphone', language: 'auto', onTranscript: (text, final) => { if (final) turns.push(text); }, onStatus() {}, socketFactory: () => socket });
  const pending = transcriber.start(); socket.emit('open'); socket.emit('message', Buffer.from('{"setupComplete":{}}')); await pending;
  socket.emit('message', Buffer.from('{"serverContent":{"inputTranscription":{"text":"Hello "}}}'));
  socket.emit('message', Buffer.from('{"serverContent":{"inputTranscription":{"text":"world","finished":true},"turnComplete":true}}'));
  assert.deepEqual(turns, ['Hello world']);
  await transcriber.stop();
});

test('reconnect buffering remains bounded and malformed audio is rejected', () => {
  const transcriber = new LiveTranscriber({ key: 'secret', model: 'transcribe', source: 'system', language: 'auto', onTranscript() {}, onStatus() {} });
  for (let index = 0; index < 100; index++) transcriber.send(new Uint8Array(3200));
  assert.equal(transcriber.queue.reduce((sum, frame) => sum + frame.length, 0), 160000);
  transcriber.send(new Uint8Array(3)); transcriber.send(new Uint8Array(64002));
  assert.equal(transcriber.queue.length, 50);
});

test('audio worklet produces 16-bit mono PCM at 100ms per frame', () => {
  const vm = require('node:vm'); let Processor;
  const frames = [];
  const context = vm.createContext({ AudioWorkletProcessor: class { constructor() { this.port = { postMessage: payload => frames.push(payload) }; } }, sampleRate: 16000, registerProcessor: (_name, constructor) => { Processor = constructor; }, Int16Array, Math });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../public/pcm-worklet.js'), 'utf8'), context);
  const processor = new Processor();
  processor.process([[new Float32Array(1600).fill(0.5), new Float32Array(1600).fill(0.5)]]);
  assert.equal(frames.length, 1); assert.equal(frames[0].buffer.byteLength, 3200); assert.equal(new Int16Array(frames[0].buffer)[0], 16383); assert.equal(frames[0].rms, 0.5);
});
