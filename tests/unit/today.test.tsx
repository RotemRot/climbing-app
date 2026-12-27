import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import type { AppData, SessionLog } from '../../src/domain/types';
import { loadAll } from '../../src/storage/db';
import { DATA, PLAN, PROFILE } from '../fixtures/data';
import { findFullText, renderApp } from './helpers';

const DAY = 86_400_000;
const past = (daysAgo: number, rpe = 6): SessionLog => ({
  id: String(daysAgo), templateId: 'P1C', name: 'מעגלים קלים', readiness: 'ok', minutes: 60, notes: [], changes: [],
  blocks: [], startedAt: Date.now() - daysAgo * DAY - 3600_000, endedAt: Date.now() - daysAgo * DAY, pausedMs: 0,
  rpe, pain: [], notesText: '', phase: 1, deload: false,
});
const seed = (over: Partial<AppData> = {}, plan: Partial<typeof PLAN> = {}): AppData => ({
  ...DATA, active: null, plan: { ...PLAN, phaseStartedAt: Date.now() - 10 * DAY, ...plan }, ...over,
});
const card = () => screen.getByRole('region', { name: 'האימון הבא' });

test('normal day shows the queued session with its blocks', async () => {
  await renderApp(seed({ sessions: [past(2)] }));
  expect(await findFullText('עברו 2 ימים מהאימון האחרון')).not.toHaveLength(0);
  expect(within(card()).getByRole('heading', { name: 'נפח וטכניקה' })).toBeInTheDocument();
  expect(within(card()).getByText(/בולדרים בנפח/)).toBeInTheDocument();
  expect(card().textContent).toContain('85 דק׳');
  expect(screen.getByRole('button', { name: 'רגיל' })).toHaveAttribute('aria-pressed', 'true');
});

test('tired is suggested after a week off and shortens the session', async () => {
  await renderApp(seed({ sessions: [past(8)] }));
  expect(await screen.findByRole('button', { name: 'עייף' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByText('עברו 7 ימים ויותר מהאימון האחרון')).toBeInTheDocument();
  expect(card().textContent).toContain('60 דק׳');
});

test('fresh adds the bonus block live', async () => {
  await renderApp(seed({ profile: { ...PROFILE, sessionMinutes: [60, 105] } }));
  await userEvent.click(await screen.findByRole('button', { name: 'מלא אנרגיה' }));
  expect(card().textContent).toContain('100 דק׳');
  expect(within(card()).getByText(/בונוס/)).toBeInTheDocument();
});

test('fresh fits a shorter bonus into the 10 minutes left', async () => {
  await renderApp(seed({ profile: { ...PROFILE, sessionMinutes: [60, 100] } }, { queue: ['P1C'] }));
  await userEvent.click(await screen.findByRole('button', { name: 'מלא אנרגיה' }));
  expect(card().textContent).toContain('100 דק׳');
  expect(within(card()).getByText(/בונוס:/)).toBeInTheDocument();
});

test('fresh adds reps instead when there is no room for the bonus', async () => {
  await renderApp(seed({}, { queue: ['P1B'] }));
  await userEvent.click(await screen.findByRole('button', { name: 'מלא אנרגיה' }));
  expect(card().textContent).toContain('85 דק׳');
  expect(within(card()).queryByText(/בונוס:/)).toBeNull();
  expect(screen.getByRole('button', { name: 'בלוק בונוס' })).toBeDisabled();
  expect(card().textContent).toContain('4×6');
  expect(await findFullText('אין מקום לבלוק בונוס באורך האימון שהגדרת. להיום בלבד: עוד חזרה בכל סט כוח ועוד 2 בעיות בבלוק הטיפוס.')).not.toHaveLength(0);
});

test('fresh can add reps instead of a bonus block, and go back', async () => {
  await renderApp(seed({ profile: { ...PROFILE, sessionMinutes: [60, 105] } }));
  await userEvent.click(await screen.findByRole('button', { name: 'מלא אנרגיה' }));
  await userEvent.click(screen.getByRole('button', { name: 'יותר חזרות' }));
  expect(card().textContent).toContain('85 דק׳');
  expect(card().textContent).toContain('12 בעיות');
  expect(card().textContent).toContain('3×9');
  expect(within(card()).queryByText(/בונוס:/)).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'בלוק בונוס' }));
  expect(within(card()).getByText(/בונוס:/)).toBeInTheDocument();
});

test('no extra to choose in a deload week', async () => {
  await renderApp(seed({}, { deloadUntil: Date.now() + DAY }));
  await userEvent.click(await screen.findByRole('button', { name: 'מלא אנרגיה' }));
  expect(screen.queryByRole('button', { name: 'יותר חזרות' })).toBeNull();
  expect(screen.getByText(/אין תוספת היום/)).toBeInTheDocument();
});

test('start creates an active session with startedAt', async () => {
  await renderApp(seed());
  await userEvent.click(await screen.findByRole('button', { name: 'התחל אימון' }));
  const a = (await loadAll()).active!;
  expect(a.startedAt).toBeGreaterThan(Date.now() - 5000);
  expect(a.pauses).toEqual([]);
  expect(a.plan.templateId).toBe('P1A');
  expect(screen.getByRole('button', { name: 'מזער את האימון' })).toBeInTheDocument();
});

test('the pencil opens the workout paused, to edit before starting', async () => {
  await renderApp(seed());
  await userEvent.click(await screen.findByRole('button', { name: 'ערוך את האימון לפני שמתחילים' }));
  expect((await loadAll()).active!.pauses[0].to).toBeUndefined();
});

test('suggestion banner accept switches phase', async () => {
  await renderApp(seed({ sessions: [past(43)] }, { phaseStartedAt: Date.now() - 44 * DAY, lastDeloadAt: Date.now() - 5 * DAY }));
  expect(await screen.findByText('עוברים לשלב 2?')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'כן, עוברים' }));
  expect((await loadAll()).plan!.phase).toBe(2);
  expect(screen.queryByText('עוברים לשלב 2?')).toBeNull();
});

test('pain question clears on לא', async () => {
  await renderApp(seed({}, { pain: { areas: ['fingers'], sessionsLeft: 1, askAgain: true } }));
  expect(await screen.findByText('עדיין כואב באצבעות?')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'לא, עבר' }));
  expect((await loadAll()).plan!.pain).toEqual({ areas: [], sessionsLeft: 0, askAgain: false });
});

test('info button explains how to do the exercise', async () => {
  await renderApp(seed());
  await userEvent.click(await screen.findByRole('button', { name: 'איך מבצעים: בולדרים בנפח' }));
  const dialog = screen.getByRole('dialog', { name: 'בולדרים בנפח' });
  expect(within(dialog).getByText(/כל בעיה צריכה להיסגר בניסיון/)).toBeInTheDocument();
  await userEvent.click(within(dialog).getByRole('button', { name: 'סגור' }));
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('coming back to the app after days refreshes Today', async () => {
  await renderApp(seed({ sessions: [past(1)] }));
  expect(await findFullText('עבר יום אחד מהאימון האחרון')).not.toHaveLength(0);
  const later = Date.now() + 7 * DAY;
  const spy = vi.spyOn(Date, 'now').mockReturnValue(later);
  document.dispatchEvent(new Event('visibilitychange'));
  expect(await findFullText('עברו 8 ימים מהאימון האחרון')).not.toHaveLength(0);
  expect(screen.getByRole('button', { name: 'עייף' })).toHaveAttribute('aria-pressed', 'true');
  spy.mockRestore();
});

test('a session with no usable exercises cannot be started', async () => {
  // bodyweight exercises need no equipment, so they are removed too
  const removed = ['bulgarian_split_squat', 'pistol_progression', 'core_free'];
  await renderApp(seed({ profile: { ...DATA.profile!, equipment: [] } }, { removed }));
  expect(await screen.findByText(/אין תרגילים שמתאימים לציוד/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /התחל אימון/ })).toBeDisabled();
});

test('the week counts from the first workout, not from when the plan was made', async () => {
  await renderApp(seed({}, { phaseStartedAt: Date.now() - 10 * DAY }));
  expect(await findFullText('שבוע 1 מתוך כ-4')).not.toHaveLength(0);
});

test('after the first workout the week advances with the calendar', async () => {
  await renderApp(seed({ sessions: [past(8)] }, { phaseStartedAt: Date.now() - 20 * DAY }));
  expect(await findFullText('שבוע 2 מתוך כ-4')).not.toHaveLength(0);
});
