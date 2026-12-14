import { expect, test } from 'vitest';
import { fingerSeries, kpis, pyramid, weeklyMinutes } from '../../src/domain/stats';
import type { SessionBlock, SessionLog } from '../../src/domain/types';

const DAY = 86_400_000;
const NOW = new Date('2026-12-16T12:00:00').getTime(); // Wednesday
const prob = (gradeLow: number, gradeHigh: number, done: number): SessionBlock => ({ slot: 'main', exerciseId: 'volume_boulders', minutes: 30, prescribed: { kind: 'problems', count: 10, gradeLow, gradeHigh }, done, rating: 'right' });
const hang = (assist: 1 | 2 | 3 | 4 | null, addedKg = 0): SessionBlock => ({ slot: 'fingers', exerciseId: assist ? 'min_hang' : 'max_hang', minutes: 10, rating: 'right', prescribed: { kind: 'hang', edgeMm: 20, assist, addedKg, hangS: 10, restS: 50, reps: 5, sets: 1, setRestS: 180 } });
const s = (daysAgo: number, blocks: SessionBlock[], minutes = 60, pausedMin = 0): SessionLog => ({
  id: String(daysAgo), templateId: 'P1A', name: '', readiness: 'ok', minutes: 0, notes: [], changes: [], blocks,
  startedAt: NOW - daysAgo * DAY - minutes * 60_000, endedAt: NOW - daysAgo * DAY, pausedMs: pausedMin * 60_000, rpe: 6, pain: [], notesText: '', phase: 1, deload: false,
});
const H = [s(45, [prob(5, 6, 4)]), s(20, [prob(3, 4, 10), hang(1)], 70, 10), s(10, [prob(4, 5, 8), hang(2)]), s(2, [prob(4, 5, 12), { ...prob(5, 5, 1), skipped: true }])];

test('kpis over the last 30 days', () => {
  expect(kpis(H, NOW)).toEqual({ sessions30: 3, minutes30: 180, problems30: 30, problemsV5plus30: 20, topGrade30: 5, topGradeEver: 6 });
});

test('kpis with no history', () => {
  expect(kpis([], NOW)).toEqual({ sessions30: 0, minutes30: 0, problems30: 0, problemsV5plus30: 0, topGrade30: null, topGradeEver: null });
});

test('pyramid counts by top grade, recent vs the 30 days before', () => {
  expect(pyramid(H, NOW)).toEqual([
    { grade: 6, recent: 0, compare: 4 },
    { grade: 5, recent: 20, compare: 0 },
    { grade: 4, recent: 10, compare: 0 },
  ]);
});

test('weekly minutes: 14 weeks oldest first, weeks start on Sunday', () => {
  const w = weeklyMinutes(H, NOW);
  expect(w).toHaveLength(14);
  expect(new Date(w[13].weekStart).getDay()).toBe(0);
  expect(w[13].minutes).toBe(60);
  expect(w.reduce((n, x) => n + x.minutes, 0)).toBe(240);
});

test('finger series: assist levels, then % of bodyweight', () => {
  const f = fingerSeries([...H, s(1, [hang(null, 7)])], 70);
  expect(f.map((x) => [x.assist, x.pctBW])).toEqual([[1, null], [2, null], [null, 110]]);
});
