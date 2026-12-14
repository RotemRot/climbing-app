import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { exerciseById } from '../../src/domain/exercises';
import { buildNextSession } from '../../src/domain/session';
import { loadAll } from '../../src/storage/db';
import { DATA, PLAN, PROFILE } from '../fixtures/data';
import { renderApp } from './helpers';

test('first run shows onboarding without tab bar', async () => {
  await renderApp();
  expect(await screen.findByRole('heading', { name: 'בוא נבנה לך תוכנית' })).toBeInTheDocument();
  expect(screen.queryByRole('navigation')).toBeNull();
});

test('saving profile creates plan and shows Today', async () => {
  await renderApp();
  await userEvent.click(await screen.findByRole('button', { name: 'בנה לי תוכנית' }));
  expect(await screen.findByRole('heading', { name: 'האימון הבא' })).toBeInTheDocument();
  expect(screen.getByRole('navigation')).toBeInTheDocument();
  const d = await loadAll();
  expect(d.plan?.queue).toEqual(['P1A', 'P1B', 'P1C']);
  expect(d.profile?.equipment).not.toContain('kilter');
});

test('reload restores active workout overlay', async () => {
  await renderApp(DATA);
  expect(await screen.findByRole('button', { name: 'מזער את האימון' })).toBeInTheDocument();
});

test('active session shows mini-bar on other tabs', async () => {
  await renderApp(DATA);
  await userEvent.click(await screen.findByRole('button', { name: 'מזער את האימון' }));
  expect(screen.getByRole('button', { name: /אימון פעיל/ })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'התקדמות' }));
  await userEvent.click(screen.getByRole('button', { name: /אימון פעיל/ }));
  expect(screen.getByRole('button', { name: 'מזער את האימון' })).toBeInTheDocument();
});

test('every tab is reachable from every tab', async () => {
  await renderApp({ ...DATA, active: null });
  for (const name of ['תוכנית', 'התקדמות', 'פרופיל', 'היום']) {
    await userEvent.click(await screen.findByRole('button', { name }));
    await waitFor(() => expect(screen.getByRole('button', { name })).toHaveAttribute('aria-current', 'page'));
  }
});

test('unticking equipment mid-workout replaces the blocks that need it', async () => {
  const plan = buildNextSession(PLAN, PROFILE, [], 'ok', Date.now());
  expect(plan.blocks.find((b) => b.slot === 'fingers')?.exerciseId).toBe('min_hang');
  await renderApp({ ...DATA, active: { plan, startedAt: Date.now(), pauses: [], openSlot: 'main', hang: null } });
  await userEvent.click(await screen.findByRole('button', { name: 'מזער את האימון' }));
  await userEvent.click(screen.getByRole('button', { name: 'פרופיל' }));
  await userEvent.click(screen.getByRole('button', { name: 'האנגבורד' }));
  await userEvent.click(screen.getByRole('button', { name: 'עדכן את התוכנית' }));
  await waitFor(async () => {
    const fingers = (await loadAll()).active!.plan.blocks.find((b) => b.slot === 'fingers')!;
    const ex = exerciseById(fingers.exerciseId)!;
    expect(fingers.skipped || !ex.equipment.includes('hangboard')).toBe(true);
  });
});
