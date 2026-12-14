import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import type { SessionLog } from '../../src/domain/types';
import { exportBackup } from '../../src/storage/backup';
import { loadAll } from '../../src/storage/db';
import { gistConfig, saveGistConfig } from '../../src/storage/gist';
import { DATA } from '../fixtures/data';
import { renderApp } from './helpers';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); });
const section = () => screen.getByRole('region', { name: 'גיבוי' });
const toProfile = async () => {
  await renderApp({ ...DATA, active: null });
  await userEvent.click(await screen.findByRole('button', { name: 'פרופיל' }));
};

test('connecting with a new token creates the backup and shows it is on', async () => {
  const f = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(json([])).mockResolvedValueOnce(json({ id: 'g1' }, 201));
  await toProfile();
  fireEvent.change(within(section()).getByLabelText('טוקן של GitHub'), { target: { value: 'ghp_x' } });
  await userEvent.click(within(section()).getByRole('button', { name: 'חבר גיבוי אוטומטי' }));
  expect(await within(section()).findByText(/גיבוי אוטומטי ל-GitHub פעיל/)).toBeInTheDocument();
  expect(gistConfig()).toMatchObject({ token: 'ghp_x', gistId: 'g1' });
  expect(f).toHaveBeenCalledTimes(2);
});

test('connecting on a new phone finds the old backup and restores it', async () => {
  const old = { ...DATA, active: null, sessions: [{ ...DATA.active!.plan, id: 'old', startedAt: 1, endedAt: 2, pausedMs: 0, rpe: 6, pain: [], notesText: '', changes: [], phase: 1, deload: false } as SessionLog] };
  vi.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(json([{ id: 'g9', files: { 'crux-backup.json': {} } }]))
    .mockResolvedValueOnce(json({ files: { 'crux-backup.json': { content: exportBackup(old) } } }));
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  await toProfile();
  fireEvent.change(within(section()).getByLabelText('טוקן של GitHub'), { target: { value: 'ghp_x' } });
  await userEvent.click(within(section()).getByRole('button', { name: 'חבר גיבוי אוטומטי' }));
  await waitFor(async () => expect((await loadAll()).sessions.map((s) => s.id)).toEqual(['old']));
  expect(gistConfig()).toMatchObject({ gistId: 'g9' });
});

test('saving changes backs up to the gist automatically', async () => {
  saveGistConfig({ token: 't', gistId: 'g1' });
  const f = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json({ id: 'g1' }));
  await toProfile();
  await userEvent.click(screen.getByRole('button', { name: 'עדכן את התוכנית' }));
  await waitFor(() => expect(f).toHaveBeenCalled(), { timeout: 4000 });
  const [url, init] = f.mock.calls[0];
  expect(url).toBe('https://api.github.com/gists/g1');
  expect(JSON.parse(JSON.parse(init!.body as string).files['crux-backup.json'].content)).toMatchObject({ schemaVersion: 1 });
  await waitFor(() => expect(gistConfig()!.lastAt).toBeGreaterThan(0));
});

test('a failed backup is shown in the profile', async () => {
  saveGistConfig({ token: 't', gistId: 'g1' });
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(json({}, 401));
  await toProfile();
  await userEvent.click(within(section()).getByRole('button', { name: 'גבה עכשיו' }));
  expect(await within(section()).findByText(/הגיבוי האחרון נכשל/)).toBeInTheDocument();
});

test('deleting all data also disconnects the backup, so it is not overwritten', async () => {
  saveGistConfig({ token: 't', gistId: 'g1' });
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  await toProfile();
  await userEvent.click(screen.getByRole('button', { name: 'מחיקת כל הנתונים' }));
  await waitFor(() => expect(gistConfig()).toBeNull());
});
