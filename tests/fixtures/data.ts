import type { ActiveSession, AppData, PlanState, Profile } from '../../src/domain/types';

export const PROFILE: Profile = {
  maxGrade: 6,
  usualGrade: 5,
  breakWeeks: 8,
  goals: ['fitness', 'grade', 'endurance'],
  sessionsPerWeek: '2-3',
  sessionMinutes: [60, 90],
  equipment: ['wall', 'moonboard', 'hangboard', 'weights', 'pullup_bar', 'rings', 'dip_bars', 'mat'],
  injuries: [],
  bodyWeightKg: 70,
};

export const PLAN: PlanState = {
  phase: 1,
  phaseStartedAt: 1_700_000_000_000,
  rotation: 0,
  queue: ['P1A', 'P1B', 'P1C'],
  exercises: {},
  permanentSwaps: {},
  removed: [],
  pain: { areas: [], sessionsLeft: 0, askAgain: false },
  lastDeloadAt: null,
  deloadUntil: null,
  suggestion: null,
  dismissedUntil: null,
};

export const ACTIVE: ActiveSession = {
  plan: {
    templateId: 'P1A',
    name: 'נפח וטכניקה',
    readiness: 'ok',
    minutes: 75,
    notes: [],
    blocks: [
      { slot: 'main', exerciseId: 'volume_boulders', minutes: 30, prescribed: { kind: 'problems', count: 10, gradeLow: 3, gradeHigh: 4 }, done: 7, rating: 'easy' },
    ],
  },
  startedAt: 1_700_000_100_000,
  pauses: [{ from: 1_700_000_200_000, to: 1_700_000_260_000 }],
  openSlot: 'fingers',
  hang: { slot: 'fingers', startedAt: 1_700_000_300_000, pauses: [{ from: 1_700_000_310_000 }] },
};

export const DATA: AppData = { profile: PROFILE, plan: PLAN, sessions: [], active: ACTIVE };
