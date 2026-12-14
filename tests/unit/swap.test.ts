import { expect, test } from 'vitest';
import { buildNextSession, createInitialPlanState } from '../../src/domain/session';
import { removeExercise, restoreExercise, swapCount30d, swapExercise } from '../../src/domain/swap';
import type { SessionLog } from '../../src/domain/types';
import { PROFILE } from '../fixtures/data';

const DAY = 86_400_000;
const NOW = new Date('2026-12-14T18:00:00').getTime();
const S0 = createInitialPlanState(PROFILE, NOW);
const main = (s: typeof S0) => buildNextSession(s, PROFILE, [], 'ok', NOW).blocks.find((b) => b.slot === 'main')!.exerciseId;

test('swap today leaves the plan unchanged', () => expect(swapExercise(S0, 'volume_boulders', 'silent_feet', 'today')).toBe(S0));

test('swap always writes permanentSwaps and follows chains', () => {
  const a = swapExercise(S0, 'volume_boulders', 'silent_feet', 'always');
  expect(a.permanentSwaps).toEqual({ volume_boulders: 'silent_feet' });
  const b = swapExercise(a, 'silent_feet', 'flash_pyramid', 'always');
  expect(main(b)).toBe('flash_pyramid');
});

test('remove then buildNextSession uses alternative; restore brings it back', () => {
  const r = removeExercise(swapExercise(S0, 'volume_boulders', 'silent_feet', 'always'), 'silent_feet');
  expect(r.removed).toEqual(['silent_feet']);
  expect(r.permanentSwaps).toEqual({});
  expect(main(r)).toBe('volume_boulders');
  const r2 = removeExercise(S0, 'volume_boulders');
  expect(main(r2)).toBe('dyno_boulders');
  expect(main(restoreExercise(r2, 'volume_boulders'))).toBe('volume_boulders');
});

test('swap count over 30 days ignores older', () => {
  const s = (daysAgo: number) => ({ endedAt: NOW - daysAgo * DAY, blocks: [{ slot: 'main', exerciseId: 'x', minutes: 1, prescribed: { kind: 'timed', minutes: 1 }, swappedFrom: 'min_hang' }] }) as SessionLog;
  expect(swapCount30d([s(40), s(20), s(10), s(1)], 'min_hang', NOW)).toBe(3);
});
