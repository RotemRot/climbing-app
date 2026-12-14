import { useMemo } from 'react';
import { useApp } from '../../app/store';
import { fingerSeries, kpis, pyramid, weeklyMinutes } from '../../domain/stats';
import { FingerStrength } from '../charts/FingerStrength';
import { Pyramid } from '../charts/Pyramid';
import { WeeklyMinutes } from '../charts/WeeklyMinutes';
import { Num, NumText } from '../Num';
import { useForegroundNow } from '../useNow';
import { formatBand } from '../../domain/grades';

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div role="group" aria-label={label} className="card col" style={{ gap: 2, padding: '12px 14px' }}>
      <span className="small muted">{label}</span>
      <span style={{ fontSize: 26, fontWeight: 800 }}><Num>{value}</Num></span>
      {note && <span className="muted" style={{ fontSize: 11 }}><NumText text={note} /></span>}
    </div>
  );
}

function Section({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section className="card col" aria-label={title}>
      <div className="col" style={{ gap: 2 }}><h2 style={{ fontSize: 17 }}>{title}</h2>{sub && <span className="small muted"><NumText text={sub} /></span>}</div>
      {children}
    </section>
  );
}

export function Progress() {
  const { data } = useApp();
  const now = useForegroundNow();
  const s = data.sessions;
  const k = useMemo(() => kpis(s, now), [s, now]);
  const pyr = useMemo(() => pyramid(s, now), [s, now]);
  const weeks = useMemo(() => weeklyMinutes(s, now), [s, now]);
  const fingers = useMemo(() => fingerSeries(s, data.profile!.bodyWeightKg), [s, data.profile]);
  const pct = fingers.some((f) => f.pctBW !== null);

  return (
    <main className={data.active ? 'screen with-mini' : 'screen'}>
      <h1>התקדמות</h1>
      {s.length === 0 ? (
        <div className="card muted">עוד אין נתונים — הם יופיעו אחרי האימון הראשון</div>
      ) : (
        <>
          <div className="grid3" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <Tile label="אימונים · 30 יום" value={String(k.sessions30)} />
            <Tile label="שעות אימון · 30 יום" value={(k.minutes30 / 60).toFixed(1)} note={k.sessions30 ? `ממוצע ${Math.round(k.minutes30 / k.sessions30)} דק׳ לאימון` : undefined} />
            <Tile label="בעיות שסגרת · 30 יום" value={String(k.problems30)} note={`מתוכן ${k.problemsV5plus30} ב-V4–5 ומעלה`} />
            <Tile label="הדרגה הכי גבוהה" value={k.topGrade30 !== null ? formatBand(k.topGrade30) : '—'} note={k.topGradeEver !== null ? `שיא: ${formatBand(k.topGradeEver)}` : undefined} />
          </div>
          <Section title="פירמידת דרגות" sub="בעיות שסגרת לפי דרגה">
            {pyr.length ? <Pyramid rows={pyr} /> : <span className="small muted">עוד לא סימנת בעיות שסגרת.</span>}
          </Section>
          <Section title="דקות אימון בשבוע" sub="14 השבועות האחרונים">
            <WeeklyMinutes weeks={weeks} />
          </Section>
          <Section title="כוח אצבעות" sub={pct ? 'תלייה של 10 ש׳, באחוזים ממשקל הגוף' : 'תלייה מינימלית: כמה עומס הורדת עם הרגליים'}>
            {fingers.length ? <FingerStrength points={fingers} /> : <span className="small muted">יופיע אחרי שתדרג תרגיל תלייה.</span>}
          </Section>
        </>
      )}
    </main>
  );
}
