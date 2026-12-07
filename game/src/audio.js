// Starfall Frontier — tiny WebAudio bleeps, synthesised in code, no audio files.
// A soft chime for a discovery, a low thunk for a bump, a coin-like arpeggio
// for a sale. Silent until the player has pressed a key (browser autoplay rules).
let context = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

function ensureContext() {
  if (!context) {
    try {
      context = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      context = null;
    }
  }
  if (context && context.state === 'suspended') context.resume();
  return context;
}

function tone(freq, start, duration, type = 'sine', gain = 0.08) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ctx.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + duration);
}

export function playScan() {
  tone(660, 0, 0.18);
  tone(990, 0.12, 0.24);
}

export function playMine() {
  tone(220, 0, 0.1, 'square', 0.05);
  tone(180, 0.08, 0.12, 'square', 0.05);
}

export function playDock() {
  tone(523, 0, 0.15);
  tone(659, 0.12, 0.15);
  tone(784, 0.24, 0.3);
}

export function playHit() {
  tone(90, 0, 0.2, 'sawtooth', 0.1);
}

export function playWin() {
  [523, 659, 784, 1047].forEach((freq, i) => tone(freq, i * 0.14, 0.35));
}

export function playAnomaly() {
  tone(880, 0, 0.3, 'sine', 0.07);
  tone(1175, 0.18, 0.3, 'sine', 0.07);
  tone(587, 0.36, 0.5, 'triangle', 0.06);
}

export function unlockAudio() {
  ensureContext();
}
