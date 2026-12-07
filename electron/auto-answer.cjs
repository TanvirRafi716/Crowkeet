function acceptsSource(settings, source) {
  return settings.autoAnswer && ['microphone', 'system'].includes(source)
    && (settings.autoAnswerSource === 'both' || settings.autoAnswerSource === source);
}

class AutoAnswerQueue {
  constructor({ ready, answer, onError, delay = 1200 }) {
    Object.assign(this, { ready, answer, onError, delay });
    this.pending = null;
  }

  enqueue(sessionId, turn) {
    if (this.pending?.sessionId !== sessionId) this.cancel();
    this.pending ||= { sessionId, turns: [] };
    this.pending.turns.push(turn);
    this.pending.turns = this.pending.turns.slice(-12);
    this.touch();
  }

  touch() {
    if (!this.pending) return;
    this.dueAt = Date.now() + this.delay;
    this.resume();
  }

  resume() {
    clearTimeout(this.timer);
    if (!this.pending) return;
    this.timer = setTimeout(() => this.flush(), Math.max(0, Math.max(this.dueAt, this.notBefore || 0) - Date.now()));
  }

  defer(milliseconds) { this.notBefore = Date.now() + milliseconds; this.resume(); }

  async flush() {
    const pending = this.pending;
    if (!pending || !this.ready(pending.sessionId)) return;
    this.pending = null;
    try { await this.answer(pending); }
    catch (error) { this.onError(error); }
  }

  cancel() {
    clearTimeout(this.timer);
    this.pending = null;
  }
}

module.exports = { AutoAnswerQueue, acceptsSource };
