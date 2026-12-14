import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import type { AppData, SessionBlock, SessionLog } from '../../src/domain/types';
import { loadAll } from '../../src/storage/db';
import { DATA } from '../fixtures/data';
import { findFullText, renderApp } from './helpers';

const DAY = 86_400_000;
const prob = (gradeHigh: number, done: number): SessionBlock => ({ slot: 'main', exerciseId: 'volume_boulders', minutes: 30, prescribed: { kind: 'problems', count: 10, gradeLow: gradeHigh - 1, gradeHigh }, done, rating: 'easy' });
const hang = (assist: 1 | 2): SessionBlock => ({ slot: 'fingers', exerciseId: 'min_hang', minutes: 10, rating: 'right', prescribed: { kind: 'hang', edgeMm: 20, assist, addedKg: 0, hangS: 10, restS: 50, reps: 5, sets: 1, setRestS: 180 } });
const s = (daysAgo: number, blocks: SessionBlock[], rpe = 6): SessionLog => ({
  id: `s${daysAgo}`, templateId: 'P1A', name: 'נפח וטכניקה', readiness: 'ok', minutes: 75, notes: [], blocks, notesText: '',
  changes: [{ dir: 'up', text: 'בולדרים בנפח: עולים ל-12 בעיות', reason: 'היה 10 · סימנת "קל"' }],
  startedAt: Date.now() - daysAgo * DAY - 3600_000, endedAt: Date.now() - daysAgo * DAY, pausedMs: 0, rpe, pain: [], phase: 1, deload: false,
});
const toProgress = async (sessions: SessionLog[]) => {
  await renderApp({ ...DATA, active: null, sessions } as AppData);
  await userEvent.click(await screen.findByRole('button', { name: 'התקדמות' }));
};
const H = [s(20, [prob(4, 10), hang(1)]), s(9, [prob(5, 8), hang(2)]), s(2, [prob(5, 12)], 8)];

test('progress empty state', async () => {
  await toProgress([]);
  expect(screen.getByText('עוד אין נתונים — הם יופיעו אחרי האימון הראשון')).toBeInTheDocument();
  expect(document.querySelector('svg[role="img"]')).toBeNull();
});

test('KPI tiles summarise the last 30 days', async () => {
  await toProgress(H);
  const tile = screen.getByRole('group', { name: 'אימונים · 30 יום' });
  expect(tile.textContent).toContain('3');
  expect(screen.getByRole('group', { name: 'בעיות שסגרת · 30 יום' }).textContent).toContain('30');
});

test('weekly chart is LTR: oldest week on the left, value axis on the left', async () => {
  await toProgress(H);
  const svg = screen.getByRole('img', { name: /דקות אימון בשבוע/ });
  expect(svg.getAttribute('style')).toContain('direction: ltr');
  const bars = [...svg.querySelectorAll('rect[data-week]')];
  expect(bars).toHaveLength(14);
  expect(Number(bars[0].getAttribute('x'))).toBeLessThan(Number(bars[13].getAttribute('x')));
  const axis = [...svg.querySelectorAll('text[data-axis]')];
  expect(axis.every((t) => Number(t.getAttribute('x')) < Number(bars[0].getAttribute('x')))).toBe(true);
});

test('pyramid rows are LTR with isolated values', async () => {
  await toProgress(H);
  const pyr = screen.getByRole('list', { name: 'פירמידת דרגות' });
  const rows = within(pyr).getAllByRole('listitem');
  expect(rows[0]).toHaveAttribute('dir', 'ltr');
  expect(rows[0].textContent).toContain('V4–5');
  expect(rows[0].textContent).toContain('20 / 0');
});

test('finger chart plots assist levels in phase 1', async () => {
  await toProgress(H);
  const svg = screen.getByRole('img', { name: /כוח אצבעות/ });
  expect(svg.querySelectorAll('circle[data-point]')).toHaveLength(2);
  expect(svg.textContent).toContain('רגל אחת');
});

test('history opens a session; edits do not change the plan; delete asks first', async () => {
  await toProgress(H);
  const before = (await loadAll()).plan;
  await userEvent.click(screen.getAllByRole('button', { name: /נפח וטכניקה/ })[0]);
  expect(await screen.findByText('שינוי כאן לא משנה את התוכנית')).toBeInTheDocument();
  expect(await findFullText('בולדרים בנפח: עולים ל-12 בעיות')).not.toHaveLength(0);
  await userEvent.click(screen.getByRole('button', { name: '9' }));
  const d = await loadAll();
  expect(d.sessions.find((x) => x.id === 's2')!.rpe).toBe(9);
  expect(d.plan).toEqual(before);
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  await userEvent.click(screen.getByRole('button', { name: 'מחק אימון' }));
  expect((await loadAll()).sessions.map((x) => x.id)).toEqual(['s20', 's9']);
  expect(screen.getByRole('heading', { name: 'התקדמות' })).toBeInTheDocument();
});
