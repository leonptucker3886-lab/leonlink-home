// Fully synthesized sound effects and a small adaptive synth soundtrack. No audio files.
const NOTE = (m) => 440 * Math.pow(2, (m - 69) / 12);

export class GameAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.scene = 'none';
    this.stage = 0;
    this.intensity = 0;
    this.paused = false;
    this.step = 0;
    this.nextTime = 0;
    this._throttles = {};
    this._timer = null;
  }

  init() {
    if (this.ctx) { this.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      const c = this.ctx;
      this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 0.9; this.master.connect(c.destination);
      this.sfx = c.createGain(); this.sfx.gain.value = 0.85; this.sfx.connect(this.master);
      this.music = c.createGain(); this.music.gain.value = 0; this.music.connect(this.master);
      // gentle bus compression for punch
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 20; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.2;
      this.music.disconnect(); this.music.connect(comp); comp.connect(this.master);
      const len = c.sampleRate * 1.2;
      this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this._timer = setInterval(() => this._schedule(), 45);
      this.resume();
    } catch (e) { this.ctx = null; }
  }

  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); }
  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.03);
  }
  setPaused(p) {
    this.paused = p;
    if (this.music) this.music.gain.setTargetAtTime(p ? 0.12 : this._musicLevel(), this.ctx.currentTime, 0.15);
  }
  _musicLevel() { return this.scene === 'title' ? 0.6 : this.scene === 'game' ? 0.72 : this.scene === 'win' ? 0.85 : 0.25; }
  setScene(scene, stage = 0) {
    this.scene = scene; this.stage = stage; this.step = 0; this.intensity = 0;
    if (!this.ctx) return;
    this.nextTime = this.ctx.currentTime + 0.08;
    this.music.gain.setTargetAtTime(this._musicLevel(), this.ctx.currentTime, 0.3);
  }
  setIntensity(v) { this.intensity = v; }

  _ok(name, ms) {
    if (!this.ctx || this.muted) return false;
    const now = performance.now();
    if (now - (this._throttles[name] || 0) < ms) return false;
    this._throttles[name] = now; return true;
  }

  // ---------- synth primitives ----------
  _env(gainNode, t, attack, peak, decay, sustain = 0.0001, hold = 0) {
    const g = gainNode.gain; g.cancelScheduledValues(t);
    g.setValueAtTime(0.0001, t); g.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
    if (hold > 0) g.setValueAtTime(Math.max(0.0002, peak), t + attack + hold);
    g.exponentialRampToValueAtTime(Math.max(0.0001, sustain), t + attack + hold + decay);
  }
  _osc(type, f0, f1, dur, peak, opt = {}) {
    const c = this.ctx, t = (opt.when ?? c.currentTime) + (opt.delay ?? 0);
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(Math.max(20, f0), t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain();
    let node = o;
    if (opt.filter) {
      const f = c.createBiquadFilter(); f.type = opt.filter; f.frequency.setValueAtTime(opt.cutoff ?? 600, t); f.Q.value = opt.q ?? 0.8;
      if (opt.cutoffTo) f.frequency.exponentialRampToValueAtTime(Math.max(30, opt.cutoffTo), t + dur);
      node.connect(f); node = f;
    }
    node.connect(g); g.connect(opt.dest || this.sfx);
    this._env(g, t, opt.attack ?? 0.005, peak, opt.release ?? dur, opt.sustain ?? 0.0001, opt.hold ?? 0);
    o.start(t); o.stop(t + dur + (opt.tail ?? 0.08));
    return { o, g };
  }
  _noise(dur, peak, opt = {}) {
    const c = this.ctx, t = (opt.when ?? c.currentTime) + (opt.delay ?? 0);
    const src = c.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
    const f = c.createBiquadFilter(); f.type = opt.filter ?? 'lowpass';
    f.frequency.setValueAtTime(opt.cutoff ?? 900, t); f.Q.value = opt.q ?? 0.7;
    if (opt.cutoffTo) f.frequency.exponentialRampToValueAtTime(Math.max(30, opt.cutoffTo), t + dur);
    const g = c.createGain();
    src.connect(f); f.connect(g); g.connect(opt.dest || this.sfx);
    this._env(g, t, opt.attack ?? 0.004, peak, opt.release ?? dur, opt.sustain ?? 0.0001, opt.hold ?? 0);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.1);
  }

  // ---------- gameplay sfx ----------
  punch() {
    if (!this._ok('punch', 45)) return;
    this._noise(0.16, 0.45, { filter: 'bandpass', cutoff: 720, cutoffTo: 180, q: 0.8 });
    this._osc('sine', 135, 42, 0.2, 0.75, { filter: 'lowpass', cutoff: 300 });
  }
  kick() {
    if (!this._ok('kick', 55)) return;
    this._noise(0.22, 0.5, { filter: 'bandpass', cutoff: 380, cutoffTo: 120, q: 0.9 });
    this._osc('sine', 95, 32, 0.3, 0.9, { filter: 'lowpass', cutoff: 220 });
  }
  impact() {
    if (!this._ok('impact', 50)) return;
    this._noise(0.28, 0.55, { filter: 'lowpass', cutoff: 1400, cutoffTo: 240, q: 0.6 });
    this._noise(0.07, 0.3, { filter: 'highpass', cutoff: 2400 });
    this._osc('triangle', 78, 36, 0.28, 0.55);
  }
  smash() {
    if (!this._ok('smash', 80)) return;
    this._noise(0.75, 0.75, { filter: 'lowpass', cutoff: 900, cutoffTo: 110, q: 0.4 });
    this._osc('sine', 64, 26, 0.75, 0.95, { filter: 'lowpass', cutoff: 140 });
    this._noise(0.12, 0.4, { filter: 'bandpass', cutoff: 1800, delay: 0.05 });
  }
  collapse() {
    if (!this._ok('collapse', 120)) return;
    const t = this.ctx.currentTime;
    this._noise(1.9, 0.9, { filter: 'lowpass', cutoff: 600, cutoffTo: 55, q: 0.5, when: t, attack: 0.02, release: 1.9 });
    this._osc('sine', 52, 22, 1.7, 1.0, { filter: 'lowpass', cutoff: 110, when: t });
    for (let i = 0; i < 5; i++) this._noise(0.09, 0.24, { filter: 'bandpass', cutoff: 700 + Math.random() * 1800, when: t, delay: 0.15 + i * 0.22 + Math.random() * 0.12 });
  }
  land(strength = 1) {
    if (!this._ok('land', 80)) return;
    this._osc('sine', 88, 32, 0.25, 0.5 + 0.3 * strength, { filter: 'lowpass', cutoff: 260 });
    this._noise(0.2, 0.25 + 0.2 * strength, { filter: 'lowpass', cutoff: 500, cutoffTo: 120 });
  }
  slam() {
    if (!this._ok('slam', 80)) return;
    this._osc('sine', 72, 24, 0.9, 1.0, { filter: 'lowpass', cutoff: 150 });
    this._noise(0.9, 0.9, { filter: 'lowpass', cutoff: 1100, cutoffTo: 70, q: 0.5 });
    this._noise(0.2, 0.5, { filter: 'bandpass', cutoff: 1500 });
  }
  explosion(big = 1) {
    if (!this._ok('explosion', 60)) return;
    this._noise(0.55 + 0.2 * big, 0.8 * big, { filter: 'lowpass', cutoff: 1600, cutoffTo: 90, q: 0.5 });
    this._osc('sine', 90, 28, 0.45, 0.8 * big, { filter: 'lowpass', cutoff: 200 });
    this._noise(0.1, 0.35, { filter: 'highpass', cutoff: 2500 });
  }
  tankShot() {
    if (!this._ok('tankShot', 90)) return;
    this._noise(0.4, 0.65, { filter: 'lowpass', cutoff: 1000, cutoffTo: 100, q: 0.6 });
    this._osc('square', 120, 38, 0.32, 0.4, { filter: 'lowpass', cutoff: 260 });
  }
  rocket() {
    if (!this._ok('rocket', 90)) return;
    this._noise(0.5, 0.35, { filter: 'bandpass', cutoff: 700, cutoffTo: 2200, q: 1.5 });
  }
  gun() {
    if (!this._ok('gun', 70)) return;
    this._noise(0.07, 0.22, { filter: 'highpass', cutoff: 1300 });
    this._osc('square', 220, 80, 0.06, 0.14, { filter: 'lowpass', cutoff: 900 });
  }
  hurt() {
    if (!this._ok('hurt', 140)) return;
    this._osc('sawtooth', 125, 58, 0.3, 0.42, { filter: 'lowpass', cutoff: 480, cutoffTo: 180 });
    this._noise(0.18, 0.25, { filter: 'lowpass', cutoff: 600 });
  }
  roar() {
    if (!this._ok('roar', 600) || !this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    for (let k = 0; k < 2; k++) {
      const o = c.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(76 - k * 22, t); o.frequency.linearRampToValueAtTime(112 - k * 24, t + 0.25); o.frequency.exponentialRampToValueAtTime(48 - k * 10, t + 1.15);
      const lfo = c.createOscillator(); lfo.frequency.value = 24 + k * 7;
      const lg = c.createGain(); lg.gain.value = 9; lfo.connect(lg); lg.connect(o.frequency);
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(380, t); f.frequency.linearRampToValueAtTime(880, t + 0.35); f.frequency.linearRampToValueAtTime(240, t + 1.2);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.52 - k * 0.12, t + 0.09); g.gain.setValueAtTime(0.5 - k * 0.12, t + 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
      o.connect(f); f.connect(g); g.connect(this.sfx);
      o.start(t); lfo.start(t); o.stop(t + 1.35); lfo.stop(t + 1.35);
    }
    this._noise(1.15, 0.35, { filter: 'bandpass', cutoff: 420, cutoffTo: 190, q: 0.8, attack: 0.08, release: 1.15 });
  }
  gulp() {
    if (!this._ok('gulp', 80)) return;
    this._osc('sine', 330, 110, 0.16, 0.35, { when: this.ctx.currentTime, delay: 0.02 });
  }
  pickup() {
    if (!this._ok('pickup', 60)) return;
    const t = this.ctx.currentTime;
    [72, 76, 79, 84].forEach((m, i) => this._osc('triangle', NOTE(m), NOTE(m), 0.22, 0.2, { when: t, delay: i * 0.055, release: 0.25 }));
  }
  fury() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    this._noise(1.1, 0.5, { filter: 'bandpass', cutoff: 280, cutoffTo: 3200, q: 1.8, when: t, attack: 0.15 });
    this._osc('sawtooth', NOTE(45), NOTE(57), 0.9, 0.35, { filter: 'lowpass', cutoff: 900, cutoffTo: 3000, when: t, attack: 0.1 });
    this.roar();
  }
  shield() {
    if (!this._ok('shield', 140)) return;
    this._osc('sine', 820, 280, 0.25, 0.3, { filter: 'bandpass', cutoff: 900, q: 4 });
    this._noise(0.12, 0.2, { filter: 'bandpass', cutoff: 2600, q: 3 });
  }
  shieldDown() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._osc('sawtooth', 880, 70, 1.1, 0.45, { filter: 'bandpass', cutoff: 1800, cutoffTo: 180, q: 2.5, when: t });
    this._noise(0.9, 0.6, { filter: 'highpass', cutoff: 1200, cutoffTo: 250, when: t, delay: 0.05 });
    this._osc('sine', 70, 30, 0.8, 0.7, { when: t });
  }
  alarm() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      this._osc('sawtooth', 520, 660, 0.22, 0.16, { filter: 'lowpass', cutoff: 1400, when: t, delay: i * 0.32 });
      this._osc('sawtooth', 660, 520, 0.22, 0.16, { filter: 'lowpass', cutoff: 1400, when: t, delay: i * 0.32 + 0.16 });
    }
  }
  click() { if (!this.ctx) return; this._osc('triangle', 520, 660, 0.07, 0.14, { release: 0.09 }); }
  stageClear() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const seq = [57, 60, 64, 69, 72, 76, 81];
    seq.forEach((m, i) => {
      this._osc('sawtooth', NOTE(m), NOTE(m), 0.5, 0.15, { filter: 'lowpass', cutoff: 1500, cutoffTo: 500, when: t, delay: i * 0.11, release: 0.6 });
      this._osc('triangle', NOTE(m + 12), NOTE(m + 12), 0.35, 0.12, { when: t, delay: i * 0.11, release: 0.5 });
    });
    [45, 52, 57, 64].forEach(m => this._osc('sawtooth', NOTE(m), NOTE(m), 1.7, 0.12, { filter: 'lowpass', cutoff: 700, when: t, delay: 0.78, attack: 0.05, release: 1.8 }));
  }
  gameOver() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [69, 65, 62, 57, 50].forEach((m, i) => this._osc('sawtooth', NOTE(m), NOTE(m - 1), 0.55, 0.16, { filter: 'lowpass', cutoff: 900, cutoffTo: 300, when: t, delay: i * 0.22, release: 0.7 }));
  }

  // ---------- adaptive soundtrack ----------
  _schedule() {
    if (!this.ctx || this.scene === 'none' || this.scene === 'win' || this.paused) return;
    const bpm = this.scene === 'title' ? 84 : [100, 112, 94][this.stage] + Math.round(this.intensity * 10);
    const stepDur = 60 / bpm / 4;
    const now = this.ctx.currentTime;
    if (this.nextTime < now - 0.2) this.nextTime = now + 0.05;
    while (this.nextTime < now + 0.14) {
      this._playStep(this.step, this.nextTime, stepDur, bpm);
      this.step++;
      this.nextTime += stepDur;
    }
  }
  _playStep(step, t, sd, bpm) {
    const s = step % 16, bar = Math.floor(step / 16) % 4;
    const root = [45, 48, 43][this.stage] || 45;
    const chord = [0, 8, 3, 10][bar];
    const title = this.scene === 'title';
    const dest = this.music;
    const lvl = title ? 0.8 : 1;
    // pad at bar start
    if (s === 0) {
      const dur = sd * 16 * 0.96;
      [0, 3, 7, 12].forEach((iv, i) => {
        this._osc('sawtooth', NOTE(root + chord + 12 + iv), NOTE(root + chord + 12 + iv), dur, 0.036 * lvl, { dest, when: t, attack: 0.45, release: dur, sustain: 0.03, filter: 'lowpass', cutoff: 780 + i * 80, q: 0.5, tail: 0.3 });
      });
      if (title) return; // title: pads only on most steps
    }
    if (title) {
      if (s % 4 === 0) {
        const arp = [0, 7, 12, 3, 7, 12, 15, 12, 7, 3, 0, 7, 10, 12, 7, 3];
        const m = root + chord + 24 + arp[(step + bar * 3) % 16];
        this._osc('triangle', NOTE(m), NOTE(m), 0.55, 0.055, { dest, when: t, attack: 0.01, release: 0.7 });
        this._osc('sine', NOTE(m + 12), NOTE(m + 12), 0.4, 0.022, { dest, when: t, attack: 0.01, release: 0.5 });
      }
      return;
    }
    // drums
    if (s === 0 || s === 8 || (s === 10 && this.intensity > 0.35) || (s === 6 && this.intensity > 0.6)) {
      this._osc('sine', 145, 42, 0.18, 0.55, { dest, when: t, attack: 0.002, release: 0.2 });
      this._noise(0.03, 0.16, { dest, when: t, filter: 'highpass', cutoff: 1500 });
    }
    if (s === 4 || s === 12) {
      this._noise(0.16, 0.22, { dest, when: t, filter: 'bandpass', cutoff: 1700, q: 0.8, release: 0.18 });
      this._osc('triangle', 180, 120, 0.09, 0.12, { dest, when: t });
    }
    if (s % 2 === 1) this._noise(0.035, 0.075, { dest, when: t, filter: 'highpass', cutoff: 7200 });
    else if (s % 4 === 2) this._noise(0.025, 0.045, { dest, when: t, filter: 'highpass', cutoff: 8200 });
    // bass: driving eighths
    if (s % 2 === 0) {
      const bp = [0, 0, 12, 0, 7, 0, 10, 12][(s / 2) % 8];
      const f = NOTE(root + chord + bp - 12);
      this._osc('sawtooth', f, f, sd * 1.75, 0.15, { dest, when: t, attack: 0.006, release: sd * 1.6, filter: 'lowpass', cutoff: this.intensity > 0.5 ? 650 : 420, q: 2.2 });
      this._osc('square', f / 2, f / 2, sd * 1.6, 0.06, { dest, when: t, attack: 0.006, release: sd * 1.4, filter: 'lowpass', cutoff: 180 });
    }
    // arpeggio
    if (s % 2 === 0 || this.intensity > 0.4) {
      const arp = [0, 7, 12, 15, 12, 7, 3, 7, 12, 15, 19, 15, 12, 10, 7, 3];
      const m = root + chord + 24 + arp[(step + bar * 5) % 16];
      const g = (this.intensity > 0.4 ? 0.06 : 0.045) * (s % 2 === 0 ? 1 : 0.55);
      this._osc('square', NOTE(m), NOTE(m), sd * 0.9, g, { dest, when: t, attack: 0.004, release: sd * 1.2, filter: 'lowpass', cutoff: 2200 + this.intensity * 1600, q: 1.2 });
    }
    // danger stabs when HQ is exposed and all towers are nearly down
    if (this.intensity > 0.75 && (s === 0) && bar % 2 === 0) {
      this._osc('sawtooth', NOTE(root + 12), NOTE(root + 12), 0.7, 0.055, { dest, when: t, filter: 'lowpass', cutoff: 1800, cutoffTo: 500, release: 0.9 });
    }
  }
}
