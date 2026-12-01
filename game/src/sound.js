// Synthesized WebAudio sounds — no audio files. A tiny helper builds short tones and
// filtered noise bursts; every game event gets its own little phrase.
export function createSound() {
  let audio = null;
  let muted = false;

  function ensure() {
    if (audio) return audio;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      audio = new Ctor();
    } catch {
      return null;
    }
    return audio;
  }

  function tone(freq, start, duration, type, volume) {
    const ctx = ensure();
    if (!ctx || muted) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
    gain.gain.setValueAtTime(0, ctx.currentTime + start);
    gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + start);
    osc.stop(ctx.currentTime + start + duration + 0.05);
  }

  function noise(start, duration, volume, filterFreq) {
    const ctx = ensure();
    if (!ctx || muted) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(ctx.currentTime + start);
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    /** A soft seed-drop thup. */
    plant() {
      tone(320, 0, 0.12, 'sine', 0.25);
      tone(180, 0.05, 0.14, 'sine', 0.2);
    },
    /** A splashy pour. */
    water() {
      noise(0, 0.35, 0.3, 1200);
      tone(520, 0.05, 0.1, 'sine', 0.08);
    },
    /** A bright harvest chime. */
    harvest() {
      tone(660, 0, 0.12, 'triangle', 0.25);
      tone(880, 0.08, 0.14, 'triangle', 0.25);
      tone(1320, 0.16, 0.2, 'triangle', 0.2);
    },
    /** Coins: two little dings. */
    coins() {
      tone(990, 0, 0.1, 'square', 0.12);
      tone(1320, 0.09, 0.16, 'square', 0.12);
    },
    /** A new day's chime. */
    day() {
      tone(523, 0, 0.14, 'triangle', 0.2);
      tone(784, 0.12, 0.2, 'triangle', 0.2);
    },
    /** A low buzz for a refused action. */
    deny() {
      tone(140, 0, 0.16, 'sawtooth', 0.12);
    },
    /** The festival fanfare. */
    fanfare() {
      for (const [freq, start] of [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36]]) {
        tone(freq, start, 0.3, 'triangle', 0.25);
      }
    },
  };
}
