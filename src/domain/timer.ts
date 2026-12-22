import type { HangTiming, Pause } from './types';

/** Time since `startedAt`, minus paused spans. Pure, so it survives reloads and a sleeping screen. */
export function elapsedMs(startedAt: number, pauses: Pause[], now: number): number {
  const paused = pauses.reduce((n, p) => n + Math.max(0, Math.min(p.to ?? now, now) - Math.max(p.from, startedAt)), 0);
  return Math.max(0, now - startedAt - paused);
}

export function formatClock(ms: number): string {
  const t = Math.floor(ms / 1000);
  const h = Math.floor(t / 3600);
  const mm = String(Math.floor((t % 3600) / 60)).padStart(2, '0');
  const ss = String(t % 60).padStart(2, '0');
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export type HangPhase = 'prep' | 'hang' | 'rest' | 'setRest' | 'done';
export interface HangState { phase: HangPhase; secondsLeft: number; phaseTotal: number; rep: number; set: number }

const PREP_S = 5;

function segments(p: HangTiming) {
  const out: { phase: HangPhase; dur: number; rep: number; set: number }[] = [{ phase: 'prep', dur: PREP_S, rep: 1, set: 1 }];
  for (let set = 1; set <= p.sets; set++) {
    for (let rep = 1; rep <= p.reps; rep++) {
      out.push({ phase: 'hang', dur: p.hangS, rep, set });
      if (rep < p.reps) out.push({ phase: 'rest', dur: p.restS, rep, set });
      else if (set < p.sets) out.push({ phase: 'setRest', dur: p.setRestS, rep, set });
    }
  }
  return out;
}

function locate(p: HangTiming, startedAt: number, pauses: Pause[], now: number) {
  let t = elapsedMs(startedAt, pauses, now) / 1000;
  const segs = segments(p);
  for (const s of segs) {
    if (t < s.dur) return { s, left: s.dur - t };
    t -= s.dur;
  }
  const last = segs[segs.length - 1];
  return { s: { ...last, phase: 'done' as const, dur: 0 }, left: 0 };
}

/** Where the hangboard protocol is at `now`: prep 5s, then reps × (hang, rest), setRest between sets. */
export function hangTimerAt(p: HangTiming, startedAt: number, pauses: Pause[], now: number): HangState {
  const { s, left } = locate(p, startedAt, pauses, now);
  return { phase: s.phase, secondsLeft: Math.ceil(left), phaseTotal: s.dur, rep: s.rep, set: s.set };
}

/** Ms to subtract from `startedAt` to jump to the next phase boundary. */
export function hangSkipOffset(p: HangTiming, startedAt: number, pauses: Pause[], now: number): number {
  return Math.round(locate(p, startedAt, pauses, now).left * 1000);
}
