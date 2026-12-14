import type { AppData } from '../domain/types';
import { SCHEMA_VERSION } from './db';

const INVALID = 'הקובץ לא תקין';
const NEWER = 'הקובץ נוצר בגרסה חדשה יותר של האפליקציה';

export function exportBackup(data: AppData): string {
  return JSON.stringify({ schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), ...data });
}

/** Older schema versions are upgraded here; v1 is the first, so nothing to do yet. */
export function migrate(raw: Record<string, unknown>): AppData {
  const { profile, plan, sessions, active } = raw as unknown as AppData;
  return { profile, plan, sessions, active };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function parseBackup(text: string): { ok: true; data: AppData } | { ok: false; error: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: INVALID };
  }
  if (!isObj(raw) || typeof raw.schemaVersion !== 'number') return { ok: false, error: INVALID };
  if (raw.schemaVersion > SCHEMA_VERSION) return { ok: false, error: NEWER };
  const { profile, plan, sessions, active } = raw;
  const valid =
    isObj(profile) && typeof profile.maxGrade === 'number' && typeof profile.bodyWeightKg === 'number' &&
    Array.isArray(profile.equipment) && Array.isArray(profile.injuries) && Array.isArray(profile.goals) &&
    isObj(plan) && typeof plan.phase === 'number' && Array.isArray(plan.queue) && isObj(plan.exercises) &&
    isObj(plan.permanentSwaps) && Array.isArray(plan.removed) && isObj(plan.pain) && Array.isArray(plan.pain.areas) &&
    Array.isArray(sessions) &&
    sessions.every((s) => isObj(s) && Array.isArray(s.blocks) && typeof s.startedAt === 'number' && typeof s.endedAt === 'number' &&
      typeof s.rpe === 'number' && Array.isArray(s.changes)) &&
    (active === null || (isObj(active) && isObj(active.plan) && Array.isArray(active.plan.blocks) && Array.isArray(active.pauses) && typeof active.startedAt === 'number'));
  if (!valid) return { ok: false, error: INVALID };
  return { ok: true, data: migrate(raw) };
}
