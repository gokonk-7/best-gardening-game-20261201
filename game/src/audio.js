// Synthesised sound: tiny WebAudio blips and a splash of noise, no audio files. The
// context is created on the first user gesture (browsers refuse sound before one), and
// every call is a no-op until then, so screenshot scenes stay silent.

export function createAudio() {
  let context = null;
  let unlocked = false;

  function unlock() {
    if (unlocked) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      context = new AudioContext();
      unlocked = true;
    } catch {
      // Sound is garnish: a game without it still plays.
    }
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (!unlocked || !context) return;
    try {
      const now = context.currentTime;
      const osc = context.createOscillator();
      const amp = context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
      amp.gain.setValueAtTime(gain, now);
      amp.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(amp);
      amp.connect(context.destination);
      osc.start(now);
      osc.stop(now + dur);
    } catch {
      // Ignore a sound that fails to play.
    }
  }

  function splash() {
    if (!unlocked || !context) return;
    try {
      const now = context.currentTime;
      const length = Math.floor(context.sampleRate * 0.25);
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = context.createBufferSource();
      source.buffer = buffer;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1200;
      const amp = context.createGain();
      amp.gain.setValueAtTime(0.25, now);
      amp.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      source.connect(filter);
      filter.connect(amp);
      amp.connect(context.destination);
      source.start(now);
    } catch {
      // Ignore a sound that fails to play.
    }
  }

  return {
    unlock,
    plant() { tone(420, 0.12, 'triangle', 0.2, 640); },
    water() { splash(); },
    harvest() { tone(660, 0.1, 'sine', 0.22); tone(880, 0.16, 'sine', 0.22); },
    coin() { tone(990, 0.09, 'square', 0.12); tone(1320, 0.14, 'square', 0.1); },
    fail() { tone(180, 0.15, 'sawtooth', 0.08, 120); },
    day() { tone(523, 0.12, 'triangle', 0.18); tone(659, 0.12, 'triangle', 0.18); tone(784, 0.2, 'triangle', 0.18); },
  };
}
