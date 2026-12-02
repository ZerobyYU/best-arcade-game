// Tiny WebAudio beeps, nothing else: every sound is one oscillator (or two) shaped by a
// gain envelope, so the game ships no audio files and makes no network request. The audio
// context is created on the first user gesture, as browsers require.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return context;
    }
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  /** One beep: `type` waveform, `from` to `to` Hz over `seconds`, at `volume`. */
  function beep(type, from, to, seconds, volume, delay = 0) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(to, 1), start + seconds);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    /** A shard caught: the pitch climbs with the combo, so a streak sounds like one. */
    catch(combo) {
      const base = 520 + Math.min(combo, 24) * 22;
      beep('sine', base, base * 1.6, 0.12, 0.22);
    },
    fire() {
      beep('square', 880, 220, 0.09, 0.1);
    },
    shatter() {
      beep('triangle', 320, 90, 0.16, 0.2);
      beep('sawtooth', 180, 60, 0.12, 0.08, 0.02);
    },
    hit() {
      beep('sine', 140, 40, 0.35, 0.4);
      beep('square', 90, 45, 0.2, 0.14, 0.02);
    },
    shield() {
      beep('sine', 660, 990, 0.14, 0.18);
      beep('sine', 990, 1320, 0.16, 0.14, 0.09);
    },
    wave() {
      beep('triangle', 440, 440, 0.1, 0.16);
      beep('triangle', 554, 554, 0.1, 0.16, 0.1);
      beep('triangle', 659, 659, 0.14, 0.16, 0.2);
    },
    over() {
      beep('triangle', 392, 392, 0.18, 0.2);
      beep('triangle', 311, 311, 0.18, 0.2, 0.18);
      beep('triangle', 233, 175, 0.4, 0.2, 0.36);
    },
  };
}
