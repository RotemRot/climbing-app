import { useApp } from '../../app/store';
import { EXERCISES, exerciseById } from '../../domain/exercises';
import { paramSummary } from '../../domain/format';
import type { SessionBlock } from '../../domain/types';
import { BackIcon } from '../icons';
import { Num, NumText } from '../Num';
import { RatingPicker } from '../workout/RatingRow';
import { ChangeRow } from './Summary';

const pad = (n: number) => String(n).padStart(2, '0');
/** yyyy-mm-dd in local time, for <input type="date">. */
export const dateValue = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
/** The same time of day as `t`, on the picked local date. */
export const onDate = (value: string, t: number) => {
  const [y, m, day] = value.split('-').map(Number);
  const d = new Date(t);
  return new Date(y, m - 1, day, d.getHours(), d.getMinutes()).getTime();
};

function Stepper({ label, noun, value, max, onChange }: { label: string; noun: string; value: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="row between">
      <span className="small">{label}</span>
      <span className="row" dir="ltr" style={{ gap: 6 }}>
        <button type="button" className="icon-btn" aria-label={`הורד ${noun}`} disabled={value <= 0} onClick={() => onChange(value - 1)}>−</button>
        <span style={{ minWidth: 28, textAlign: 'center', fontWeight: 700 }}><Num>{value}</Num></span>
        <button type="button" className="icon-btn" aria-label={`הוסף ${noun}`} disabled={value >= max} onClick={() => onChange(value + 1)}>+</button>
      </span>
    </div>
  );
}

function BlockEditor({ block, onChange }: { block: SessionBlock; onChange: (patch: Partial<SessionBlock>) => void }) {
  const ex = exerciseById(block.exerciseId);
  const name = ex?.name ?? block.exerciseId;
  const p = block.prescribed;
  // the record keeps its target, so only exercises of the same goal and kind fit it
  const options = ex ? EXERCISES.filter((e) => e.goal === ex.goal && e.kind === p.kind) : [];
  return (
    <section aria-label={name} className="col" style={{ gap: 8, padding: '10px 0', opacity: block.skipped ? 0.6 : 1 }}>
      <select aria-label="תרגיל" value={block.exerciseId} onChange={(e) => onChange({ exerciseId: e.target.value })}
        style={{ background: 'var(--raised)', border: '1px solid var(--border)', borderRadius: 12, minHeight: 44, padding: '0 10px', fontWeight: 700 }}>
        {!ex && <option value={block.exerciseId}>{name}</option>}
        {options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
      </select>
      <span className="small muted"><NumText text={`יעד: ${paramSummary(p)}`} />{block.skipped ? ' · לא בוצע' : ''}</span>
      {p.kind === 'problems' && <Stepper label="בעיות שסגרת" noun="בעיה שסגרת" value={block.done ?? 0} max={Math.max(30, p.count)} onChange={(n) => onChange({ done: n })} />}
      {p.kind === 'strength' && <Stepper label="סטים שעשית" noun="סט" value={block.setsDone ?? 0} max={Math.max(10, p.sets)} onChange={(n) => onChange({ setsDone: n })} />}
      {p.kind === 'timed' && (
        <button type="button" className="chip" style={{ alignSelf: 'flex-start' }} aria-pressed={(block.done ?? 0) > 0} onClick={() => onChange({ done: (block.done ?? 0) > 0 ? 0 : 1 })}>בוצע</button>
      )}
      <RatingPicker value={block.rating} onPick={(r) => onChange({ rating: r, skipped: false })} />
      <button type="button" className="chip" style={{ alignSelf: 'flex-start' }} aria-pressed={!!block.skipped} onClick={() => onChange(block.skipped ? { skipped: false } : { skipped: true, rating: undefined })}>לא ביצעתי</button>
    </section>
  );
}

export function SessionDetail({ id }: { id: string }) {
  const { data, actions } = useApp();
  const s = data.sessions.find((x) => x.id === id);
  const back = () => actions.setTab('plan');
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
        <button type="button" className="btn ghost" style={{ alignSelf: 'flex-start', paddingInline: 0 }} onClick={back}><BackIcon size={18} />חזרה לתוכנית</button>
        <div className="col" style={{ gap: 2 }}>
          <h1><NumText text={s.name} /></h1>
          <span className="muted small"><NumText text={new Date(s.endedAt).toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long' })} /></span>
        </div>
        <div className="grid2">
          <label className="col" style={{ gap: 4 }}>
            <span className="label">תאריך</span>
            <input type="date" aria-label="תאריך" value={dateValue(s.startedAt)} max={dateValue(Date.now())}
              onChange={(e) => {
                if (!e.target.value) return;
                const startedAt = onDate(e.target.value, s.startedAt);
                void actions.updateSession(id, { startedAt, endedAt: startedAt + (s.endedAt - s.startedAt) });
              }} />
          </label>
          <label className="col" style={{ gap: 4 }}>
            <span className="label">משך (דק׳)</span>
            <input type="number" aria-label="משך בדקות" inputMode="numeric" min={1} max={300} value={Math.round((s.endedAt - s.startedAt - s.pausedMs) / 60_000)}
              onChange={(e) => {
                const mins = Number(e.target.value);
                if (mins >= 1 && mins <= 300) void actions.updateSession(id, { endedAt: s.startedAt + s.pausedMs + mins * 60_000 });
              }} />
          </label>
        </div>
        <span className="small" style={{ color: 'var(--yellow)' }}>שינוי כאן לא משנה את התוכנית</span>

        <div className="card col" style={{ gap: 0 }}>
          {s.blocks.map((b, i) => (
            <div key={b.slot} style={{ borderTop: i ? '1px solid #262a31' : undefined }}>
              <BlockEditor block={b} onChange={(patch) => actions.updateSession(id, { blocks: s.blocks.map((x) => (x.slot === b.slot ? { ...x, ...patch } : x)) })} />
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
