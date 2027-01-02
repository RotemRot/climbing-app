import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import type { AppData, SessionBlock, SessionLog } from '../../src/domain/types';
import { loadAll } from '../../src/storage/db';
import { DATA, PLAN } from '../fixtures/data';
import { renderApp } from './helpers';

const DAY = 86_400_000;
const vol = (done: number): SessionBlock => ({ slot: 'main', exerciseId: 'volume_boulders', minutes: 30, prescribed: { kind: 'problems', count: 10, gradeLow: 3, gradeHigh: 4 }, done, rating: 'easy' });
const past = (daysAgo: number, rpe = 6): SessionLog => ({
  id: `s${daysAgo}`, templateId: 'P1A', name: 'נפח וטכניקה', readiness: 'ok', minutes: 75, notes: [], blocks: [vol(8)], notesText: '',
  changes: [{ dir: 'up', text: 'בולדרים בנפח: עולים ל-12 בעיות', reason: 'היה 10 · סימנת "קל"' }],
  startedAt: Date.now() - daysAgo * DAY - 3600_000, endedAt: Date.now() - daysAgo * DAY, pausedMs: 0, rpe, pain: [], phase: 1, deload: false,
});
const H = [past(20), past(9), past(2, 8)];
const toPlan = async (plan: Partial<typeof PLAN> = {}, sessions: SessionLog[] = []) => {
  const d: AppData = { ...DATA, active: null, sessions, plan: { ...PLAN, phaseStartedAt: Date.now() - 7 * DAY, ...plan } };
  await renderApp(d);
  await userEvent.click(await screen.findByRole('button', { name: 'תוכנית' }));
};

test('marks the current phase', async () => {
  await toPlan();
  expect(within(screen.getByRole('listitem', { name: /חזרה לכושר/ })).getByText('אתה כאן')).toBeInTheDocument();
});

test('reorder via buttons changes the queue', async () => {
  await toPlan();
  const queue = screen.getByRole('list', { name: 'האימונים הבאים' });
  await userEvent.click(within(queue).getAllByRole('button', { name: 'הזז למטה' })[0]);
  expect((await loadAll()).plan!.queue).toEqual(['P1B', 'P1A', 'P1C']);
  expect(within(queue).getAllByRole('listitem')[0].textContent).toContain('תנועה ודינמיות');
});

test('restore a removed exercise', async () => {
  await toPlan({ removed: ['volume_boulders'] });
  await userEvent.click(screen.getByRole('button', { name: 'ערוך' }));
  await userEvent.click(screen.getByRole('button', { name: 'החזר את בולדרים בנפח' }));
  expect((await loadAll()).plan!.removed).toEqual([]);
});

test('manual phase change rebuilds the queue', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  await toPlan();
  await userEvent.click(screen.getByRole('button', { name: 'ערוך' }));
  await userEvent.click(screen.getByRole('radio', { name: /שלב 2/ }));
  const p = (await loadAll()).plan!;
  expect(p.phase).toBe(2);
  expect(p.queue).toEqual(['P2A', 'P2B', 'P2C']);
});

test('upcoming workouts show their exercises and targets', async () => {
  await toPlan();
  const first = within(screen.getByRole('list', { name: 'האימונים הבאים' })).getAllByRole('listitem')[0];
  expect(first.textContent).toContain('נפח וטכניקה');
  expect(first.textContent).toContain('בולדרים בנפח');
  expect(first.textContent).toContain('10 בעיות · V3–4');
});

test('a phase opens to show its workouts and when it ends', async () => {
  await toPlan();
  const btn = screen.getByRole('button', { name: /כוח ופאוור/ });
  expect(btn).toHaveAttribute('aria-expanded', 'false');
  await userEvent.click(btn);
  expect(btn).toHaveAttribute('aria-expanded', 'true');
  const phase = screen.getByRole('listitem', { name: /כוח ופאוור/ });
  for (const name of ['לימיט', 'פאוור', 'נפח']) expect(within(phase).getByRole('heading', { name })).toBeInTheDocument();
  expect(phase.textContent).toContain('עוברים לשלב 3');
});

test('history lives in the plan: open, edit RPE without touching the plan, delete', async () => {
  await toPlan({}, H);
  const before = (await loadAll()).plan;
  const history = screen.getByRole('region', { name: 'אימונים שעשית' });
  await userEvent.click(within(history).getAllByRole('button', { name: /נפח וטכניקה/ })[0]);
  expect(await screen.findByText('שינוי כאן לא משנה את התוכנית')).toBeInTheDocument();
  await userEvent.click(within(screen.getByRole('group', { name: 'קושי כללי' })).getByRole('button', { name: '9' }));
  const d = await loadAll();
  expect(d.sessions.find((x) => x.id === 's2')!.rpe).toBe(9);
  expect(d.plan).toEqual(before);
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  await userEvent.click(screen.getByRole('button', { name: 'מחק אימון' }));
  expect((await loadAll()).sessions.map((x) => x.id)).toEqual(['s20', 's9']);
  expect(screen.getByRole('heading', { name: 'התוכנית' })).toBeInTheDocument();
});

test("a past session's blocks can be edited", async () => {
  await toPlan({}, H);
  const before = (await loadAll()).plan;
  await userEvent.click(within(screen.getByRole('region', { name: 'אימונים שעשית' })).getAllByRole('button', { name: /נפח וטכניקה/ })[0]);
  const block = await screen.findByRole('region', { name: 'בולדרים בנפח' });
  await userEvent.click(within(block).getByRole('button', { name: 'הוסף בעיה שסגרת' }));
  await userEvent.click(within(block).getByRole('button', { name: 'קשה' }));
  await userEvent.selectOptions(within(block).getByRole('combobox', { name: 'תרגיל' }), 'dyno_boulders');
  const d = await loadAll();
  expect(d.sessions.find((x) => x.id === 's2')!.blocks[0]).toMatchObject({ exerciseId: 'dyno_boulders', done: 9, rating: 'hard' });
  expect(d.plan).toEqual(before);
});

test('a past exercise can be marked as not done, and back', async () => {
  await toPlan({}, H);
  await userEvent.click(within(screen.getByRole('region', { name: 'אימונים שעשית' })).getAllByRole('button', { name: /נפח וטכניקה/ })[0]);
  const toggle = within(await screen.findByRole('region', { name: 'בולדרים בנפח' })).getByRole('button', { name: 'לא ביצעתי' });
  const saved = async () => (await loadAll()).sessions.find((x) => x.id === 's2')!.blocks[0];
  await userEvent.click(toggle);
  expect((await saved()).skipped).toBe(true);
  expect((await saved()).rating).toBeUndefined();
  await userEvent.click(toggle);
  expect((await saved()).skipped).toBe(false);
});

test("changing a session's date keeps history in date order", async () => {
  await toPlan({}, H);
  await userEvent.click(within(screen.getByRole('region', { name: 'אימונים שעשית' })).getAllByRole('button', { name: /נפח וטכניקה/ })[0]);
  const old = new Date(Date.now() - 30 * DAY);
  const iso = `${old.getFullYear()}-${String(old.getMonth() + 1).padStart(2, '0')}-${String(old.getDate()).padStart(2, '0')}`;
  fireEvent.change(await screen.findByLabelText('תאריך'), { target: { value: iso } });
  fireEvent.change(screen.getByLabelText('משך בדקות'), { target: { value: '45' } });
  const sessions = (await loadAll()).sessions;
  expect(sessions.map((x) => x.id)).toEqual(['s2', 's20', 's9']);
  expect(new Date(sessions[0].startedAt).toDateString()).toBe(old.toDateString());
  expect(sessions[0].endedAt - sessions[0].startedAt - sessions[0].pausedMs).toBe(45 * 60_000);
});

test('a missed workout can be added without moving the plan', async () => {
  await toPlan({}, H);
  const before = (await loadAll()).plan;
  await userEvent.click(screen.getByRole('button', { name: 'הוסף אימון שלא נרשם' }));
  const sheet = screen.getByRole('dialog', { name: 'אימון שלא נרשם' });
  await userEvent.click(within(sheet).getByRole('radio', { name: /תנועה ודינמיות/ }));
  const day = new Date(Date.now() - 5 * DAY);
  const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
  fireEvent.change(within(sheet).getByLabelText('תאריך'), { target: { value: iso } });
  await userEvent.click(within(sheet).getByRole('button', { name: 'הוסף' }));
  expect(await screen.findByRole('heading', { name: 'תנועה ודינמיות' })).toBeInTheDocument();
  const d = await loadAll();
  expect(d.sessions.map((x) => x.templateId)).toEqual(['P1A', 'P1A', 'P1B', 'P1A']);
  expect(new Date(d.sessions[2].endedAt).toDateString()).toBe(day.toDateString());
  expect(d.sessions[2].blocks.length).toBeGreaterThan(0);
  expect(d.plan).toEqual(before);
});
