// NEON SALVAGE — synthesized sound effects.
// One clear job: every sound the game makes, built from WebAudio oscillators and
// filtered noise. No audio files, no network: the whole soundtrack is math.

export function createSoundBank() {
  let context = null;
  let master = null;
  let muted = false;

  function ensureContext() {
    if (context) return context;
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    context = new AudioContextClass();
    master = context.createGain();
    master.gain.value = 0.35;
    master.connect(context.destination);
    return context;
  }

  /** Unlock audio on the first user gesture (browsers block sound before one). */
  function unlock() {
    const ctx = ensureContext();
    if (ctx && ctx.state === 'suspended') void ctx.resume();
  }

  function tone({ frequency, endFrequency, duration, type, volume, delay = 0 }) {
    if (muted) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const startAt = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, startAt);
    if (endFrequency !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), startAt + duration);
    }
    gain.gain.setValueAtTime(0, startAt);
    gain.gain.linearRampToValueAtTime(volume, startAt + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(startAt);
    osc.stop(startAt + duration + 0.05);
  }

  function noise({ duration, volume, lowpass }) {
    if (muted) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start();
  }

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted: () => muted,
    /** Short laser zap when the skiff fires. */
    shoot() {
      tone({ frequency: 880, endFrequency: 220, duration: 0.09, type: 'square', volume: 0.12 });
    },
    /** Rising two-note chime when a Lumen Core is collected; pitch climbs with the combo. */
    pickup(combo) {
      const base = 520 + Math.min(combo, 8) * 60;
      tone({ frequency: base, duration: 0.12, type: 'sine', volume: 0.22 });
      tone({ frequency: base * 1.5, duration: 0.16, type: 'sine', volume: 0.18, delay: 0.06 });
    },
    /** Crunch + low thud when a drone is destroyed. */
    explosion() {
      noise({ duration: 0.28, volume: 0.3, lowpass: 900 });
      tone({ frequency: 160, endFrequency: 40, duration: 0.3, type: 'sawtooth', volume: 0.2 });
    },
    /** Harsh buzz + thud when the skiff hits a mine. */
    hit() {
      tone({ frequency: 220, endFrequency: 55, duration: 0.35, type: 'sawtooth', volume: 0.28 });
      noise({ duration: 0.2, volume: 0.25, lowpass: 600 });
    },
    /** Three-note fanfare when a wave is cleared. */
    waveClear() {
      [523, 659, 784].forEach((frequency, i) => {
        tone({ frequency, duration: 0.18, type: 'triangle', volume: 0.2, delay: i * 0.09 });
      });
    },
    /** Low descending phrase for the game-over screen. */
    gameOver() {
      [392, 330, 262, 196].forEach((frequency, i) => {
        tone({ frequency, duration: 0.3, type: 'triangle', volume: 0.2, delay: i * 0.16 });
      });
    },
  };
}
