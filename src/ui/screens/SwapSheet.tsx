import { useState } from 'react';
import { useApp } from '../../app/store';
import { exerciseById, GOAL_NAMES } from '../../domain/exercises';
import { alternativesFor, swapCount30d } from '../../domain/swap';
import { InfoButton } from '../ExerciseInfo';
import { GOAL_COLORS } from '../goalColors';
import { CloseIcon, Hold } from '../icons';
import { NumText } from '../Num';

export function SwapSheet({ slot }: { slot: string }) {
  const { data, actions } = useApp();
  const [pick, setPick] = useState<string | null>(null);
  const [scope, setScope] = useState<'today' | 'always'>('today');
  const block = data.active!.plan.blocks.find((b) => b.slot === slot);
  const ex = block && exerciseById(block.exerciseId);
  if (!block || !ex) return null;
  const plan = data.plan!;
  const alts = alternativesFor(ex.goal, plan.phase, plan, data.profile!, { exclude: [ex.id] }).slice(0, 3);
  const swaps = swapCount30d(data.sessions, ex.id, Date.now());
  const back = () => actions.open('workout');
  const done = (fn: () => void) => () => { fn(); back(); };

  return (
    <div className="backdrop" onClick={back}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="swap-title" onClick={(e) => e.stopPropagation()}>
        <div className="row between">
          <h2 id="swap-title">להחליף את: {ex.name}</h2>
          <button type="button" className="icon-btn" aria-label="סגור" onClick={back}><CloseIcon /></button>
        </div>
        <span className="muted" style={{ fontSize: 13 }}><NumText text={`מטרה: ${GOAL_NAMES[ex.goal]} · בערך ${block.minutes} דק׳. כל החלופות עובדות על אותה מטרה.`} /></span>
        {swaps >= 3 && (
          <div className="card small" style={{ background: 'var(--raised)', borderInlineStart: '4px solid var(--yellow)' }}>
            <NumText text={`החלפת את התרגיל הזה ${swaps} פעמים בחודש האחרון. אולי כדאי להחליף אותו מעכשיו והלאה, או להסיר אותו מהתוכנית.`} />
          </div>
        )}
        <div role="radiogroup" aria-label="חלופות" className="col">
          {alts.length === 0 && <span className="muted">אין חלופה זמינה עם הציוד והשלב הנוכחיים.</span>}
          {alts.map((a) => (
            <div key={a.id} className="row" style={{ background: 'var(--raised)', borderRadius: 14, padding: '6px 6px 6px 12px', border: `1.5px solid ${pick === a.id ? 'var(--accent)' : 'transparent'}` }}>
              <button type="button" role="radio" aria-checked={pick === a.id} onClick={() => setPick(a.id)} className="row grow" style={{ background: 'none', border: 0, textAlign: 'start', padding: 0 }}>
                <Hold size={22} color={GOAL_COLORS[a.goal]} hole="var(--raised)" />
                <span className="col grow" style={{ gap: 2 }}>
                  <span style={{ fontWeight: 700 }}>{a.name}</span>
                  <span className="small muted"><NumText text={a.hint} /></span>
                </span>
              </button>
              <InfoButton exerciseId={a.id} />
            </div>
          ))}
        </div>
        <div className="col">
          <span className="label">לכמה זמן?</span>
          <div className="grid3" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <button type="button" className="chip" aria-pressed={scope === 'today'} onClick={() => setScope('today')}>רק היום</button>
            <button type="button" className="chip" aria-pressed={scope === 'always'} onClick={() => setScope('always')}>מעכשיו והלאה</button>
          </div>
        </div>
        <button type="button" className="btn primary" disabled={!pick} onClick={done(() => actions.swap(slot, pick!, scope))}>החלף</button>
        <div className="row">
          <button type="button" className="btn grow" onClick={done(() => actions.skip(slot))}>דלג רק היום</button>
          <button type="button" className="btn grow danger" onClick={() => {
            if (window.confirm(`להסיר את ${ex.name} מהתוכנית? אפשר להחזיר אותו במסך התוכנית.`)) done(() => actions.removeForever(slot))();
          }}>הסר מהתוכנית</button>
        </div>
      </div>
    </div>
  );
}
