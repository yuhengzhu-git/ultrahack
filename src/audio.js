(() => {
  const UH = (window.UH = window.UH || {});

  class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = 0;
    this.musicStep = 0;
    this.era = 'present';
    this.inBoss = false;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  setEra(era, inBoss = false) {
    this.era = era;
    this.inBoss = inBoss;
  }

  _canPlay() {
    return !this.muted && this.ctx && this.ctx.state === 'running';
  }

  _noiseBuffer(duration = 0.2) {
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  playSlash(combo = 0) {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this._noiseBuffer(0.14);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const baseFreq = 950 + combo * 280;
    filter.frequency.setValueAtTime(baseFreq * 1.6, now);
    filter.frequency.exponentialRampToValueAtTime(baseFreq * 0.45, now + 0.13);
    filter.Q.value = 2.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    noise.connect(filter).connect(gain).connect(this.ctx.destination);
    noise.start(now);
    noise.stop(now + 0.14);

    // Metallic edge ring
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520 + combo * 110, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.09);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.06, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(og).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playHit(heavy = false) {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = heavy ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(heavy ? 180 : 250, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + (heavy ? 0.18 : 0.1));

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(heavy ? 0.28 : 0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.18 : 0.1));

    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);

    const noise = this.ctx.createBufferSource();
    noise.buffer = this._noiseBuffer(0.08);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.14, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    noise.connect(ng).connect(this.ctx.destination);
    noise.start(now);
    noise.stop(now + 0.08);
  }

  playBlock() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.1);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playParry() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    const freqs = [880, 1320, 1760];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.06, now + 0.28);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.14 / (idx + 1), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.31);
    });
  }

  playBreak(material = 'glass') {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this._noiseBuffer(0.28);
    const filter = this.ctx.createBiquadFilter();
    filter.type = material === 'glass' ? 'highpass' : 'bandpass';
    filter.frequency.value = material === 'glass' ? 2200 : 480;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
    noise.connect(filter).connect(g).connect(this.ctx.destination);
    noise.start(now);
    noise.stop(now + 0.28);

    if (material === 'glass') {
      [1800, 2450, 3100].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.025);
        const og = this.ctx.createGain();
        og.gain.setValueAtTime(0.07, now + i * 0.025);
        og.gain.exponentialRampToValueAtTime(0.001, now + i * 0.025 + 0.14);
        osc.connect(og).connect(this.ctx.destination);
        osc.start(now + i * 0.025);
        osc.stop(now + i * 0.025 + 0.15);
      });
    }
  }

  playShot(laser = false) {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = laser ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(laser ? 1120 : 420, now);
    osc.frequency.exponentialRampToValueAtTime(laser ? 210 : 75, now + (laser ? 0.16 : 0.09));
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (laser ? 0.16 : 0.1));
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playJump() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.11);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  playDash() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this._noiseBuffer(0.15);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.14);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    noise.connect(filter).connect(g).connect(this.ctx.destination);
    noise.start(now);
    noise.stop(now + 0.15);
  }

  playPickup() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.075);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.14, now + i * 0.075);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.25);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 0.26);
    });
  }

  playWarp(reverse = false) {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(reverse ? 880 : 90, now);
    osc1.frequency.exponentialRampToValueAtTime(reverse ? 140 : 1200, now + 1.8);
    osc2.frequency.setValueAtTime(reverse ? 440 : 180, now);
    osc2.frequency.exponentialRampToValueAtTime(reverse ? 523 : 60, now + 1.8);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(400, now);
    filter.frequency.exponentialRampToValueAtTime(4200, now + 1.4);
    filter.frequency.exponentialRampToValueAtTime(300, now + 1.9);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.22, now + 0.35);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.0);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(g).connect(this.ctx.destination);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 2.05);
    osc2.stop(now + 2.05);
  }

  playPlayerHurt() {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.22);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  updateMusic(dt, playing) {
    if (!playing || !this._canPlay()) return;
    const stepLen = this.inBoss ? 0.16 : this.era === 'future' ? 0.19 : 0.24;
    this.musicTimer += dt;
    if (this.musicTimer < stepLen) return;
    this.musicTimer -= stepLen;

    const now = this.ctx.currentTime;
    const presentBass = [73.42, 73.42, 87.31, 73.42, 65.41, 73.42, 98.0, 82.41];
    const futureBass = [65.41, 130.81, 77.78, 155.56, 87.31, 174.61, 98.0, 146.83];
    const bossBass = [55.0, 110.0, 65.41, 130.81, 73.42, 146.83, 82.41, 110.0];
    const pattern = this.inBoss ? bossBass : this.era === 'future' ? futureBass : presentBass;

    const freq = pattern[this.musicStep % pattern.length];
    const osc = this.ctx.createOscillator();
    osc.type = this.era === 'future' || this.inBoss ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = this.era === 'future' ? 680 : 380;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.038, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + stepLen * 0.9);

    osc.connect(filter).connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + stepLen * 0.95);

    // Subtle hi-hat pulse on off-beats
    if (this.musicStep % 2 === 1) {
      const n = this.ctx.createBufferSource();
      n.buffer = this._noiseBuffer(0.03);
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6500;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.018, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
      n.connect(hp).connect(ng).connect(this.ctx.destination);
      n.start(now);
      n.stop(now + 0.035);
    }

    this.musicStep++;
  }
}

  UH.sound = new SoundEngine();
})();
