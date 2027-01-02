import { useApp } from '../../app/store';
import { nextTimePreview } from '../../domain/apply';
import { RATING_LABELS } from '../../domain/format';
import type { Rating, SessionBlock } from '../../domain/types';
import { NumText } from '../Num';

export const RATING_COLORS: Record<Rating, string> = { easy: 'var(--teal)', right: 'var(--yellow)', hard: 'var(--accent)', fail: 'var(--red)' };
const ORDER: Rating[] = ['easy', 'right', 'hard', 'fail'];

export function RatingPicker({ value, onPick }: { value?: Rating; onPick: (r: Rating) => void }) {
  return (
    <div className="grid4">
      {ORDER.map((r) => {
        const on = value === r;
        return (
          <button key={r} type="button" aria-pressed={on} onClick={() => onPick(r)}
            style={{ minHeight: 44, borderRadius: 12, fontSize: 13, fontWeight: 700, border: `1px solid ${on ? RATING_COLORS[r] : 'var(--border)'}`, background: on ? RATING_COLORS[r] : 'var(--raised)', color: on ? '#121417' : 'var(--text)' }}>
            {RATING_LABELS[r]}
          </button>
        );
      })}
    </div>
  );
}

export function RatingRow({ block }: { block: SessionBlock }) {
  const { data, actions } = useApp();
  return (
    <div className="col">
      <span className="label">איך היה?</span>
      <RatingPicker value={block.rating} onPick={(r) => actions.updateBlock(block.slot, (b) => ({ ...b, rating: r, skipped: false }))} />
      {block.rating && !block.bonus && <span className="small muted"><NumText text={nextTimePreview(data.plan!, data.profile!, block, block.rating)} /></span>}
    </div>
  );
}
