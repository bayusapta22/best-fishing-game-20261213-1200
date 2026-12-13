// Tiny WebAudio synth: every sound is made here, no audio files.
let ctx = null;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, gain = 0.1, freq = 900, delay = 0) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const buf = a.createBuffer(1, Math.max(1, a.sampleRate * dur), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = a.createGain(); g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(a.destination); src.start(t);
}
export const sfx = {
  cast() { noise(0.35, 0.05, 1600); tone(700, 0.3, 'sine', 0.03, 300); },
  splash(big = false) { noise(big ? 0.5 : 0.28, big ? 0.16 : 0.09, 700); tone(220, 0.25, 'sine', 0.05, 90); },
  nibble() { tone(980, 0.07, 'triangle', 0.05); },
  bite() { tone(1250, 0.12, 'square', 0.06); tone(1560, 0.16, 'square', 0.06, null, 0.1); },
  reel() { tone(1800 + Math.random() * 600, 0.04, 'square', 0.015); },
  strain() { tone(140, 0.18, 'sawtooth', 0.04, 110); },
  snap() { noise(0.2, 0.18, 2400); tone(900, 0.3, 'sawtooth', 0.06, 200); },
  coin() { tone(1320, 0.09, 'triangle', 0.08); tone(1760, 0.18, 'triangle', 0.08, null, 0.08); },
  caught(rare = false) {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.09, null, i * 0.11));
    if (rare) [1318, 1568, 2093].forEach((f, i) => tone(f, 0.4, 'sine', 0.08, null, 0.45 + i * 0.13));
  },
  dawn() { [392, 523, 659].forEach((f, i) => tone(f, 0.6, 'sine', 0.05, null, i * 0.22)); },
};
