import { useState } from 'react';
import { useApp } from '../../app/store';
import { exerciseById } from '../../domain/exercises';
import { formatBand } from '../../domain/grades';
import { PHASE_NAMES, TEMPLATES } from '../../domain/templates';
import type { Phase, Profile } from '../../domain/types';
import { InfoButton } from '../ExerciseInfo';
import { CloseIcon, ChevronDown, PencilIcon, UpIcon } from '../icons';
import { Num, NumText } from '../Num';
import { PHASE_WEEKS } from './Today';

const PHASE_DESC: Record<Phase, string> = {
  1: 'נפח עד V5, תלייה מינימלית, טכניקה ותנועה',
  2: 'פרויקטים במונבורד, תלייה מקסימלית, משיכות כבדות',
  3: '4x4, מעגלים ו-ARC, ושימור של הכוח',
};
const goalLine = (p: Profile) =>
  p.goals.map((g) => ({ fitness: 'חזרה לכושר', grade: `לסגור ${formatBand(p.maxGrade + 1)}`, endurance: 'סיבולת לטיפוס ספורטיבי', technique: 'טכניקה ותנועה' })[g] ?? g).join(' · ');

function EditSheet({ onClose }: { onClose: () => void }) {
  const { data, actions } = useApp();
  const plan = data.plan!;
  const pickPhase = (p: Phase) => {
    if (p !== plan.phase && window.confirm(`לעבור לשלב ${p}? התור יתחיל מהאימון הראשון של השלב, וההתקדמות בתרגילים נשמרת.`)) void actions.setPhase(p);
  };
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="edit-plan" onClick={(e) => e.stopPropagation()}>
        <div className="row between"><h2 id="edit-plan">עריכת התוכנית</h2><button type="button" className="icon-btn" aria-label="סגור" onClick={onClose}><CloseIcon /></button></div>
        <div className="col" role="radiogroup" aria-label="שלב">
          <span className="label">שלב נוכחי</span>
          {([1, 2, 3] as Phase[]).map((p) => (
            <button key={p} type="button" role="radio" aria-checked={plan.phase === p} className="chip" style={{ textAlign: 'start', borderRadius: 14 }} onClick={() => pickPhase(p)}>
              <NumText text={`שלב ${p} · ${PHASE_NAMES[p]}`} />
            </button>
          ))}
        </div>
        <div className="col">
          <span className="label">תרגילים שהסרת</span>
          {plan.removed.length === 0 && <span className="small muted">לא הסרת תרגילים.</span>}
          {plan.removed.map((id) => {
            const name = exerciseById(id)?.name ?? id;
            return (
              <div key={id} className="row card" style={{ padding: '6px 12px' }}>
                <span className="grow">{name}</span>
                <InfoButton exerciseId={id} />
                <button type="button" className="btn" aria-label={`החזר את ${name}`} onClick={() => actions.restore(id)}>החזר</button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function Plan() {
  const { data, actions } = useApp();
  const [editing, setEditing] = useState(false);
  const plan = data.plan!;
  const pct = Math.min(95, Math.round(((Date.now() - plan.phaseStartedAt) / (PHASE_WEEKS[plan.phase] * 7 * 86_400_000)) * 100));
  const queue = plan.queue.map((id) => TEMPLATES[id]).filter(Boolean);

  return (
    <main className={data.active ? 'screen with-mini' : 'screen'}>
      <div className="row between" style={{ alignItems: 'flex-start' }}>
        <div className="col" style={{ gap: 4 }}>
          <h1 style={{ fontSize: 30 }}>התוכנית</h1>
          <span className="muted" style={{ fontSize: 13 }}><NumText text={`מטרה: ${goalLine(data.profile!)}`} /></span>
        </div>
        <button type="button" className="btn" onClick={() => setEditing(true)}><PencilIcon size={14} />ערוך</button>
      </div>

      <ol className="card col" aria-label="המסלול" style={{ listStyle: 'none', margin: 0, gap: 4 }}>
        {([3, 2, 1] as Phase[]).map((p) => {
          const here = plan.phase === p;
          return (
            <li key={p} aria-label={PHASE_NAMES[p]} className="col" style={{ padding: '8px 12px', borderRadius: 14, gap: 4, background: here ? 'var(--raised)' : undefined, borderInlineStart: `3px solid ${here ? 'var(--accent)' : p < plan.phase ? 'var(--teal)' : 'var(--border)'}` }}>
              <div className="row between">
                <span style={{ fontSize: 15, fontWeight: 700 }}><NumText text={`${p} · ${PHASE_NAMES[p]}`} /></span>
                <span className="small muted">{here ? <span style={{ color: 'var(--accent)', fontWeight: 700 }}>אתה כאן</span> : <NumText text={`כ-${PHASE_WEEKS[p]} שב׳`} />}</span>
              </div>
              <span className="small muted"><NumText text={PHASE_DESC[p]} /></span>
              {here && (
                <>
                  <div style={{ height: 6, borderRadius: 3, background: 'var(--border)', overflow: 'hidden' }}><div style={{ width: `${pct}%`, height: '100%', background: 'var(--accent)' }} /></div>
                  <span className="muted" style={{ fontSize: 11 }}><Num>{`${pct}%`}</Num> · עוברים שלב כשהאימונים מרגישים "קל" באופן קבוע</span>
                </>
              )}
            </li>
          );
        })}
      </ol>

      <div className="col">
        <div className="row between">
          <span style={{ fontSize: 16, fontWeight: 800 }} id="queue-title">התור הקרוב</span>
          <span className="small muted">שנה סדר עם החיצים</span>
        </div>
        <ol aria-labelledby="queue-title" className="col" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {queue.map((t, i) => (
            <li key={`${t.id}-${i}`} className="row card" style={{ padding: '8px 8px 8px 12px' }}>
              <span style={{ width: 28, height: 28, borderRadius: 8, background: 'var(--raised)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}><Num>{i + 1}</Num></span>
              <span className="col grow" style={{ gap: 0 }}>
                <span style={{ fontSize: 14, fontWeight: 500 }}><NumText text={t.name} /></span>
                <span className="small muted">{t.blocks.filter((b) => b.slot !== 'warmup').map((b) => exerciseById(b.preferred)?.name).join(' · ')}</span>
              </span>
              <button type="button" className="icon-btn" aria-label="הזז למעלה" disabled={i === 0} onClick={() => actions.reorderQueue(i, i - 1)}><UpIcon size={18} /></button>
              <button type="button" className="icon-btn" aria-label="הזז למטה" disabled={i === queue.length - 1} onClick={() => actions.reorderQueue(i, i + 1)}><ChevronDown size={18} /></button>
            </li>
          ))}
        </ol>
      </div>
      {editing && <EditSheet onClose={() => setEditing(false)} />}
    </main>
  );
}
