import { describe, expect, test } from 'vitest';
import { acceptSuggestion, dismissSuggestion, evaluateSuggestion } from '../../src/domain/suggestions';
import { createInitialPlanState } from '../../src/domain/session';
import type { Params, PlanState, Rating, SessionLog } from '../../src/domain/types';
import { PROFILE } from '../fixtures/data';

const DAY = 86_400_000;
const NOW = new Date('2026-12-14T18:00:00').getTime();
const vol = (gradeLow: number): Params => ({ kind: 'problems', count: 10, gradeLow, gradeHigh: gradeLow });
const hang = (assist: 1 | 2 | 3 | 4): Params => ({ kind: 'hang', edgeMm: 20, assist, addedKg: 0, hangS: 10, restS: 50, reps: 5, sets: 1, setRestS: 180 });
const st = (daysIn: number, over: Partial<PlanState> = {}): PlanState => ({ ...createInitialPlanState(PROFILE, NOW - daysIn * DAY), ...over });
const s = (daysAgo: number, over: Partial<SessionLog> = {}, rating: Rating = 'right', prescribed: Params = vol(3)): SessionLog => ({
  id: String(daysAgo), templateId: 'P1A', name: '', readiness: 'ok', minutes: 60, notes: [], changes: [],
  blocks: [{ slot: 'main', exerciseId: 'volume_boulders', minutes: 30, prescribed, rating }],
  startedAt: NOW - daysAgo * DAY - 3600_000, endedAt: NOW - daysAgo * DAY, pausedMs: 0, rpe: 6, pain: [], notesText: '', phase: 1, deload: false, ...over,
});
const ready: Partial<PlanState> = {
  exercises: { volume_boulders: { params: vol(4), initial: vol(3), streak: null }, min_hang: { params: hang(4), initial: hang(1), streak: null } },
};
const recent = [s(10), s(7), s(4), s(1)];
// the phase clock starts at the first workout of the phase
const since = (days: number) => [s(days), ...recent];
const noDeload: Partial<PlanState> = { lastDeloadAt: NOW - 5 * DAY };

describe('phase 1 → 2', () => {
  test('suggested when every condition holds', () => {
    expect(evaluateSuggestion(st(22, ready), since(22), NOW)).toEqual({ type: 'phase', to: 2, reason: 'עמדת בכל התנאים למעבר לשלב 2' });
  });
  test('not before 3 weeks', () => expect(evaluateSuggestion(st(20, ready), recent, NOW)).toBeNull());
  test('not while min hang is below level 4', () => {
    const ex = { ...ready.exercises!, min_hang: { params: hang(3), initial: hang(1), streak: null } };
    expect(evaluateSuggestion(st(22, { exercises: ex }), recent, NOW)).toBeNull();
  });
  test('not when 2 of the last 4 main ratings were hard', () => {
    expect(evaluateSuggestion(st(22, ready), [s(10), s(7, {}, 'hard'), s(4, {}, 'hard'), s(1)], NOW)).toBeNull();
  });
  test('not with active pain', () => {
    expect(evaluateSuggestion(st(22, { ...ready, pain: { areas: ['elbow'], sessionsLeft: 1, askAgain: false } }), recent, NOW)).toBeNull();
  });
  test('suggested anyway after 6 weeks', () => {
    expect(evaluateSuggestion(st(42, noDeload), since(42), NOW)).toEqual({ type: 'phase', to: 2, reason: 'עברו 6 שבועות בשלב 1' });
  });
  test('weeks without any workout do not count', () => {
    expect(evaluateSuggestion(st(60), [], NOW)).toBeNull();
    expect(evaluateSuggestion(st(60, ready), [s(3), s(2), s(1)], NOW)).toBeNull();
  });
});

describe('phase 2 → 3 and back', () => {
  const limit: Params = { kind: 'problems', count: 4, gradeLow: 5, gradeHigh: 6, attempts: 5 };
  const p2 = (daysAgo: number, p: Params) => s(daysAgo, { phase: 2, templateId: 'P2A', blocks: [{ slot: 'main', exerciseId: 'moon_project', minutes: 35, prescribed: p, rating: 'hard' }] });
  test('after 6 weeks', () => expect(evaluateSuggestion(st(42, { phase: 2, ...noDeload }), [p2(42, limit)], NOW)).toMatchObject({ type: 'phase', to: 3 }));
  test('after 3 limit sessions without progress', () => {
    expect(evaluateSuggestion(st(20, { phase: 2 }), [p2(5, limit), p2(3, limit), p2(1, limit)], NOW)).toEqual({ type: 'phase', to: 3, reason: 'אין התקדמות בלימיט ב-3 אימונים' });
  });
  test('progress in limit means no suggestion', () => {
    expect(evaluateSuggestion(st(20, { phase: 2 }), [p2(5, limit), p2(3, { ...limit, count: 6 }), p2(1, { ...limit, count: 6 })], NOW)).toBeNull();
  });
  test('phase 3 returns to 2 after 4 weeks', () => {
    expect(evaluateSuggestion(st(28, { phase: 3, ...noDeload }), [s(28, { phase: 3 })], NOW)).toEqual({ type: 'phase', to: 2, reason: 'עברו 4 שבועות בשלב 3' });
    expect(evaluateSuggestion(st(28, { phase: 3, ...noDeload }), [s(27, { phase: 3 })], NOW)).toBeNull();
  });
});

describe('deload', () => {
  test('after 4 weeks without one', () => {
    expect(evaluateSuggestion(st(30, { phase: 2 }), [s(28), s(1)], NOW)).toEqual({ type: 'deload', reason: '4 שבועות בלי שבוע הורדת עומס' });
  });
  test('when the average RPE of the last 4 is 8+', () => {
    const hard = [8, 9, 8, 7].map((rpe, i) => s(8 - i * 2, { rpe }));
    expect(evaluateSuggestion(st(10, { phase: 2 }), hard, NOW)).toEqual({ type: 'deload', reason: 'הקושי הממוצע גבוה' });
  });
  test('no phase suggestion during deload', () => {
    expect(evaluateSuggestion(st(42, { deloadUntil: NOW + DAY, lastDeloadAt: NOW - DAY }), recent, NOW)).toBeNull();
  });
  test('accepting a deload starts a 7-day week', () => {
    expect(acceptSuggestion(st(30), { type: 'deload', reason: '' }, NOW)).toMatchObject({ deloadUntil: NOW + 7 * DAY, lastDeloadAt: NOW, suggestion: null });
  });
});

test('accepting a phase resets the queue and keeps exercise params', () => {
  const next = acceptSuggestion(st(22, ready), { type: 'phase', to: 2, reason: '' }, NOW);
  expect(next).toMatchObject({ phase: 2, phaseStartedAt: NOW, rotation: 0, queue: ['P2A', 'P2B', 'P2C'], exercises: ready.exercises });
});

test('dismiss hides suggestions for 7 days', () => {
  const d = dismissSuggestion(st(42), NOW);
  expect(evaluateSuggestion(d, since(42), NOW + 6 * DAY)).toBeNull();
  expect(evaluateSuggestion(d, since(42), NOW + 7 * DAY)).not.toBeNull();
});

test('empty history never suggests a deload', () => expect(evaluateSuggestion(st(5), [], NOW)).toBeNull());
