import { get, setMany } from 'idb-keyval';
import type { AppData } from '../domain/types';

export const SCHEMA_VERSION = 1;

export async function loadAll(): Promise<AppData> {
  const [profile, plan, sessions, active] = await Promise.all([get('profile'), get('plan'), get('sessions'), get('active')]);
  return { profile: profile ?? null, plan: plan ?? null, sessions: sessions ?? [], active: active ?? null };
}

/** Writes the changed keys in one transaction, so finishing a workout never lands half-saved. */
export function saveChanges(patch: Partial<AppData>) {
  const entries: [string, unknown][] = Object.entries(patch);
  if (patch.profile) entries.push(['schemaVersion', SCHEMA_VERSION]);
  return entries.length ? setMany(entries) : Promise.resolve();
}

/** Replaces everything in one transaction, so a failed import never leaves half the data. */
export const saveAll = (d: AppData) =>
  setMany([['profile', d.profile], ['plan', d.plan], ['sessions', d.sessions], ['active', d.active], ['schemaVersion', SCHEMA_VERSION]]);

export async function requestPersist(): Promise<boolean> {
  return (await navigator.storage?.persist?.()) ?? false;
}
