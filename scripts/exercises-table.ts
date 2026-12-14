// Prints the exercise library as a Markdown table: npx tsx scripts/exercises-table.ts > docs/exercises.md
import { EXERCISES, GOAL_NAMES } from '../src/domain/exercises';
import { TEMPLATES } from '../src/domain/templates';

const EQ: Record<string, string> = { wall: 'קיר', moonboard: 'מונבורד', hangboard: 'האנגבורד', weights: 'משקולות', pullup_bar: 'מתח', rings: 'טבעות', dip_bars: 'מקבילים', mat: 'מזרן', kilter: 'קילטר' };
const LOAD: Record<string, string> = { none: '—', low: 'נמוך', high: 'גבוה' };
const AREA: Record<string, string> = { fingers: 'אצבעות', shoulder: 'כתף', elbow: 'מרפק', wrist: 'שורש כף היד' };
const KIND: Record<string, string> = { problems: 'בעיות', hang: 'תלייה', strength: 'סטים × חזרות', timed: 'זמן' };

const lines = [
  '# מאגר התרגילים',
  '',
  'לאישור לפני חיבור למנוע. נוצר אוטומטית מ-`src/domain/exercises.ts`.',
  '',
];
for (const goal of Object.keys(GOAL_NAMES) as (keyof typeof GOAL_NAMES)[]) {
  lines.push(`## ${GOAL_NAMES[goal]}`, '', '| תרגיל | איך מודדים | ציוד | עומס אצבעות | שלבים | מעמיס על | הסבר |', '|---|---|---|---|---|---|---|');
  for (const e of EXERCISES.filter((x) => x.goal === goal)) {
    lines.push(`| ${e.name} | ${KIND[e.kind]} | ${e.equipment.map((q) => EQ[q]).join(', ')} | ${LOAD[e.fingerLoad]} | ${e.phases.join(', ')} | ${e.stresses.map((a) => AREA[a]).join(', ') || '—'} | ${e.hint} |`);
  }
  lines.push('');
}
lines.push('## תבניות האימון', '', '| תבנית | בלוקים |', '|---|---|');
const name = (id: string) => EXERCISES.find((e) => e.id === id)!.name;
for (const t of Object.values(TEMPLATES)) {
  lines.push(`| ${t.id} ${t.name} | ${t.blocks.map((b) => `${name(b.preferred)} ${b.minutes} דק׳`).join(' · ')} |`);
}
console.log(lines.join('\n'));
