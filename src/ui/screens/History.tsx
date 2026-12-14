import { useState } from 'react';
import { missedLog } from '../../app/finish';
import { useApp } from '../../app/store';
import { PHASE_ROTATION, TEMPLATES } from '../../domain/templates';
import type { TemplateId } from '../../domain/types';
import { CloseIcon, ForwardIcon } from '../icons';
import { Num, NumText } from '../Num';
import { dateValue, onDate } from './SessionDetail';

const tplMinutes = (id: TemplateId) => TEMPLATES[id].blocks.reduce((n, b) => n + b.minutes, 0);

function AddMissedSheet({ onClose }: { onClose: () => void }) {
  const { data, actions } = useApp();
  const plan = data.plan!;
  const [templateId, setTemplateId] = useState<TemplateId>(plan.queue[0] ?? PHASE_ROTATION[plan.phase][0]);
  const [day, setDay] = useState(dateValue(Date.now()));
  const [minutes, setMinutes] = useState(tplMinutes(templateId));
  const add = () => {
    // a recorded evening session; the hour only orders same-day entries
    const startedAt = onDate(day, new Date().setHours(18, 0, 0, 0));
    void actions.addSession(missedLog(data, templateId, startedAt, minutes));
  };
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="missed" onClick={(e) => e.stopPropagation()}>
        <div className="row between"><h2 id="missed">אימון שלא נרשם</h2><button type="button" className="icon-btn" aria-label="סגור" onClick={onClose}><CloseIcon /></button></div>
        <span className="small muted">האימון יירשם בהיסטוריה ובגרפים. התוכנית והיעדים לא ישתנו. אחרי ההוספה אפשר לסמן מה עשית בכל תרגיל.</span>
        <div className="col" role="radiogroup" aria-label="איזה אימון">
          {PHASE_ROTATION[plan.phase].map((id) => (
            <button key={id} type="button" role="radio" aria-checked={templateId === id} className="chip" style={{ textAlign: 'start', borderRadius: 14 }}
              onClick={() => { setTemplateId(id); setMinutes(tplMinutes(id)); }}>
              <NumText text={`${TEMPLATES[id].name} · ${tplMinutes(id)} דק׳`} />
            </button>
          ))}
        </div>
        <div className="grid2">
          <label className="col" style={{ gap: 4 }}>
            <span className="label">תאריך</span>
            <input type="date" aria-label="תאריך" value={day} max={dateValue(Date.now())} onChange={(e) => e.target.value && setDay(e.target.value)} />
          </label>
          <label className="col" style={{ gap: 4 }}>
            <span className="label">משך (דק׳)</span>
            <input type="number" aria-label="משך בדקות" inputMode="numeric" min={1} max={300} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} />
          </label>
        </div>
        <button type="button" className="btn primary" disabled={!(minutes >= 1 && minutes <= 300)} onClick={add}>הוסף</button>
      </div>
    </div>
  );
}

export function History() {
  const { data, actions } = useApp();
  const [adding, setAdding] = useState(false);
  return (
    <section className="col" aria-labelledby="history-title">
      <div className="row between">
        <h2 id="history-title" style={{ fontSize: 16, fontWeight: 800 }}>אימונים שעשית</h2>
        <button type="button" className="btn" onClick={() => setAdding(true)}>הוסף אימון שלא נרשם</button>
      </div>
      {data.sessions.length === 0 && <span className="small muted">עוד לא סיימת אימון.</span>}
      {[...data.sessions].reverse().map((x) => {
        const d = new Date(x.endedAt);
        const mins = Math.round((x.endedAt - x.startedAt - x.pausedMs) / 60_000);
        const problems = x.blocks.reduce((n, b) => n + (b.prescribed.kind === 'problems' && !b.skipped ? b.done ?? 0 : 0), 0);
        return (
          <button key={x.id} type="button" className="card row" style={{ border: 0, textAlign: 'start' }} onClick={() => actions.open('session-detail', x.id)}>
            <span className="col" style={{ gap: 0, alignItems: 'center', width: 48 }}>
              <span className="muted" style={{ fontSize: 11 }}>{d.toLocaleDateString('he-IL', { weekday: 'short' })}</span>
              <span style={{ fontSize: 16, fontWeight: 800 }}><Num>{d.toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' })}</Num></span>
            </span>
            <span className="col grow" style={{ gap: 0 }}>
              <span style={{ fontSize: 14, fontWeight: 500 }}><NumText text={x.name} /></span>
              <span className="small muted"><Num>{mins}</Num> דק׳ · <Num>{problems}</Num> בעיות</span>
            </span>
            <span className="pill">קושי <Num>{x.rpe}</Num></span>
            <ForwardIcon size={16} style={{ color: '#7c838d' }} />
          </button>
        );
      })}
      {adding && <AddMissedSheet onClose={() => setAdding(false)} />}
    </section>
  );
}
