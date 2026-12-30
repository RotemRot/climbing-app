import { describe, expect, test } from 'vitest';
import { rate, step } from '../../src/domain/progression';
import type { ExerciseState, HangParams, Params, ProblemsParams } from '../../src/domain/types';

const vol = (count: number, gradeLow: number, gradeHigh: number): ProblemsParams => ({ kind: 'problems', count, gradeLow, gradeHigh });
const VOL0 = vol(10, 3, 4);
const ctx = (initial: Params, phase: 1 | 2 | 3 = 2) => ({ phase, bodyWeightKg: 70, usualGrade: 5, initial });

describe('problems', () => {
  test('up adds 2 problems', () => expect(step(VOL0, 'up', ctx(VOL0))).toEqual(vol(12, 3, 4)));
  test('up caps at 15', () => expect(step(vol(14, 3, 4), 'up', ctx(VOL0))).toEqual(vol(15, 3, 4)));
  test('volume up at cap moves one band up', () => expect(step(vol(15, 3, 4), 'up', ctx(VOL0))).toEqual(vol(10, 4, 5)));
  test('small adds 1 problem', () => expect(step(VOL0, 'small', ctx(VOL0))).toEqual(vol(11, 3, 4)));
  test('down removes 2 problems', () => expect(step(vol(14, 4, 5), 'down', ctx(VOL0))).toEqual(vol(12, 4, 5)));
  test('down at base count moves one band down', () => expect(step(vol(10, 4, 5), 'down', ctx(VOL0))).toEqual(vol(10, 3, 4)));
  test('down never below initial', () => expect(step(VOL0, 'down', ctx(VOL0))).toEqual(VOL0));
  test('phase 1 caps volume at the V4–5 band', () => {
    expect(step(vol(15, 4, 5), 'up', ctx(VOL0, 1))).toEqual(vol(15, 4, 5));
    expect(step(vol(15, 3, 4), 'up', ctx(VOL0, 1))).toEqual(vol(10, 4, 5));
  });
  test('phase 1 lets volume reach a usual grade above V5, and no further', () => {
    const u6 = { ...ctx(VOL0, 1), usualGrade: 6 };
    expect(step(vol(15, 4, 5), 'up', u6)).toEqual(vol(10, 5, 6));
    expect(step(vol(15, 5, 6), 'up', u6)).toEqual(vol(15, 5, 6));
  });
  test('limit caps at initial + 2 problems then shifts grade', () => {
    const L0: ProblemsParams = { kind: 'problems', count: 4, gradeLow: 5, gradeHigh: 6, attempts: 5 };
    expect(step(L0, 'up', ctx(L0))).toEqual({ ...L0, count: 6 });
    expect(step({ ...L0, count: 6 }, 'up', ctx(L0))).toEqual({ ...L0, count: 4, gradeLow: 6, gradeHigh: 7 });
  });
  test('4x4 progresses by grade only', () => {
    const F0: ProblemsParams = { kind: 'problems', count: 4, gradeLow: 3, gradeHigh: 4, rounds: 4, restMin: 4 };
    expect(step(F0, 'up', ctx(F0))).toEqual({ ...F0, gradeLow: 4, gradeHigh: 5 });
  });
});

describe('hang', () => {
  const MIN0: HangParams = { kind: 'hang', edgeMm: 20, assist: 1, addedKg: 0, hangS: 10, restS: 50, reps: 5, sets: 1, setRestS: 180 };
  const MAX0: HangParams = { ...MIN0, assist: null, restS: 180 };
  test('assist goes up one level', () => expect(step(MIN0, 'up', ctx(MIN0, 1))).toMatchObject({ assist: 2 }));
  test('assist caps at 4', () => expect(step({ ...MIN0, assist: 4 }, 'up', ctx(MIN0, 1))).toMatchObject({ assist: 4 }));
  test('assist down not below initial', () => expect(step(MIN0, 'down', ctx(MIN0, 1))).toEqual(MIN0));
  test('assist down one level', () => expect(step({ ...MIN0, assist: 3 }, 'down', ctx(MIN0, 1))).toMatchObject({ assist: 2 }));
  test('max_hang up adds 2kg', () => expect(step(MAX0, 'up', ctx(MAX0))).toMatchObject({ edgeMm: 20, addedKg: 2 }));
  test('max_hang up at 110% BW moves to 18mm', () =>
    expect(step({ ...MAX0, addedKg: 6 }, 'up', ctx(MAX0))).toMatchObject({ edgeMm: 18, addedKg: 0 }));
  test('max_hang keeps adding on the smallest edge', () =>
    expect(step({ ...MAX0, edgeMm: 15, addedKg: 6 }, 'up', ctx(MAX0))).toMatchObject({ edgeMm: 15, addedKg: 8 }));
  test('max_hang down removes 2kg', () => expect(step({ ...MAX0, edgeMm: 18, addedKg: 4 }, 'down', ctx(MAX0))).toMatchObject({ edgeMm: 18, addedKg: 2 }));
  test('max_hang down at 0kg returns to previous edge at the cap', () =>
    expect(step({ ...MAX0, edgeMm: 18, addedKg: 0 }, 'down', ctx(MAX0))).toMatchObject({ edgeMm: 20, addedKg: 6 }));
  test('max_hang down never below initial', () => expect(step(MAX0, 'down', ctx(MAX0))).toEqual(MAX0));
});

describe('strength', () => {
  const S0 = { kind: 'strength', sets: 4, reps: 5, addedKg: 0 } as const;
  test('up adds a rep', () => expect(step(S0, 'up', ctx(S0))).toEqual({ ...S0, reps: 6 }));
  test('up at 8 reps adds 2.5kg and resets reps', () => expect(step({ ...S0, reps: 8 }, 'up', ctx(S0))).toEqual({ ...S0, reps: 5, addedKg: 2.5 }));
  test('down removes a rep', () => expect(step({ ...S0, reps: 7 }, 'down', ctx(S0))).toEqual({ ...S0, reps: 6 }));
  test('down at min reps removes 2.5kg', () => expect(step({ ...S0, addedKg: 5 }, 'down', ctx(S0))).toEqual({ ...S0, addedKg: 2.5 }));
  test('down never below initial', () => expect(step(S0, 'down', ctx(S0))).toEqual(S0));
});

describe('timed', () => {
  const T0 = { kind: 'timed', minutes: 15 } as const;
  test('short blocks still move a minute at a time', () => {
    const t3 = { kind: 'timed', minutes: 3 } as const;
    expect(step(t3, 'up', ctx(t3))).toEqual({ kind: 'timed', minutes: 4 });
    expect(step({ kind: 'timed', minutes: 5 }, 'down', ctx(t3))).toEqual({ kind: 'timed', minutes: 4 });
  });
  test('up is +10% rounded', () => expect(step(T0, 'up', ctx(T0))).toEqual({ kind: 'timed', minutes: 17 }));
  test('down is −10% rounded, not below initial', () => {
    expect(step({ kind: 'timed', minutes: 20 }, 'down', ctx(T0))).toEqual({ kind: 'timed', minutes: 18 });
    expect(step(T0, 'down', ctx(T0))).toEqual(T0);
  });
});

describe('rate', () => {
  const es = (streak: ExerciseState['streak'] = null, params: Params = VOL0): ExerciseState => ({ params, initial: VOL0, streak });
  const c = { phase: 2 as const, bodyWeightKg: 70, usualGrade: 5 };
  test('easy steps up', () => expect(rate(es(), 'easy', c)).toEqual({ state: es(null, vol(12, 3, 4)), dir: 'up' }));
  test('one right holds and starts a streak', () =>
    expect(rate(es(), 'right', c)).toEqual({ state: es({ rating: 'right', count: 1 }), dir: 'same' }));
  test('two rights give small step', () =>
    expect(rate(es({ rating: 'right', count: 1 }), 'right', c)).toEqual({ state: es(null, vol(11, 3, 4)), dir: 'up' }));
  test('one hard holds', () => expect(rate(es(null, vol(12, 3, 4)), 'hard', c).dir).toBe('same'));
  test('two hards give down', () =>
    expect(rate(es({ rating: 'hard', count: 1 }, vol(12, 3, 4)), 'hard', c)).toEqual({ state: es(null, vol(10, 3, 4)), dir: 'down' }));
  test('fail steps down', () => expect(rate(es(null, vol(12, 3, 4)), 'fail', c).state.params).toEqual(vol(10, 3, 4)));
  test('streak resets after a different rating', () =>
    expect(rate(es({ rating: 'right', count: 1 }), 'hard', c).state.streak).toEqual({ rating: 'hard', count: 1 }));
  test('down at the floor reports same', () => expect(rate(es(), 'fail', c).dir).toBe('same'));
});
