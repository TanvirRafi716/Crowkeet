const { providerConfig, providerError } = require('./providers.cjs');

function pcmWave(bytes) {
  const data = Buffer.from(bytes);
  const header = Buffer.alloc(44);
  header.write('RIFF', 0); header.writeUInt32LE(36 + data.length, 4); header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(1, 22);
  header.writeUInt32LE(16000, 24); header.writeUInt32LE(32000, 28); header.writeUInt16LE(2, 32); header.writeUInt16LE(16, 34);
  header.write('data', 36); header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

class WhisperTranscriber {
  constructor({ provider, key, source, language, onTranscript, onStatus, fetcher = fetch, chunkBytes = 128000 }) {
    Object.assign(this, { provider: providerConfig(provider), key, source, language, onTranscript, onStatus, fetcher, chunkBytes });
    this.active = true; this.buffers = []; this.buffered = 0; this.queue = []; this.running = null; this.controller = new AbortController();
  }

  async start() {
    if (this.provider.type !== 'openai') throw new Error('Choose an OpenAI-compatible provider for Whisper transcription.');
    this.onStatus({ source: this.source, status: 'listening' });
  }

  send(bytes) {
    if (!this.active) return;
    const data = Buffer.from(bytes);
    if (!data.length || data.length > 64000 || data.length % 2) return;
    this.buffers.push(data); this.buffered += data.length;
    if (this.buffered >= this.chunkBytes) this.flush();
  }

  flush() {
    if (!this.buffered) return;
    const data = Buffer.concat(this.buffers); this.buffers = []; this.buffered = 0;
    let energy = 0;
    for (let index = 0; index < data.length; index += 2) energy += (data.readInt16LE(index) / 32768) ** 2;
    if (Math.sqrt(energy / (data.length / 2)) < 0.003) return;
    if (this.queue.length >= 2) {
      this.active = false; this.controller.abort(); this.queue = [];
      this.onStatus({ source: this.source, status: 'error', error: 'The transcription provider is too slow for live audio. Pause and choose a faster transcription model or server.' });
      return;
    }
    this.queue.push(data);
    if (!this.running) this.running = this.drain().finally(() => { this.running = null; });
  }

  async drain() {
    while (this.queue.length && !this.controller.signal.aborted) {
      const data = this.queue.shift();
      const body = new FormData();
      body.set('file', new Blob([pcmWave(data)], { type: 'audio/wav' }), 'audio.wav');
      body.set('model', this.provider.transcriptionModel);
      body.set('response_format', 'json');
      if (this.language && this.language !== 'auto') body.set('language', this.language.split('-')[0]);
      try {
        const response = await this.fetcher(`${this.provider.baseUrl}/audio/transcriptions`, { method: 'POST', headers: this.key ? { authorization: `Bearer ${this.key}` } : {}, body, signal: AbortSignal.any([this.controller.signal, AbortSignal.timeout(30000)]), redirect: 'error' });
        const result = await response.json();
        if (!response.ok) throw new Error(providerError(result.error || `Transcription returned HTTP ${response.status}.`, this.key));
        if (typeof result.text !== 'string') throw new Error('The transcription server returned no text field. Check its Whisper API compatibility.');
        if (result.text.trim() && !this.controller.signal.aborted) this.onTranscript(result.text.trim(), true);
      } catch (error) {
        if (!this.controller.signal.aborted) {
          this.active = false; this.queue = []; this.controller.abort();
          this.onStatus({ source: this.source, status: 'error', error: providerError(error, this.key) });
        }
      }
    }
  }

  async stop() {
    this.active = false; this.controller.abort(); this.buffers = []; this.buffered = 0; this.queue = [];
    await this.running?.catch(() => {});
  }
}

module.exports = { WhisperTranscriber, pcmWave };
