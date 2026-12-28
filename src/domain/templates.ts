import type { Phase, Template, TemplateId } from './types';

const t = (id: TemplateId, name: string, blocks: Template['blocks']): Template => ({ id, phase: Number(id[1]) as Phase, name, blocks });

export const TEMPLATES: Record<TemplateId, Template> = {
  P1A: t('P1A', 'נפח וטכניקה', [
    { slot: 'warmup', goal: 'warmup', minutes: 15, preferred: 'warmup_easy' },
    { slot: 'main', goal: 'volume_technique', minutes: 30, preferred: 'volume_boulders' },
    { slot: 'fingers', goal: 'finger_strength', minutes: 10, preferred: 'min_hang' },
    { slot: 'push', goal: 'antagonist', minutes: 10, preferred: 'reverse_wrist_curls' },
    { slot: 'legs', goal: 'general_strength', minutes: 10, preferred: 'goblet_squat' },
    { slot: 'core', goal: 'core', minutes: 10, preferred: 'core_free' },
  ]),
  P1B: t('P1B', 'תנועה ודינמיות', [
    { slot: 'warmup', goal: 'warmup', minutes: 15, preferred: 'warmup_easy' },
    { slot: 'main', goal: 'volume_technique', minutes: 25, preferred: 'dyno_boulders' },
    { slot: 'pull', goal: 'pull_strength', minutes: 15, preferred: 'pullups' },
    { slot: 'push', goal: 'antagonist', minutes: 10, preferred: 'pushups' },
    { slot: 'legs', goal: 'general_strength', minutes: 10, preferred: 'romanian_deadlift' },
    { slot: 'core', goal: 'core', minutes: 10, preferred: 'core_free' },
  ]),
  P1C: t('P1C', 'מעגלים קלים', [
    { slot: 'warmup', goal: 'warmup', minutes: 15, preferred: 'warmup_easy' },
    { slot: 'main', goal: 'power_endurance', minutes: 25, preferred: 'light_circuits' },
    { slot: 'pull', goal: 'pull_strength', minutes: 10, preferred: 'ring_rows' },
    { slot: 'fingers', goal: 'finger_strength', minutes: 10, preferred: 'pickups' },
    { slot: 'push', goal: 'antagonist', minutes: 10, preferred: 'shoulder_press' },
    { slot: 'legs', goal: 'general_strength', minutes: 10, preferred: 'bulgarian_split_squat' },
    { slot: 'core', goal: 'core', minutes: 10, preferred: 'core_free' },
  ]),
  P2A: t('P2A', 'לימיט', [
    { slot: 'warmup', goal: 'warmup', minutes: 15, preferred: 'warmup_easy' },
    { slot: 'main', goal: 'limit_power', minutes: 30, preferred: 'moon_project' },
    { slot: 'fingers', goal: 'finger_strength', minutes: 15, preferred: 'max_hang' },
    { slot: 'push', goal: 'antagonist', minutes: 10, preferred: 'pushups' },
    { slot: 'legs', goal: 'general_strength', minutes: 10, preferred: 'goblet_squat' },
    { slot: 'core', goal: 'core', minutes: 10, preferred: 'core_free' },
  ]),
  P2B: t('P2B', 'פאוור', [
    { slot: 'warmup', goal: 'warmup', minutes: 15, preferred: 'warmup_easy' },
    { slot: 'main', goal: 'limit_power', minutes: 30, preferred: 'dyno_limit' },
    { slot: 'pull', goal: 'pull_strength', minutes: 15, preferred: 'weighted_pullups' },
    { slot: 'legs', goal: 'general_strength', minutes: 10, preferred: 'kb_swing' },
    { slot: 'core', goal: 'core', minutes: 10, preferred: 'core_free' },
  ]),
  P2C: t('P2C', 'נפח', [
    { slot: 'warmup', goal: 'warmup', minutes: 15, preferred: 'warmup_easy' },
    { slot: 'main', goal: 'volume_technique', minutes: 35, preferred: 'volume_boulders' },
    { slot: 'pull', goal: 'pull_strength', minutes: 10, preferred: 'lockoffs' },
    { slot: 'push', goal: 'antagonist', minutes: 10, preferred: 'dips' },
    { slot: 'legs', goal: 'general_strength', minutes: 10, preferred: 'romanian_deadlift' },
    { slot: 'core', goal: 'core', minutes: 10, preferred: 'core_free' },
  ]),
  P3A: t('P3A', '4x4', [
    { slot: 'warmup', goal: 'warmup', minutes: 15, preferred: 'warmup_easy' },
    { slot: 'main', goal: 'power_endurance', minutes: 35, preferred: 'four_by_four' },
    { slot: 'pull', goal: 'pull_strength', minutes: 10, preferred: 'ring_rows' },
    { slot: 'push', goal: 'antagonist', minutes: 10, preferred: 'ring_pushups' },
    { slot: 'legs', goal: 'general_strength', minutes: 10, preferred: 'bulgarian_split_squat' },
    { slot: 'core', goal: 'core', minutes: 10, preferred: 'core_free' },
  ]),
  P3B: t('P3B', 'ARC וטכניקה', [
    { slot: 'warmup', goal: 'warmup', minutes: 10, preferred: 'warmup_easy' },
    { slot: 'main', goal: 'aerobic_endurance', minutes: 40, preferred: 'arc' },
    { slot: 'technique', goal: 'volume_technique', minutes: 20, preferred: 'silent_feet' },
    { slot: 'legs', goal: 'general_strength', minutes: 10, preferred: 'pistol_progression' },
    { slot: 'core', goal: 'core', minutes: 10, preferred: 'core_free' },
  ]),
  P3C: t('P3C', 'שימור כוח', [
    { slot: 'warmup', goal: 'warmup', minutes: 15, preferred: 'warmup_easy' },
    { slot: 'main', goal: 'limit_power', minutes: 30, preferred: 'limit_boulders' },
    { slot: 'fingers', goal: 'finger_strength', minutes: 15, preferred: 'max_hang' },
    { slot: 'push', goal: 'antagonist', minutes: 10, preferred: 'dips' },
    { slot: 'legs', goal: 'general_strength', minutes: 10, preferred: 'hip_thrust' },
    { slot: 'core', goal: 'core', minutes: 10, preferred: 'core_free' },
  ]),
};

export const PHASE_ROTATION: Record<Phase, TemplateId[]> = {
  1: ['P1A', 'P1B', 'P1C'],
  2: ['P2A', 'P2B', 'P2C'],
  3: ['P3A', 'P3B', 'P3C'],
};

export const PHASE_NAMES: Record<Phase, string> = { 1: 'חזרה לכושר', 2: 'כוח ופאוור ל-V6–7', 3: 'סיבולת ספורטיבית' };
