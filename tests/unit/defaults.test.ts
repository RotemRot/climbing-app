import { expect, test } from 'vitest';
import { defaultParams } from '../../src/domain/defaults';
import { exerciseById } from '../../src/domain/exercises';
import { PROFILE } from '../fixtures/data';

const d = (id: string, phase: 1 | 2 | 3 = 1, minutes?: number) => defaultParams(exerciseById(id)!, PROFILE, phase, minutes);

test('volume starts at usual−2 to usual−1, 10 problems', () => {
  expect(d('volume_boulders')).toEqual({ kind: 'problems', count: 10, gradeLow: 3, gradeHigh: 4 });
});

test('limit starts at max−1 to max, 4 problems, 5 attempts', () => {
  expect(d('moon_project', 2)).toEqual({ kind: 'problems', count: 4, gradeLow: 5, gradeHigh: 6, attempts: 5 });
});

test('4x4 starts at usual−2, 4 rounds, 4 min rest', () => {
  expect(d('four_by_four', 3)).toEqual({ kind: 'problems', count: 4, gradeLow: 3, gradeHigh: 4, rounds: 4, restMin: 4 });
});

test('min_hang start after 8-week break is assist 1', () => {
  expect(d('min_hang')).toEqual({ kind: 'hang', edgeMm: 20, assist: 1, addedKg: 0, hangS: 10, restS: 50, reps: 5, sets: 1, setRestS: 180 });
});

test('min_hang assist level follows break length', () => {
  const at = (breakWeeks: number) => (defaultParams(exerciseById('min_hang')!, { ...PROFILE, breakWeeks }, 1) as { assist: number }).assist;
  expect([at(10), at(8), at(6), at(4), at(3), at(0)]).toEqual([1, 1, 2, 2, 3, 3]);
});

test('max_hang starts at bodyweight on 20mm, 10s hang / 3 min rest × 5', () => {
  expect(d('max_hang', 2)).toEqual({ kind: 'hang', edgeMm: 20, assist: null, addedKg: 0, hangS: 10, restS: 180, reps: 5, sets: 1, setRestS: 180 });
});

test('pull strength starts at 4×5 bodyweight', () => {
  expect(d('pullups')).toEqual({ kind: 'strength', sets: 4, reps: 5, addedKg: 0 });
});

test('pickups start with a light weight, in sets that fit the 10-minute block', () => {
  expect(d('pickups')).toEqual({ kind: 'strength', sets: 3, reps: 5, addedKg: 10 });
  const { hangS, restS, setRestS } = exerciseById('pickups')!.hold!;
  expect(3 * (10 * hangS + 9 * restS) + 2 * setRestS).toBeLessThanOrEqual(600);
});

test('core and antagonist start at 3×8', () => {
  expect(d('pushups')).toEqual({ kind: 'strength', sets: 3, reps: 8, addedKg: 0 });
});

test('timed uses the block minutes', () => {
  expect(d('arc', 3, 40)).toEqual({ kind: 'timed', minutes: 40 });
});
