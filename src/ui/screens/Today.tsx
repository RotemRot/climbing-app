import { useMemo, useState } from 'react';
import { useApp } from '../../app/store';
import { exerciseById } from '../../domain/exercises';
import { paramSummary } from '../../domain/format';
import { buildNextSession, daysBetween, suggestReadiness } from '../../domain/session';
import { evaluateSuggestion, phaseStart } from '../../domain/suggestions';
import { blockedAreas } from '../../domain/swap';
import { PHASE_NAMES } from '../../domain/templates';
import type { BodyArea, Readiness } from '../../domain/types';
import { InfoButton } from '../ExerciseInfo';
import { GOAL_COLORS } from '../goalColors';
import { Hold, PencilIcon, PlayIcon, RefreshIcon } from '../icons';
import { Num, NumText } from '../Num';
import { useForegroundNow } from '../useNow';
import { WallArt } from '../WallArt';

const READINESS: [Readiness, string][] = [['tired', 'עייף'], ['ok', 'רגיל'], ['fresh', 'מלא אנרגיה']];
const NOTE: Record<Readiness, string> = {
  tired: 'גרסה קלה: פחות נפח, דרגה אחת למטה ובלי עומס כבד על האצבעות.',
  ok: 'האימון כמתוכנן.',
  fresh: 'נוסף בלוק בונוס: 2 בעיות פרויקט בדרגה מעל.',
};
const NO_EXTRA = 'אין תוספת היום, בגלל כאב או שבוע הורדת עומס.';
const NO_ROOM = 'אין מקום לבלוק בונוס באורך האימון שהגדרת. ';
export const AREA_NAMES: Record<BodyArea, string> = { fingers: 'אצבעות', shoulder: 'כתף', elbow: 'מרפק', wrist: 'שורש כף היד' };
export const PHASE_WEEKS = { 1: 4, 2: 6, 3: 4 } as const;
const WEEK = 7 * 86_400_000;

function sinceText(days: number | null) {
  if (days === null) return 'האימון הראשון שלך';
  if (days === 0) return 'התאמנת היום';
  if (days === 1) return 'עבר יום אחד מהאימון האחרון';
  return `עברו ${days} ימים מהאימון האחרון`;
}

export function Today() {
  const now = useForegroundNow();
  // a new day re-suggests readiness; the same day keeps the user's pick
  return <TodayAt key={new Date(now).toDateString()} now={now} />;
}

function TodayAt({ now }: { now: number }) {
  const { data, actions } = useApp();
  const plan = data.plan!;
  const suggested = useMemo(() => suggestReadiness(data.sessions, plan, now), [data.sessions, plan, now]);
  const [readiness, setReadiness] = useState<Readiness>(suggested.readiness);
  const [extra, setExtra] = useState<'bonus' | 'reps'>('bonus');
  const session = useMemo(() => buildNextSession(plan, data.profile!, data.sessions, readiness, now, extra), [plan, data.profile, data.sessions, readiness, now, extra]);
  const suggestion = evaluateSuggestion(plan, data.sessions, now);
  const empty = session.blocks.length === 0;
  const last = data.sessions.at(-1);
  const week = Math.floor((now - (phaseStart(plan, data.sessions) ?? now)) / WEEK) + 1;
  const weeks = PHASE_WEEKS[plan.phase];
  const deload = plan.deloadUntil !== null && now < plan.deloadUntil;
  const hasExtra = readiness === 'fresh' && !empty && !deload && blockedAreas(plan, data.profile!).length === 0;
  const hasBonus = session.blocks.some((b) => b.bonus);
  const noRoom = hasExtra && extra === 'bonus' && !hasBonus;
  const main = session.blocks.find((b) => b.slot === 'main')?.prescribed;
  const repsNote = `${noRoom ? NO_ROOM : ''}להיום בלבד: עוד חזרה בכל סט כוח${main?.kind === 'problems' && !main.rounds ? ' ועוד 2 בעיות בבלוק הטיפוס' : ''}.`;
  const date = new Intl.DateTimeFormat('he-IL', { weekday: 'long', day: 'numeric', month: 'long' }).format(now);

  return (
    <main className={data.active ? 'screen with-mini' : 'screen'}>
      <div className="col" style={{ gap: 10 }}>
        <div className="row between small muted" style={{ fontSize: 13 }}>
          <span><NumText text={date} /></span>
          <span className="row" style={{ gap: 6 }}><RefreshIcon size={14} style={{ color: 'var(--teal)' }} /><span><NumText text={sinceText(last ? daysBetween(last.endedAt, now) : null)} /></span></span>
        </div>
        <h1 style={{ fontSize: 32 }}>האימון הבא</h1>
        <div className="card col" style={{ padding: '10px 12px', borderRadius: 14 }}>
          <div className="row between" style={{ fontSize: 13 }}>
            <span style={{ fontWeight: 700 }}><NumText text={`שלב ${plan.phase} · ${PHASE_NAMES[plan.phase]}`} /></span>
            <span className="muted"><NumText text={`שבוע ${week} מתוך כ-${weeks}`} /></span>
          </div>
          <div dir="ltr" style={{ display: 'grid', gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))`, gap: 4 }}>
            {Array.from({ length: weeks }, (_, i) => (
              <div key={i} style={{ height: 6, borderRadius: 3, background: i < week ? 'var(--accent)' : 'var(--border)' }} />
            ))}
          </div>
        </div>
      </div>

      {deload && <div className="card" style={{ borderInlineStart: '4px solid var(--teal)' }}><NumText text={`שבוע הורדת עומס: 60% נפח, בלי לימיט · עד ${new Date(plan.deloadUntil!).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' })}`} /></div>}

      {suggestion && (
        <section className="card col" aria-label="הצעה" style={{ borderInlineStart: '4px solid var(--accent)' }}>
          <strong>{suggestion.type === 'deload' ? 'שבוע הורדת עומס?' : `עוברים לשלב ${suggestion.to}?`}</strong>
          <span className="muted small"><NumText text={suggestion.reason} /></span>
          <div className="row">
            <button type="button" className="btn grow" style={{ background: 'var(--accent)', color: '#121417', borderColor: 'var(--accent)' }} onClick={() => actions.acceptSuggestion(suggestion)}>
              {suggestion.type === 'deload' ? 'כן, שבוע קל' : 'כן, עוברים'}
            </button>
            <button type="button" className="btn grow" onClick={actions.dismissSuggestion}>עוד לא</button>
          </div>
        </section>
      )}

      {plan.pain.askAgain && plan.pain.areas.length > 0 && (
        <section className="card col" aria-label="כאב" style={{ borderInlineStart: '4px solid var(--red)' }}>
          <strong>עדיין כואב ב{plan.pain.areas.map((a) => AREA_NAMES[a]).join(', ב')}?</strong>
          <div className="row">
            <button type="button" className="btn grow" onClick={() => actions.answerPain(true)}>כן, עדיין</button>
            <button type="button" className="btn grow" onClick={() => actions.answerPain(false)}>לא, עבר</button>
          </div>
        </section>
      )}

      <section aria-labelledby="next-title" style={{ background: 'var(--card)', borderRadius: 22, overflow: 'hidden' }}>
        <span id="next-title" hidden>האימון הבא</span>
        <div style={{ background: 'var(--raised)', position: 'relative' }}>
          <WallArt />
          <span style={{ position: 'absolute', top: 12, insetInlineStart: 14, background: 'var(--bg)', color: 'var(--accent)', fontSize: 12, fontWeight: 700, padding: '4px 10px', borderRadius: 999 }}>
            <NumText text={`שלב ${plan.phase}`} />
          </span>
        </div>
        <div className="col" style={{ padding: '14px 16px 16px', gap: 10 }}>
          <h2><NumText text={session.name} /></h2>
          <div className="muted" style={{ fontSize: 13 }}><Num>{session.minutes}</Num> דק׳ · <Num>{session.blocks.length}</Num> בלוקים</div>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {session.blocks.map((b, i) => {
              const ex = exerciseById(b.exerciseId)!;
              return (
                <li key={b.slot} className="row" style={{ padding: '4px 0', borderTop: i ? '1px solid #262a31' : undefined }}>
                  <Hold size={18} color={b.bonus ? 'var(--red)' : GOAL_COLORS[ex.goal]} hole="var(--card)" />
                  <span className="grow" style={{ fontSize: 14 }}>
                    {b.bonus ? 'בונוס: ' : ''}{ex.name}
                    {b.prescribed.kind !== 'timed' && <span className="muted" style={{ fontSize: 12 }}> · <NumText text={paramSummary(b.prescribed)} /></span>}
                  </span>
                  <span className="muted" style={{ fontSize: 13, whiteSpace: 'nowrap' }}><Num>{b.minutes}</Num> דק׳</span>
                  <InfoButton exerciseId={b.exerciseId} />
                </li>
              );
            })}
          </ul>
          {empty && <span className="small" style={{ color: 'var(--yellow)' }}>אין תרגילים שמתאימים לציוד שסימנת. עדכן את הציוד במסך הפרופיל.</span>}
          {session.notes.map((n) => <span key={n} className="small" style={{ color: 'var(--yellow)' }}><NumText text={n} /></span>)}
        </div>
      </section>

      <div className="col">
        <span className="label">איך אתה מרגיש היום?</span>
        <div className="grid3">
          {READINESS.map(([id, label]) => (
            <button key={id} type="button" className="chip" style={{ borderRadius: 14, minHeight: 46, fontWeight: 700 }} aria-pressed={readiness === id} onClick={() => setReadiness(id)}>{label}</button>
          ))}
        </div>
        {suggested.reason && readiness === suggested.readiness && <span className="small" style={{ color: 'var(--teal)' }}>{suggested.reason}</span>}
        {hasExtra && (
          <div className="grid2" role="group" aria-label="סוג התוספת">
            <button type="button" className="chip" aria-pressed={hasBonus} disabled={noRoom} onClick={() => setExtra('bonus')}>בלוק בונוס</button>
            <button type="button" className="chip" aria-pressed={!hasBonus} onClick={() => setExtra('reps')}>יותר חזרות</button>
          </div>
        )}
        <span className="muted small">{readiness !== 'fresh' || hasBonus ? NOTE[readiness] : hasExtra ? <NumText text={repsNote} /> : NO_EXTRA}</span>
      </div>

      <div className="row">
        {data.active ? (
          <button type="button" className="btn primary grow" onClick={actions.resume}><PlayIcon size={18} />המשך אימון</button>
        ) : (
          <>
            <button type="button" className="btn primary grow" disabled={empty} onClick={() => actions.startSession(session)}><PlayIcon size={18} />התחל אימון</button>
            <button type="button" className="icon-btn" style={{ width: 56, height: 56, borderRadius: 16, background: 'var(--card)', border: '1px solid var(--border)' }}
              aria-label="ערוך את האימון לפני שמתחילים" disabled={empty} onClick={() => actions.startSession(session, true)}>
              <PencilIcon size={20} />
            </button>
          </>
        )}
      </div>
    </main>
  );
}
