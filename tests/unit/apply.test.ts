import { expect, test } from 'vitest';
import { applySessionLog, nextTimePreview } from '../../src/domain/apply';
import { createInitialPlanState } from '../../src/domain/session';
import type { Params, PlanState, SessionBlock, SessionLog } from '../../src/domain/types';
import { PROFILE } from '../fixtures/data';

const NOW = new Date('2026-12-14T18:00:00').getTime();
const vol = (count: number, gradeLow: number, gradeHigh: number): Params => ({ kind: 'problems', count, gradeLow, gradeHigh });
const st = (over: Partial<PlanState> = {}): PlanState => ({ ...createInitialPlanState(PROFILE, NOW - 1e9), ...over });
const withVol = (p: Params) => st({ exercises: { volume_boulders: { params: p, initial: vol(10, 3, 4), streak: null } } });
const log = (blocks: Partial<SessionBlock>[], over: Partial<SessionLog> = {}): Omit<SessionLog, 'changes'> => ({
  id: 'x', templateId: 'P1A', name: '', readiness: 'ok', minutes: 60, notes: [],
  blocks: blocks.map((b) => ({ slot: 'main', exerciseId: 'volume_boulders', minutes: 30, prescribed: vol(10, 3, 4), ...b })),
  startedAt: NOW - 3600_000, endedAt: NOW, pausedMs: 0, rpe: 6, pain: [], notesText: '', phase: 1, deload: false, ...over,
});
const prev = (rpe: number) => ({ ...log([], { rpe }), changes: [] });

test('easy at the count cap shifts the range, with the exact Hebrew text', () => {
  const { state, changes } = applySessionLog(withVol(vol(15, 3, 4)), log([{ rating: 'easy' }]), PROFILE, NOW, []);
  expect(state.exercises.volume_boulders.params).toEqual(vol(10, 4, 5));
  expect(changes).toEqual([{ exerciseId: 'volume_boulders', dir: 'up', text: 'בולדרים בנפח: עולים ל-V4–5', reason: 'היה V3–4 · סימנת "קל"' }]);
});

test('easy below the cap adds problems', () => {
  const { changes } = applySessionLog(st(), log([{ rating: 'easy' }]), PROFILE, NOW, []);
  expect(changes[0]).toMatchObject({ dir: 'up', text: 'בולדרים בנפח: עולים ל-12 בעיות', reason: 'היה 10 · סימנת "קל"' });
});

test('first rating seeds the exercise state from defaults', () => {
  const { state } = applySessionLog(st(), log([{ rating: 'right' }]), PROFILE, NOW, []);
  expect(state.exercises.volume_boulders).toEqual({ params: vol(10, 3, 4), initial: vol(10, 3, 4), streak: { rating: 'right', count: 1 } });
});

test('a held rating says what stays', () => {
  const { changes } = applySessionLog(st(), log([{ slot: 'fingers', exerciseId: 'min_hang', rating: 'right', prescribed: { kind: 'timed', minutes: 1 } }]), PROFILE, NOW, []);
  expect(changes[0]).toEqual({ exerciseId: 'min_hang', dir: 'same', text: 'תלייה מינימלית: נשאר 5×10 ש׳ · שתי רגליים', reason: 'סימנת "בדיוק"' });
});

test('hang assist change names the level', () => {
  const { changes } = applySessionLog(st(), log([{ slot: 'fingers', exerciseId: 'min_hang', rating: 'easy' }]), PROFILE, NOW, []);
  expect(changes[0]).toMatchObject({ dir: 'up', text: 'תלייה מינימלית: עולים ל-רגל אחת', reason: 'היה שתי רגליים · סימנת "קל"' });
});

test('unrated, skipped and bonus blocks change nothing', () => {
  const s0 = withVol(vol(12, 3, 4));
  const { state, changes } = applySessionLog(s0, log([{}, { rating: 'easy', skipped: true }, { slot: 'bonus', bonus: true, rating: 'easy' }]), PROFILE, NOW, []);
  expect(state.exercises).toEqual(s0.exercises);
  expect(changes).toEqual([]);
});

test('base params unaffected by readiness: a tired copy steps from the base', () => {
  const { state } = applySessionLog(withVol(vol(12, 3, 4)), log([{ rating: 'easy', prescribed: vol(10, 3, 3) }], { readiness: 'tired' }), PROFILE, NOW, []);
  expect(state.exercises.volume_boulders.params).toEqual(vol(14, 3, 4));
});

test('a manual edit becomes the new base', () => {
  const { state, changes } = applySessionLog(withVol(vol(12, 3, 4)), log([{ edited: true, prescribed: vol(8, 4, 4) }]), PROFILE, NOW, []);
  expect(state.exercises.volume_boulders).toMatchObject({ params: vol(8, 4, 4), initial: vol(8, 4, 4) });
  expect(changes[0]).toMatchObject({ dir: 'same', text: 'בולדרים בנפח: יעד חדש 8 בעיות · V4', reason: 'עריכה ידנית' });
});

test('a manual edit on an adjusted day saves only what the user changed', () => {
  const lift = (sets: number, addedKg: number): Params => ({ kind: 'strength', sets, reps: 5, addedKg });
  const b = { slot: 'fingers', exerciseId: 'pickups', edited: true, planned: lift(2, 10), prescribed: lift(2, 15) };
  const { state } = applySessionLog(st(), log([b], { readiness: 'tired' }), PROFILE, NOW, []);
  expect(state.exercises.pickups).toMatchObject({ params: lift(3, 15), initial: lift(3, 15) });
  expect(nextTimePreview(st(), PROFILE, { minutes: 10, ...b }, 'easy')).toBe('בפעם הבאה: 3×6');
});

test('two low-RPE sessions add an extra main step', () => {
  const { state, changes } = applySessionLog(st(), log([{ rating: 'right' }], { rpe: 4 }), PROFILE, NOW, [prev(3)]);
  expect(state.exercises.volume_boulders.params).toEqual(vol(12, 3, 4));
  expect(changes.at(-1)).toMatchObject({ dir: 'up', reason: 'היה 10 · שני אימונים קלים ברצף' });
});

test('one low-RPE session adds nothing', () => {
  const { state } = applySessionLog(st(), log([{ rating: 'right' }], { rpe: 4 }), PROFILE, NOW, [prev(7)]);
  expect(state.exercises.volume_boulders.params).toEqual(vol(10, 3, 4));
});

test('pain sets sessionsLeft 2 and askAgain', () => {
  expect(applySessionLog(st(), log([], { pain: ['fingers'] }), PROFILE, NOW, []).state.pain).toEqual({ areas: ['fingers'], sessionsLeft: 2, askAgain: true });
});

test('no pain counts the pain window down', () => {
  const s = st({ pain: { areas: ['fingers'], sessionsLeft: 2, askAgain: false } });
  expect(applySessionLog(s, log([]), PROFILE, NOW, []).state.pain.sessionsLeft).toBe(1);
});

test('rotation advances and the queue keeps 3', () => {
  const { state } = applySessionLog(st(), log([]), PROFILE, NOW, []);
  expect(state.queue).toEqual(['P1B', 'P1C', 'P1A']);
  expect(state.rotation).toBe(1);
});

test('a reordered queue drops the template that was done', () => {
  const { state } = applySessionLog(st({ queue: ['P1C', 'P1A', 'P1B'] }), log([], { templateId: 'P1A' }), PROFILE, NOW, []);
  expect(state.queue).toEqual(['P1C', 'P1B', 'P1A']);
});

test('ratings on exercises that left the library are ignored', () => {
  const { changes } = applySessionLog(st(), log([{ exerciseId: 'gone_ex', rating: 'easy' }]), PROFILE, NOW, []);
  expect(changes).toEqual([]);
});
