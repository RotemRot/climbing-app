import { useState, type ChangeEvent } from 'react';
import { useApp } from '../../app/store';
import type { BodyArea, Equipment, Profile as P } from '../../domain/types';
import { NumText } from '../Num';
import { RouteIcon } from '../icons';
import { formatBand } from '../../domain/grades';

const DEFAULT: P = {
  maxGrade: 5, usualGrade: 4, breakWeeks: 0, goals: ['fitness'], sessionsPerWeek: '2-3', sessionMinutes: [60, 90],
  equipment: ['wall', 'moonboard', 'hangboard', 'weights', 'pullup_bar', 'rings', 'dip_bars', 'mat'], injuries: [], bodyWeightKg: 70,
};
const GEAR: [Equipment, string][] = [['moonboard', 'מונבורד'], ['hangboard', 'האנגבורד'], ['weights', 'משקולות'], ['pullup_bar', 'מתח'], ['rings', 'טבעות'], ['dip_bars', 'מקבילים'], ['mat', 'מזרן'], ['kilter', 'קילטר']];
const INJ: [BodyArea, string][] = [['fingers', 'אצבעות'], ['shoulder', 'כתף'], ['elbow', 'מרפק'], ['wrist', 'שורש כף היד']];
const BREAKS: [number, string][] = [[0, 'אין'], [3, 'עד חודש'], [8, '1–3 חודשים'], [16, 'יותר']];
const breakBucket = (w: number) => (w === 0 ? 0 : w <= 3 ? 3 : w <= 8 ? 8 : 16);
const GOALS: [string, string][] = [['fitness', 'חזרה לכושר אחרי הפסקה'], ['grade', 'לסגור יותר V6–7'], ['endurance', 'סיבולת לטיפוס ספורטיבי'], ['technique', 'טכניקה ותנועה']];
const toggle = <T,>(list: T[], x: T) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

function GradePicker({ label, from, value, onPick }: { label: string; from: number; value: number; onPick: (g: number) => void }) {
  return (
    <div className="col">
      <span className="label" id={`g-${from}`}>{label}</span>
      <div className="grid5" dir="ltr" role="group" aria-labelledby={`g-${from}`}>
        {[0, 1, 2, 3, 4].map((i) => (
          <button key={i} type="button" className="grade" aria-pressed={value === from + i} onClick={() => onPick(from + i)}>{formatBand(from + i)}</button>
        ))}
      </div>
    </div>
  );
}

function CloudBackup() {
  const { cloud, actions } = useApp();
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (fn: () => Promise<{ error?: string } | void>) => {
    setBusy(true);
    setError('');
    const res = await fn();
    setBusy(false);
    if (res?.error) setError(res.error);
  };
  const connect = () => run(async () => {
    const res = await actions.connectCloud(token.trim());
    if (res.error) return res;
    setToken('');
    if (res.found && window.confirm('נמצא גיבוי קודם ב-GitHub. לשחזר אותו עכשיו? הנתונים בטלפון יוחלפו (קובץ של המצב הנוכחי יישמר קודם). אם לא, הגיבוי הבא ידרוס אותו.')) return actions.restoreCloud();
  });
  const restore = () => run(async () => {
    if (window.confirm('לשחזר מהגיבוי ב-GitHub? הנתונים בטלפון יוחלפו (קובץ של המצב הנוכחי יישמר קודם).')) return actions.restoreCloud();
  });
  const when = (t: number) => new Date(t).toLocaleString('he-IL', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <div className="col" style={{ gap: 8, borderTop: '1px solid #262a31', paddingTop: 10 }}>
      <span className="label">גיבוי אוטומטי ל-GitHub</span>
      {cloud ? (
        <>
          <span className="small" style={{ color: 'var(--teal)' }}>
            גיבוי אוטומטי ל-GitHub פעיל{cloud.lastAt ? <> · גובה לאחרונה <NumText text={when(cloud.lastAt)} /></> : null}
          </span>
          {cloud.lastError && <span role="alert" className="small" style={{ color: 'var(--red)' }}>הגיבוי האחרון נכשל: {cloud.lastError}</span>}
          <div className="row">
            <button type="button" className="btn grow" disabled={busy} onClick={() => run(actions.backupNow)}>גבה עכשיו</button>
            <button type="button" className="btn grow" disabled={busy} onClick={restore}>שחזר מ-GitHub</button>
          </div>
          <button type="button" className="btn ghost" onClick={actions.disconnectCloud}>נתק</button>
        </>
      ) : (
        <>
          <span className="small muted">
            אחרי כל אימון ושינוי, הנתונים יישמרו ב-Gist סודי בחשבון GitHub שלך (הוא לא מופיע בחיפוש, אבל מי שיש לו את הקישור אליו יכול לקרוא אותו). צור טוקן עם הרשאת gist בלבד{' '}
            <a href="https://github.com/settings/tokens/new?scopes=gist&description=Crux" target="_blank" rel="noreferrer" style={{ color: 'var(--accent)' }}>בקישור הזה</a>
            , העתק אותו והדבק כאן. הטוקן נשמר רק בטלפון הזה.
          </span>
          <input type="password" aria-label="טוקן של GitHub" dir="ltr" autoComplete="off" placeholder="ghp_…" value={token} onChange={(e) => setToken(e.target.value)}
            style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 12, minHeight: 44, padding: '8px 12px' }} />
          <button type="button" className="btn" disabled={busy || !token.trim()} onClick={connect}>חבר גיבוי אוטומטי</button>
        </>
      )}
      {error && <span role="alert" className="small" style={{ color: 'var(--red)' }}>{error}</span>}
    </div>
  );
}

export function Profile({ onboarding = false }: { onboarding?: boolean }) {
  const { data, actions } = useApp();
  const [p, setP] = useState<P>(data.profile ?? DEFAULT);
  const [importError, setImportError] = useState('');
  const set = (patch: Partial<P>) => setP((x) => ({ ...x, ...patch }));
  const valid = p.usualGrade <= p.maxGrade && p.bodyWeightKg > 0;

  const onImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportError('');
    const res = await actions.importBackup(await file.text(), () =>
      window.confirm('הייבוא יחליף את כל הנתונים. גיבוי של המצב הנוכחי יישמר קודם כקובץ. להמשיך?'),
    );
    if (!res.ok && res.error) setImportError(res.error);
  };

  const reset = async () => {
    if (window.confirm('למחוק את כל הנתונים באפליקציה?') && window.confirm('בטוח? אי אפשר לשחזר בלי קובץ גיבוי.')) await actions.resetAll();
  };

  return (
    <main className={data.active ? 'screen with-mini' : 'screen'} style={onboarding ? { paddingBottom: 32 } : undefined}>
      <div className="col">
        <h1>{onboarding ? 'בוא נבנה לך תוכנית' : 'פרופיל ותוכנית'}</h1>
        <span className="muted" style={{ fontSize: 14 }}>
          {onboarding ? 'כמה שאלות קצרות, ואפשר לשנות הכול אחר כך במסך הפרופיל.' : 'אותן שאלות שענית בפתיחה הראשונה. כל שינוי כאן מעדכן את התוכנית מהאימון הבא.'}
        </span>
      </div>

      <GradePicker label="הדרגה הכי גבוהה שסגרת לאחרונה" from={4} value={p.maxGrade} onPick={(g) => set({ maxGrade: g })} />
      <GradePicker label="הדרגה שאתה מטפס בה רוב הזמן" from={3} value={p.usualGrade} onPick={(g) => set({ usualGrade: g })} />
      {p.usualGrade > p.maxGrade && <span className="small" style={{ color: 'var(--red)' }}>הדרגה הרגילה גבוהה מהמקסימלית</span>}

      <div className="col">
        <span className="label">הפסקה מטיפוס בחודשים האחרונים</span>
        <div className="wrap">
          {BREAKS.map(([w, t]) => (
            <button key={w} type="button" className="chip" aria-pressed={breakBucket(p.breakWeeks) === w} onClick={() => set({ breakWeeks: w })}><NumText text={t} /></button>
          ))}
        </div>
      </div>

      <div className="col">
        <span className="label">מטרות <span className="muted small" style={{ fontWeight: 400 }}>(אפשר כמה, לפי סדר)</span></span>
        {GOALS.map(([id, t]) => {
          const rank = p.goals.indexOf(id) + 1;
          return (
            <button key={id} type="button" aria-pressed={rank > 0} onClick={() => set({ goals: toggle(p.goals, id) })} className="btn"
              style={{ justifyContent: 'flex-start', minHeight: 48, borderColor: rank ? 'var(--accent)' : undefined, fontWeight: 400 }}>
              <span style={{ width: 24, height: 24, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800, ...(rank ? { background: 'var(--accent)', color: '#121417' } : { border: '2px solid #5a606a' }) }}>{rank || ''}</span>
              <NumText text={t} />
            </button>
          );
        })}
      </div>

      <div className="row" style={{ gap: 12 }}>
        <div className="col grow">
          <span className="label">אימונים בשבוע</span>
          <div className="card row between" style={{ padding: '10px 12px' }}><NumText text="2–3" /><span className="muted small">משתנה</span></div>
        </div>
        <div className="col grow">
          <span className="label">אורך אימון</span>
          <div className="card row between" style={{ padding: '10px 12px' }}><NumText text="60–90" /><span className="muted small">דקות</span></div>
        </div>
      </div>

      <label className="col">
        <span className="label">משקל גוף (ק״ג)</span>
        <input type="number" inputMode="decimal" dir="ltr" min={30} max={150} value={p.bodyWeightKg || ''} onChange={(e) => set({ bodyWeightKg: Number(e.target.value) })} />
      </label>

      <div className="col">
        <span className="label">מה יש בקיר שלך</span>
        <div className="wrap">
          {GEAR.map(([q, t]) => (
            <button key={q} type="button" className="chip" aria-pressed={p.equipment.includes(q)} onClick={() => set({ equipment: toggle(p.equipment, q) })}>{t}</button>
          ))}
        </div>
      </div>

      <div className="col">
        <span className="label">פציעות או רגישויות</span>
        <div className="wrap">
          <button type="button" className="chip" aria-pressed={p.injuries.length === 0} onClick={() => set({ injuries: [] })}>אין</button>
          {INJ.map(([a, t]) => (
            <button key={a} type="button" className="chip" aria-pressed={p.injuries.includes(a)} onClick={() => set({ injuries: toggle(p.injuries, a) })}>{t}</button>
          ))}
        </div>
      </div>

      <button type="button" className="btn primary" disabled={!valid} onClick={() => actions.saveProfile({ ...p, equipment: p.equipment.includes('wall') ? p.equipment : ['wall', ...p.equipment] })}>
        <RouteIcon size={18} />{onboarding ? 'בנה לי תוכנית' : 'עדכן את התוכנית'}
      </button>

      {!onboarding && (
        <section className="col card" aria-label="גיבוי">
          <span className="label">גיבוי</span>
          <span className="muted small">הנתונים נשמרים רק בטלפון הזה. כדאי לשמור קובץ גיבוי מדי פעם.</span>
          <div className="row">
            <button type="button" className="btn grow" onClick={actions.exportNow}>ייצוא גיבוי</button>
            <label className="btn grow" style={{ position: 'relative' }}>
              ייבוא
              <input type="file" accept="application/json,.json" aria-label="ייבוא גיבוי" onChange={onImport} style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }} />
            </label>
          </div>
          {importError && <span role="alert" style={{ color: 'var(--red)' }}>{importError}</span>}
          <CloudBackup />
          <button type="button" className="btn ghost danger" onClick={reset}>מחיקת כל הנתונים</button>
        </section>
      )}
    </main>
  );
}
