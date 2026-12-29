// Synthesised sound: every noise is made with WebAudio, no audio files.
// A low ice rumble while a stone slides, brush swishes while sweeping,
// a granite clack on impact, and small chimes for scoring.

class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.slideGain = null;
    this.sweepGain = null;
  }

  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.slideGain = this.loopNoise(240, 'lowpass');
    this.sweepGain = this.loopNoise(2600, 'bandpass');
  }

  loopNoise(freq, type) {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {           // pinkish noise for ice
      const white = Math.random() * 2 - 1;
      last = last * 0.72 + white * 0.28;
      data[i] = last * 1.6;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer; src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type; filter.frequency.value = freq;
    const gain = ctx.createGain(); gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
    return gain;
  }

  /** Continuous slide + sweep levels, called once per frame. */
  setMotion(slideLevel, sweepLevel) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const m = this.muted ? 0 : 1;
    this.slideGain.gain.setTargetAtTime(slideLevel * 0.16 * m, t, 0.08);
    this.sweepGain.gain.setTargetAtTime(sweepLevel * 0.10 * m, t, 0.05);
  }

  tone(freq, dur, type = 'sine', vol = 0.16, when = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx, t = ctx.currentTime + when;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  release() { this.tone(320, 0.22, 'triangle', 0.10, 0, 140); }
  clack(strength) {
    const v = Math.min(0.5, 0.10 + strength / 700);
    this.tone(1180 + Math.random() * 240, 0.07, 'square', v * 0.35);
    this.tone(420, 0.11, 'triangle', v);
  }
  score(points) {
    const base = [523, 659, 784, 1047];
    for (let i = 0; i < Math.min(4, 1 + points); i++) {
      this.tone(base[i], 0.34, 'sine', 0.15, i * 0.11);
    }
  }
  turn() { this.tone(740, 0.12, 'sine', 0.07); }
  win() { [392, 523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.5, 'triangle', 0.16, i * 0.14)); }
  toggleMute() { this.muted = !this.muted; if (this.muted) this.setMotion(0, 0); return this.muted; }
}
