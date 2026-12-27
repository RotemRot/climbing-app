import { describe, expect, test } from 'vitest';
import { buildNextSession, createInitialPlanState, prescribedToday, suggestReadiness } from '../../src/domain/session';
import { exerciseById } from '../../src/domain/exercises';
import type { PlanState, SessionBlock, SessionLog, TemplateId } from '../../src/domain/types';
import { PROFILE } from '../fixtures/data';

const NOW = new Date('2026-12-14T18:00:00').getTime();
const H = 3600_000;
const DAY = 24 * H;
const plan = (over: Partial<PlanState> = {}): PlanState => ({ ...createInitialPlanState(PROFILE, NOW - 30 * DAY), ...over });
const phase2 = (queue: TemplateId[] = ['P2A', 'P2B', 'P2C']) => plan({ phase: 2, queue });
const log = (endedAt: number, blocks: Partial<SessionBlock>[], over: Partial<SessionLog> = {}): SessionLog => ({
  id: String(endedAt), templateId: 'P2A', name: '', readiness: 'ok', minutes: 60, notes: [],
  blocks: blocks.map((b) => ({ slot: 'main', exerciseId: 'volume_boulders', minutes: 30, prescribed: { kind: 'timed', minutes: 30 }, ...b })),
  startedAt: endedAt - H, endedAt, pausedMs: 0, rpe: 6, pain: [], notesText: '', changes: [], phase: 2, deload: false, ...over,
});
const block = (s: { blocks: SessionBlock[] }, slot: string) => s.blocks.find((b) => b.slot === slot);
const hasHigh = (s: { blocks: SessionBlock[] }) => s.blocks.some((b) => exerciseById(b.exerciseId)?.fingerLoad === 'high');

test('initial plan state starts phase 1 with the A-B-C queue', () => {
  const s = createInitialPlanState(PROFILE, NOW);
  expect(s).toMatchObject({ phase: 1, phaseStartedAt: NOW, rotation: 0, queue: ['P1A', 'P1B', 'P1C'], exercises: {}, removed: [] });
});

test('first session is P1A with volume V3–4 ×10 and min_hang assist 1', () => {
  const s = buildNextSession(plan(), PROFILE, [], 'ok', NOW);
  expect(s).toMatchObject({ templateId: 'P1A', name: 'נפח וטכניקה', minutes: 85, readiness: 'ok' });
  expect(block(s, 'main')).toMatchObject({ exerciseId: 'volume_boulders', prescribed: { count: 10, gradeLow: 3, gradeHigh: 4 } });
  expect(block(s, 'fingers')).toMatchObject({ exerciseId: 'min_hang', prescribed: { assist: 1 } });
});

test('no usable equipment leaves an empty session, not a crash', () => {
  const s = buildNextSession(plan(), { ...PROFILE, equipment: [] }, [], 'ok', NOW);
  expect(Array.isArray(s.blocks)).toBe(true);
});

test('prescribedToday applies tired and deload like the session builder', () => {
  expect(prescribedToday('volume_boulders', plan(), PROFILE, 24, 'tired', NOW)).toMatchObject({ count: 8, gradeLow: 2, gradeHigh: 3 });
  expect(prescribedToday('volume_boulders', plan({ deloadUntil: NOW + DAY }), PROFILE, 18, 'ok', NOW)).toMatchObject({ count: 6, gradeLow: 3, gradeHigh: 4 });
  expect(prescribedToday('volume_boulders', plan(), PROFILE, 30, 'ok', NOW)).toMatchObject({ count: 10, gradeLow: 3, gradeHigh: 4 });
});

test('next session follows the queue', () => {
  expect(buildNextSession(plan({ queue: ['P1B', 'P1C', 'P1A'] }), PROFILE, [], 'ok', NOW).templateId).toBe('P1B');
});

test('saved params win over defaults', () => {
  const p = { kind: 'problems', count: 14, gradeLow: 4, gradeHigh: 4 } as const;
  const s = buildNextSession(plan({ exercises: { volume_boulders: { params: p, initial: p, streak: null } } }), PROFILE, [], 'ok', NOW);
  expect(block(s, 'main')!.prescribed).toEqual(p);
});

describe('readiness', () => {
  test('tired: 55–65 minutes, no high finger, grades and volume down', () => {
    const s = buildNextSession(plan(), PROFILE, [], 'tired', NOW);
    expect(s.minutes).toBeGreaterThanOrEqual(55);
    expect(s.minutes).toBeLessThanOrEqual(65);
    expect(block(s, 'main')!.prescribed).toMatchObject({ count: 8, gradeLow: 2, gradeHigh: 3 });
    expect(hasHigh(buildNextSession(phase2(), PROFILE, [], 'tired', NOW))).toBe(false);
  });

  test('tired on a 90-minute template drops strength add-ons from the end until it fits', () => {
    const s = buildNextSession(plan({ queue: ['P1B'] }), PROFILE, [], 'tired', NOW);
    expect(s.minutes).toBeLessThanOrEqual(65);
    expect(s.blocks.map((b) => b.slot)).toEqual(['warmup', 'main', 'pull', 'push', 'legs']);
  });

  test('no bonus when it would pass the session maximum', () => {
    const s = buildNextSession(plan({ queue: ['P1B'] }), PROFILE, [], 'fresh', NOW);
    expect(block(s, 'bonus')).toBeUndefined();
    expect(s.minutes).toBe(85);
  });

  test('fresh adds a bonus block one band above the main band', () => {
    const s = buildNextSession(plan(), { ...PROFILE, sessionMinutes: [60, 105] }, [], 'fresh', NOW);
    expect(block(s, 'bonus')).toMatchObject({ exerciseId: 'volume_boulders', bonus: true, minutes: 15, prescribed: { count: 2, gradeLow: 4, gradeHigh: 5 } });
    expect(s.minutes).toBe(100);
  });

  test('more reps: strength and the main climb only, same minutes, no bonus', () => {
    const ok = buildNextSession(plan({ queue: ['P1C'] }), PROFILE, [], 'ok', NOW);
    const s = buildNextSession(plan({ queue: ['P1C'] }), PROFILE, [], 'fresh', NOW, 'reps');
    expect(s.minutes).toBe(ok.minutes);
    expect(block(s, 'bonus')).toBeUndefined();
    expect(block(s, 'main')).toMatchObject({ prescribed: { count: 12 } });
    expect(block(s, 'pull')).toMatchObject({ prescribed: { sets: 4, reps: 6 } });
    expect(block(s, 'legs')).toMatchObject({ prescribed: { sets: 3, reps: 9 } });
    for (const slot of ['warmup', 'fingers', 'core']) expect(block(s, slot)).toEqual(block(ok, slot));
  });

  test('more reps leaves 4x4 alone, and adds nothing with pain or in a deload week', () => {
    const build = (p: PlanState, r: 'ok' | 'fresh') => buildNextSession(p, PROFILE, [], r, NOW, 'reps').blocks;
    const p3 = plan({ phase: 3, queue: ['P3A'] });
    expect(build(p3, 'fresh').find((b) => b.slot === 'main')).toEqual(build(p3, 'ok').find((b) => b.slot === 'main'));
    for (const p of [plan({ pain: { areas: ['elbow'], sessionsLeft: 1, askAgain: true } }), plan({ deloadUntil: NOW + DAY })]) expect(build(p, 'fresh')).toEqual(build(p, 'ok'));
  });

  test('fresh adds no bonus while pain is active', () => {
    const s = buildNextSession(plan({ pain: { areas: ['elbow'], sessionsLeft: 1, askAgain: true } }), PROFILE, [], 'fresh', NOW);
    expect(block(s, 'bonus')).toBeUndefined();
  });

  test('tired drops one gym band, and never below V0–1', () => {
    const at = (g: number) => {
      const p = { kind: 'problems', count: 10, gradeLow: g, gradeHigh: g + 1 } as const;
      return block(buildNextSession(plan({ exercises: { volume_boulders: { params: p, initial: p, streak: null } } }), PROFILE, [], 'tired', NOW), 'main')!.prescribed;
    };
    expect(at(4)).toMatchObject({ gradeLow: 3, gradeHigh: 4 });
    expect(at(0)).toMatchObject({ gradeLow: 0, gradeHigh: 1 });
  });

  test('suggestReadiness: tired after 7 days off, with the reason', () => {
    expect(suggestReadiness([log(NOW - 7 * DAY, [])], plan(), NOW)).toEqual({ readiness: 'tired', reason: 'עברו 7 ימים ויותר מהאימון האחרון' });
    expect(suggestReadiness([log(NOW - 6 * DAY, [])], plan(), NOW)).toEqual({ readiness: 'ok' });
  });

  test('suggestReadiness: tired after an RPE 9 session', () => {
    expect(suggestReadiness([log(NOW - DAY, [], { rpe: 9 })], plan(), NOW)).toEqual({ readiness: 'tired', reason: 'האימון הקודם היה קשה מאוד' });
  });

  test('suggestReadiness: first session is ok', () => {
    expect(suggestReadiness([], plan(), NOW)).toEqual({ readiness: 'ok' });
  });
});

describe('phase 2 rules', () => {
  test('weekly 4x4 replaces P2B when there was no power-endurance session this week', () => {
    const s = buildNextSession(phase2(['P2B', 'P2C', 'P2A']), PROFILE, [], 'ok', NOW);
    expect(s).toMatchObject({ templateId: 'P2B', name: '4x4' });
    expect(block(s, 'main')!.exerciseId).toBe('four_by_four');
  });

  test('P2B stays power when 4x4 was done this week', () => {
    const h = [log(NOW - 3 * DAY, [{ slot: 'main', exerciseId: 'four_by_four' }])];
    expect(block(buildNextSession(phase2(['P2B', 'P2C', 'P2A']), PROFILE, h, 'ok', NOW), 'main')!.exerciseId).toBe('dyno_limit');
  });

  test('finger gap: within 48h of a heavy finger session the next template has no high blocks', () => {
    const h = [log(NOW - 20 * H, [{ slot: 'fingers', exerciseId: 'max_hang' }])];
    const s = buildNextSession(phase2(), PROFILE, h, 'ok', NOW);
    expect(s.templateId).not.toBe('P2A');
    expect(hasHigh(s)).toBe(false);
  });

  test('after 48h heavy fingers are allowed again', () => {
    const h = [log(NOW - 50 * H, [{ slot: 'fingers', exerciseId: 'max_hang' }])];
    expect(buildNextSession(phase2(), PROFILE, h, 'ok', NOW).templateId).toBe('P2A');
  });
});

describe('pain', () => {
  test('finger pain: no high blocks, main limit becomes volume', () => {
    const s = buildNextSession(phase2(), PROFILE, [], 'ok', NOW);
    const p = buildNextSession({ ...phase2(), pain: { areas: ['fingers'], sessionsLeft: 2, askAgain: true } }, PROFILE, [], 'ok', NOW);
    expect(hasHigh(s)).toBe(true);
    expect(hasHigh(p)).toBe(false);
    expect(exerciseById(block(p, 'main')!.exerciseId)!.goal).toBe('volume_technique');
  });

  test('shoulder pain removes exercises that stress the shoulder', () => {
    const s = buildNextSession(plan({ queue: ['P1B', 'P1C', 'P1A'], pain: { areas: ['shoulder'], sessionsLeft: 2, askAgain: true } }), PROFILE, [], 'ok', NOW);
    for (const b of s.blocks) expect(exerciseById(b.exerciseId)!.stresses, b.exerciseId).not.toContain('shoulder');
  });
});

describe('deload', () => {
  test('deload scales volume to 60% and removes limit', () => {
    const s = buildNextSession(plan({ deloadUntil: NOW + DAY }), PROFILE, [], 'ok', NOW);
    expect(block(s, 'main')!.prescribed).toMatchObject({ count: 6 });
    expect(s.minutes).toBe(51);
    const p2 = buildNextSession({ ...phase2(), deloadUntil: NOW + DAY }, PROFILE, [], 'ok', NOW);
    expect(p2.blocks.some((b) => exerciseById(b.exerciseId)!.goal === 'limit_power')).toBe(false);
  });

  test('precedence: modifiers never touch the base params', () => {
    const p = { kind: 'problems', count: 12, gradeLow: 3, gradeHigh: 4 } as const;
    const st = plan({ deloadUntil: NOW + DAY, exercises: { volume_boulders: { params: p, initial: p, streak: null } } });
    const before = structuredClone(st);
    buildNextSession(st, PROFILE, [], 'tired', NOW);
    buildNextSession(st, PROFILE, [], 'fresh', NOW);
    expect(st).toEqual(before);
  });

  test('no bonus block during a deload week', () => {
    expect(block(buildNextSession(plan({ deloadUntil: NOW + DAY }), PROFILE, [], 'fresh', NOW), 'bonus')).toBeUndefined();
  });
});

describe('equipment and library changes', () => {
  test('equipment removed mid-plan: no exercise needs missing equipment', () => {
    const s = buildNextSession(phase2(), { ...PROFILE, equipment: PROFILE.equipment.filter((q) => q !== 'moonboard') }, [], 'ok', NOW);
    expect(block(s, 'main')!.exerciseId).toBe('limit_boulders');
  });

  test('a slot with no valid exercise is dropped with a note', () => {
    const s = buildNextSession(plan({ queue: ['P1B'] }), { ...PROFILE, equipment: ['wall'] }, [], 'ok', NOW);
    expect(block(s, 'push')).toBeUndefined();
    expect(s.notes).toContain('אין תרגיל זמין ל-שרירים נגדיים — הבלוק הוסר');
    expect(block(s, 'legs')!.exerciseId).toBe('bulgarian_split_squat');
    expect(s.minutes).toBe(60);
  });

  test('removed exercise is replaced by another with the same goal', () => {
    const s = buildNextSession(plan({ removed: ['volume_boulders'] }), PROFILE, [], 'ok', NOW);
    expect(block(s, 'main')!.exerciseId).toBe('dyno_boulders');
  });

  test('permanent swap is used', () => {
    const s = buildNextSession(plan({ permanentSwaps: { volume_boulders: 'silent_feet' } }), PROFILE, [], 'ok', NOW);
    expect(block(s, 'main')!.exerciseId).toBe('silent_feet');
  });

  test('ids that left the library do not break the session', () => {
    const gone = { kind: 'timed', minutes: 5 } as const;
    const st = plan({
      queue: ['PX9' as TemplateId, 'P1B', 'P1C'],
      permanentSwaps: { volume_boulders: 'gone_ex' },
      removed: ['gone_too'],
      exercises: { gone_ex: { params: gone, initial: gone, streak: null } },
    });
    const h = [log(NOW - 20 * H, [{ exerciseId: 'gone_ex' }])];
    const s = buildNextSession(st, PROFILE, h, 'ok', NOW);
    expect(s.templateId).toBe('P1A');
    expect(block(s, 'main')!.exerciseId).toBe('volume_boulders');
  });

  test('saved params of the wrong kind fall back to defaults', () => {
    const wrong = { kind: 'timed', minutes: 5 } as const;
    const s = buildNextSession(plan({ exercises: { volume_boulders: { params: wrong, initial: wrong, streak: null } } }), PROFILE, [], 'ok', NOW);
    expect(block(s, 'main')!.prescribed).toMatchObject({ kind: 'problems', count: 10 });
  });
});
