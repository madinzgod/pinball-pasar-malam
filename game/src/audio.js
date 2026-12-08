// Tiny WebAudio synth for Pinball Pasar Malam: no audio files, every sound
// is an oscillator or filtered noise burst built at play time. The context
// is created lazily on the first user gesture, so autoplay rules never block.

let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return true;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);
    return true;
  } catch {
    return false;
  }
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || !master) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, vol, filterFreq, slideTo) {
  if (!ctx || !master) return;
  const t = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(filterFreq, t);
  if (slideTo) filter.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t + dur);
  filter.Q.value = 1.1;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t);
  src.stop(t + dur);
}

export const sfx = {
  bumper() { tone(180, 0.09, 'square', 0.5, 90); noiseBurst(0.06, 0.35, 900); },
  sling() { tone(320, 0.06, 'square', 0.35, 180); },
  flipper() { noiseBurst(0.04, 0.3, 2400); },
  rollover() { tone(880, 0.12, 'sine', 0.4, 1320); },
  target() { tone(520, 0.07, 'triangle', 0.45, 700); },
  ramp() { noiseBurst(0.35, 0.3, 500, 3200); },
  spinner() { tone(1200, 0.05, 'sine', 0.3, 1600); },
  launch() { noiseBurst(0.18, 0.4, 300, 1800); },
  drain() { tone(220, 0.4, 'sawtooth', 0.35, 55); },
  kickback() { tone(300, 0.15, 'square', 0.5, 900); },
  skillShot() { tone(660, 0.1, 'sine', 0.45); setTimeout(() => tone(990, 0.14, 'sine', 0.45), 90); },
  multiball() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'triangle', 0.4), i * 80));
  },
  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.4), i * 160));
  },
};
