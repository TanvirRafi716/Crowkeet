class ParakeetPCM extends AudioWorkletProcessor {
  constructor() {
    super();
    this.frame = new Int16Array(1600);
    this.index = 0;
    this.energy = 0;
    this.phase = 0;
    this.accumulator = 0;
    this.count = 0;
  }

  process(inputs) {
    const channels = inputs[0];
    if (!channels?.length) return true;
    for (let index = 0; index < channels[0].length; index++) {
      let sample = 0;
      for (const channel of channels) sample += channel[index] || 0;
      sample /= channels.length;
      this.accumulator += sample;
      this.count++;
      this.phase += 16000;
      if (this.phase < sampleRate) continue;
      this.phase -= sampleRate;
      sample = Math.max(-1, Math.min(1, this.accumulator / this.count));
      this.accumulator = 0;
      this.count = 0;
      this.frame[this.index++] = sample < 0 ? sample * 32768 : sample * 32767;
      this.energy += sample * sample;
      if (this.index === this.frame.length) {
        const buffer = this.frame.buffer;
        this.port.postMessage({ buffer, rms: Math.sqrt(this.energy / this.frame.length) }, [buffer]);
        this.frame = new Int16Array(1600);
        this.index = 0;
        this.energy = 0;
      }
    }
    return true;
  }
}
registerProcessor('parakeet-pcm', ParakeetPCM);
