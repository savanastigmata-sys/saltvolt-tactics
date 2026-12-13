// Audio synth: every sound is a WebAudio oscillator, no files, no network.
let audioContext = null;
function ensureContext() {
  if (!audioContext) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioContext = new AC();
  }
  if (audioContext && audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}
function tone(freqFrom, freqTo, seconds, type, volume) {
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), now + seconds);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now); osc.stop(now + seconds + 0.02);
}
export const sfx = {
  select() { tone(660, 880, 0.08, 'sine', 0.08); },
  move() { tone(220, 330, 0.12, 'triangle', 0.07); },
  hit() { tone(180, 60, 0.18, 'sawtooth', 0.14); },
  miss() { tone(900, 500, 0.14, 'sine', 0.07); },
  surge() { tone(1200, 2400, 0.25, 'square', 0.06); tone(1800, 900, 0.25, 'sawtooth', 0.05); },
  crush() { tone(90, 40, 0.3, 'square', 0.18); },
  flood() { tone(300, 140, 0.35, 'sine', 0.1); },
  ping() { tone(1560, 1560, 0.2, 'sine', 0.09); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, f, 0.3, 'triangle', 0.12), i * 140)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, f * 0.9, 0.35, 'triangle', 0.12), i * 170)); },
};
