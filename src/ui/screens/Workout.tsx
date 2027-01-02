import { useState } from 'react';
import { useApp } from '../../app/store';
import { unlockAudio, useWakeLock } from '../../app/cues';
import { EXERCISES, exerciseById, GOAL_NAMES } from '../../domain/exercises';
import { paramSummary, RATING_LABELS } from '../../domain/format';
import { prescribedToday } from '../../domain/session';
import { isUsable } from '../../domain/swap';
import { elapsedMs, formatClock } from '../../domain/timer';
import type { SessionBlock } from '../../domain/types';
import { InfoButton } from '../ExerciseInfo';
import { GOAL_COLORS } from '../goalColors';
import { ChevronDown, CloseIcon, Hold, PauseIcon, PencilIcon, PlayIcon, SwapIcon } from '../icons';
import { Num, NumText } from '../Num';
import { useNow } from '../useNow';
import { HangBody, ProblemsBody, StrengthBody, TimedBody } from '../workout/cards';
import { RATING_COLORS, RatingRow } from '../workout/RatingRow';
import { TargetEditor } from '../workout/TargetEditor';

// timed summaries are already minutes, so don't repeat them
const blockLine = (b: SessionBlock) => (b.prescribed.kind === 'timed' ? paramSummary(b.prescribed) : `${paramSummary(b.prescribed)} · ${b.minutes} דק׳`);
const isDone = (b: SessionBlock) => !!b.rating || !!b.skipped;

function Clock() {
  const { data, actions } = useApp();
  const a = data.active!;
  const paused = a.pauses.length > 0 && a.pauses.at(-1)!.to === undefined;
  const now = useNow(1000, !paused);
  return (
    <button type="button" onClick={() => { unlockAudio(); actions.toggleWorkoutPause(); }} aria-label={`${formatClock(elapsedMs(a.startedAt, a.pauses, now))} · ${paused ? 'המשך אימון' : 'השהה אימון'}`}
      style={{ minHeight: 44, borderRadius: 999, background: 'var(--card)', border: '1px solid var(--border)', padding: '0 14px 0 8px', display: 'flex', alignItems: 'center', gap: 8 }}>
      <span style={{ width: 30, height: 30, borderRadius: '50%', background: 'var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: paused ? 'var(--accent)' : 'var(--text)' }}>
        {paused ? <PlayIcon size={12} /> : <PauseIcon size={12} />}
      </span>
      <span style={{ fontSize: 17, fontWeight: 800 }}><Num>{formatClock(elapsedMs(a.startedAt, a.pauses, now))}</Num></span>
    </button>
  );
}

function OpenCard({ block, next }: { block: SessionBlock; next?: SessionBlock }) {
  const { actions } = useApp();
  const [editing, setEditing] = useState(false);
  const ex = exerciseById(block.exerciseId);
  if (!ex) return null;
  const color = GOAL_COLORS[ex.goal];
  const Body = { problems: ProblemsBody, hang: HangBody, strength: ex.hold ? HangBody : StrengthBody, timed: TimedBody }[block.prescribed.kind];
  const nextName = next && exerciseById(next.exerciseId)?.name;
  const goNext = () => next && actions.updateActive((a) => ({ ...a, openSlot: next.slot }));
  return (
    <section aria-labelledby={`card-${block.slot}`} className="col" style={{ background: 'var(--card)', border: `1.5px solid ${color}`, borderRadius: 20, padding: 14, gap: 12 }}>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div className="col grow" style={{ gap: 3 }}>
          {block.bonus && <span className="small" style={{ color: 'var(--red)', fontWeight: 700 }}>בונוס</span>}
          <span id={`card-${block.slot}`} style={{ fontSize: 21, fontWeight: 800 }}>{ex.name}</span>
          <span className="muted" style={{ fontSize: 13 }}><NumText text={blockLine(block)} /></span>
        </div>
        <InfoButton exerciseId={ex.id} />
        <button type="button" className="icon-btn" aria-label="ערוך יעד" aria-pressed={editing} onClick={() => setEditing((e) => !e)}><PencilIcon size={16} /></button>
        <button type="button" className="icon-btn" aria-label={`החלף את ${ex.name}`} onClick={() => actions.open('swap', block.slot)}><SwapIcon size={16} /></button>
      </div>
      {editing ? <TargetEditor block={block} /> : ex.hold && <TargetEditor block={block} only="משקל" />}
      <Body block={block} />
      <RatingRow block={block} />
      {next ? (
        <button type="button" className="btn" style={{ minHeight: 48, background: 'var(--text)', color: '#121417', fontWeight: 800 }} onClick={goNext}>
          סיים ועבור ל{nextName}
        </button>
      ) : (
        <button type="button" className="btn" style={{ minHeight: 48, background: 'var(--text)', color: '#121417', fontWeight: 800 }} onClick={() => actions.open('summary')}>לסיכום האימון</button>
      )}
      {block.skipped ? (
        <div className="row between">
          <span className="small muted">סימנת שלא ביצעת את התרגיל</span>
          <button type="button" className="btn" onClick={() => actions.updateBlock(block.slot, (b) => ({ ...b, skipped: false }))}>בטל</button>
        </div>
      ) : (
        <button type="button" className="btn ghost" onClick={() => { void actions.skip(block.slot); goNext(); }}>לא ביצעתי את התרגיל</button>
      )}
    </section>
  );
}

function ClosedRow({ block }: { block: SessionBlock }) {
  const { actions } = useApp();
  const ex = exerciseById(block.exerciseId);
  if (!ex) return null;
  return (
    <button type="button" onClick={() => actions.updateActive((a) => ({ ...a, openSlot: block.slot }))}
      className="row" style={{ background: '#1a1d21', border: 0, borderRadius: 14, padding: '8px 14px', minHeight: 52, textAlign: 'start', opacity: block.skipped ? 0.55 : 1 }}>
      <Hold size={20} color={isDone(block) ? 'var(--teal)' : GOAL_COLORS[ex.goal]} hole="#1a1d21" />
      <span className="col grow" style={{ gap: 0 }}>
        <span style={{ fontSize: 15 }}>{block.bonus ? 'בונוס: ' : ''}{ex.name}</span>
        <span className="muted" style={{ fontSize: 12 }}><NumText text={`${blockLine(block)}${block.done && block.prescribed.kind === 'problems' ? ` · ${block.done}/${block.prescribed.count}` : ''}`} /></span>
      </span>
      {block.skipped && <span className="small muted">לא בוצע</span>}
      {block.rating && <span style={{ fontSize: 12, fontWeight: 700, background: RATING_COLORS[block.rating], color: '#121417', padding: '3px 9px', borderRadius: 999 }}>{RATING_LABELS[block.rating]}</span>}
    </button>
  );
}

function AddExercise({ onClose }: { onClose: () => void }) {
  const { data, actions } = useApp();
  const plan = data.plan!;
  const options = EXERCISES.filter((e) => isUsable(e, plan.phase, plan, data.profile!));
  const add = (id: string) => {
    actions.updateActive((a) => {
      const n = a.plan.blocks.filter((b) => b.slot.startsWith('extra-')).length + 1;
      const block: SessionBlock = { slot: `extra-${n}`, exerciseId: id, minutes: 10, prescribed: prescribedToday(id, plan, data.profile!, 10, a.plan.readiness, Date.now()) };
      return { ...a, openSlot: block.slot, plan: { ...a.plan, blocks: [...a.plan.blocks, block], minutes: a.plan.minutes + 10 } };
    });
    onClose();
  };
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="add-title" onClick={(e) => e.stopPropagation()}>
        <div className="row between"><h2 id="add-title">הוספת תרגיל</h2><button type="button" className="icon-btn" aria-label="סגור" onClick={onClose}><CloseIcon /></button></div>
        {options.map((e) => (
          <button key={e.id} type="button" className="row btn" style={{ justifyContent: 'flex-start', fontWeight: 400 }} onClick={() => add(e.id)}>
            <Hold size={18} color={GOAL_COLORS[e.goal]} hole="var(--card)" />
            <span className="grow" style={{ textAlign: 'start' }}>{e.name}</span>
            <span className="small muted">{GOAL_NAMES[e.goal]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function Workout() {
  const { data, actions } = useApp();
  const [adding, setAdding] = useState(false);
  useWakeLock(true);
  const a = data.active!;
  const blocks = a.plan.blocks;
  const paused = a.pauses.length > 0 && a.pauses.at(-1)!.to === undefined;
  return (
    <main className="overlay" style={{ paddingBottom: 'calc(96px + env(safe-area-inset-bottom))' }}>
      <div style={{ position: 'sticky', top: 0, zIndex: 1, background: 'var(--bg)', paddingBottom: 8 }}>
        <div className="row" style={{ padding: 'calc(14px + env(safe-area-inset-top)) 16px 0' }}>
          <button type="button" className="icon-btn" style={{ background: 'var(--card)' }} aria-label="מזער את האימון" onClick={actions.minimize}><ChevronDown size={20} /></button>
          <div className="col grow" style={{ gap: 0 }}>
            <span className="small muted"><NumText text={`שלב ${data.plan!.phase}`} /></span>
            <span style={{ fontSize: 18, fontWeight: 800 }}><NumText text={a.plan.name} /></span>
          </div>
          <Clock />
        </div>
        <div dir="ltr" style={{ padding: '10px 16px 0', display: 'grid', gridTemplateColumns: `repeat(${blocks.length}, minmax(0, 1fr))`, gap: 4 }}>
          {[...blocks].reverse().map((b) => (
            <div key={b.slot} style={{ height: 4, borderRadius: 2, background: isDone(b) ? 'var(--teal)' : b.slot === a.openSlot ? 'var(--accent)' : 'var(--border)' }} />
          ))}
        </div>
      </div>
      {paused && <p className="small" style={{ margin: '2px 16px 0', color: 'var(--accent)' }}>האימון מושהה. הקש על השעון כדי להמשיך.</p>}
      <div className="col" style={{ padding: '4px 16px 0' }}>
        {blocks.map((b, i) => (b.slot === a.openSlot ? <OpenCard key={b.slot} block={b} next={blocks.slice(i + 1).find((x) => !isDone(x))} /> : <ClosedRow key={b.slot} block={b} />))}
      </div>
      <div className="row" style={{ position: 'fixed', bottom: 0, insetInline: 0, maxWidth: 480, margin: '0 auto', padding: '12px 16px calc(16px + env(safe-area-inset-bottom))', background: '#16191d', borderTop: '1px solid var(--raised)' }}>
        <button type="button" className="btn" style={{ minHeight: 52 }} onClick={() => setAdding(true)}>+ תרגיל</button>
        <button type="button" className="btn primary grow" style={{ minHeight: 52 }} onClick={() => actions.open('summary')}>סיים אימון</button>
      </div>
      {adding && <AddExercise onClose={() => setAdding(false)} />}
    </main>
  );
}
