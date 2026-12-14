import { ASSIST_NAMES } from '../../domain/format';
import type { AssistLevel } from '../../domain/types';

const W = 322, H = 150, LEFT = 74, RIGHT = 12, TOP = 16, BOTTOM = 124;
const GAP = 21 * 86_400_000;
type Pt = { t: number; assist: AssistLevel | null; pctBW: number | null };

/** Phase 1: assist level (1–4). From phase 2: % of bodyweight. LTR time axis; dashed across breaks > 3 weeks. */
export function FingerStrength({ points }: { points: Pt[] }) {
  const pct = points.some((p) => p.pctBW !== null);
  const pts = points.filter((p) => (pct ? p.pctBW !== null : p.assist !== null)).map((p) => ({ t: p.t, v: (pct ? p.pctBW : p.assist)! }));
  const lo = pct ? Math.min(90, ...pts.map((p) => p.v)) : 1;
  const hi = pct ? Math.max(110, ...pts.map((p) => p.v)) : 4;
  const t0 = pts[0].t, t1 = Math.max(pts.at(-1)!.t, t0 + 1);
  const x = (t: number) => (pts.length === 1 ? (LEFT + W - RIGHT) / 2 : LEFT + ((t - t0) / (t1 - t0)) * (W - LEFT - RIGHT));
  const y = (v: number) => BOTTOM - ((v - lo) / (hi - lo)) * (BOTTOM - TOP);
  const ticks = pct ? [lo, Math.round((lo + hi) / 2), hi] : [1, 2, 3, 4];
  const tickLabel = (v: number) => (pct ? `${v}%` : ASSIST_NAMES[v as AssistLevel]);
  const last = pts.at(-1)!;
  const label = `כוח אצבעות: ${pts.map((p) => tickLabel(p.v)).join(', ')}`;
  const fmt = (t: number) => new Date(t).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' });
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${W} ${H}`} width="100%" style={{ direction: 'ltr', display: 'block' }}>
      <g stroke="var(--border)" strokeWidth="1">{ticks.map((v) => <line key={v} x1={LEFT} x2={W - RIGHT} y1={y(v)} y2={y(v)} />)}</g>
      <g fill="var(--muted)" fontSize="10" textAnchor="end">
        {ticks.map((v) => <text key={v} data-axis x={LEFT - 6} y={y(v) + 3} direction={pct ? undefined : 'rtl'}>{tickLabel(v)}</text>)}
      </g>
      {pts.slice(1).map((p, i) => {
        const a = pts[i];
        const d = pct ? `M${x(a.t)} ${y(a.v)}L${x(p.t)} ${y(p.v)}` : `M${x(a.t)} ${y(a.v)}H${x(p.t)}V${y(p.v)}`;
        return <path key={p.t} d={d} fill="none" stroke="var(--yellow)" strokeWidth="2" strokeDasharray={p.t - a.t > GAP ? '4 5' : undefined} strokeLinecap="round" />;
      })}
      {pts.map((p) => (
        <circle key={p.t} data-point cx={x(p.t)} cy={y(p.v)} r="5" fill="var(--yellow)" stroke="var(--card)" strokeWidth="2">
          <title>{`${fmt(p.t)} · ${tickLabel(p.v)}`}</title>
        </circle>
      ))}
      <text x={Math.min(x(last.t), W - RIGHT - 30)} y={Math.max(y(last.v) - 10, 10)} fill="var(--text)" fontSize="11" textAnchor="middle" direction="rtl">{`עכשיו ${tickLabel(last.v)}`}</text>
      <g fill="var(--muted)" fontSize="10" textAnchor="middle">
        <text x={x(t0)} y={H - 6}>{fmt(t0)}</text>
        {pts.length > 1 && <text x={x(last.t)} y={H - 6}>{fmt(last.t)}</text>}
      </g>
    </svg>
  );
}
