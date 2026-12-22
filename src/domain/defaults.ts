import type { AssistLevel, Exercise, Params, Phase, Profile } from './types';

const assistForBreak = (weeks: number): AssistLevel => (weeks >= 8 ? 1 : weeks >= 4 ? 2 : 3);

/** Conservative starting values (spec 8.9). */
export function defaultParams(ex: Exercise, profile: Profile, _phase: Phase, blockMinutes = 15): Params {
  const { usualGrade: u, maxGrade: m } = profile;
  switch (ex.kind) {
    case 'problems':
      if (ex.goal === 'limit_power') return { kind: 'problems', count: 4, gradeLow: m - 1, gradeHigh: m, attempts: 5 };
      if (ex.id === 'four_by_four') return { kind: 'problems', count: 4, gradeLow: u - 2, gradeHigh: u - 1, rounds: 4, restMin: 4 };
      return { kind: 'problems', count: 10, gradeLow: u - 2, gradeHigh: u - 1 };
    case 'hang': {
      const base = { kind: 'hang', edgeMm: 20, addedKg: 0, hangS: 10, reps: 5, sets: 1, setRestS: 180 } as const;
      return ex.id === 'min_hang'
        ? { ...base, assist: assistForBreak(profile.breakWeeks), restS: 50 }
        : { ...base, assist: null, restS: 180 };
    }
    case 'strength':
      // two-handed 10s holds: 3 sets fill the 10-minute block, and 10kg is a light start for one hand
      if (ex.hold) return { kind: 'strength', sets: 3, reps: 5, addedKg: 10 };
      return ex.goal === 'pull_strength'
        ? { kind: 'strength', sets: 4, reps: 5, addedKg: 0 }
        : { kind: 'strength', sets: 3, reps: 8, addedKg: 0 };
    case 'timed':
      return { kind: 'timed', minutes: blockMinutes };
  }
}
