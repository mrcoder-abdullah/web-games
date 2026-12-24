// All sounds are made in code with Web Audio, so there are no sound files to load.

const MASTER_VOLUME = 0.55;

function tone(ctx, out, { type = 'sine', from, to = from, start = 0, duration, volume }) {
  const begin = ctx.currentTime + start;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, begin);
  oscillator.frequency.exponentialRampToValueAtTime(to, begin + duration);
  gain.gain.setValueAtTime(0.0001, begin);
  gain.gain.exponentialRampToValueAtTime(volume, begin + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, begin + duration);
  oscillator.connect(gain).connect(out);
  oscillator.start(begin);
  oscillator.stop(begin + duration + 0.02);
}

const noiseLoops = new WeakMap();

/** One second of noise, made once and then repeated. Making it takes too long mid-game. */
function noiseLoop(ctx) {
  if (!noiseLoops.has(ctx)) {
    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    noiseLoops.set(ctx, buffer);
  }
  return noiseLoops.get(ctx);
}

/** A rush of filtered noise. `peak` is how far through (0 to 1) it is loudest. */
function whoosh(ctx, out, { from, to, duration, volume, peak = 0.1 }) {
  const begin = ctx.currentTime;
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = noiseLoop(ctx);
  source.loop = true;
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(from, begin);
  filter.frequency.exponentialRampToValueAtTime(to, begin + duration);
  gain.gain.setValueAtTime(0.0001, begin);
  gain.gain.exponentialRampToValueAtTime(volume, begin + duration * peak);
  gain.gain.exponentialRampToValueAtTime(0.0001, begin + duration);
  source.connect(filter).connect(gain).connect(out);
  source.start(begin);
  source.stop(begin + duration);
}

// One entry per event type from game.js.
export const SOUNDS = {
  drop(ctx, out) {
    tone(ctx, out, { from: 320, to: 170, duration: 0.1, volume: 0.2 });
  },

  // Small planets pop high, big ones low. Each combo step raises the pitch.
  merge(ctx, out, { level, multiplier }) {
    const pitch = 640 * 2 ** (-level / 5.5) * 2 ** ((multiplier - 1) / 6);
    tone(ctx, out, { from: pitch * 0.7, to: pitch * 1.5, duration: 0.14, volume: 0.5 });
    tone(ctx, out, { from: pitch * 2, start: 0.04, duration: 0.28, volume: 0.14 });
    if (level >= 6) {
      tone(ctx, out, { from: 130, to: 48, duration: 0.35, volume: 0.5 });
    }
  },

  blackHoleStart(ctx, out) {
    tone(ctx, out, { from: 150, to: 32, duration: 2.5, volume: 0.6 });
    tone(ctx, out, { type: 'sawtooth', from: 75, to: 38, duration: 2.4, volume: 0.12 });
    whoosh(ctx, out, { from: 250, to: 2400, duration: 2.6, volume: 0.45, peak: 0.75 });
  },

  swallow(ctx, out, { level }) {
    const pitch = 900 * 2 ** (-level / 5);
    tone(ctx, out, { from: pitch, to: pitch * 0.3, duration: 0.16, volume: 0.22 });
  },

  blackHoleEnd(ctx, out) {
    tone(ctx, out, { from: 90, to: 36, duration: 0.6, volume: 0.6 });
    for (const [i, note] of [523, 659, 784, 1047].entries()) {
      tone(ctx, out, { from: note, start: 0.05 + i * 0.07, duration: 0.4, volume: 0.16 });
    }
  },

  undo(ctx, out) {
    tone(ctx, out, { from: 260, to: 620, duration: 0.16, volume: 0.3 });
  },

  clearSmall(ctx, out) {
    whoosh(ctx, out, { from: 500, to: 5000, duration: 0.45, volume: 0.22, peak: 0.4 });
    for (const [i, note] of [784, 988, 1175, 1568].entries()) {
      tone(ctx, out, { from: note, start: i * 0.05, duration: 0.22, volume: 0.14 });
    }
  },

  rescue(ctx, out) {
    for (const [i, note] of [392, 523, 659, 784].entries()) {
      tone(ctx, out, { from: note, start: i * 0.08, duration: 0.3, volume: 0.25 });
    }
  },

  over(ctx, out) {
    for (const [i, note] of [392, 330, 262, 196].entries()) {
      tone(ctx, out, { type: 'triangle', from: note, start: i * 0.16, duration: 0.34, volume: 0.32 });
    }
  },
};

export class SoundPlayer {
  constructor({ enabled }) {
    this.enabled = enabled;
    this.ctx = null;
    this.out = null;
  }

  /** Browsers only allow sound after a click or tap, so call this from one. */
  unlock() {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return;
    if (!this.ctx) {
      this.ctx = new AudioContext();
      // Keeps many sounds at once from crackling.
      const limiter = this.ctx.createDynamicsCompressor();
      this.out = this.ctx.createGain();
      this.out.gain.value = MASTER_VOLUME;
      this.out.connect(limiter).connect(this.ctx.destination);
      noiseLoop(this.ctx);
    }
    this.ctx.resume().catch(() => {});
  }

  /** Freezes sounds in the middle, for pausing. unlock() carries on where they stopped. */
  suspend() {
    this.ctx?.suspend().catch(() => {});
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (this.out) this.out.gain.value = enabled ? MASTER_VOLUME : 0;
  }

  play(event) {
    if (!this.enabled || this.ctx?.state !== 'running') return;
    SOUNDS[event.type]?.(this.ctx, this.out, event);
  }
}
