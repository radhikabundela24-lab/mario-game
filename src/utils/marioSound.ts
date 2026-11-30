let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {
      // Audio context resume awaits user gesture
    });
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  durationMs: number,
  type: OscillatorType,
  gainValue: number,
  endFrequency?: number,
  delayMs = 0
): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const startTime = ctx.currentTime + delayMs / 1000;
    const endTime = startTime + durationMs / 1000;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, startTime);
    if (endFrequency !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), endTime);
    }

    gain.gain.setValueAtTime(gainValue, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, endTime);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(endTime);
  } catch {
    // Web Audio is optional
  }
}

export function playJumpSound(enabled: boolean, isSuper = false): void {
  if (!enabled) return;
  playTone(isSuper ? 260 : 320, 140, 'square', 0.045, isSuper ? 620 : 720);
}

export function playCoinSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(987.77, 70, 'square', 0.05);
  playTone(1318.51, 180, 'square', 0.05, undefined, 65);
}

export function playBumpSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(150, 75, 'triangle', 0.07, 90);
}

export function playBreakBrickSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(220, 60, 'sawtooth', 0.05, 95);
  playTone(140, 80, 'square', 0.04, 65, 45);
}

export function playPowerUpSound(enabled: boolean): void {
  if (!enabled) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, idx) => {
    playTone(freq, 85, 'triangle', 0.06, undefined, idx * 65);
  });
}

export function playStompSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(340, 85, 'square', 0.055, 130);
}

export function playHurtSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(320, 120, 'sawtooth', 0.055, 140);
  playTone(180, 160, 'sawtooth', 0.05, 85, 100);
}

export function playGameOverSound(enabled: boolean): void {
  if (!enabled) return;
  const notes = [392, 349.23, 329.63, 261.63];
  notes.forEach((freq, idx) => {
    playTone(freq, idx === 3 ? 320 : 150, 'triangle', 0.065, undefined, idx * 155);
  });
}

export function playLevelClearSound(enabled: boolean): void {
  if (!enabled) return;
  const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
  const delays = [0, 90, 180, 270, 410, 520];
  notes.forEach((freq, idx) => {
    playTone(freq, idx === notes.length - 1 ? 300 : 100, 'triangle', 0.065, undefined, delays[idx]);
  });
}
