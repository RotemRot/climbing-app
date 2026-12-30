import { useMemo, useState } from 'react';
import { finishPreview } from '../../app/finish';
import { useApp } from '../../app/store';
import { PHASE_NAMES } from '../../domain/templates';
import { phaseStart } from '../../domain/suggestions';
import { elapsedMs } from '../../domain/timer';
import type { BodyArea, Change } from '../../domain/types';
import { BackIcon, Hold } from '../icons';
import { Num, NumText } from '../Num';
import { AREA_NAMES, PHASE_WEEKS } from './Today';

const DIR: Record<Change['dir'], [string, string]> = {
  up: ['var(--teal)', 'M12 19V5M6 11l6-6 6 6'],
  same: ['var(--yellow)', 'M5 9h14M5 15h14'],
  down: ['var(--accent)', 'M12 5v14M6 13l6 6 6-6'],
};

export function ChangeRow({ c }: { c: Change }) {
  const [color, d] = DIR[c.dir];
  return (
    <div className="row" style={{ alignItems: 'flex-start', padding: '8px 0', borderTop: '1px solid #262a31' }}>
      <span style={{ width: 28, height: 28, borderRadius: 8, background: 'var(--raised)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
      </span>
      <span className="col grow" style={{ gap: 0 }}>
        <span style={{ fontSize: 14 }}><NumText text={c.text} /></span>
        <span className="small muted"><NumText text={c.reason} /></span>
      </span>
    </div>
  );
}

export function Summary() {
  const { data, actions } = useApp();
  const [rpe, setRpe] = useState<number | null>(null);
  const [pain, setPain] = useState<BodyArea[]>([]);
  const [notesText, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const now = useMemo(() => Date.now(), []);
  const a = data.active!;
  const preview = useMemo(() => finishPreview(data, { rpe: rpe ?? 6, pain, notesText }, now), [data, rpe, pain, notesText, now]);
  const minutes = Math.round(elapsedMs(a.startedAt, a.pauses, now) / 60_000);
  const problems = a.plan.blocks.reduce((n, b) => n + (b.prescribed.kind === 'problems' && !b.skipped ? b.done ?? 0 : 0), 0);
  const blocks = a.plan.blocks.filter((b) => !b.skipped).length;
  const plan = data.plan!;
  const weeksLeft = Math.max(0, Math.ceil(PHASE_WEEKS[plan.phase] - (now - (phaseStart(plan, data.sessions) ?? a.startedAt)) / (7 * 86_400_000)));
  const togglePain = (x: BodyArea) => setPain((p) => (p.includes(x) ? p.filter((y) => y !== x) : [...p, x]));

  const save = async () => {
    if (rpe === null || saving) return;
    setSaving(true);
    await actions.finishSession({ rpe, pain, notesText });
  };

  return (
    <main className="overlay">
      <div className="screen" style={{ paddingBottom: 32 }}>
        <button type="button" className="btn ghost" style={{ alignSelf: 'flex-start', paddingInline: 0 }} onClick={() => actions.open('workout')}><BackIcon size={18} />חזרה לאימון</button>
        <div className="row" style={{ gap: 14 }}>
          <Hold size={56} color="var(--teal)" />
          <div className="col" style={{ gap: 2 }}>
            <h1>אימון הושלם</h1>
            <span className="muted" style={{ fontSize: 13 }}><Num>{minutes}</Num> דק׳ · <Num>{problems}</Num> בעיות · <Num>{blocks}</Num> בלוקים</span>
          </div>
        </div>

        <div className="card col">
          <span className="label" id="rpe-label">כמה קשה היה האימון כולו?</span>
          <div dir="ltr" role="group" aria-labelledby="rpe-label" style={{ display: 'grid', gridTemplateColumns: 'repeat(10, minmax(0, 1fr))', gap: 4 }}>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <button key={n} type="button" aria-pressed={rpe === n} onClick={() => setRpe(n)}
                style={{ minHeight: 44, padding: 0, borderRadius: 10, fontWeight: 700, border: 0, background: rpe === n ? 'var(--accent)' : 'var(--raised)', color: rpe === n ? '#121417' : 'var(--text)' }}>{n}</button>
            ))}
          </div>
          <div dir="ltr" className="row between small muted"><span>קליל</span><span>על הקצה</span></div>
        </div>

        <div className="col">
          <span className="label">משהו כואב?</span>
          <div className="wrap">
            <button type="button" className="chip" aria-pressed={pain.length === 0} onClick={() => setPain([])}>הכול טוב</button>
            {(Object.keys(AREA_NAMES) as BodyArea[]).map((x) => (
              <button key={x} type="button" className="chip" aria-pressed={pain.includes(x)} onClick={() => togglePain(x)}>{AREA_NAMES[x]}</button>
            ))}
          </div>
          {pain.length > 0 && <span className="small" style={{ color: '#f5dfa0' }}>שני האימונים הבאים יהיו בלי עומס על האזור הזה, ואשאל שוב לפני כל אימון.</span>}
        </div>

        <div className="card col" style={{ gap: 0 }}>
          <span className="label" style={{ marginBottom: 6 }}>מה משתנה באימון הבא</span>
          {preview.changes.length === 0 && <span className="small muted" style={{ paddingBottom: 6 }}>דרג את הבלוקים באימון כדי שהתוכנית תתעדכן.</span>}
          {preview.changes.map((c, i) => <ChangeRow key={i} c={c} />)}
          <div className="row between small" style={{ borderTop: '1px solid #262a31', paddingTop: 10 }}>
            <span style={{ fontWeight: 700 }}><NumText text={`שלב ${plan.phase} · ${PHASE_NAMES[plan.phase]}`} /></span>
            <span className="muted"><NumText text={weeksLeft ? `עוד כ-${weeksLeft} שבועות לשלב הבא` : 'קרוב לשלב הבא'} /></span>
          </div>
        </div>

        <label className="col">
          <span className="label">הערות</span>
          <textarea dir="auto" rows={2} value={notesText} onChange={(e) => setNotes(e.target.value)} placeholder="למשל: הקיר החדש באזור 3 טוב לנפח" />
        </label>

        <button type="button" className="btn primary" disabled={rpe === null || saving} onClick={save}>שמור ועדכן את התוכנית</button>
        <button type="button" className="btn ghost danger" disabled={saving}
          onClick={() => window.confirm('למחוק את האימון? הוא לא יישמר בהיסטוריה והתוכנית לא תתעדכן.') && void actions.discardSession()}>מחק את האימון</button>
      </div>
    </main>
  );
}
