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

const TONES = { tick: [880, 0.08], go: [1320, 0.3], stop: [520, 0.3] } as const;

export function beep(kind: keyof typeof TONES) {
  const a = audio();
  if (!a) return;
  const [freq, dur] = TONES[kind];
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.25, a.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
  osc.connect(gain).connect(a.destination);
  osc.start();
  osc.stop(a.currentTime + dur);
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
      else if (p.phase === 'hang') { beep('stop'); vibrate([80, 60, 80]); }
      return;
    }
    if (state.phase !== 'hang' && state.phase !== 'done' && state.secondsLeft !== p.secondsLeft && state.secondsLeft <= 3) beep('tick');
  }, [state, running]);
}
