import { useEffect, useRef } from 'react';
import type { HangState } from '../domain/timer';

let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null;
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Call from a click handler once, so mobile browsers allow sound later. */
export const unlockAudio = () => void audio();

type Note = [freq: number, seconds: number];
// stop is a falling two-note chime: the hang is over. Square waves cut through gym noise on a phone speaker.
const TONES: Record<'tick' | 'go' | 'stop', { wave: OscillatorType; volume: number; notes: Note[] }> = {
  tick: { wave: 'sine', volume: 0.3, notes: [[880, 0.08]] },
  go: { wave: 'square', volume: 0.35, notes: [[1320, 0.3]] },
  stop: { wave: 'square', volume: 0.5, notes: [[1047, 0.16], [659, 0.45]] },
};

export function beep(kind: keyof typeof TONES) {
  const a = audio();
  if (!a) return;
  const { wave, volume, notes } = TONES[kind];
  let t = a.currentTime;
  for (const [freq, dur] of notes) {
    const osc = a.createOscillator();
    const gain = a.createGain();
    osc.type = wave;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(a.destination);
    osc.start(t);
    osc.stop(t + dur);
    t += dur;
  }
}

export const vibrate = (pattern: number | number[]) => {
  if ('vibrate' in navigator) navigator.vibrate(pattern);
};

/** Keeps the screen on while `active`; re-acquires after the tab becomes visible again. */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    const acquire = () => navigator.wakeLock.request('screen').then((l) => (lock = l)).catch(() => {});
    const onVisible = () => document.visibilityState === 'visible' && acquire();
    void acquire();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      void lock?.release();
    };
  }, [active]);
}

/** 3-2-1 ticks before each hang, a go beep + vibration at hang start, a stop beep at hang end. */
export function useHangCues(state: HangState | null, running: boolean) {
  const prev = useRef<HangState | null>(null);
  useEffect(() => {
    const p = prev.current;
    prev.current = state;
    if (!state || !p || !running) return;
    if (state.phase !== p.phase) {
      if (state.phase === 'hang') { beep('go'); vibrate(200); }
      else if (p.phase === 'hang') { beep('stop'); vibrate([200, 80, 200]); }
      return;
    }
    if (state.phase !== 'hang' && state.phase !== 'done' && state.secondsLeft !== p.secondsLeft && state.secondsLeft <= 3) beep('tick');
  }, [state, running]);
}
