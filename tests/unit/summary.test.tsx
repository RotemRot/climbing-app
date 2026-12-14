import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { buildNextSession } from '../../src/domain/session';
import type { AppData } from '../../src/domain/types';
import { loadAll } from '../../src/storage/db';
import { DATA, PLAN, PROFILE } from '../fixtures/data';
import { findFullText, renderApp } from './helpers';

const seed = (): AppData => {
  const plan = buildNextSession(PLAN, PROFILE, [], 'ok', Date.now());
  plan.blocks = plan.blocks.map((b) => (b.slot === 'main' ? { ...b, rating: 'easy', done: 10 } : b));
  return { ...DATA, active: { plan, startedAt: Date.now() - 70 * 60_000, pauses: [], openSlot: 'main', hang: null } };
};
const toSummary = async () => {
  await renderApp(seed());
  await userEvent.click(await screen.findByRole('button', { name: 'סיים אימון' }));
  await screen.findByRole('heading', { name: 'אימון הושלם' });
};
const save = () => screen.getByRole('button', { name: 'שמור ועדכן את התוכנית' });

test('save disabled until RPE chosen', async () => {
  await toSummary();
  expect(save()).toBeDisabled();
  await userEvent.click(screen.getByRole('button', { name: '6' }));
  expect(save()).toBeEnabled();
});

test('RPE grid is LTR from 1 to 10', async () => {
  await toSummary();
  const g = screen.getByRole('group', { name: 'כמה קשה היה האימון כולו?' });
  expect(g).toHaveAttribute('dir', 'ltr');
  expect(g.querySelector('button')!.textContent).toBe('1');
});

test('shows duration and problem count', async () => {
  await toSummary();
  expect(await findFullText('70 דק׳ · 10 בעיות · 5 בלוקים')).not.toHaveLength(0);
});

test('preview lists Hebrew change texts', async () => {
  await toSummary();
  expect(await findFullText('בולדרים בנפח: עולים ל-12 בעיות')).not.toHaveLength(0);
  expect(await findFullText('היה 10 · סימנת "קל"')).not.toHaveLength(0);
});

test('finishSession is idempotent', async () => {
  await toSummary();
  await userEvent.click(screen.getByRole('button', { name: '6' }));
  const btn = save();
  fireEvent.click(btn);
  fireEvent.click(btn);
  await screen.findByRole('heading', { name: 'האימון הבא' });
  const d = await loadAll();
  expect(d.sessions).toHaveLength(1);
  expect(d.active).toBeNull();
  expect(d.plan!.exercises.volume_boulders.params).toMatchObject({ count: 12 });
  expect(d.plan!.queue).toEqual(['P1B', 'P1C', 'P1A']);
});

test('pain fingers sets plan pain', async () => {
  await toSummary();
  await userEvent.click(screen.getByRole('button', { name: '7' }));
  await userEvent.click(screen.getByRole('button', { name: 'אצבעות' }));
  expect(screen.getByRole('button', { name: 'הכול טוב' })).toHaveAttribute('aria-pressed', 'false');
  await userEvent.click(save());
  await waitFor(async () => expect((await loadAll()).plan!.pain).toEqual({ areas: ['fingers'], sessionsLeft: 2, askAgain: true }));
});

test('back returns to the workout', async () => {
  await toSummary();
  await userEvent.click(screen.getByRole('button', { name: 'חזרה לאימון' }));
  expect(screen.getByRole('button', { name: 'מזער את האימון' })).toBeInTheDocument();
});

test('delete drops the workout without saving or changing the plan', async () => {
  await toSummary();
  vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
  const del = screen.getByRole('button', { name: 'מחק את האימון' });
  await userEvent.click(del);
  expect(screen.getByRole('heading', { name: 'אימון הושלם' })).toBeInTheDocument();
  await userEvent.click(del);
  await waitFor(() => expect(screen.queryByRole('heading', { name: 'אימון הושלם' })).not.toBeInTheDocument());
  const saved = await loadAll();
  expect(saved.active).toBeNull();
  expect(saved.sessions).toEqual(DATA.sessions);
  expect(saved.plan).toEqual(PLAN);
});
