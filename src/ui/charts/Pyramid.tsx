import { Num } from '../Num';
import { formatBand } from '../../domain/grades';

/** Problems per grade: filled bar = last 30 days, outline = the 30 days before. LTR rows. */
export function Pyramid({ rows }: { rows: { grade: number; recent: number; compare: number }[] }) {
  const max = Math.max(1, ...rows.flatMap((r) => [r.recent, r.compare]));
  return (
    <div className="col" style={{ gap: 8 }}>
      <div className="row small muted" style={{ gap: 14 }}>
        <span className="row" style={{ gap: 6 }}><span style={{ width: 12, height: 8, borderRadius: 2, background: 'var(--accent)' }} />30 הימים האחרונים</span>
        <span className="row" style={{ gap: 6 }}><span style={{ width: 12, height: 8, borderRadius: 2, border: '1.5px solid var(--muted)' }} />30 הימים שלפני</span>
      </div>
      <ul aria-label="פירמידת דרגות" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
        {rows.map((r) => (
          <li key={r.grade} dir="ltr" className="row" style={{ gap: 8 }} title={`${formatBand(r.grade)}: ${r.recent} בעיות ב-30 הימים האחרונים, ${r.compare} לפני כן`}>
            <span style={{ width: 40, fontWeight: 700, fontSize: 13 }}>{formatBand(r.grade)}</span>
            <div style={{ flex: 1, height: 16, position: 'relative' }}>
              <div style={{ position: 'absolute', insetBlock: 0, left: 0, width: `${(r.compare / max) * 100}%`, border: '1.5px solid var(--muted)', borderRadius: 4, opacity: 0.6 }} />
              <div style={{ position: 'absolute', top: 3, bottom: 3, left: 0, width: `${(r.recent / max) * 100}%`, minWidth: r.recent ? 4 : 0, background: 'var(--accent)', borderRadius: 4 }} />
            </div>
            <span style={{ width: 52, textAlign: 'right', fontSize: 12 }}><Num>{r.recent}</Num> <span style={{ color: '#7c838d' }}>/ <Num>{r.compare}</Num></span></span>
          </li>
        ))}
      </ul>
    </div>
  );
}
