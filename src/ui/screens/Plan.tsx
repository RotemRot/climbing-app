import { useState } from 'react';
import { useApp } from '../../app/store';
import { exerciseById } from '../../domain/exercises';
import { formatBand } from '../../domain/grades';
import { paramSummary } from '../../domain/format';
import { buildNextSession } from '../../domain/session';
import { PHASE_NAMES, PHASE_ROTATION, TEMPLATES } from '../../domain/templates';
import { phaseStart } from '../../domain/suggestions';
import type { Phase, Profile } from '../../domain/types';
import { InfoButton } from '../ExerciseInfo';
import { CloseIcon, ChevronDown, PencilIcon, UpIcon } from '../icons';
import { Num, NumText } from '../Num';
import { History } from './History';
import { PHASE_WEEKS } from './Today';

const PHASE_DESC: Record<Phase, string> = {
  1: 'נפח עד הדרגה הרגילה שלך, תלייה מינימלית, טכניקה ותנועה',
  2: 'פרויקטים במונבורד, תלייה מקסימלית, משיכות כבדות',
  3: '4x4, מעגלים ו-ARC, ושימור של הכוח',
};
const PHASE_EXIT: Record<Phase, string> = {
  1: 'עוברים לשלב 2 אחרי 3 שבועות לפחות, כשהבלוק הראשי מרגיש "קל" או "בדיוק", בולדרים בנפח הגיעו ל-V4–5, התלייה המינימלית בלי רגליים ואין כאבים. אחרי 6 שבועות עוברים בכל מקרה.',
  2: 'עוברים לשלב 3 כשהלימיט לא מתקדם 3 אימונים ברצף, או אחרי 6 שבועות.',
  3: 'אחרי 4 שבועות חוזרים לשלב 2 לסבב נוסף.',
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
  const pct = Math.min(95, Math.round(((Date.now() - (phaseStart(plan, data.sessions) ?? Date.now())) / (PHASE_WEEKS[plan.phase] * 7 * 86_400_000)) * 100));
  const [open, setOpen] = useState<Phase | null>(null);
  const queue = plan.queue.map((id) => TEMPLATES[id]).filter(Boolean);
  // each upcoming workout as it would be planned now, with today's targets
  const previews = queue.map((t) => buildNextSession({ ...plan, queue: [t.id] }, data.profile!, data.sessions, 'ok', Date.now()));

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
          const isOpen = open === p;
          return (
            <li key={p} aria-label={PHASE_NAMES[p]} className="col" style={{ padding: '8px 12px', borderRadius: 14, gap: 4, background: here ? 'var(--raised)' : undefined, borderInlineStart: `3px solid ${here ? 'var(--accent)' : p < plan.phase ? 'var(--teal)' : 'var(--border)'}` }}>
              <button type="button" className="row between" aria-expanded={isOpen} aria-controls={`phase-${p}`} onClick={() => setOpen(isOpen ? null : p)}
                style={{ background: 'none', border: 0, padding: 0, textAlign: 'start', minHeight: 0 }}>
                <span style={{ fontSize: 15, fontWeight: 700 }}><NumText text={`${p} · ${PHASE_NAMES[p]}`} /></span>
                <span className="row small muted" style={{ gap: 6 }}>
                  {here ? <span style={{ color: 'var(--accent)', fontWeight: 700 }}>אתה כאן</span> : <span><NumText text={`כ-${PHASE_WEEKS[p]} שב׳`} /></span>}
                  <ChevronDown size={16} style={{ transform: isOpen ? 'rotate(180deg)' : undefined }} />
                </span>
              </button>
              <span className="small muted"><NumText text={PHASE_DESC[p]} /></span>
              {here && (
                <>
                  <div style={{ height: 6, borderRadius: 3, background: 'var(--border)', overflow: 'hidden' }}><div style={{ width: `${pct}%`, height: '100%', background: 'var(--accent)' }} /></div>
                  <span className="muted" style={{ fontSize: 11 }}><Num>{`${pct}%`}</Num> · עוברים שלב כשהאימונים מרגישים "קל" באופן קבוע</span>
                </>
              )}
              {isOpen && (
                <div id={`phase-${p}`} className="col" style={{ gap: 8, paddingTop: 6 }}>
                  {PHASE_ROTATION[p].map((id) => {
                    const t = TEMPLATES[id];
                    return (
                      <div key={id} className="col" style={{ gap: 2 }}>
                        <div className="row" style={{ gap: 6 }}>
                          <h3 style={{ fontSize: 14, margin: 0 }}><NumText text={t.name} /></h3>
                          <span className="small muted"><Num>{t.blocks.reduce((n, b) => n + b.minutes, 0)}</Num> דק׳</span>
                        </div>
                        <span className="small muted">{t.blocks.map((b) => exerciseById(plan.permanentSwaps[b.preferred] ?? b.preferred)?.name).filter(Boolean).join(' · ')}</span>
                      </div>
                    );
                  })}
                  <span className="small" style={{ color: 'var(--teal)' }}><NumText text={PHASE_EXIT[p]} /></span>
                  <span className="small muted">האפליקציה מציעה את המעבר, ואתה מאשר.</span>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <div className="col">
        <div className="row between">
          <span style={{ fontSize: 16, fontWeight: 800 }} id="queue-title">האימונים הבאים</span>
          <span className="small muted">שנה סדר עם החיצים</span>
        </div>
        <ol aria-labelledby="queue-title" className="col" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {queue.map((t, i) => (
            <li key={`${t.id}-${i}`} className="row card" style={{ padding: '8px 8px 8px 12px' }}>
              <span style={{ width: 28, height: 28, borderRadius: 8, background: 'var(--raised)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}><Num>{i + 1}</Num></span>
              <span className="col grow" style={{ gap: 0 }}>
                <span style={{ fontSize: 14, fontWeight: 700 }}><NumText text={t.name} /></span>
                {previews[i].blocks.map((b) => (
                  <span key={b.slot} className="small muted">
                    {exerciseById(b.exerciseId)?.name}
                    {b.prescribed.kind !== 'timed' && <> · <NumText text={paramSummary(b.prescribed)} /></>} · <Num>{b.minutes}</Num> דק׳
                  </span>
                ))}
              </span>
              <button type="button" className="icon-btn" aria-label="הזז למעלה" disabled={i === 0} onClick={() => actions.reorderQueue(i, i - 1)}><UpIcon size={18} /></button>
              <button type="button" className="icon-btn" aria-label="הזז למטה" disabled={i === queue.length - 1} onClick={() => actions.reorderQueue(i, i + 1)}><ChevronDown size={18} /></button>
            </li>
          ))}
        </ol>
        <span className="small muted">היעדים מתעדכנים אחרי כל אימון לפי הדירוגים שלך.</span>
      </div>

      <History />
      {editing && <EditSheet onClose={() => setEditing(false)} />}
    </main>
  );
}
