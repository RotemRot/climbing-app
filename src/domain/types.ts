export type Phase = 1 | 2 | 3;
export type Goal =
  | 'warmup' | 'volume_technique' | 'finger_strength' | 'limit_power' | 'power_endurance'
  | 'aerobic_endurance' | 'pull_strength' | 'antagonist' | 'core' | 'mobility';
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
export type StrengthParams = { kind: 'strength'; sets: number; reps: number; addedKg: number };
export type TimedParams = { kind: 'timed'; minutes: number };
export type Params = ProblemsParams | HangParams | StrengthParams | TimedParams;

export interface Exercise {
  id: string;
  name: string;
  hint: string;
  goal: Goal;
  kind: Params['kind'];
  equipment: Equipment[];
  fingerLoad: FingerLoad;
  phases: Phase[];
  stresses: BodyArea[];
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
