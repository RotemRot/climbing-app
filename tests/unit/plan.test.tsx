import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import type { AppData } from '../../src/domain/types';
import { loadAll } from '../../src/storage/db';
import { DATA, PLAN } from '../fixtures/data';
import { renderApp } from './helpers';

const toPlan = async (plan: Partial<typeof PLAN> = {}) => {
  const d: AppData = { ...DATA, active: null, plan: { ...PLAN, phaseStartedAt: Date.now() - 7 * 86_400_000, ...plan } };
  await renderApp(d);
  await userEvent.click(await screen.findByRole('button', { name: 'תוכנית' }));
};

test('marks the current phase', async () => {
  await toPlan();
  expect(within(screen.getByRole('listitem', { name: /חזרה לכושר/ })).getByText('אתה כאן')).toBeInTheDocument();
});

test('reorder via buttons changes the queue', async () => {
  await toPlan();
  const queue = screen.getByRole('list', { name: 'התור הקרוב' });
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
