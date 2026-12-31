// skySynth.js — Improved Zero-dependency Web Audio API Reactive Soundscape
// Contemporary electronic / ambient melodic techno textures
// Improvements: precise lookahead scheduler, Convolver reverb, compressor,
// filter envelopes, cleaner routing, highpass feedback, subtle organic variation

export class SkySoundscape {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.comp = null;
    this.pump = null;
    this.delay = null;
    this.reverb = null;
    this.isPlaying = false;
    this.scheduler = null;
    this.step = 0;
    this.nextTickTime = 0;
    this.lfo = null;
    this.lfoGain = null;

    // D Dorian Pentatonic across registers
    this.scale = [
      73.42, 87.31, 98.00, 110.00, 130.81,
      146.83, 174.61, 196.00, 220.00, 261.63,
      293.66, 349.23, 392.00, 440.00, 523.25,
      587.33, 698.46, 783.99, 880.00, 1046.50
    ];

    this.activeStars = [];
    this.bpm = 80;
    this.tickInterval = 60 / this.bpm / 2; // 8th notes at 80 BPM → 0.375s
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    // Master chain: gain → compressor → pump → destination
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.35;

    this.comp = this.ctx.createDynamicsCompressor();
    this.comp.threshold.value = -16;
    this.comp.knee.value = 10;
    this.comp.ratio.value = 2.8;
    this.comp.attack.value = 0.004;
    this.comp.release.value = 0.22;

    this.pump = this.ctx.createGain();
    this.pump.gain.value = 1.0;

    this.master.connect(this.comp);
    this.comp.connect(this.pump);
    this.pump.connect(this.ctx.destination);

    // Stereo delay with highpass feedback
    this.delay = this.ctx.createDelay(1.2);
    this.delay.delayTime.value = 0.28;
    const delayFb = this.ctx.createGain();
    delayFb.gain.value = 0.42;
    const delayHP = this.ctx.createBiquadFilter();
    delayHP.type = 'highpass';
    delayHP.frequency.value = 280;
    const delayLP = this.ctx.createBiquadFilter();
    delayLP.type = 'lowpass';
    delayLP.frequency.value = 1600;

    this.delay.connect(delayLP);
    delayLP.connect(delayHP);
    delayHP.connect(delayFb);
    delayFb.connect(this.delay);
    this.delay.connect(this.master);

    // Convolver reverb (generated IR)
    this.reverb = this.ctx.createConvolver();
    this.reverb.buffer = this.createImpulse(1.8, 0.015);
    const reverbGain = this.ctx.createGain();
    reverbGain.gain.value = 0.28;
    this.reverb.connect(reverbGain);
    reverbGain.connect(this.master);

    // Global LFO (slow filter movement)
    this.lfo = this.ctx.createOscillator();
    this.lfo.frequency.value = 0.09;
    this.lfoGain = this.ctx.createGain();
    this.lfoGain.gain.value = 180;
    this.lfo.connect(this.lfoGain);
    this.lfo.start();
  }

  createImpulse(duration, decay) {
    const rate = this.ctx.sampleRate;
    const length = rate * duration;
    const impulse = this.ctx.createBuffer(2, length, rate);
    const left = impulse.getChannelData(0);
    const right = impulse.getChannelData(1);
    for (let i = 0; i < length; i++) {
      const n = i / length;
      const env = Math.pow(1 - n, 2.2) * Math.exp(-n * (1 / decay));
      left[i] = (Math.random() * 2 - 1) * env;
      right[i] = (Math.random() * 2 - 1) * env * 0.92;
    }
    return impulse;
  }

  updateSkyState(stars = []) {
    this.activeStars = stars.slice(0, 12).map((star, idx) => {
      const seed = this.hashStar(star.id || star.text || String(idx));
      const links = star.links?.length ?? star.degree ?? 0;
      const notes = Array.isArray(star.notes) && star.notes.length
        ? star.notes
        : [seed % 5, (seed >> 2) % 5, (seed >> 4) % 5];

      return {
        id: star.id ?? idx,
        links,
        notes,
        pan: typeof star.pan === 'number' ? Math.max(-1, Math.min(1, star.pan)) : ((seed % 200) / 100) - 1,
        weight: star.weight ?? 1.0,
        seed
      };
    });
  }

  setBPM(bpm) {
    this.bpm = Math.max(60, Math.min(140, bpm));
    this.tickInterval = 60 / this.bpm / 2;
  }

  start() {
    this.init();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.nextTickTime = this.ctx.currentTime + 0.05;
    this.schedule();
  }

  stop() {
    this.isPlaying = false;
    if (this.scheduler) clearTimeout(this.scheduler);
  }

  schedule() {
    if (!this.isPlaying) return;
    const lookahead = 0.12;
    while (this.nextTickTime < this.ctx.currentTime + lookahead) {
      this.tick(this.nextTickTime);
      this.nextTickTime += this.tickInterval;
    }
    this.scheduler = setTimeout(() => this.schedule(), 25);
  }

  tick(time) {
    if (!this.activeStars.length) return;

    // Soft sidechain pump on even steps
    if (this.step % 2 === 0) {
      this.pump.gain.cancelScheduledValues(time);
      this.pump.gain.setValueAtTime(0.58, time);
      this.pump.gain.exponentialRampToValueAtTime(1.0, time + 0.26);
    }

    this.activeStars.forEach((star, index) => {
      const interval = star.links >= 4 ? 6 : star.links >= 2 ? 4 : 8;
      if ((this.step + index) % interval !== 0) return;

      const rawNote = star.notes[Math.floor(this.step / interval) % star.notes.length];
      const degree = Math.abs(Math.round(rawNote)) % 5;
      const octaveOffset = star.links >= 4 ? 0 : star.links >= 2 ? 5 : 10;
      let freq = this.scale[Math.min(degree + octaveOffset, this.scale.length - 1)];

      // Subtle organic detune
      freq *= 1 + ((star.seed % 17) - 8) * 0.0008;

      const role = star.links >= 4 ? 'supersaw' : star.links >= 2 ? 'pluck' : 'fmbell';

      this.playVoice({
        freq,
        role,
        pan: star.pan,
        gain: (0.26 / Math.sqrt(this.activeStars.length)) * star.weight,
        time,
        seed: star.seed
      });
    });

    this.step++;
  }

  playVoice({ freq, role, pan, gain, time, seed }) {
    const panner = this.ctx.createStereoPanner();
    panner.pan.setValueAtTime(pan + ((seed % 7) - 3) * 0.02, time);

    const env = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';

    // LFO modulation on filter
    this.lfoGain.connect(filter.frequency);

    if (role === 'supersaw') {
      const detunes = [-18, -9, 0, 9, 18];
      detunes.forEach(d => {
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, time);
        osc.detune.setValueAtTime(d + ((seed % 11) - 5), time);
        osc.connect(filter);
        osc.start(time);
        osc.stop(time + 4.5);
      });
      filter.frequency.setValueAtTime(420, time);
      filter.frequency.exponentialRampToValueAtTime(680, time + 0.4);
      filter.frequency.exponentialRampToValueAtTime(380, time + 3.8);
      filter.Q.value = 0.65;
      env.gain.setValueAtTime(0.0001, time);
      env.gain.exponentialRampToValueAtTime(gain * 0.85, time + 0.55);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 4.2);
    } else if (role === 'pluck') {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);
      const noise = this.ctx.createBufferSource();
      const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.18, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.12;
      noise.buffer = buffer;
      noise.connect(filter);
      osc.connect(filter);
      osc.start(time);
      noise.start(time);
      osc.stop(time + 1.4);
      noise.stop(time + 0.12);
      filter.frequency.setValueAtTime(1600, time);
      filter.frequency.exponentialRampToValueAtTime(420, time + 0.35);
      filter.Q.value = 1.1;
      env.gain.setValueAtTime(0.0001, time);
      env.gain.exponentialRampToValueAtTime(gain, time + 0.025);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 1.25);
    } else {
      // FM bell
      const carrier = this.ctx.createOscillator();
      const modulator = this.ctx.createOscillator();
      const modGain = this.ctx.createGain();
      carrier.type = 'sine';
      modulator.type = 'sine';
      carrier.frequency.setValueAtTime(freq, time);
      modulator.frequency.setValueAtTime(freq * 2.48, time);
      modGain.gain.setValueAtTime(freq * 0.75, time);
      modGain.gain.exponentialRampToValueAtTime(freq * 0.15, time + 0.4);
      modulator.connect(modGain);
      modGain.connect(carrier.frequency);
      carrier.connect(filter);
      carrier.start(time);
      modulator.start(time);
      carrier.stop(time + 2.6);
      modulator.stop(time + 2.6);
      filter.frequency.setValueAtTime(2200, time);
      filter.frequency.exponentialRampToValueAtTime(900, time + 1.2);
      filter.Q.value = 0.45;
      env.gain.setValueAtTime(0.0001, time);
      env.gain.exponentialRampToValueAtTime(gain * 0.6, time + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 2.3);
    }

    filter.connect(env);
    env.connect(panner);
    // Dry
    panner.connect(this.master);
    // Sends
    panner.connect(this.delay);
    panner.connect(this.reverb);
  }

  hashStar(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
}
