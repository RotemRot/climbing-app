import { useState } from 'react';
import { Num } from '../Num';

const W = 322, H = 140, LEFT = 30, TOP = 14, BOTTOM = 118;

/** Weekly training minutes. LTR: oldest week on the left, value axis on the left. */
export function WeeklyMinutes({ weeks }: { weeks: { weekStart: number; minutes: number }[] }) {
  const [sel, setSel] = useState<number | null>(null);
  const max = Math.max(60, ...weeks.map((w) => w.minutes));
  const top = Math.ceil(max / 60) * 60;
  const y = (m: number) => BOTTOM - (m / top) * (BOTTOM - TOP);
  const slot = (W - LEFT) / weeks.length;
  const bw = Math.max(6, slot - 6);
  const fmt = (t: number) => new Date(t).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' });
  const month = (t: number) => new Date(t).toLocaleDateString('he-IL', { month: 'short' });
  const label = `דקות אימון בשבוע: ${weeks.map((w) => w.minutes).join(', ')}`;
  return (
    <div className="col" style={{ gap: 6 }}>
      <svg role="img" aria-label={label} viewBox={`0 0 ${W} ${H}`} width="100%" style={{ direction: 'ltr', display: 'block' }}>
        <g stroke="var(--border)" strokeWidth="1">{[top, top / 2].map((v) => <line key={v} x1={LEFT} x2={W} y1={y(v)} y2={y(v)} />)}</g>
        <g fill="var(--muted)" fontSize="10" textAnchor="end">
          {[top, top / 2, 0].map((v) => <text key={v} data-axis x={LEFT - 6} y={y(v) + 3}>{v}</text>)}
        </g>
        {weeks.map((w, i) => {
          const x = LEFT + i * slot + (slot - bw) / 2;
          const h = Math.max(w.minutes ? 3 : 0, BOTTOM - y(w.minutes));
          const current = i === weeks.length - 1;
          return (
            <g key={w.weekStart} onClick={() => setSel(i)} style={{ cursor: 'pointer' }}>
              <rect x={LEFT + i * slot} y={TOP} width={slot} height={BOTTOM - TOP} fill="transparent" />
              <rect data-week x={x} y={BOTTOM - h} width={bw} height={h} rx="3" fill="var(--accent)" opacity={current || sel === i ? 1 : 0.55}>
                <title>{`שבוע של ${fmt(w.weekStart)} · ${w.minutes} דק׳`}</title>
              </rect>
              {(i === 0 || new Date(w.weekStart).getMonth() !== new Date(weeks[i - 1].weekStart).getMonth()) && (
                <text x={x + bw / 2} y={H - 6} fill="var(--muted)" fontSize="10" textAnchor="middle" direction="rtl">{month(w.weekStart)}</text>
              )}
            </g>
          );
        })}
      </svg>
      <span className="small muted" aria-live="polite">
        {sel === null ? 'הקש על עמודה כדי לראות את הערך' : <>שבוע של <Num>{fmt(weeks[sel].weekStart)}</Num> · <Num>{weeks[sel].minutes}</Num> דק׳</>}
      </span>
    </div>
  );
}
