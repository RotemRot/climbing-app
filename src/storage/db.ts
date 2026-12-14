import { get, setMany, set } from 'idb-keyval';
import type { ActiveSession, AppData, PlanState, Profile, SessionLog } from '../domain/types';

export const SCHEMA_VERSION = 1;

export async function loadAll(): Promise<AppData> {
  const [profile, plan, sessions, active] = await Promise.all([get('profile'), get('plan'), get('sessions'), get('active')]);
  return { profile: profile ?? null, plan: plan ?? null, sessions: sessions ?? [], active: active ?? null };
}

export const saveProfile = (p: Profile) => setMany([['profile', p], ['schemaVersion', SCHEMA_VERSION]]);
export const savePlan = (s: PlanState) => set('plan', s);
export const saveSessions = (list: SessionLog[]) => set('sessions', list);
export const saveActive = (a: ActiveSession | null) => set('active', a);

/** Replaces everything in one transaction, so a failed import never leaves half the data. */
export const saveAll = (d: AppData) =>
  setMany([['profile', d.profile], ['plan', d.plan], ['sessions', d.sessions], ['active', d.active], ['schemaVersion', SCHEMA_VERSION]]);

export async function requestPersist(): Promise<boolean> {
  return (await navigator.storage?.persist?.()) ?? false;
}
