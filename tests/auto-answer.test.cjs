const test = require('node:test');
const assert = require('node:assert/strict');
const { AutoAnswerQueue, acceptsSource } = require('../electron/auto-answer.cjs');
const { DEFAULTS, cleanSettings } = require('../electron/store.cjs');

test('automatic answers accept microphone and system speech by default and respect an explicit source', () => {
  assert.equal(DEFAULTS.autoAnswer, true);
  assert.equal(DEFAULTS.openOverlayOnStart, true);
  assert.equal(acceptsSource(DEFAULTS, 'microphone'), true);
  assert.equal(acceptsSource(DEFAULTS, 'system'), true);
  assert.equal(acceptsSource({ ...DEFAULTS, autoAnswerSource: 'system' }, 'microphone'), false);
  assert.equal(acceptsSource({ ...DEFAULTS, autoAnswerSource: 'microphone' }, 'system'), false);
  assert.equal(acceptsSource({ ...DEFAULTS, autoAnswer: false }, 'system'), false);
  assert.equal(acceptsSource(DEFAULTS, 'invalid'), false);
  assert.throws(() => cleanSettings({ autoAnswerSource: 'invalid' }));
});

test('speech fragments and interim speech postpone a single automatic answer until a pause', t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1000 });
  const answers = [];
  const queue = new AutoAnswerQueue({ ready: () => true, answer: pending => answers.push(pending), onError: assert.fail });
  queue.enqueue('session', { source: 'microphone', text: 'Explain' });
  t.mock.timers.tick(800);
  queue.touch();
  t.mock.timers.tick(800);
  queue.enqueue('session', { source: 'microphone', text: 'a closure.' });
  t.mock.timers.tick(1199);
  assert.equal(answers.length, 0);
  t.mock.timers.tick(1);
  assert.deepEqual(answers[0].turns.map(turn => turn.text), ['Explain', 'a closure.']);
  t.mock.timers.tick(5000);
  assert.equal(answers.length, 1);
});

test('a question arriving during generation is answered once the previous answer finishes', t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1000 });
  let busy = true;
  const answers = [];
  const queue = new AutoAnswerQueue({ ready: () => !busy, answer: pending => answers.push(pending), onError: assert.fail });
  queue.enqueue('session', { source: 'system', text: 'What about the next question?' });
  t.mock.timers.tick(1200);
  assert.equal(answers.length, 0);
  busy = false;
  queue.resume();
  t.mock.timers.tick(1);
  assert.equal(answers.length, 1);
  queue.resume();
  t.mock.timers.tick(1200);
  assert.equal(answers.length, 1);
});

test('pause cancels pending speech and switching sessions never mixes questions', t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1000 });
  const answers = [];
  const queue = new AutoAnswerQueue({ ready: () => true, answer: pending => answers.push(pending), onError: assert.fail });
  queue.enqueue('old', { text: 'Do not answer after pause.' });
  queue.cancel();
  t.mock.timers.tick(2000);
  assert.equal(answers.length, 0);
  queue.enqueue('old', { text: 'Old question' });
  queue.enqueue('new', { text: 'New question' });
  t.mock.timers.tick(1200);
  assert.deepEqual(answers, [{ sessionId: 'new', turns: [{ text: 'New question' }] }]);
});
