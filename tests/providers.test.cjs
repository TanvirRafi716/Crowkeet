const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { randomUUID } = require('node:crypto');
const { providerConfig, generateProviderAnswer, listProviderModels } = require('../electron/providers.cjs');
const { WhisperTranscriber } = require('../electron/whisper.cjs');
const { LocalStore } = require('../electron/store.cjs');

const config = (type = 'openai') => ({ name: 'Fixture', type, baseUrl: 'https://provider.example/v1/', model: 'org/vision-model', transcriptionModel: 'whisper-1' });
const body = { systemInstruction: { parts: [{ text: 'Answer the question.' }] }, contents: [{ role: 'user', parts: [{ text: 'What is shown?' }, { inlineData: { mimeType: 'image/jpeg', data: 'synthetic-image' } }] }], generationConfig: { maxOutputTokens: 200 } };
const events = values => new Response(values.map(value => `data: ${JSON.stringify(value)}\n\n`).join('') + 'data: [DONE]\n\n', { headers: { 'content-type': 'text/event-stream' } });

test('model discovery uses the entered endpoint and returns unique usable model IDs only', async () => {
  const ids = await listProviderModels({ type: 'openai', baseUrl: 'https://fixture.example/v1/chat/completions', key: 'example-token' }, async (url, options) => {
    assert.equal(url, 'https://fixture.example/v1/models');
    assert.equal(options.headers.authorization, 'Bearer example-token');
    assert.equal(options.redirect, 'error');
    return Response.json({ data: [{ id: 'org/chat' }, { id: 'org/chat' }, { id: 'bad id' }, {}, { id: 'whisper-1' }] });
  });
  assert.deepEqual(ids, ['org/chat', 'whisper-1']);
});

test('model discovery never sends keys to blank or insecure destinations and offers manual entry on errors', async () => {
  for (const baseUrl of ['', 'http://fixture.example/v1']) {
    await assert.rejects(listProviderModels({ type: 'openai', baseUrl, key: 'example-token' }, () => assert.fail('no request')), /URL|HTTPS/);
  }
  await assert.rejects(listProviderModels({ type: 'openai', baseUrl: 'https://fixture.example', key: 'example-token' }, async () => new Response('example-token', { status: 404 })), /404.*manual/i);
});

test('provider validation supports namespaced models and localhost but rejects embedded credentials and URL secrets', () => {
  assert.equal(providerConfig({ ...config(), baseUrl: 'https://provider.example/v1/chat/completions' }).baseUrl, 'https://provider.example/v1');
  assert.equal(providerConfig({ ...config(), baseUrl: 'http://localhost:1234/v1' }).local, true);
  for (const baseUrl of ['file:///etc/passwd', 'https://user:secret@provider.example/v1', 'https://provider.example/v1?key=secret', 'http://provider.example/v1']) assert.throws(() => providerConfig({ ...config(), baseUrl }));
});

test('OpenAI-compatible streaming sends image data and bearer auth to the configured endpoint', async () => {
  let request;
  const chunks = [];
  const text = await generateProviderAnswer({ provider: config(), key: 'synthetic-secret', body, onText: text => chunks.push(text), fetcher: async (url, options) => {
    request = { url, options, body: JSON.parse(options.body) };
    return events([{ choices: [{ delta: { content: 'বাংলা ' } }] }, { choices: [{ delta: { content: '42' } }] }]);
  } });
  assert.equal(text, 'বাংলা 42'); assert.equal(chunks.join(''), text);
  assert.equal(request.url, 'https://provider.example/v1/chat/completions');
  assert.equal(request.options.headers.authorization, 'Bearer synthetic-secret');
  assert.equal(request.body.model, 'org/vision-model');
  assert.equal(request.body.messages.at(-1).content[1].image_url.url, 'data:image/jpeg;base64,synthetic-image');
  assert.equal(request.options.redirect, 'error');
});

test('text-only OpenAI-compatible servers receive plain text for questions and prior answers', async () => {
  const request = { ...body, contents: [{ role: 'model', parts: [{ text: 'First' }] }, { role: 'user', parts: [{ text: 'Next?' }] }] };
  await generateProviderAnswer({ provider: config(), key: 'example', body: request, fetcher: async (_, options) => {
    assert.deepEqual(JSON.parse(options.body).messages.slice(1), [{ role: 'assistant', content: 'First' }, { role: 'user', content: 'Next?' }]);
    return events([{ choices: [{ delta: { content: '42' } }] }]);
  } });
});

test('Anthropic streams Messages text and converts screenshots into base64 image blocks', async () => {
  let payload;
  const text = await generateProviderAnswer({ provider: config('anthropic'), key: 'synthetic-key', body, fetcher: async (url, options) => {
    assert.equal(url, 'https://provider.example/v1/messages');
    assert.equal(options.headers['x-api-key'], 'synthetic-key'); payload = JSON.parse(options.body);
    return events([{ type: 'content_block_delta', delta: { type: 'text_delta', text: 'Answer 42' } }]);
  } });
  assert.equal(text, 'Answer 42'); assert.equal(payload.messages[0].content[1].source.media_type, 'image/jpeg');
});

test('custom Gemini endpoints retain their native request format and key header', async () => {
  await generateProviderAnswer({ provider: { ...config('gemini'), model: 'gemini-fixture' }, key: 'synthetic-key', body, fetcher: async (url, options) => {
    assert.equal(url, 'https://provider.example/v1/models/gemini-fixture:streamGenerateContent?alt=sse');
    assert.equal(options.headers['x-goog-api-key'], 'synthetic-key'); assert.deepEqual(JSON.parse(options.body), body);
    return events([{ candidates: [{ content: { parts: [{ text: '42' }] } }] }]);
  } });
});

test('provider failures redact keys and empty streams do not become successful answers', async () => {
  await assert.rejects(generateProviderAnswer({ provider: config(), key: 'secret-value', body, fetcher: async () => Response.json({ error: { message: 'bad secret-value' } }, { status: 401 }) }), error => !error.message.includes('secret-value') && error.message.includes('[redacted]'));
  await assert.rejects(generateProviderAnswer({ provider: config(), key: '', body, fetcher: async () => events([]) }), /no answer text/);
});

test('provider metadata and encrypted keys survive migration without entering session exports', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'crowkeet-provider-'));
  try {
    const store = new LocalStore(directory), id = randomUUID();
    store.data.providers.push({ id, ...providerConfig(config()), encryptedKey: 'fixture-ciphertext', requiresKey: true });
    store.data.settings.answerProviderId = id; const session = store.create({ title: 'History' });
    const restored = new LocalStore(directory);
    assert.equal(restored.data.providers[0].encryptedKey, 'fixture-ciphertext');
    assert.equal(restored.data.settings.answerProviderId, id);
    assert.equal(JSON.stringify(restored.session(session.id)).includes('fixture-ciphertext'), false);
  } finally { fs.rmSync(directory, { recursive: true, force: true }); }
});

test('Whisper uploads valid 16 kHz WAV chunks, preserves source text and skips silence', async () => {
  const turns = [], requests = [];
  const transcriber = new WhisperTranscriber({ provider: config(), key: 'synthetic-key', source: 'system', language: 'bn-BD', chunkBytes: 3200, onStatus() {}, onTranscript: text => turns.push(text), fetcher: async (url, options) => {
    const wave = Buffer.from(await options.body.get('file').arrayBuffer());
    requests.push({ url, header: options.headers, model: options.body.get('model'), language: options.body.get('language'), wave });
    return Response.json({ text: 'প্রশ্ন 42' });
  } });
  await transcriber.start(); transcriber.send(Buffer.alloc(3200)); assert.equal(requests.length, 0);
  const audio = Buffer.alloc(3200); for (let index = 0; index < audio.length; index += 2) audio.writeInt16LE(4000, index);
  transcriber.send(audio); await transcriber.running;
  assert.equal(turns[0], 'প্রশ্ন 42'); assert.equal(requests[0].url, 'https://provider.example/v1/audio/transcriptions');
  assert.equal(requests[0].wave.toString('ascii', 0, 4), 'RIFF'); assert.equal(requests[0].wave.readUInt32LE(24), 16000);
  assert.equal(requests[0].wave.readUInt32LE(40), 3200); assert.equal(requests[0].language, 'bn');
  await transcriber.stop();
});

test('Whisper pause aborts an in-flight request and emits no late transcript', async () => {
  const turns = [];
  const transcriber = new WhisperTranscriber({ provider: config(), key: '', source: 'microphone', language: 'auto', chunkBytes: 3200, onStatus() {}, onTranscript: text => turns.push(text), fetcher: async (_url, options) => new Promise((_resolve, reject) => options.signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true })) });
  await transcriber.start(); const bytes = Buffer.alloc(3200, 80); transcriber.send(bytes); await transcriber.stop(); assert.deepEqual(turns, []);
});
