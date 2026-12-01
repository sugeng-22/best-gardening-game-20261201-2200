// All the sound in the game, made with WebAudio and nothing else: short
// oscillator blips and a filtered noise burst for the watering can. No audio
// files, no network. The context starts on the first user gesture; until then
// every call is a silent no-op. M mutes everything.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const t0 = ac.currentTime + when;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      // A browser that refuses audio must never break the game.
    }
  }

  function waterNoise() {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const dur = 0.35;
      const buffer = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) * 0.5;
      }
      const src = ac.createBufferSource();
      src.buffer = buffer;
      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 2400;
      const gain = ac.createGain();
      gain.gain.value = 0.25;
      src.connect(filter).connect(gain).connect(ac.destination);
      src.start();
    } catch {
      // Silent is fine.
    }
  }

  return {
    unlock() { ensure(); },
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    plant() { tone(520, 0.09, 'triangle', 0.18); tone(780, 0.12, 'triangle', 0.14, 0.07); },
    water() { waterNoise(); tone(300, 0.25, 'sine', 0.08, 0, 180); },
    harvest() { tone(660, 0.1, 'sine', 0.2); tone(880, 0.12, 'sine', 0.2, 0.08); tone(1320, 0.18, 'sine', 0.16, 0.16); },
    coin() { tone(990, 0.08, 'square', 0.08); tone(1320, 0.14, 'square', 0.08, 0.07); },
    day() { tone(392, 0.14, 'triangle', 0.15); tone(523, 0.2, 'triangle', 0.15, 0.12); },
    error() { tone(160, 0.16, 'sawtooth', 0.1, 0, 110); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.18, i * 0.13)); },
  };
}
