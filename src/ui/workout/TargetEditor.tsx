import { useApp } from '../../app/store';
import { formatRange } from '../../domain/grades';
import { exerciseById } from '../../domain/exercises';
import { ASSIST_NAMES } from '../../domain/format';
import type { AssistLevel, Edge, Params, SessionBlock } from '../../domain/types';
import { NumText } from '../Num';

const EDGES: Edge[] = [25, 20, 18, 15];
interface Field { label: string; value: string; dec: () => Params | null; inc: () => Params | null; noun: string }
const clamp = (n: number, lo: number, hi = Infinity) => Math.min(hi, Math.max(lo, n));

/** `kgStep`: kettlebells don't come in 2.5kg steps, so lifts off a block move by 1. */
function fields(p: Params, kgStep = 2.5): Field[] {
  const f = (label: string, value: string, noun: string, next: (d: 1 | -1) => Params | null): Field => ({ label, value, noun, dec: () => next(-1), inc: () => next(1) });
  switch (p.kind) {
    case 'problems':
      return [
        f('בעיות', String(p.count), 'בעיות', (d) => ({ ...p, count: clamp(p.count + d, 1, 30) })),
        f('דרגה', formatRange(p.gradeLow, p.gradeHigh), 'דרגה', (d) => ({ ...p, gradeLow: clamp(p.gradeLow + d, 0, 17), gradeHigh: clamp(p.gradeHigh + d, 0, 17) })),
      ];
    case 'hang':
      return [
        p.assist !== null
          ? f('רמת עומס', ASSIST_NAMES[p.assist], 'עומס', (d) => ({ ...p, assist: clamp(p.assist! + d, 1, 4) as AssistLevel }))
          : f('תוספת משקל', `${p.addedKg} ק״ג`, 'משקל', (d) => ({ ...p, addedKg: Math.max(0, p.addedKg + d) })),
        f('אחיזה', `${p.edgeMm} מ״מ`, 'אחיזה', (d) => {
          const i = clamp(EDGES.indexOf(p.edgeMm) - d, 0, EDGES.length - 1);
          return { ...p, edgeMm: EDGES[i] };
        }),
        f('חזרות', String(p.reps), 'חזרות', (d) => ({ ...p, reps: clamp(p.reps + d, 1, 12) })),
      ];
    case 'strength':
      return [
        f('סטים', String(p.sets), 'סטים', (d) => ({ ...p, sets: clamp(p.sets + d, 1, 10) })),
        f('חזרות', String(p.reps), 'חזרות', (d) => ({ ...p, reps: clamp(p.reps + d, 1, 30) })),
        f('תוספת משקל', `${p.addedKg} ק״ג`, 'משקל', (d) => ({ ...p, addedKg: Math.max(0, p.addedKg + kgStep * d) })),
      ];
    case 'timed':
      return [f('דקות', String(p.minutes), 'דקות', (d) => ({ ...p, minutes: clamp(p.minutes + d, 1, 120) }))];
  }
}

/** Manual target edit: the edited target becomes the new base after the session (spec 8.4). */
export function TargetEditor({ block, only }: { block: SessionBlock; only?: string }) {
  const { actions } = useApp();
  const hold = !!exerciseById(block.exerciseId)?.hold;
  const set = (p: Params | null) => p && actions.updateBlock(block.slot, (b) => ({ ...b, prescribed: p, edited: true, planned: b.planned ?? b.prescribed }));
  return (
    <div className="col" style={{ background: 'var(--raised)', borderRadius: 14, padding: 10 }}>
      {fields(block.prescribed, hold ? 1 : undefined).filter((x) => !only || x.noun === only).map((x) => (
        <div key={x.label} className="row between">
          <span className="small muted">{hold && x.noun === 'משקל' ? 'משקל לכל יד' : x.label}</span>
          <div className="row" dir="ltr" style={{ gap: 6 }}>
            <button type="button" className="icon-btn" style={{ background: 'var(--card)' }} aria-label={`הורד ${x.noun}`} onClick={() => set(x.dec())}>−</button>
            <span dir="rtl" style={{ minWidth: 84, textAlign: 'center', fontWeight: 700 }}><NumText text={x.value} /></span>
            <button type="button" className="icon-btn" style={{ background: 'var(--card)' }} aria-label={`הוסף ${x.noun}`} onClick={() => set(x.inc())}>+</button>
          </div>
        </div>
      ))}
      <span className="small muted">היעד החדש יישמר כבסיס להמשך.</span>
    </div>
  );
}
