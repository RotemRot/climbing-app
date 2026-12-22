export type Phase = 1 | 2 | 3;
export type Goal =
  | 'warmup' | 'volume_technique' | 'finger_strength' | 'limit_power' | 'power_endurance'
  | 'aerobic_endurance' | 'pull_strength' | 'antagonist' | 'general_strength' | 'core' | 'mobility';
export type Equipment = 'wall' | 'moonboard' | 'hangboard' | 'weights' | 'pullup_bar' | 'rings' | 'dip_bars' | 'mat' | 'kilter';
export type BodyArea = 'fingers' | 'shoulder' | 'elbow' | 'wrist';
export type Rating = 'easy' | 'right' | 'hard' | 'fail';
export type Readiness = 'tired' | 'ok' | 'fresh';
export type FingerLoad = 'none' | 'low' | 'high';
/** 1 שתי רגליים · 2 רגל אחת · 3 קצות אצבעות · 4 בלי רגליים */
export type AssistLevel = 1 | 2 | 3 | 4;
export type Edge = 25 | 20 | 18 | 15;

export type ProblemsParams = { kind: 'problems'; count: number; gradeLow: number; gradeHigh: number; attempts?: number; rounds?: number; restMin?: number };
export type HangParams = { kind: 'hang'; edgeMm: Edge; assist: AssistLevel | null; addedKg: number; hangS: number; restS: number; reps: number; sets: number; setRestS: number };
export type HangTiming = Pick<HangParams, 'hangS' | 'restS' | 'reps' | 'sets' | 'setRestS'>;
export type StrengthParams = { kind: 'strength'; sets: number; reps: number; addedKg: number };
export type TimedParams = { kind: 'timed'; minutes: number };
export type Params = ProblemsParams | HangParams | StrengthParams | TimedParams;

export interface Exercise {
  id: string;
  name: string;
  hint: string;
  /** Step-by-step how to perform it, shown from the ⓘ button. */
  howTo: string[];
  goal: Goal;
  kind: Params['kind'];
  equipment: Equipment[];
  fingerLoad: FingerLoad;
  phases: Phase[];
  stresses: BodyArea[];
  /** A strength lift held for time, one hand after the other: runs on the hang timer. restS is the hand switch. */
  hold?: { hangS: number; restS: number; setRestS: number };
}

export type TemplateId = 'P1A' | 'P1B' | 'P1C' | 'P2A' | 'P2B' | 'P2C' | 'P3A' | 'P3B' | 'P3C';
export interface TemplateBlock { slot: string; goal: Goal; minutes: number; preferred: string }
export interface Template { id: TemplateId; phase: Phase; name: string; blocks: TemplateBlock[] }

export interface Profile {
  maxGrade: number;
  usualGrade: number;
  breakWeeks: number;
  goals: string[];
  sessionsPerWeek: string;
  sessionMinutes: [number, number];
  equipment: Equipment[];
  injuries: BodyArea[];
  bodyWeightKg: number;
}

export interface Change {
  exerciseId?: string;
  dir: 'up' | 'same' | 'down';
  /** Hebrew, e.g. 'בולדרים בנפח: עולים ל-V4' */
  text: string;
  /** Hebrew, e.g. 'היה V3–4 · סימנת "קל"' */
  reason: string;
}
export interface SessionBlock {
  slot: string;
  exerciseId: string;
  minutes: number;
  prescribed: Params;
  done?: number;
  setsDone?: number;
  rating?: Rating;
  swappedFrom?: string;
  skipped?: boolean;
  bonus?: boolean;
  /** The user edited the target by hand: it becomes the new base (spec 8.4). */
  edited?: boolean;
  /** The target before the first manual edit, so only what the user changed becomes the base. */
  planned?: Params;
}
export interface PlannedSession { templateId: TemplateId; name: string; readiness: Readiness; blocks: SessionBlock[]; minutes: number; notes: string[] }
export interface SessionLog extends PlannedSession {
  id: string;
  startedAt: number;
  endedAt: number;
  pausedMs: number;
  rpe: number;
  pain: BodyArea[];
  notesText: string;
  changes: Change[];
  phase: Phase;
  deload: boolean;
}
export interface Pause { from: number; to?: number }
export interface ActiveSession {
  plan: PlannedSession;
  startedAt: number;
  pauses: Pause[];
  openSlot: string;
  hang: { slot: string; startedAt: number; pauses: Pause[] } | null;
}
export interface ExerciseState { params: Params; initial: Params; streak: { rating: Rating; count: number } | null }
export interface Suggestion { type: 'phase' | 'deload'; to?: Phase; reason: string }
export interface PlanState {
  phase: Phase;
  phaseStartedAt: number;
  rotation: number;
  queue: TemplateId[];
  exercises: Record<string, ExerciseState>;
  permanentSwaps: Record<string, string>;
  removed: string[];
  pain: { areas: BodyArea[]; sessionsLeft: number; askAgain: boolean };
  lastDeloadAt: number | null;
  deloadUntil: number | null;
  suggestion: Suggestion | null;
  dismissedUntil: number | null;
}
export interface AppData { profile: Profile | null; plan: PlanState | null; sessions: SessionLog[]; active: ActiveSession | null }
