import { useApp } from '../../app/store';
import { exerciseById } from '../../domain/exercises';
import { paramSummary, RATING_LABELS } from '../../domain/format';
import { BackIcon } from '../icons';
import { Num, NumText } from '../Num';
import { RATING_COLORS } from '../workout/RatingRow';
import { ChangeRow } from './Summary';

export function SessionDetail({ id }: { id: string }) {
  const { data, actions } = useApp();
  const s = data.sessions.find((x) => x.id === id);
  const back = () => actions.setTab('progress');
  if (!s) return null;
  const del = async () => {
    if (window.confirm('למחוק את האימון מההיסטוריה?')) {
      await actions.deleteSession(id);
      back();
    }
  };
  return (
    <main className="overlay">
      <div className="screen" style={{ paddingBottom: 32 }}>
        <button type="button" className="btn ghost" style={{ alignSelf: 'flex-start', paddingInline: 0 }} onClick={back}><BackIcon size={18} />חזרה להתקדמות</button>
        <div className="col" style={{ gap: 2 }}>
          <h1><NumText text={s.name} /></h1>
          <span className="muted small"><NumText text={new Date(s.endedAt).toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long' })} /> · <Num>{Math.round((s.endedAt - s.startedAt - s.pausedMs) / 60_000)}</Num> דק׳</span>
        </div>
        <span className="small" style={{ color: 'var(--yellow)' }}>שינוי כאן לא משנה את התוכנית</span>

        <div className="card col" style={{ gap: 0 }}>
          {s.blocks.map((b, i) => (
            <div key={b.slot} className="row" style={{ padding: '8px 0', borderTop: i ? '1px solid #262a31' : undefined, opacity: b.skipped ? 0.55 : 1 }}>
              <span className="col grow" style={{ gap: 0 }}>
                <span>{exerciseById(b.exerciseId)?.name ?? b.exerciseId}</span>
                <span className="small muted"><NumText text={`${paramSummary(b.prescribed)}${b.prescribed.kind === 'problems' && b.done ? ` · סגרת ${b.done}` : ''}`} /></span>
              </span>
              {b.skipped && <span className="small muted">דילגת</span>}
              {b.rating && <span style={{ fontSize: 12, fontWeight: 700, background: RATING_COLORS[b.rating], color: '#121417', padding: '3px 9px', borderRadius: 999 }}>{RATING_LABELS[b.rating]}</span>}
            </div>
          ))}
        </div>

        <div className="card col">
          <span className="label" id="d-rpe">קושי כללי</span>
          <div dir="ltr" role="group" aria-labelledby="d-rpe" style={{ display: 'grid', gridTemplateColumns: 'repeat(10, minmax(0, 1fr))', gap: 4 }}>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <button key={n} type="button" aria-pressed={s.rpe === n} onClick={() => actions.updateSession(id, { rpe: n })}
                style={{ minHeight: 44, padding: 0, borderRadius: 10, fontWeight: 700, border: 0, background: s.rpe === n ? 'var(--accent)' : 'var(--raised)', color: s.rpe === n ? '#121417' : 'var(--text)' }}>{n}</button>
            ))}
          </div>
        </div>

        {s.changes.length > 0 && (
          <div className="card col" style={{ gap: 0 }}>
            <span className="label" style={{ marginBottom: 6 }}>מה השתנה אחרי האימון</span>
            {s.changes.map((c, i) => <ChangeRow key={i} c={c} />)}
          </div>
        )}

        <label className="col">
          <span className="label">הערות</span>
          <textarea dir="auto" rows={2} defaultValue={s.notesText} onBlur={(e) => e.target.value !== s.notesText && actions.updateSession(id, { notesText: e.target.value })} />
        </label>
        <button type="button" className="btn ghost danger" onClick={del}>מחק אימון</button>
      </div>
    </main>
  );
}
