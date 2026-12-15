// Synthesized Web Audio API engine for festive background music and card chimes.
// Produces warm music-box / celesta tones with zero external audio dependencies.

let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let musicTimer: number | null = null;
let musicPlaying = false;
let stepIndex = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;

  try {
    if (!audioCtx) {
      audioCtx = new Ctor();
      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(0.85, audioCtx.currentTime);
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function playBellTone(
  ctx: AudioContext,
  freq: number,
  startTime: number,
  duration: number,
  volume: number,
  withHarmonic = true
) {
  if (!masterGain || ctx.state !== 'running') return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.04);

    if (withHarmonic) {
      const overtone = ctx.createOscillator();
      const overGain = ctx.createGain();
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2, startTime);

      overGain.gain.setValueAtTime(0.0001, startTime);
      overGain.gain.linearRampToValueAtTime(volume * 0.22, startTime + 0.012);
      overGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.65);

      overtone.connect(overGain);
      overGain.connect(masterGain);
      overtone.start(startTime);
      overtone.stop(startTime + duration * 0.7);
    }
  } catch {
    // Ignore transient audio scheduling errors in restricted WebViews
  }
}

function playSoftPad(ctx: AudioContext, freq: number, startTime: number, duration: number, volume: number) {
  if (!masterGain || ctx.state !== 'running') return;
  try {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  } catch {
    // Ignore transient audio scheduling errors in restricted WebViews
  }
}

// 16-step warm holiday celesta melody + gentle harmonic bass
const MELODY_STEPS: { lead: number | null; harmony?: number; bass?: number }[] = [
  { lead: 523.25, harmony: 392.0, bass: 130.81 }, // C5
  { lead: 659.25 },                               // E5
  { lead: 783.99, harmony: 523.25 },              // G5
  { lead: 880.0 },                                // A5
  { lead: 783.99, harmony: 523.25, bass: 174.61 },// G5 / F3 bass
  { lead: 698.46 },                               // F5
  { lead: 659.25, harmony: 440.0 },               // E5
  { lead: 587.33 },                               // D5
  { lead: 659.25, harmony: 392.0, bass: 196.0 },  // E5 / G3 bass
  { lead: 783.99 },                               // G5
  { lead: 880.0, harmony: 523.25 },               // A5
  { lead: 1046.5 },                               // C6
  { lead: 880.0, harmony: 587.33, bass: 174.61 }, // A5
  { lead: 783.99 },                               // G5
  { lead: 659.25, harmony: 392.0, bass: 196.0 },  // E5
  { lead: 523.25 },                               // C5
];

const BEAT_MS = 520;

function scheduleMusicStep() {
  if (!musicPlaying) return;
  if (typeof document !== 'undefined' && document.hidden) return;
  const ctx = getAudioContext();
  if (!ctx || !masterGain || ctx.state !== 'running') return;

  const step = MELODY_STEPS[stepIndex % MELODY_STEPS.length];
  stepIndex += 1;

  const now = ctx.currentTime + 0.03;
  if (step.lead) {
    playBellTone(ctx, step.lead, now, 0.95, 0.042, true);
  }
  if (step.harmony) {
    playBellTone(ctx, step.harmony, now + 0.02, 1.15, 0.022, false);
  }
  if (step.bass) {
    playSoftPad(ctx, step.bass, now, 1.65, 0.036);
  }
}

export function startFestiveMusic(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (masterGain) {
    try {
      masterGain.gain.cancelScheduledValues(ctx.currentTime);
      masterGain.gain.setTargetAtTime(0.85, ctx.currentTime, 0.08);
    } catch {
      // Ignore
    }
  }

  if (musicPlaying) return;
  musicPlaying = true;
  scheduleMusicStep();
  musicTimer = window.setInterval(scheduleMusicStep, BEAT_MS);
}

export function stopFestiveMusic(): void {
  musicPlaying = false;
  if (musicTimer !== null) {
    window.clearInterval(musicTimer);
    musicTimer = null;
  }
  if (audioCtx && masterGain) {
    try {
      const now = audioCtx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setTargetAtTime(0.0001, now, 0.05);
    } catch {
      // Ignore
    }
  }
}

export function isFestiveMusicPlaying(): boolean {
  return musicPlaying;
}

function ensureUnmutedForChime(ctx: AudioContext): void {
  if (!masterGain) return;
  try {
    masterGain.gain.cancelScheduledValues(ctx.currentTime);
    masterGain.gain.setValueAtTime(0.85, ctx.currentTime);
  } catch {
    // Ignore
  }
}

export function playEnvelopeOpenChime(): void {
  const ctx = getAudioContext();
  if (!ctx || !masterGain || ctx.state !== 'running') return;
  ensureUnmutedForChime(ctx);

  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
  notes.forEach((freq, idx) => {
    playBellTone(ctx, freq, now + idx * 0.075, 0.9, 0.07, true);
  });
}

export function playCardRevealFanfare(): void {
  const ctx = getAudioContext();
  if (!ctx || !masterGain || ctx.state !== 'running') return;
  ensureUnmutedForChime(ctx);

  const now = ctx.currentTime;
  // Sparkling upward cascade + warm celebration chord
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
  notes.forEach((freq, idx) => {
    playBellTone(ctx, freq, now + idx * 0.065, 1.25, 0.08, true);
  });
  playSoftPad(ctx, 261.63, now, 1.4, 0.05);
  playSoftPad(ctx, 392.0, now + 0.05, 1.4, 0.04);
}

export function playPageTurnChime(): void {
  const ctx = getAudioContext();
  if (!ctx || !masterGain || ctx.state !== 'running') return;
  ensureUnmutedForChime(ctx);

  const now = ctx.currentTime;
  playBellTone(ctx, 659.25, now, 0.45, 0.055, true);
  playBellTone(ctx, 783.99, now + 0.08, 0.55, 0.05, true);
}
