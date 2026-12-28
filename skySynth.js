// skySynth.js — Zero-dependency Web Audio API Reactive Ambient Soundscape
export class SkySoundscape {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.delay = null;
    this.isPlaying = false;
    this.timer = null;
    this.step = 0;

    // D Dorian Pentatonic frequencies across 3 octaves (guaranteed consonant)
    this.scale = [
      146.83, 174.61, 196.00, 220.00, 261.63, // Low (Bass/Drones)
      293.66, 349.23, 392.00, 440.00, 523.25, // Mid (Plucks/Motifs)
      587.33, 698.46, 783.99, 880.00, 1046.50 // High (Sparkles)
    ];

    this.activeStars = [];
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    // Master Limiter/Gain to prevent clipping when many gossips combine
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.35;

    // Ambient Stereo-feel Delay (Space/Sky echo)
    this.delay = this.ctx.createDelay(2.0);
    this.delay.delayTime.value = 0.45;
    const feedback = this.ctx.createGain();
    feedback.gain.value = 0.42;
    const delayFilter = this.ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 1400;

    this.delay.connect(delayFilter);
    delayFilter.connect(feedback);
    feedback.connect(this.delay);

    this.master.connect(this.ctx.destination);
    this.delay.connect(this.master);
  }

  // Feed your current visible stars/gossips here whenever the sky updates
  updateSkyState(stars = []) {
    // Normalize whatever gossip/star format you use into safe musical parameters
    this.activeStars = stars.slice(0, 8).map((star, idx) => {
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

  start() {
    this.init();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    if (this.isPlaying) return;
    this.isPlaying = true;

    // Slow ambient pulse (80 BPM eighth-note grid = 375ms)
    this.timer = setInterval(() => this.tick(), 375);
  }

  stop() {
    this.isPlaying = false;
    if (this.timer) clearInterval(this.timer);
  }

  tick() {
    if (!this.activeStars.length) return;
    const now = this.ctx.currentTime;

    this.activeStars.forEach((star, index) => {
      // Call-and-response: stagger triggers so stars converse instead of colliding
      const interval = star.links >= 3 ? 8 : star.links >= 1 ? 4 : 6;
      if ((this.step + index) % interval !== 0) return;

      const rawNote = star.notes[Math.floor(this.step / interval) % star.notes.length];
      const degree = Math.abs(Math.round(rawNote)) % 5;

      // Constellation Role Assignment:
      // 3+ links (closed shape/cluster) -> Warm Bass Drone
      // 1-2 links (linked pair/line)    -> Mid Plucked Motif
      // 0 links (isolated star)         -> High Ethereal Bell
      const octaveOffset = star.links >= 3 ? 0 : star.links >= 1 ? 5 : 10;
      const freq = this.scale[degree + octaveOffset];

      this.playVoice({
        freq,
        role: star.links >= 3 ? 'pad' : star.links >= 1 ? 'pluck' : 'bell',
        pan: star.pan,
        gain: (0.18 / Math.sqrt(this.activeStars.length)) * star.weight,
        time: now
      });
    });

    this.step++;
  }

  playVoice({ freq, role, pan, gain, time }) {
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const panner = this.ctx.createStereoPanner();

    panner.pan.setValueAtTime(pan, time);

    if (role === 'pad') {
      osc.type = 'triangle';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, time);
      env.gain.setValueAtTime(0.0001, time);
      env.gain.exponentialRampToValueAtTime(gain * 1.3, time + 0.8);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 3.2);
      osc.start(time);
      osc.stop(time + 3.3);
    } else if (role === 'pluck') {
      osc.type = 'sine';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1200, time);
      env.gain.setValueAtTime(0.0001, time);
      env.gain.exponentialRampToValueAtTime(gain, time + 0.04);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 1.4);
      osc.start(time);
      osc.stop(time + 1.5);
    } else {
      osc.type = 'sine';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200, time);
      env.gain.setValueAtTime(0.0001, time);
      env.gain.exponentialRampToValueAtTime(gain * 0.7, time + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 1.9);
      osc.start(time);
      osc.stop(time + 2.0);
    }

    osc.frequency.setValueAtTime(freq, time);
    osc.connect(filter);
    filter.connect(env);
    env.connect(panner);
    panner.connect(this.master);
    panner.connect(this.delay);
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
