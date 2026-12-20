window.NB = window.NB || {};

window.NB.SFX = {
  ctx: null,
  muted: false,
  activeVoices: 0,
  maxVoices: 16,
  timers: [],

  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  },

  clearTimers() {
    for (let i = 0; i < this.timers.length; i++) clearTimeout(this.timers[i]);
    this.timers.length = 0;
  },

  tone(freq, dur, type = 'sine', vol = 0.09, slide = 0) {
    if (this.muted || this.activeVoices >= this.maxVoices) return;
    try {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      o.connect(g);
      g.connect(this.ctx.destination);
      this.activeVoices++;
      o.onended = () => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
        try { o.disconnect(); g.disconnect(); } catch (e) {}
      };
      o.start(t);
      o.stop(t + dur + 0.01);
    } catch (e) {}
  },

  scheduleTone(delayMs, freq, dur, type, vol) {
    const id = setTimeout(() => {
      const idx = this.timers.indexOf(id);
      if (idx >= 0) this.timers.splice(idx, 1);
      this.tone(freq, dur, type, vol);
    }, delayMs);
    this.timers.push(id);
  },

  chop() { this.tone(240, 0.055, 'triangle', 0.1, -120); },
  pick() { this.tone(420, 0.055, 'sine', 0.07, 140); },
  drop() { this.tone(310, 0.055, 'sine', 0.07, -90); },
  dash() { this.tone(180, 0.11, 'sawtooth', 0.05, 220); },
  throwItem() { this.tone(360, 0.11, 'triangle', 0.08, 260); },
  ready() { this.tone(880, 0.13, 'sine', 0.09, 220); },
  serve() {
    this.tone(523, 0.1, 'triangle', 0.11);
    this.scheduleTone(80, 659, 0.1, 'triangle', 0.11);
    this.scheduleTone(160, 784, 0.18, 'triangle', 0.13);
  },
  fail() { this.tone(170, 0.24, 'sawtooth', 0.1, -60); },
  fire() { this.tone(760, 0.08, 'square', 0.05, -150); },
  portal() { this.tone(300, 0.15, 'sine', 0.09, 520); },
  wash() { this.tone(540, 0.075, 'sine', 0.06, 90); }
};
