import { formatRange } from './grades';
import type { AssistLevel, Params, Rating } from './types';

export const ASSIST_NAMES: Record<AssistLevel, string> = { 1: 'שתי רגליים', 2: 'רגל אחת', 3: 'קצות אצבעות', 4: 'בלי רגליים' };
export const RATING_LABELS: Record<Rating, string> = { easy: 'קל', right: 'בדיוק', hard: 'קשה', fail: 'לא סיימתי' };

const kg = (n: number) => (n === 0 ? 'משקל גוף' : `+${n} ק״ג`);

/** Full one-line prescription, e.g. '10 בעיות · V3–V4' or '5×10 ש׳ · רגל אחת'. */
export function paramSummary(p: Params): string {
  switch (p.kind) {
    case 'problems': return `${p.count} בעיות · ${formatRange(p.gradeLow, p.gradeHigh)}`;
    case 'hang': return `${p.reps}×${p.hangS} ש׳ · ${p.assist !== null ? ASSIST_NAMES[p.assist] : kg(p.addedKg)}`;
    case 'strength': return `${p.sets}×${p.reps}${p.addedKg ? ` · ${kg(p.addedKg)}` : ''}`;
    case 'timed': return `${p.minutes} דק׳`;
  }
}

/** The part that changed between two params of the same kind: [new, old]. */
export function changedPart(a: Params, b: Params): [string, string] {
  if (a.kind === 'problems' && b.kind === 'problems') {
    return a.gradeLow !== b.gradeLow || a.gradeHigh !== b.gradeHigh
      ? [formatRange(b.gradeLow, b.gradeHigh), formatRange(a.gradeLow, a.gradeHigh)]
      : [`${b.count} בעיות`, `${a.count}`];
  }
  if (a.kind === 'hang' && b.kind === 'hang') {
    if (a.assist !== null && b.assist !== null) return [ASSIST_NAMES[b.assist], ASSIST_NAMES[a.assist]];
    if (a.edgeMm !== b.edgeMm) return [`${b.edgeMm} מ״מ`, `${a.edgeMm} מ״מ`];
    return [kg(b.addedKg), kg(a.addedKg)];
  }
  if (a.kind === 'strength' && b.kind === 'strength') {
    return a.addedKg !== b.addedKg ? [kg(b.addedKg), kg(a.addedKg)] : [`${b.sets}×${b.reps}`, `${a.sets}×${a.reps}`];
  }
  return [paramSummary(b), paramSummary(a)];
}
