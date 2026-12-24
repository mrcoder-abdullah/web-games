// Calm background music, composed for this game and made in code, so there is no music file
// and no licence to keep track of. It is worked out once, away from the game, into a loop
// that then costs almost nothing to play.

export const MUSIC_VOLUME = 0.13;
const FADE_IN_SECONDS = 4;

// Half the usual rate: soft music has no high notes to lose, and it takes half the memory.
const SAMPLE_RATE = 22050;
const CHORD_SECONDS = 9;
// Played only once, before the loop. It holds the notes that end a round, so that they are
// still ringing when the loop starts, just as they are each time it comes round again.
export const LEAD_IN_SECONDS = 10;

// Notes as semitones above the D below middle C. The first is the bass.
const CHORDS = [
  [-24, 0, 4, 7, 14], // D
  [-27, -3, 0, 4, 11], // B minor
  [-19, -5, -1, 2, 9], // G
  [-29, -5, 2, 7, 11], // A, suspended
  [-20, -8, -1, 4, 7], // F sharp minor
  [-19, -5, 2, 6, 11], // G, with a raised fourth
];
export const LOOP_SECONDS = CHORDS.length * CHORD_SECONDS;

// Single high notes: seconds into the loop, and the note.
const BELLS = [
  [3, 26], [7.5, 21], [12, 24], [19.5, 23], [22, 28], [29, 19],
  [33.5, 26], [38, 24], [41, 31], [47, 23], [50.5, 28],
];

const frequency = (semitones) => 146.83 * 2 ** (semitones / 12);

function playNote(ctx, out, { type, note, detune = 0, pan = 0, start, attack, hold, release, volume }) {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency(note);
  oscillator.detune.value = detune;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + attack);
  gain.gain.setValueAtTime(volume, start + attack + hold);
  gain.gain.linearRampToValueAtTime(0, start + attack + hold + release);
  oscillator.connect(gain);
  // Older iPhones have no stereo panner.
  if (ctx.createStereoPanner) {
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;
    gain.connect(panner).connect(out);
  } else {
    gain.connect(out);
  }
  oscillator.start(start);
  oscillator.stop(start + attack + hold + release);
}

/** Works out the lead-in and the loop. The loop can be repeated without a gap or a click. */
export async function renderMusic() {
  const OfflineContext = window.OfflineAudioContext ?? window.webkitOfflineAudioContext;
  const length = (LEAD_IN_SECONDS + LOOP_SECONDS) * SAMPLE_RATE;
  const ctx = new OfflineContext(2, length, SAMPLE_RATE);

  const pads = ctx.createBiquadFilter();
  pads.type = 'lowpass';
  pads.frequency.value = 850;
  pads.connect(ctx.destination);

  const bells = ctx.createGain();
  const echo = ctx.createDelay(1);
  const echoVolume = ctx.createGain();
  echo.delayTime.value = 0.62;
  echoVolume.gain.value = 0.45;
  bells.connect(ctx.destination);
  bells.connect(echo);
  echo.connect(echoVolume).connect(echo);
  echoVolume.connect(ctx.destination);

  /** When a note starts: in the loop and, if it belongs to the end, also in the lead-in. */
  const startTimes = (seconds) =>
    [seconds + LEAD_IN_SECONDS, seconds + LEAD_IN_SECONDS - LOOP_SECONDS].filter((t) => t >= 0);

  CHORDS.forEach(([bass, ...notes], i) => {
    for (const start of startTimes(i * CHORD_SECONDS)) {
      const swell = { start, attack: 4, hold: 3.5, release: 6 };
      playNote(ctx, pads, { ...swell, type: 'sine', note: bass + 12, volume: 0.2 });
      playNote(ctx, pads, { ...swell, type: 'sine', note: bass, volume: 0.1 });
      notes.forEach((note, j) => {
        const pan = (j / (notes.length - 1)) * 1.2 - 0.6;
        // Two slightly different voices per note make it shimmer.
        const voice = { ...swell, type: 'triangle', note, volume: 0.07 };
        playNote(ctx, pads, { ...voice, detune: -5, pan });
        playNote(ctx, pads, { ...voice, detune: 5, pan: -pan });
      });
    }
  });
  BELLS.forEach(([seconds, note], i) => {
    for (const start of startTimes(seconds)) {
      const bell = { start, type: 'sine', attack: 0.02, hold: 0, pan: i % 2 ? 0.4 : -0.4 };
      playNote(ctx, bells, { ...bell, note, release: 3, volume: 0.05 });
      playNote(ctx, bells, { ...bell, note: note + 12, release: 1.2, volume: 0.012 });
    }
  });
  return ctx.startRendering();
}

export class Music {
  constructor({ enabled }) {
    this.enabled = enabled;
    this.ctx = null; // set once the player has started playing
    this.started = false;
  }

  /** Call with a context that is allowed to make sound, so after a click or tap. */
  start(ctx) {
    this.ctx = ctx;
    if (ctx && this.enabled && !this.started) this.begin();
  }

  async begin() {
    this.started = true;
    const { ctx } = this;
    try {
      const music = await renderMusic();
      const source = ctx.createBufferSource();
      this.volume = ctx.createGain();
      this.volume.gain.value = 0;
      source.buffer = music;
      source.loop = true;
      source.loopStart = LEAD_IN_SECONDS;
      source.loopEnd = LEAD_IN_SECONDS + LOOP_SECONDS;
      source.connect(this.volume).connect(ctx.destination);
      source.start(0, LEAD_IN_SECONDS);
      this.fadeIn();
    } catch {
      // The game is fine without music.
    }
  }

  fadeIn() {
    if (!this.volume || !this.enabled) return;
    const { gain } = this.volume;
    const now = this.ctx.currentTime;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(0, now);
    gain.linearRampToValueAtTime(MUSIC_VOLUME, now + FADE_IN_SECONDS);
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled && this.volume) {
      this.volume.gain.cancelScheduledValues(0);
      this.volume.gain.value = 0;
    }
    if (enabled && this.started) this.fadeIn();
    else this.start(this.ctx);
  }
}
