import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as idb from 'idb-keyval';
import { expect, test, vi } from 'vitest';
import { buildNextSession } from '../../src/domain/session';
import { DATA, PLAN, PROFILE } from '../fixtures/data';
import { renderApp } from './helpers';

vi.mock('idb-keyval', async (orig) => {
  const real = await orig<typeof import('idb-keyval')>();
  return { ...real, get: vi.fn(real.get), set: vi.fn(real.set), setMany: vi.fn(real.setMany) };
});

test('finishing writes plan, sessions and active in one transaction', async () => {
  const plan = buildNextSession(PLAN, PROFILE, [], 'ok', Date.now());
  await renderApp({ ...DATA, active: { plan, startedAt: Date.now() - 60 * 60_000, pauses: [], openSlot: 'main', hang: null } });
  await userEvent.click(await screen.findByRole('button', { name: 'סיים אימון' }));
  await userEvent.click(await screen.findByRole('button', { name: '6' }));
  vi.mocked(idb.set).mockClear();
  vi.mocked(idb.setMany).mockClear();
  await userEvent.click(screen.getByRole('button', { name: 'שמור ועדכן את התוכנית' }));
  await screen.findByRole('heading', { name: 'האימון הבא' });
  expect(idb.set).not.toHaveBeenCalled();
  expect(idb.setMany).toHaveBeenCalledTimes(1);
  expect(vi.mocked(idb.setMany).mock.calls[0][0].map(([k]) => k)).toEqual(expect.arrayContaining(['plan', 'sessions', 'active']));
});

test('a failed save warns the user instead of failing silently', async () => {
  const alert = vi.spyOn(window, 'alert').mockImplementation(() => {});
  await renderApp({ ...DATA, active: null });
  vi.mocked(idb.setMany).mockRejectedValueOnce(new Error('QuotaExceededError'));
  await userEvent.click(await screen.findByRole('button', { name: 'מלא אנרגיה' }));
  await userEvent.click(screen.getByRole('button', { name: /התחל אימון/ }));
  await vi.waitFor(() => expect(alert).toHaveBeenCalledWith(expect.stringContaining('השמירה נכשלה')));
});

test('storage that cannot be read shows a Hebrew error, not a blank app', async () => {
  vi.mocked(idb.get).mockRejectedValueOnce(new Error('blocked'));
  await renderApp(DATA);
  expect(await screen.findByRole('alert')).toHaveTextContent('לא הצלחנו לפתוח את הנתונים');
});
