window.NB = window.NB || {};

window.NB.SFX = {
  ctx: null,
  muted: false,
  init() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === 'suspended') this.ctx.resume();
  },
  tone(freq, dur, type = 'sine', vol = 0.09, slide = 0) {
    if (this.muted) return;
    try {
      this.init();
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g);
      g.connect(this.ctx.destination);
      o.start(t);
      o.stop(t + dur);
    } catch (e) {}
  },
  chop() { this.tone(240, 0.06, 'triangle', 0.11, -120); },
  pick() { this.tone(420, 0.06, 'sine', 0.07, 140); },
  drop() { this.tone(310, 0.06, 'sine', 0.07, -90); },
  dash() { this.tone(180, 0.12, 'sawtooth', 0.05, 220); },
  throwItem() { this.tone(360, 0.12, 'triangle', 0.08, 260); },
  ready() { this.tone(880, 0.14, 'sine', 0.1, 220); },
  serve() {
    this.tone(523, 0.1, 'triangle', 0.12);
    setTimeout(() => this.tone(659, 0.1, 'triangle', 0.12), 80);
    setTimeout(() => this.tone(784, 0.18, 'triangle', 0.14), 160);
  },
  fail() { this.tone(170, 0.25, 'sawtooth', 0.11, -60); },
  fire() { this.tone(760, 0.09, 'square', 0.06, -150); },
  portal() { this.tone(300, 0.16, 'sine', 0.09, 520); },
  wash() { this.tone(540, 0.08, 'sine', 0.06, 90); }
};
