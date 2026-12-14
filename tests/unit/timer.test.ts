import { expect, test } from 'vitest';
import { elapsedMs, formatClock, hangSkipOffset, hangTimerAt } from '../../src/domain/timer';
import type { HangParams } from '../../src/domain/types';

const T0 = 1_700_000_000_000;
const s = (n: number) => T0 + n * 1000;
const MIN: HangParams = { kind: 'hang', edgeMm: 20, assist: 1, addedKg: 0, hangS: 10, restS: 50, reps: 5, sets: 1, setRestS: 180 };

test('elapsed ignores paused spans, including an open pause', () => {
  expect(elapsedMs(T0, [{ from: s(10), to: s(70) }], s(100))).toBe(40_000);
  expect(elapsedMs(T0, [{ from: s(10), to: s(20) }, { from: s(50) }], s(100))).toBe(40_000);
});

test('timer survives reload math: same inputs later give exact elapsed time', () => {
  const pauses = [{ from: s(60), to: s(90) }];
  expect(elapsedMs(T0, pauses, s(32 * 60 + 40))).toBe((32 * 60 + 10) * 1000);
});

test('hang timer phases for min hang (5 × 10s/50s, 1 set)', () => {
  expect(hangTimerAt(MIN, T0, [], s(0))).toEqual({ phase: 'prep', secondsLeft: 5, phaseTotal: 5, rep: 1, set: 1 });
  expect(hangTimerAt(MIN, T0, [], s(5))).toEqual({ phase: 'hang', secondsLeft: 10, phaseTotal: 10, rep: 1, set: 1 });
  expect(hangTimerAt(MIN, T0, [], s(7.5))).toMatchObject({ phase: 'hang', secondsLeft: 8 });
  expect(hangTimerAt(MIN, T0, [], s(15))).toEqual({ phase: 'rest', secondsLeft: 50, phaseTotal: 50, rep: 1, set: 1 });
  expect(hangTimerAt(MIN, T0, [], s(65))).toMatchObject({ phase: 'hang', rep: 2 });
  expect(hangTimerAt(MIN, T0, [], s(5 + 4 * 60 + 9))).toMatchObject({ phase: 'hang', rep: 5 });
  expect(hangTimerAt(MIN, T0, [], s(5 + 4 * 60 + 10))).toMatchObject({ phase: 'done', rep: 5, set: 1 });
});

test('set rest replaces the last rest of a set', () => {
  const two = { ...MIN, reps: 2, sets: 2 };
  // prep 5 · hang 10 · rest 50 · hang 10 · setRest 180 · hang …
  expect(hangTimerAt(two, T0, [], s(75))).toMatchObject({ phase: 'setRest', secondsLeft: 180, set: 1 });
  expect(hangTimerAt(two, T0, [], s(255))).toMatchObject({ phase: 'hang', rep: 1, set: 2 });
});

test('paused hang timer freezes', () => {
  const a = hangTimerAt(MIN, T0, [{ from: s(8) }], s(8));
  expect(hangTimerAt(MIN, T0, [{ from: s(8) }], s(300))).toEqual(a);
});

test('skip moves to the next phase boundary', () => {
  const off = hangSkipOffset(MIN, T0, [], s(7));
  expect(off).toBe(8000);
  expect(hangTimerAt(MIN, T0 - off, [], s(7))).toMatchObject({ phase: 'rest', secondsLeft: 50 });
});

test('formatClock', () => {
  expect(formatClock(32 * 60e3 + 10e3)).toBe('32:10');
  expect(formatClock(5e3)).toBe('00:05');
  expect(formatClock(3600e3 + 61e3 + 999)).toBe('1:01:01');
});
