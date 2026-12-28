import { expect, test } from 'vitest';
import { EXERCISES, exerciseById } from '../../src/domain/exercises';
import { PHASE_ROTATION, TEMPLATES } from '../../src/domain/templates';
import type { Equipment } from '../../src/domain/types';

const MIDTOWN: Equipment[] = ['wall', 'moonboard', 'hangboard', 'weights', 'pullup_bar', 'rings', 'dip_bars', 'mat'];

test('exercise ids are unique', () => {
  const ids = EXERCISES.map((e) => e.id);
  expect(new Set(ids).size).toBe(ids.length);
});

test('every preferred exercise exists, matches its block goal and is allowed in the phase', () => {
  for (const t of Object.values(TEMPLATES)) {
    for (const b of t.blocks) {
      const ex = exerciseById(b.preferred)!;
      expect(ex, `${t.id}.${b.slot}`).toBeDefined();
      expect(ex.goal, `${t.id}.${b.slot}`).toBe(b.goal);
      expect(ex.phases, `${t.id}.${b.slot}`).toContain(t.phase);
    }
  }
});

test('every (goal, phase) used by a template has at least 2 Midtown exercises', () => {
  for (const t of Object.values(TEMPLATES)) {
    for (const b of t.blocks) {
      const n = EXERCISES.filter(
        (e) => e.goal === b.goal && e.phases.includes(t.phase) && e.equipment.every((q) => MIDTOWN.includes(q)),
      ).length;
      expect(n, `${t.id}.${b.slot} ${b.goal}`).toBeGreaterThanOrEqual(2);
    }
  }
});

test('template minutes match the spec', () => {
  const sums = Object.fromEntries(
    Object.values(TEMPLATES).map((t) => [t.id, t.blocks.reduce((s, b) => s + b.minutes, 0)]),
  );
  expect(sums).toEqual({ P1A: 85, P1B: 85, P1C: 90, P2A: 90, P2B: 80, P2C: 90, P3A: 90, P3B: 90, P3C: 90 });
});

test('antagonists: every phase 1 workout, two of three in phases 2 and 3', () => {
  const count = (phase: number) => Object.values(TEMPLATES).filter((t) => t.phase === phase && t.blocks.some((b) => b.goal === 'antagonist')).length;
  expect([1, 2, 3].map(count)).toEqual([3, 2, 2]);
});

test('phase rotation is A, B, C', () => {
  expect(PHASE_ROTATION).toEqual({ 1: ['P1A', 'P1B', 'P1C'], 2: ['P2A', 'P2B', 'P2C'], 3: ['P3A', 'P3B', 'P3C'] });
});

test('every exercise has how-to steps', () => {
  for (const e of EXERCISES) expect(e.howTo?.length ?? 0, e.id).toBeGreaterThanOrEqual(2);
});

test('exerciseById returns undefined for an id that left the library', () => {
  expect(exerciseById('removed_in_v2')).toBeUndefined();
});

test('every template fits 60–90 minutes and has general strength and core', () => {
  for (const t of Object.values(TEMPLATES)) {
    const m = t.blocks.reduce((s, b) => s + b.minutes, 0);
    expect(m, t.id).toBeGreaterThanOrEqual(60);
    expect(m, t.id).toBeLessThanOrEqual(90);
    expect(t.blocks.map((b) => b.goal), t.id).toEqual(expect.arrayContaining(['general_strength', 'core']));
  }
});
