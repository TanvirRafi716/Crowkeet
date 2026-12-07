import { bridge } from './bridge';
import type { Settings, Source } from './types';

interface Pipeline { stream: MediaStream; context: AudioContext; worklet: AudioWorkletNode; source: MediaStreamAudioSourceNode; silent: GainNode }

export class AudioCapture {
  private pipelines = new Map<Source, Pipeline>();
  private acquired = new Map<Source, MediaStream>();
  private contexts = new Set<AudioContext>();
  private stopped = false;
  private muted = false;
  private recovered = new Map<Source, AudioCapture>();
  private recovering = new Set<Source>();

  constructor(private onLevel: (source: Source, rms: number) => void, private onEnded: (source: Source) => void) {}

  async acquire(settings: Settings) {
    this.stopped = false;
    try {
      if (settings.systemAudio) {
        const capture = await navigator.mediaDevices.getDisplayMedia({
          video: { frameRate: 1 }, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        });
        capture.getVideoTracks().forEach(track => track.stop());
        if (!capture.getAudioTracks().length) { capture.getTracks().forEach(track => track.stop()); throw new Error('No system audio track was available. Disable system audio or choose a display with audio.'); }
        this.acquired.set('system', new MediaStream(capture.getAudioTracks()));
      }
      if (settings.microphone) {
        const constraints = { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 };
        let microphone: MediaStream;
        try {
          microphone = await navigator.mediaDevices.getUserMedia({ audio: { ...constraints, ...(settings.microphoneId ? { deviceId: { exact: settings.microphoneId } } : {}) } });
        } catch (error) {
          if (settings.microphoneId && error instanceof DOMException && ['NotFoundError', 'OverconstrainedError', 'NotReadableError'].includes(error.name)) microphone = await navigator.mediaDevices.getUserMedia({ audio: constraints });
          else throw error;
        }
        this.acquired.set('microphone', microphone);
      }
      if (this.stopped) { this.stop(); throw new Error('Audio startup was cancelled.'); }
      return [...this.acquired.keys()];
    } catch (error) { this.stop(); throw error; }
  }

  async start() {
    try {
      for (const [name, stream] of this.acquired) {
        if (this.stopped) throw new Error('Audio startup was cancelled.');
        const context = new AudioContext({ sampleRate: 16000 });
        this.contexts.add(context);
        await context.audioWorklet.addModule(new URL('./pcm-worklet.js', document.baseURI));
        if (this.stopped) throw new Error('Audio startup was cancelled.');
        const source = context.createMediaStreamSource(stream);
        const worklet = new AudioWorkletNode(context, 'parakeet-pcm');
        const silent = context.createGain();
        silent.gain.value = 0;
        worklet.port.onmessage = event => {
          if (this.stopped) return;
          this.onLevel(name, event.data.rms);
          bridge.sendAudio(name, new Uint8Array(event.data.buffer));
        };
        source.connect(worklet); worklet.connect(silent); silent.connect(context.destination);
        this.pipelines.set(name, { stream, context, worklet, source, silent });
        for (const track of stream.getAudioTracks()) track.onended = () => { if (!this.stopped) this.onEnded(name); };
        await context.resume();
      }
    } catch (error) { this.stop(); throw error; }
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    this.acquired.get('microphone')?.getAudioTracks().forEach(track => { track.enabled = !muted; });
    this.recovered.get('microphone')?.setMuted(muted);
  }

  async recover(source: Source, settings: Settings) {
    if (this.stopped || this.recovering.has(source)) return;
    this.recovering.add(source);
    const previous = this.pipelines.get(source);
    if (previous) {
      for (const track of previous.stream.getTracks()) { track.onended = null; track.stop(); }
      previous.worklet.port.onmessage = null;
      previous.source.disconnect(); previous.worklet.disconnect(); previous.silent.disconnect();
      await previous.context.close().catch(() => {}); this.contexts.delete(previous.context);
      this.pipelines.delete(source); this.acquired.delete(source);
    }
    this.recovered.get(source)?.stop();
    try {
      for (let attempt = 0; attempt < 3 && !this.stopped; attempt++) {
        const replacement = new AudioCapture(this.onLevel, this.onEnded);
        try {
          await replacement.acquire({ ...settings, microphone: source === 'microphone', systemAudio: source === 'system' });
          if (this.stopped) { replacement.stop(); return; }
          await replacement.start();
          if (this.stopped) { replacement.stop(); return; }
          replacement.setMuted(this.muted); this.recovered.set(source, replacement); return;
        } catch (error) {
          replacement.stop();
          if (this.stopped) return;
          if (attempt === 2 || /denied|notallowed|permission|activation/i.test(String(error))) throw error;
          await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
        }
      }
    } finally { this.recovering.delete(source); }
  }

  async checkDevices(settings: Settings) {
    if (this.stopped || !settings.microphone || this.recovering.has('microphone')) return;
    if (this.recovered.has('microphone')) { await this.recovered.get('microphone')!.checkDevices(settings); return; }
    const track = this.acquired.get('microphone')?.getAudioTracks()[0];
    if (!track) return;
    const devices = await navigator.mediaDevices.enumerateDevices();
    const defaultDevice = devices.find(device => device.kind === 'audioinput' && device.deviceId === 'default');
    if (settings.microphoneId ? !devices.some(device => device.deviceId === settings.microphoneId) : defaultDevice?.groupId && track.getSettings().groupId && defaultDevice.groupId !== track.getSettings().groupId) this.onEnded('microphone');
  }

  get isMuted() { return this.muted; }
  get isStopped() { return this.stopped; }

  stop() {
    this.stopped = true;
    for (const replacement of this.recovered.values()) replacement.stop();
    this.recovered.clear();
    for (const pipeline of this.pipelines.values()) {
      pipeline.worklet.port.onmessage = null;
      pipeline.worklet.disconnect(); pipeline.source.disconnect(); pipeline.silent.disconnect();
    }
    this.pipelines.clear();
    for (const context of this.contexts) if (context.state !== 'closed') void context.close().catch(() => {});
    this.contexts.clear();
    for (const stream of this.acquired.values()) stream.getTracks().forEach(track => { track.onended = null; track.stop(); });
    this.acquired.clear();
  }
}
