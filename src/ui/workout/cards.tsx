import { useApp } from '../../app/store';
import { useHangCues } from '../../app/cues';
import { exerciseById } from '../../domain/exercises';
import { ASSIST_NAMES } from '../../domain/format';
import { hangSkipOffset, hangTimerAt, type HangPhase } from '../../domain/timer';
import type { HangParams, HangTiming, Pause, SessionBlock, StrengthParams } from '../../domain/types';
import { Hold } from '../icons';
import { Num, NumText } from '../Num';
import { useNow } from '../useNow';

export function ProblemsBody({ block }: { block: SessionBlock }) {
  const { actions } = useApp();
  const p = block.prescribed;
  if (p.kind !== 'problems') return null;
  const done = block.done ?? 0;
  const tap = (i: number) => actions.updateBlock(block.slot, (b) => ({ ...b, done: (b.done ?? 0) === i + 1 ? i : i + 1 }));
  return (
    <div className="col">
      <span className="small muted" id={`holds-${block.slot}`}>בעיות שסגרת</span>
      <div dir="ltr" role="group" aria-labelledby={`holds-${block.slot}`} style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 6 }}>
        {Array.from({ length: p.count }, (_, i) => (
          <button key={i} type="button" aria-label={`בעיה ${i + 1}`} aria-pressed={i < done} onClick={() => tap(i)} className="icon-btn" style={{ width: '100%' }}>
            <Hold size={26} color={i < done ? 'var(--accent)' : '#3a3f48'} hole="var(--raised)" />
          </button>
        ))}
      </div>
      <span className="small muted"><NumText text={`${done} מתוך ${p.count} · הקש על אחיזה לכל בעיה שסיימת`} /></span>
    </div>
  );
}

export function StrengthBody({ block }: { block: SessionBlock }) {
  const { actions } = useApp();
  const p = block.prescribed;
  if (p.kind !== 'strength') return null;
  const done = block.setsDone ?? 0;
  const tap = (i: number) => actions.updateBlock(block.slot, (b) => ({ ...b, setsDone: (b.setsDone ?? 0) === i + 1 ? i : i + 1 }));
  return (
    <div className="col">
      <div className="wrap">
        {Array.from({ length: p.sets }, (_, i) => (
          <button key={i} type="button" className="chip" aria-pressed={i < done} onClick={() => tap(i)}>סט <Num>{i + 1}</Num></button>
        ))}
      </div>
      <span className="small muted"><NumText text={`${p.reps} חזרות${p.addedKg ? ` · +${p.addedKg} ק״ג` : ''} בכל סט`} /></span>
    </div>
  );
}

export function TimedBody({ block }: { block: SessionBlock }) {
  const { actions } = useApp();
  const p = block.prescribed;
  if (p.kind !== 'timed') return null;
  const done = (block.done ?? 0) > 0;
  return (
    <button type="button" className="chip" aria-pressed={done} onClick={() => actions.updateBlock(block.slot, (b) => ({ ...b, done: done ? 0 : 1 }))}>
      {done ? 'בוצע' : <><Num>{p.minutes}</Num> דק׳ · סמן כבוצע</>}
    </button>
  );
}

const PHASE_LABEL: Record<HangPhase, string> = { prep: 'היכון', hang: 'תלייה!', rest: 'מנוחה', setRest: 'מנוחה בין סטים', done: 'סיימת' };
const PHASE_COLOR: Record<HangPhase, string> = { prep: 'var(--text)', hang: 'var(--yellow)', rest: 'var(--teal)', setRest: 'var(--teal)', done: 'var(--teal)' };
const RING = 2 * Math.PI * 68;
const isPaused = (pauses: Pause[]) => pauses.at(-1)?.to === undefined && pauses.length > 0;

export function HangBody({ block }: { block: SessionBlock }) {
  const { data, actions } = useApp();
  const target = block.prescribed as HangParams | StrengthParams;
  const hold = exerciseById(block.exerciseId)?.hold;
  // a hold alternates hands, so each rep is two timer reps: right, then left
  const p: HangTiming = target.kind === 'strength' ? { ...hold!, sets: target.sets, reps: target.reps * 2 } : target;
  const timer = data.active?.hang?.slot === block.slot ? data.active.hang : null;
  const paused = timer ? isPaused(timer.pauses) : false;
  const now = useNow(250, !!timer && !paused);
  const st = timer ? hangTimerAt(p, timer.startedAt, timer.pauses, now) : null;
  const running = !!timer && !paused && st?.phase !== 'done';
  useHangCues(st, running);

  const setHang = (h: typeof timer) => actions.updateActive((a) => ({ ...a, hang: h }));
  const primary = () => {
    const t = Date.now();
    if (!timer || st?.phase === 'done') return setHang({ slot: block.slot, startedAt: t, pauses: [] });
    const last = timer.pauses.at(-1);
    setHang({ ...timer, pauses: paused && last ? [...timer.pauses.slice(0, -1), { ...last, to: t }] : [...timer.pauses, { from: t }] });
  };
  const skip = () => timer && setHang({ ...timer, startedAt: timer.startedAt - hangSkipOffset(p, timer.startedAt, timer.pauses, Date.now()) });

  const phase = st?.phase ?? 'prep';
  const rep = st?.rep ?? 1;
  const phaseLabel = hold && phase === 'hang' ? (rep % 2 ? 'יד ימין' : 'יד שמאל') : hold && phase === 'rest' ? 'החלף יד' : PHASE_LABEL[phase];
  const left = st ? st.secondsLeft : 5;
  const frac = st && st.phaseTotal ? st.secondsLeft / st.phaseTotal : 1;
  const label = !timer ? 'התחל' : st?.phase === 'done' ? 'שוב' : paused ? 'המשך' : 'השהה';

  return (
    <div className="col" style={{ gap: 10 }}>
      <div className="wrap">
        {target.kind === 'hang' && <span className="pill"><NumText text={`אחיזה ${target.edgeMm} מ״מ`} /></span>}
        <span className="pill">{hold ? 'צביטה' : 'חצי כיווץ'}</span>
        {target.kind === 'hang' && <span className="pill"><NumText text={target.assist !== null ? ASSIST_NAMES[target.assist] : target.addedKg ? `+${target.addedKg} ק״ג` : 'משקל גוף'} /></span>}
        <span className="pill"><NumText text={`${p.hangS} ש׳ ${hold ? 'לכל יד' : 'תלייה'} · ${p.restS} ש׳ ${hold ? 'החלפה' : 'מנוחה'} × ${target.reps}${p.sets > 1 ? ` · ${p.sets} סטים` : ''}`} /></span>
      </div>
      <div className="row" style={{ gap: 16 }}>
        <div style={{ position: 'relative', width: 156, height: 156, flex: 'none' }}>
          <svg aria-hidden="true" width="156" height="156" viewBox="0 0 156 156" style={{ transform: 'rotate(-90deg)', direction: 'ltr' }}>
            <circle cx="78" cy="78" r="68" fill="none" stroke="var(--border)" strokeWidth="10" />
            <circle cx="78" cy="78" r="68" fill="none" stroke={PHASE_COLOR[phase]} strokeWidth="10" strokeLinecap="round" strokeDasharray={RING} strokeDashoffset={RING * (1 - frac)} />
          </svg>
          <div role="timer" aria-live="polite" style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: PHASE_COLOR[phase] }}>{phaseLabel}</span>
            <span style={{ fontSize: 46, fontWeight: 800, lineHeight: 1 }}><Num>{left}</Num></span>
            <span className="small muted"><NumText text={`חזרה ${hold ? Math.ceil(rep / 2) : rep} מתוך ${target.reps}`} /></span>
            {hold && <span className="small muted"><NumText text={`סט ${st?.set ?? 1} מתוך ${p.sets}`} /></span>}
          </div>
        </div>
        <div className="col grow">
          <button type="button" className="btn" style={{ minHeight: 56, background: 'var(--yellow)', borderColor: 'var(--yellow)', color: '#121417', fontSize: 16, fontWeight: 800 }} onClick={primary}>{label}</button>
          <div className="row" style={{ gap: 8 }}>
            <button type="button" className="btn grow" style={{ fontWeight: 400, fontSize: 13 }} onClick={() => setHang(null)} disabled={!timer}>אפס</button>
            <button type="button" className="btn grow" style={{ fontWeight: 400, fontSize: 13, whiteSpace: 'nowrap', padding: '0 6px' }} onClick={skip} disabled={!timer || st?.phase === 'done'}>דלג שלב</button>
          </div>
          <span className="small muted" style={{ fontSize: 11 }}>צפצוף בשלוש השניות שלפני כל {hold ? 'הרמה' : 'תלייה'}. המסך נשאר דולק.</span>
        </div>
      </div>
    </div>
  );
}
