/** Short tones for stage changes, generated on the spot so there is no file to load. */

const VOLUME = 0.18;

let context: AudioContext | null = null;

/** Browsers keep audio off until a press; call this from the press that starts a brew. */
export function unlockSound(): void {
  if (typeof AudioContext === 'undefined') return;
  context ??= new AudioContext();
  if (context.state !== 'running') context.resume().catch(() => undefined);
}

function tone(frequency: number, delayS: number, lengthS: number): void {
  if (!context || context.state !== 'running') return;
  const start = context.currentTime + delayS;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.frequency.value = frequency;
  // Ramps instead of hard edges, which would click.
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(VOLUME, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, start + lengthS);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + lengthS);
}

export function playStageChange(): void {
  tone(880, 0, 0.18);
  tone(1175, 0.16, 0.28);
}

export function playFinish(): void {
  tone(880, 0, 0.18);
  tone(1109, 0.16, 0.18);
  tone(1319, 0.32, 0.45);
}
