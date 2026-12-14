// Tiny Web Audio synth: chiptune SFX + a step-sequenced soundtrack. No assets.

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

const SONGS = {
  title: { bpm: 84, root: 57, prog: [[0, 'm'], [-4, 'M'], [3, 'M'], [-2, 'M']], arpEvery: 2, drums: 0, wave: 'triangle' },
  campus: { bpm: 100, root: 57, prog: [[0, 'm'], [-4, 'M'], [3, 'M'], [-2, 'M']], arpEvery: 2, drums: 1, wave: 'square' },
  factory: { bpm: 124, root: 52, prog: [[0, 'm'], [-4, 'M'], [-2, 'M'], [-5, 'm']], arpEvery: 1, drums: 2, wave: 'square' },
  kennedy: { bpm: 112, root: 48, prog: [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']], arpEvery: 1, drums: 1, wave: 'square' },
  night: { bpm: 118, root: 50, prog: [[0, 'm'], [-4, 'M'], [-2, 'M'], [-5, 'M']], arpEvery: 1, drums: 2, wave: 'sawtooth' },
  cloud: { bpm: 122, root: 54, prog: [[0, 'm'], [-4, 'M'], [3, 'M'], [-2, 'M']], arpEvery: 1, drums: 2, wave: 'square' },
  boss: { bpm: 150, root: 50, prog: [[0, 'm'], [0, 'm'], [-4, 'M'], [-5, 'M']], arpEvery: 1, drums: 3, wave: 'sawtooth' },
  end: { bpm: 100, root: 48, prog: [[0, 'M'], [5, 'M'], [9, 'm'], [7, 'M']], arpEvery: 1, drums: 1, wave: 'triangle' },
};

const ARP = [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 0, 2, 1, 3];
const LEAD = [[0, 3, 3], [3, 2, 2], [6, 1, 2], [10, 2, 2], [12, 3, 4]];

class Synth {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem('tm-muted') === '1';
    this.song = null;
    this.step = 0;
    this.nextTime = 0;
    this.timer = null;
  }

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.55;
    this.master.connect(ctx.destination);
    this.sfxBus = ctx.createGain(); this.sfxBus.gain.value = 0.55; this.sfxBus.connect(this.master);
    this.musicBus = ctx.createGain(); this.musicBus.gain.value = 0.2;
    this.analyser = ctx.createAnalyser(); this.analyser.fftSize = 256;
    this.musicBus.connect(this.analyser); this.analyser.connect(this.master);
    const len = ctx.sampleRate;
    this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    if (this.pendingSong) this.music(this.pendingSong);
  }

  setMuted(m) {
    this.muted = m;
    localStorage.setItem('tm-muted', m ? '1' : '0');
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.55, this.ctx.currentTime, 0.02);
  }
  toggleMute() { this.setMuted(!this.muted); return this.muted; }

  tone(freq, dur, o = {}) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = (o.when ?? ctx.currentTime) + 0.001;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(freq, t);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.slide), t + dur);
    const v = o.vol ?? 0.2;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + (o.attack ?? 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(o.dest || this.sfxBus);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  noise(dur, o = {}) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = (o.when ?? ctx.currentTime) + 0.001;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = o.filter || 'lowpass';
    f.frequency.setValueAtTime(o.freq || 2000, t);
    if (o.freqTo) f.frequency.exponentialRampToValueAtTime(o.freqTo, t + dur);
    f.Q.value = o.q || 1;
    const g = ctx.createGain(); const v = o.vol ?? 0.2;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(o.dest || this.sfxBus);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
  }

  sfx(name) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    switch (name) {
      case 'jump': this.tone(280, 0.12, { slide: 620, vol: 0.14 }); break;
      case 'djump': this.tone(420, 0.14, { slide: 980, vol: 0.13 }); this.noise(0.1, { filter: 'highpass', freq: 3000, vol: 0.06 }); break;
      case 'land': this.noise(0.06, { freq: 500, vol: 0.12 }); break;
      case 'swing': this.noise(0.13, { filter: 'bandpass', freq: 600, freqTo: 2600, q: 2, vol: 0.22 }); break;
      case 'hit': this.tone(200, 0.1, { slide: 60, vol: 0.18 }); this.noise(0.07, { freq: 3000, vol: 0.14 }); break;
      case 'kill': this.tone(600, 0.08, { slide: 1200, vol: 0.12 }); this.tone(900, 0.1, { slide: 1800, vol: 0.1, when: t + 0.06 }); break;
      case 'hurt': this.tone(240, 0.28, { type: 'sawtooth', slide: 70, vol: 0.2 }); this.noise(0.15, { freq: 1200, vol: 0.12 }); break;
      case 'pickup': [880, 1175, 1568].forEach((f, i) => this.tone(f, 0.09, { type: 'triangle', vol: 0.16, when: t + i * 0.05 })); break;
      case 'heart': [660, 880, 1320].forEach((f, i) => this.tone(f, 0.1, { type: 'triangle', vol: 0.16, when: t + i * 0.06 })); break;
      case 'checkpoint': [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.12, { vol: 0.1, when: t + i * 0.07 })); break;
      case 'blip': this.tone(880 + Math.random() * 60, 0.025, { vol: 0.035 }); break;
      case 'open': this.tone(440, 0.08, { slide: 880, vol: 0.08 }); break;
      case 'close': this.tone(700, 0.06, { slide: 350, vol: 0.06 }); break;
      case 'dash': this.noise(0.18, { filter: 'highpass', freq: 1500, vol: 0.14 }); this.tone(200, 0.12, { slide: 900, vol: 0.08 }); break;
      case 'charge': this.tone(220, 0.45, { type: 'sine', slide: 660, vol: 0.12 }); break;
      case 'spin': this.noise(0.3, { filter: 'bandpass', freq: 400, freqTo: 3000, q: 3, vol: 0.28 }); this.tone(150, 0.25, { slide: 600, vol: 0.12 }); break;
      case 'bosshit': this.tone(130, 0.14, { slide: 50, vol: 0.22 }); this.noise(0.1, { freq: 1800, vol: 0.18 }); break;
      case 'explode': this.noise(0.7, { freq: 900, freqTo: 80, vol: 0.38 }); this.tone(90, 0.5, { type: 'sine', slide: 30, vol: 0.3 }); break;
      case 'shoot': this.tone(760, 0.08, { slide: 300, vol: 0.07 }); break;
      case 'zap': this.tone(1400, 0.06, { slide: 2400, vol: 0.05, type: 'triangle' }); break;
      case 'laser': this.tone(110, 0.5, { type: 'sawtooth', vol: 0.12 }); this.tone(220, 0.5, { type: 'square', vol: 0.05 }); break;
      case 'warn': [0, 0.18].forEach((d) => this.tone(1046, 0.12, { vol: 0.08, when: t + d })); break;
      case 'slam': this.noise(0.35, { freq: 400, vol: 0.35 }); this.tone(70, 0.3, { type: 'sine', slide: 35, vol: 0.35 }); break;
      case 'win': [523, 659, 784, 1046, 784, 1046].forEach((f, i) => this.tone(f, i > 3 ? 0.3 : 0.12, { vol: 0.12, when: t + i * 0.11 })); break;
      case 'rocket': this.noise(3.5, { freq: 200, freqTo: 1400, vol: 0.4 }); this.tone(60, 3, { type: 'sawtooth', slide: 120, vol: 0.12 }); break;
      case 'countdown': this.tone(660, 0.15, { vol: 0.12 }); break;
      case 'go': this.tone(1320, 0.4, { vol: 0.12 }); break;
      default: break;
    }
  }

  music(name) {
    this.pendingSong = name;
    if (!this.ctx) return;
    if (this.song && this.song.name === name) return;
    this.song = { name, ...SONGS[name] };
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.08;
    if (!this.timer) this.timer = setInterval(() => this.schedule(), 25);
  }
  stopMusic() {
    this.song = null; this.pendingSong = null;
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
  }

  schedule() {
    const s = this.song;
    if (!s || !this.ctx) return;
    const stepDur = 60 / s.bpm / 4;
    // a backgrounded tab throttles timers; skip ahead instead of playing the backlog
    if (this.nextTime < this.ctx.currentTime - 0.05) this.nextTime = this.ctx.currentTime + 0.02;
    while (this.nextTime < this.ctx.currentTime + 0.12) {
      this.playStep(s, this.step, this.nextTime, stepDur);
      this.step = (this.step + 1) % 64;
      this.nextTime += stepDur;
    }
  }

  playStep(s, step, t, sd) {
    const bar = Math.floor(step / 16), i = step % 16;
    const [off, q] = s.prog[bar];
    const root = s.root + off;
    const tones = [0, q === 'm' ? 3 : 4, 7, 12];
    const bus = this.musicBus;
    if (i % 8 === 0 || i === 6 || i === 14) this.tone(midi(root - 12), sd * (i % 8 === 0 ? 3 : 1.5), { type: 'triangle', vol: 0.5, dest: bus, when: t });
    if (i % s.arpEvery === 0) this.tone(midi(root + 12 + tones[ARP[i]]), sd * 0.9, { type: s.wave, vol: s.wave === 'sawtooth' ? 0.09 : 0.12, dest: bus, when: t });
    for (const [st, ti, len] of LEAD) {
      if (i === st && (bar + st) % 2 === 0) this.tone(midi(root + 24 + tones[ti % 4]), sd * len, { type: 'square', vol: 0.07, dest: bus, when: t, attack: 0.01 });
    }
    if (s.drums >= 1) {
      if (i === 0 || i === 8 || (s.drums >= 3 && i === 10)) this.tone(150, 0.14, { type: 'sine', slide: 40, vol: 0.7, dest: bus, when: t });
      if (i % 2 === 1 || s.drums >= 3) this.noise(0.03, { filter: 'highpass', freq: 7000, vol: 0.12, dest: bus, when: t });
    }
    if (s.drums >= 2 && (i === 4 || i === 12)) this.noise(0.12, { filter: 'bandpass', freq: 1800, vol: 0.35, dest: bus, when: t });
  }

  // 0..1 energy of the music, used by the OhSillyScope LED panel.
  waveform(out) {
    if (!this.analyser) return false;
    this.analyser.getByteTimeDomainData(out);
    return true;
  }
}

export const audio = new Synth();
