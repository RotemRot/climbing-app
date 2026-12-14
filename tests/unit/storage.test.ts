import { beforeEach, expect, test } from 'vitest';
import { clear } from 'idb-keyval';
import { loadAll, saveChanges } from '../../src/storage/db';
import { exportBackup, parseBackup } from '../../src/storage/backup';
import { DATA } from '../fixtures/data';

async function seed() {
  await saveChanges(DATA);
}

beforeEach(async () => clear());

test('empty database loads as first run', async () => {
  expect(await loadAll()).toEqual({ profile: null, plan: null, sessions: [], active: null });
});

test('activeSession round-trips', async () => {
  await seed();
  expect((await loadAll()).active).toEqual(DATA.active);
});

test('export → parse round-trip', () => {
  const res = parseBackup(exportBackup(DATA));
  expect(res).toEqual({ ok: true, data: DATA });
});

test('import rejects newer schema and keeps data', async () => {
  await seed();
  const res = parseBackup(JSON.stringify({ ...JSON.parse(exportBackup(DATA)), schemaVersion: 2 }));
  expect(res).toEqual({ ok: false, error: 'הקובץ נוצר בגרסה חדשה יותר של האפליקציה' });
  expect(await loadAll()).toEqual(DATA);
});

test('import rejects invalid JSON', () => {
  expect(parseBackup('{oops')).toEqual({ ok: false, error: 'הקובץ לא תקין' });
});

test('import rejects a JSON file that is not a backup', () => {
  expect(parseBackup('{"schemaVersion":1,"profile":{}}')).toEqual({ ok: false, error: 'הקובץ לא תקין' });
});

test('import rejects a backup missing fields the app reads on render', () => {
  const full = JSON.parse(exportBackup(DATA));
  const drop = (path: string[]) => {
    const copy = structuredClone(full);
    let o = copy;
    for (const k of path.slice(0, -1)) o = o[k];
    delete o[path.at(-1)!];
    return JSON.stringify(copy);
  };
  for (const path of [['plan', 'removed'], ['plan', 'permanentSwaps'], ['plan', 'pain'], ['profile', 'injuries'], ['profile', 'bodyWeightKg'], ['profile', 'goals']]) {
    expect(parseBackup(drop(path)), path.join('.')).toEqual({ ok: false, error: 'הקובץ לא תקין' });
  }
  const badSession = structuredClone(full);
  badSession.sessions = [{ ...structuredClone(DATA.active!.plan), id: 'x', startedAt: 1 }];
  expect(parseBackup(JSON.stringify(badSession))).toEqual({ ok: false, error: 'הקובץ לא תקין' });
});
