// Automatic online backup to a private GitHub gist. The token stays in this browser's localStorage,
// never in the data backup itself.
const KEY = 'crux-gist';
const FILE = 'crux-backup.json';

export interface GistConfig { token: string; gistId: string; lastAt?: number; lastError?: string }

export const gistConfig = (): GistConfig | null => JSON.parse(localStorage.getItem(KEY) ?? 'null');
export const saveGistConfig = (c: GistConfig | null) => (c ? localStorage.setItem(KEY, JSON.stringify(c)) : localStorage.removeItem(KEY));

async function api<T>(token: string, path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`https://api.github.com${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
  });
  if (res.status === 401) throw new Error('הטוקן לא תקין או שפג תוקפו');
  if (res.status === 403 || res.status === 404) throw new Error('לטוקן אין הרשאה ל-Gist');
  if (!res.ok) throw new Error(`GitHub החזיר שגיאה ${res.status}`);
  return res.json() as Promise<T>;
}

type Gist = { id: string; files: Record<string, { content?: string; truncated?: boolean; raw_url?: string }> };

/** Finds the existing Crux backup gist (a new phone must restore it, not overwrite it), or creates one. */
export async function connectGist(token: string, text: string): Promise<{ config: GistConfig; found: boolean }> {
  // shortcut: looks at the newest 100 gists only, enough unless the account has hundreds of newer gists
  const mine = await api<Gist[]>(token, '/gists?per_page=100');
  const existing = mine.find((g) => FILE in g.files);
  if (existing) return { config: { token, gistId: existing.id }, found: true };
  const created = await api<Gist>(token, '/gists', {
    method: 'POST',
    body: JSON.stringify({ description: 'Crux – גיבוי אוטומטי', public: false, files: { [FILE]: { content: text } } }),
  });
  return { config: { token, gistId: created.id }, found: false };
}

export const pushGist = (c: GistConfig, text: string) =>
  api<Gist>(c.token, `/gists/${c.gistId}`, { method: 'PATCH', body: JSON.stringify({ files: { [FILE]: { content: text } } }) });

export async function pullGist(c: GistConfig): Promise<string> {
  const file = (await api<Gist>(c.token, `/gists/${c.gistId}`)).files[FILE];
  if (!file) throw new Error('לא נמצא קובץ גיבוי ב-Gist');
  if (!file.truncated) return file.content ?? '';
  const raw = await fetch(file.raw_url!);
  if (!raw.ok) throw new Error(`GitHub החזיר שגיאה ${raw.status}`);
  return raw.text();
}
