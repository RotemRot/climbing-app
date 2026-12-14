import { useState } from 'react';
import { exerciseById, GOAL_NAMES } from '../domain/exercises';
import { CloseIcon, InfoIcon } from './icons';
import { NumText } from './Num';

/** ⓘ button next to an exercise; opens its how-to steps in a sheet. */
export function InfoButton({ exerciseId }: { exerciseId: string }) {
  const [open, setOpen] = useState(false);
  const ex = exerciseById(exerciseId);
  if (!ex) return null;
  return (
    <>
      <button type="button" className="icon-btn" style={{ background: 'transparent', color: 'var(--muted)' }} aria-label={`איך מבצעים: ${ex.name}`}
        onClick={(e) => { e.stopPropagation(); setOpen(true); }}>
        <InfoIcon size={20} />
      </button>
      {open && (
        <div className="backdrop" onClick={() => setOpen(false)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-labelledby={`info-${ex.id}`} onClick={(e) => e.stopPropagation()}>
            <div className="row between">
              <h2 id={`info-${ex.id}`}>{ex.name}</h2>
              <button type="button" className="icon-btn" aria-label="סגור" onClick={() => setOpen(false)}><CloseIcon /></button>
            </div>
            <span className="muted small">{GOAL_NAMES[ex.goal]} · <NumText text={ex.hint} /></span>
            <ol style={{ margin: 0, paddingInlineStart: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {ex.howTo.map((s, i) => <li key={i}><NumText text={s} /></li>)}
            </ol>
          </div>
        </div>
      )}
    </>
  );
}
