import { afterEach, expect, test, vi } from 'vitest';
import { connectGist, gistConfig, pullGist, pushGist, saveGistConfig } from '../../src/storage/gist';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const fetchMock = (...replies: Response[]) => vi.spyOn(globalThis, 'fetch').mockImplementation(async () => replies.shift()!);
afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); });

test('connect creates a private gist when there is no backup yet', async () => {
  const f = fetchMock(json([{ id: 'other', files: { 'notes.md': {} } }]), json({ id: 'g1' }, 201));
  expect(await connectGist('tok', '{"a":1}')).toEqual({ config: { token: 'tok', gistId: 'g1' }, found: false });
  const [url, init] = f.mock.calls[1];
  expect(url).toBe('https://api.github.com/gists');
  expect(init!.method).toBe('POST');
  expect(JSON.parse(init!.body as string)).toMatchObject({ public: false, files: { 'crux-backup.json': { content: '{"a":1}' } } });
  expect((init!.headers as Record<string, string>).Authorization).toBe('Bearer tok');
});

test('connect finds an existing backup and does not overwrite it', async () => {
  const f = fetchMock(json([{ id: 'g9', files: { 'crux-backup.json': {} } }]));
  expect(await connectGist('tok', '{}')).toEqual({ config: { token: 'tok', gistId: 'g9' }, found: true });
  expect(f).toHaveBeenCalledTimes(1);
});

test('push updates the backup file', async () => {
  const f = fetchMock(json({ id: 'g1' }));
  await pushGist({ token: 'tok', gistId: 'g1' }, 'DATA');
  const [url, init] = f.mock.calls[0];
  expect(url).toBe('https://api.github.com/gists/g1');
  expect(init!.method).toBe('PATCH');
  expect(JSON.parse(init!.body as string)).toEqual({ files: { 'crux-backup.json': { content: 'DATA' } } });
});

test('pull reads the file, following raw_url when GitHub truncates it', async () => {
  fetchMock(json({ files: { 'crux-backup.json': { content: 'SMALL', truncated: false } } }));
  expect(await pullGist({ token: 't', gistId: 'g' })).toBe('SMALL');
  vi.restoreAllMocks();
  fetchMock(json({ files: { 'crux-backup.json': { content: 'PART', truncated: true, raw_url: 'https://gist.githubusercontent.com/raw/x' } } }), new Response('FULL'));
  expect(await pullGist({ token: 't', gistId: 'g' })).toBe('FULL');
});

test('a bad token gives a Hebrew error', async () => {
  fetchMock(json({ message: 'Bad credentials' }, 401));
  await expect(connectGist('bad', '{}')).rejects.toThrow('הטוקן לא תקין');
});

test('config lives in localStorage, apart from the data backup', () => {
  expect(gistConfig()).toBeNull();
  saveGistConfig({ token: 't', gistId: 'g', lastAt: 5 });
  expect(gistConfig()).toEqual({ token: 't', gistId: 'g', lastAt: 5 });
  saveGistConfig(null);
  expect(gistConfig()).toBeNull();
});
