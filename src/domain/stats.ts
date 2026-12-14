import type { AssistLevel, SessionBlock, SessionLog } from './types';

const DAY = 86_400_000;
const activeMinutes = (s: SessionLog) => Math.round((s.endedAt - s.startedAt - s.pausedMs) / 60_000);
const problemBlocks = (s: SessionLog) =>
  s.blocks.filter((b): b is SessionBlock & { prescribed: { kind: 'problems' } } => !b.skipped && b.prescribed.kind === 'problems' && (b.done ?? 0) > 0);
const within = (h: SessionLog[], now: number, fromDays: number, toDays: number) =>
  h.filter((s) => now - s.endedAt < toDays * DAY && now - s.endedAt >= fromDays * DAY);

export function kpis(history: SessionLog[], now: number) {
  const recent = within(history, now, 0, 30);
  const blocks = recent.flatMap(problemBlocks);
  const top = (bs: ReturnType<typeof problemBlocks>) => (bs.length ? Math.max(...bs.map((b) => b.prescribed.gradeHigh)) : null);
  return {
    sessions30: recent.length,
    minutes30: recent.reduce((n, s) => n + activeMinutes(s), 0),
    problems30: blocks.reduce((n, b) => n + b.done!, 0),
    problemsV5plus30: blocks.filter((b) => b.prescribed.gradeHigh >= 5).reduce((n, b) => n + b.done!, 0),
    topGrade30: top(blocks),
    topGradeEver: top(history.flatMap(problemBlocks)),
  };
}

/** Problems done per grade (attributed to the block's top grade): last 30 days vs the 30 before. Hardest first. */
export function pyramid(history: SessionLog[], now: number) {
  const count = (h: SessionLog[]) => {
    const m = new Map<number, number>();
    for (const b of h.flatMap(problemBlocks)) m.set(b.prescribed.gradeHigh, (m.get(b.prescribed.gradeHigh) ?? 0) + b.done!);
    return m;
  };
  const recent = count(within(history, now, 0, 30));
  const compare = count(within(history, now, 30, 60));
  return [...new Set([...recent.keys(), ...compare.keys()])]
    .sort((a, b) => b - a)
    .map((grade) => ({ grade, recent: recent.get(grade) ?? 0, compare: compare.get(grade) ?? 0 }));
}

const weekStart = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay()); // Israeli week starts on Sunday
  return d.getTime();
};

/** Active minutes per week, oldest first. */
export function weeklyMinutes(history: SessionLog[], now: number, weeks = 14) {
  const current = weekStart(now);
  const starts = Array.from({ length: weeks }, (_, i) => {
    const d = new Date(current);
    d.setDate(d.getDate() - 7 * (weeks - 1 - i));
    return d.getTime();
  });
  return starts.map((ws) => ({
    weekStart: ws,
    minutes: history.filter((s) => weekStart(s.endedAt) === ws).reduce((n, s) => n + activeMinutes(s), 0),
  }));
}

/** One point per rated hang block: assist level (phase 1) or % of bodyweight (phase 2+). */
export function fingerSeries(history: SessionLog[], bodyWeightKg: number) {
  return history.flatMap((s) =>
    s.blocks
      .filter((b) => !b.skipped && b.rating && b.prescribed.kind === 'hang')
      .map((b) => {
        const p = b.prescribed as Extract<SessionBlock['prescribed'], { kind: 'hang' }>;
        return { t: s.endedAt, assist: p.assist as AssistLevel | null, pctBW: p.assist === null ? Math.round(((bodyWeightKg + p.addedKg) / bodyWeightKg) * 100) : null };
      }),
  );
}
