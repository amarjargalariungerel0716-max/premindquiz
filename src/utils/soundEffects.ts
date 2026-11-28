// Lightweight Web Audio API sound effects (no external audio assets required)
let audioCtx: AudioContext | null = null;
let soundEnabled = true;

export function isSoundEnabled(): boolean {
  return soundEnabled;
}

export function setSoundEnabled(enabled: boolean): void {
  soundEnabled = enabled;
}

function getContext(): AudioContext | null {
  if (!soundEnabled || typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq: number, duration: number, type: OscillatorType, gainVal: number, delay = 0) {
  const ctx = getContext();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainVal, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  } catch {
    // Ignore Web Audio errors on restricted devices
  }
}

export function playFlipSound(): void {
  playTone(520, 0.08, 'triangle', 0.07);
}

export function playSlideSound(): void {
  playTone(440, 0.06, 'sine', 0.05);
}

export function playCorrectSound(streak = 1): void {
  const boost = Math.min(streak - 1, 5) * 40;
  playTone(523.25 + boost, 0.11, 'triangle', 0.1, 0);
  playTone(659.25 + boost, 0.14, 'triangle', 0.1, 0.07);
}

export function playWrongSound(): void {
  playTone(210, 0.14, 'sawtooth', 0.06, 0);
  playTone(170, 0.18, 'sawtooth', 0.05, 0.09);
}

export function playVictorySound(): void {
  playTone(523.25, 0.12, 'triangle', 0.11, 0);
  playTone(659.25, 0.12, 'triangle', 0.11, 0.09);
  playTone(783.99, 0.14, 'triangle', 0.11, 0.18);
  playTone(1046.5, 0.28, 'triangle', 0.13, 0.28);
}
