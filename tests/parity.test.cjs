const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { LocalStore, DEFAULTS, sessionMarkdown } = require('../electron/store.cjs');
const { answerRequest, detectQuestion, generateAnswer } = require('../electron/gemini.cjs');
const { parseAnswer, correctVocabulary } = require('../electron/structured.cjs');
const { importJob } = require('../electron/web-context.cjs');
const { findMeeting } = require('../electron/meeting.cjs');
const { AutoAnswerQueue } = require('../electron/auto-answer.cjs');

function fixture(t) {
  const directory = path.resolve(__dirname, '../test-results', `unit-parity-${randomUUID()}`);
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  return new LocalStore(directory);
}

test('session preferences survive restart without following later global defaults', t => {
  const store = fixture(t);
  const session = store.create({ preferences: { answerModel: 'gemini-session', answerTone: 'Formal', useStarMethod: true } });
  store.data.settings.answerTone = 'Casual'; store.data.settings.answerModel = 'gemini-new-default'; store.save();
  const restored = new LocalStore(store.directory);
  assert.equal(restored.session(session.id).preferences.answerTone, 'Formal');
  assert.equal(restored.session(session.id).preferences.answerModel, 'gemini-session');
  assert.equal(restored.session(session.id).preferences.useStarMethod, true);
  assert.equal(restored.create({}).preferences.answerTone, 'Casual');
});

test('legacy session migration adopts saved defaults while preserving history and encrypted credential', t => {
  const store = fixture(t); const target = store.create({ title: 'Existing session' });
  delete target.preferences;
  store.data.settings.answerLength = 'Detailed'; store.data.encryptedKey = 'opaque-ciphertext';
  target.transcript.push({ source: 'microphone', text: 'Keep this transcript.' });
  delete store.data.documents; delete store.data.windowState; store.save();
  const restored = new LocalStore(store.directory);
  assert.equal(restored.session(target.id).preferences.answerLength, 'Detailed');
  assert.equal(restored.session(target.id).transcript[0].text, 'Keep this transcript.');
  assert.equal(restored.data.encryptedKey, 'opaque-ciphertext');
  assert.deepEqual(restored.data.documents, []);
});

test('answer requests apply saved style, interview context and optional structured schema', t => {
  const store = fixture(t);
  const target = store.create({ company: 'Synthetic company', jobDescription: 'Build accessible apps.', preferences: { answerTone: 'Formal', answerFormat: 'Bullets', useStarMethod: true, useFillerWords: true } });
  const request = answerRequest(target, DEFAULTS, 'Help me answer.');
  const instructions = request.systemInstruction.parts[0].text;
  assert.match(instructions, /Formal/); assert.match(instructions, /Bullets/);
  assert.match(instructions, /Situation, Task, Action and Result/);
  assert.match(instructions, /spoken transitions/); assert.match(instructions, /Build accessible apps/);
  assert.equal(request.generationConfig.responseMimeType, 'application/json');
  assert.ok(request.generationConfig.responseSchema.properties.diagram);
  target.mockInterview = true;
  const mock = answerRequest(target, DEFAULTS, 'Start the interview.');
  assert.match(mock.systemInstruction.parts[0].text, /Ask one relevant interview question/);
  assert.equal(mock.generationConfig.responseSchema, undefined);
});

test('full context includes early transcript turns; recent context is explicit and oversized full context fails visibly', t => {
  const store = fixture(t); const target = store.create({});
  target.transcript = Array.from({ length: 200 }, (_, index) => ({ source: 'system', text: index ? `Turn ${index}` : 'EARLY_DECISION' }));
  assert.match(answerRequest(target, DEFAULTS, 'Summarize.').contents.at(-1).parts[0].text, /EARLY_DECISION/);
  target.preferences.contextScope = 'recent';
  assert.doesNotMatch(answerRequest(target, DEFAULTS, 'Summarize.').contents.at(-1).parts[0].text, /EARLY_DECISION/);
  target.preferences.contextScope = 'full'; target.transcript = [{ source: 'system', text: 'x'.repeat(2000001) }];
  assert.throws(() => answerRequest(target, DEFAULTS, 'Summarize.'), /full-context limit/);
});

test('library removal never removes document snapshots already saved with a session', t => {
  const store = fixture(t);
  const [resume] = store.addDocuments([{ name: 'cv.txt', text: 'Synthetic experience' }], 'resume');
  assert.equal(store.addDocuments([{ name: 'another.txt', text: 'Synthetic experience' }], 'resume')[0].id, resume.id);
  const target = store.create({ documents: [resume] });
  store.data.documents = []; store.save();
  assert.equal(new LocalStore(store.directory).session(target.id).documents[0].text, 'Synthetic experience');
});

test('saved screenshots survive restart, reject another session and are removed only with their owning session', t => {
  const store = fixture(t); const owner = store.create({}); const other = store.create({}); const id = randomUUID();
  store.saveScreenshot(id, Buffer.from('synthetic-image-bytes').toString('base64'));
  owner.messages.push({ role: 'user', text: 'Image question', screenshots: [{ id }] }); store.save();
  const restored = new LocalStore(store.directory);
  assert.match(restored.screenshot(owner.id, id).preview, /^data:image\/jpeg;base64,/);
  assert.throws(() => restored.screenshot(other.id, id), /not part/);
  assert.throws(() => restored.screenshot(owner.id, '../workspace.json'), /Invalid/);
  restored.delete(other.id);
  assert.ok(fs.existsSync(path.join(store.directory, 'screenshots', `${id}.jpg`)));
  restored.delete(owner.id);
  assert.equal(fs.existsSync(path.join(store.directory, 'screenshots', `${id}.jpg`)), false);
});

test('clearing transcript preserves notes and answer history and records the clear boundary', t => {
  const store = fixture(t); const target = store.create({});
  target.notes = 'Keep notes'; target.messages.push({ role: 'assistant', text: 'Keep answer' }); target.transcript.push({ text: 'Remove me' });
  const cleared = store.clearTranscript(target.id);
  assert.deepEqual(cleared.transcript, []); assert.ok(cleared.transcriptClearedAt);
  assert.equal(cleared.notes, 'Keep notes'); assert.equal(cleared.messages[0].text, 'Keep answer');
});

test('structured answers stream escaped text, retain code and reject unknown diagram edges', () => {
  const partial = parseAnswer('{"question":"Q","answer":"Line one\\nবাংলা');
  assert.equal(partial.text, 'Line one\nবাংলা');
  const parsed = parseAnswer(JSON.stringify({ question: 'Q', answer: 'A', steps: ['One'], code: 'print(1)', language: 'python', explanation: 'Example', diagram: { nodes: [{ id: 'a', label: 'Start' }], edges: [{ from: 'a', to: 'unknown' }] } }), true);
  assert.equal(parsed.detail.code, 'print(1)'); assert.equal(parsed.detail.diagram.edges.length, 0);
  assert.equal(parseAnswer('A plain fallback answer.').text, 'A plain fallback answer.');
  assert.equal(parseAnswer('{"answer":"Incomplete \\').text, 'Incomplete ');
  assert.match(sessionMarkdown({ title: 'T', createdAt: '', context: '', transcript: [], notes: '', messages: [{ role: 'assistant', ...parsed }] }), /print\(1\)/);
  const followup = answerRequest({ mode: 'Coding', context: '', documents: [], notes: '', transcript: [], messages: [{ role: 'assistant', status: 'done', ...parsed }] }, DEFAULTS, 'Change that code.');
  assert.match(followup.contents[0].parts[0].text, /print\(1\)/);
  assert.match(followup.contents[0].parts[0].text, /Example/);
});

test('vocabulary corrections respect Unicode word boundaries and literal punctuation', () => {
  assert.equal(correctVocabulary('Use kube er netes and C plus plus.', 'Kubernetes = kube er netes\nC++ = C plus plus'), 'Use Kubernetes and C++.');
  assert.equal(correctVocabulary('cat concatenate', 'CAT = cat'), 'CAT concatenate');
  assert.equal(correctVocabulary('ঢাকা ঢাকাতে', 'Dhaka = ঢাকা'), 'Dhaka ঢাকাতে');
});

test('question detection distinguishes no-question results and carries speech only as data', async () => {
  let request;
  const result = await detectQuestion({ key: 'synthetic', model: 'gemini-test', speech: 'Thanks, that is all.', fetcher: async (_url, options) => {
    request = JSON.parse(options.body);
    return new Response(`data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"detected":false,"question":""}' }] } }] })}\n\n`);
  } });
  assert.equal(result.detected, false);
  assert.equal(request.contents[0].parts[0].text, 'Thanks, that is all.');
  assert.equal(request.generationConfig.responseSchema.properties.detected.type, 'BOOLEAN');
});

test('manual-answer cooldown retains later speech but pause cancels it', t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1000 });
  const answers = [];
  const queue = new AutoAnswerQueue({ ready: () => true, answer: value => answers.push(value), onError: assert.fail });
  queue.defer(5000); queue.enqueue('session', { text: 'Next question' });
  t.mock.timers.tick(4999); assert.equal(answers.length, 0);
  t.mock.timers.tick(1); assert.equal(answers.length, 1);
  queue.defer(5000); queue.enqueue('session', { text: 'Cancelled' }); queue.cancel();
  t.mock.timers.tick(6000); assert.equal(answers.length, 1);
});

test('job import extracts readable public HTML without script content', async () => {
  const job = await importJob('https://jobs.example.test/role', { lookup: async () => [{ address: '93.184.216.34' }], fetcher: async () => new Response(`<title>Frontend engineer</title><script>hidden()</script><article>${'Build accessible web applications. '.repeat(10)}</article>`, { headers: { 'content-type': 'text/html' } }) });
  assert.equal(job.title, 'Frontend engineer'); assert.match(job.text, /accessible web/); assert.doesNotMatch(job.text, /hidden/);
});

test('job import rejects local destinations and redirects to private networks before fetching them', async () => {
  let calls = 0;
  const fetcher = async () => { calls++; return new Response('', { status: 302, headers: { location: 'http://127.0.0.1/private' } }); };
  await assert.rejects(importJob('http://127.0.0.1', { fetcher }), /Private and local/);
  assert.equal(calls, 0);
  await assert.rejects(importJob('https://jobs.example.test', { lookup: async () => [{ address: '93.184.216.34' }], fetcher }), /Private and local/);
  assert.equal(calls, 1);
});

test('meeting matching ignores unrelated browsers and hidden app processes', () => {
  assert.equal(findMeeting([{ ProcessName: 'chrome', MainWindowTitle: 'Documentation', Id: 1 }]), null);
  assert.equal(findMeeting([{ ProcessName: 'Zoom', MainWindowTitle: '', Id: 2 }]), null);
  assert.equal(findMeeting([{ ProcessName: 'chrome', MainWindowTitle: 'Meet - abc-defg-hij', Id: 3 }]).app, 'Google Meet');
  assert.equal(findMeeting([{ ProcessName: 'ms-teams', MainWindowTitle: 'Teams', Id: 4 }]).app, 'Microsoft Teams');
});

test('temporary Gemini overload retries before streaming and does not duplicate answer text', async () => {
  let requests = 0; const waits = [], deltas = [];
  const text = await generateAnswer({ key: 'synthetic', model: 'gemini-test', body: {}, onText: delta => deltas.push(delta), sleep: async value => waits.push(value), fetcher: async () => {
    requests++;
    return requests < 3 ? Response.json({ error: { message: 'This model is currently experiencing high demand.' } }, { status: 503 }) : new Response('data: {"candidates":[{"content":{"parts":[{"text":"Recovered answer"}]}}]}\n\n');
  } });
  assert.equal(requests, 3); assert.deepEqual(waits, [750, 1500]);
  assert.equal(text, 'Recovered answer'); assert.deepEqual(deltas, ['Recovered answer']);
  let failures = 0;
  await assert.rejects(generateAnswer({ key: 'synthetic', model: 'gemini-test', body: {}, onText() {}, sleep: async () => {}, fetcher: async () => { failures++; return Response.json({ error: { message: 'Service temporarily unavailable' } }, { status: 503 }); } }), /temporarily unavailable/);
  assert.equal(failures, 3);
});
