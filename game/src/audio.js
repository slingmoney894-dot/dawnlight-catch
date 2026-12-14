// All sound is synthesised in the browser: water, birdsong, the bite bell,
// reel clicks and the catch chime. No audio files, no network.
export class LakeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambientNodes = [];
  }

  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startAmbient();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', gain = 0.2, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  noise(dur, filterFreq, gain = 0.2, type = 'lowpass', delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter(); filter.type = type; filter.frequency.value = filterFreq;
    const g = this.ctx.createGain(); g.gain.value = gain;
    src.connect(filter).connect(g).connect(this.master);
    src.start(t0);
  }

  startAmbient() {
    // Slow lapping water: looped filtered noise breathing on an LFO.
    const len = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = last * 0.98 + (Math.random() * 2 - 1) * 0.02; data[i] = last * 3; }
    const src = this.ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    const g = this.ctx.createGain(); g.gain.value = 0.16;
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.14;
    const lfoGain = this.ctx.createGain(); lfoGain.gain.value = 0.07;
    lfo.connect(lfoGain).connect(g.gain);
    src.connect(filter).connect(g).connect(this.master);
    src.start(); lfo.start();
    this.ambientNodes = [src, lfo];
    this.birdLoop();
  }

  birdLoop() {
    if (!this.ctx) return;
    const chirp = () => {
      if (!this.muted && Math.random() < 0.8) {
        const base = 2200 + Math.random() * 1400;
        this.tone(base, 0.16, 'sine', 0.045, base * 1.35);
        this.tone(base * 1.2, 0.12, 'sine', 0.035, base * 0.9, 0.18);
      }
      this.birdTimer = setTimeout(chirp, 2600 + Math.random() * 5200);
    };
    this.birdTimer = setTimeout(chirp, 1400);
  }

  cast() { this.noise(0.35, 1800, 0.12, 'bandpass'); }
  plop() { this.tone(420, 0.22, 'sine', 0.22, 110); this.noise(0.18, 700, 0.14); }
  nibble() { this.tone(980, 0.07, 'triangle', 0.08); }
  bite() { this.tone(1560, 0.35, 'sine', 0.22); this.tone(2340, 0.3, 'sine', 0.12, null, 0.02); }
  hook() { this.noise(0.2, 2400, 0.16, 'highpass'); this.tone(300, 0.18, 'triangle', 0.16, 520); }
  reelClick() { this.noise(0.03, 3200, 0.05, 'highpass'); }
  splash(big = false) { this.noise(big ? 0.55 : 0.3, 900, big ? 0.3 : 0.18); }
  snap() { this.noise(0.12, 3800, 0.25, 'highpass'); this.tone(180, 0.3, 'sawtooth', 0.08, 70); }
  coin() { this.tone(1320, 0.12, 'square', 0.06); this.tone(1760, 0.22, 'square', 0.06, null, 0.09); }
  caught() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.16, null, i * 0.11)); }
  buy() { this.coin(); this.tone(880, 0.25, 'triangle', 0.14, null, 0.16); }
  denied() { this.tone(220, 0.2, 'square', 0.07, 180); }
  bell() { this.tone(196, 2.4, 'sine', 0.16); this.tone(294, 1.8, 'sine', 0.07); this.tone(392, 1.2, 'sine', 0.04); }
}
