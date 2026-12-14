import type { Exercise, Goal } from './types';

const ALL = [1, 2, 3] as Exercise['phases'];

export const EXERCISES: Exercise[] = [
  // warmup
  { id: 'warmup_easy', name: 'חימום ותנועה', hint: 'מוביליטי, ואז מעבר הדרגתי לבעיות קלות', goal: 'warmup', kind: 'timed', equipment: ['wall'], fingerLoad: 'none', phases: ALL, stresses: [] },
  { id: 'warmup_traverse', name: 'טרוורס חימום', hint: 'טרוורס רציף על אחיזות גדולות, נשימה רגועה', goal: 'warmup', kind: 'timed', equipment: ['wall'], fingerLoad: 'none', phases: ALL, stresses: [] },
  { id: 'warmup_bands', name: 'חימום כתפיים וגומיות', hint: 'סיבובי כתפיים, גומיות, תלייה פסיבית קצרה', goal: 'warmup', kind: 'timed', equipment: ['mat'], fingerLoad: 'none', phases: ALL, stresses: [] },
  { id: 'warmup_ladder', name: 'סולם דרגות', hint: 'בעיה אחת בכל דרגה מ-V0 ועד שתיים מתחת לדרגה הרגילה', goal: 'warmup', kind: 'timed', equipment: ['wall'], fingerLoad: 'low', phases: ALL, stresses: [] },

  // volume_technique
  { id: 'volume_boulders', name: 'בולדרים בנפח', hint: 'בעיות שנסגרות בניסיון 1–2. רגליים שקטות, מנוחה של 2 דק׳ בין בעיות', goal: 'volume_technique', kind: 'problems', equipment: ['wall'], fingerLoad: 'low', phases: ALL, stresses: [] },
  { id: 'dyno_boulders', name: 'בולדרים דינמיים', hint: 'תנועות דינמיות ברמה נוחה: דדפוינטים, קפיצות קטנות', goal: 'volume_technique', kind: 'problems', equipment: ['wall'], fingerLoad: 'low', phases: ALL, stresses: ['shoulder'] },
  { id: 'silent_feet', name: 'רגליים שקטות', hint: 'כל דריכה בלי רעש. אם נשמעה — יורדים ומתחילים שוב', goal: 'volume_technique', kind: 'problems', equipment: ['wall'], fingerLoad: 'low', phases: ALL, stresses: [] },
  { id: 'moon_easy', name: 'בנצ׳מרקים קלים במונבורד', hint: 'בעיות בנצ׳מרק קלות, דגש על דיוק', goal: 'volume_technique', kind: 'problems', equipment: ['moonboard'], fingerLoad: 'low', phases: ALL, stresses: ['fingers'] },
  { id: 'flash_pyramid', name: 'פירמידת פלאש', hint: 'ניסיון פלאש אחד לכל בעיה, מהקל לקשה', goal: 'volume_technique', kind: 'problems', equipment: ['wall'], fingerLoad: 'low', phases: ALL, stresses: [] },

  // finger_strength
  { id: 'min_hang', name: 'תלייה מינימלית', hint: 'חצי כיווץ, הורדת עומס עם הרגליים לפי הרמה', goal: 'finger_strength', kind: 'hang', equipment: ['hangboard'], fingerLoad: 'low', phases: [1], stresses: ['fingers'] },
  { id: 'pickups', name: 'פיק-אפ', hint: 'הרמת משקולת מבלוק אחיזה, 10ש׳ החזקה', goal: 'finger_strength', kind: 'strength', equipment: ['weights'], fingerLoad: 'low', phases: ALL, stresses: ['fingers'] },
  { id: 'small_holds', name: 'בולדרים על אחיזות קטנות', hint: 'בעיות קלות שכולן על קרימפים', goal: 'finger_strength', kind: 'problems', equipment: ['wall'], fingerLoad: 'low', phases: ALL, stresses: ['fingers'] },
  { id: 'max_hang', name: 'תלייה מקסימלית', hint: '10ש׳ בחצי כיווץ, עם משקל על החגורה', goal: 'finger_strength', kind: 'hang', equipment: ['hangboard', 'weights'], fingerLoad: 'high', phases: [2, 3], stresses: ['fingers'] },

  // limit_power
  { id: 'moon_project', name: 'פרויקט במונבורד', hint: 'בעיות בדרגה המקסימלית, עד 5 ניסיונות לבעיה', goal: 'limit_power', kind: 'problems', equipment: ['moonboard'], fingerLoad: 'high', phases: [2, 3], stresses: ['fingers'] },
  { id: 'limit_boulders', name: 'לימיט בולדרים', hint: 'בעיות בדרגה המקסימלית על הקיר, מנוחה מלאה', goal: 'limit_power', kind: 'problems', equipment: ['wall'], fingerLoad: 'high', phases: [2, 3], stresses: ['fingers'] },
  { id: 'dyno_limit', name: 'פאוור דינמי', hint: 'תנועות דינמיות קשות ודאבל דיינו, מנוחה מלאה', goal: 'limit_power', kind: 'problems', equipment: ['wall'], fingerLoad: 'high', phases: [2, 3], stresses: ['shoulder'] },

  // power_endurance
  { id: 'light_circuits', name: 'מעגלים קלים', hint: '3 בעיות קלות ברצף בלי לרדת מהקיר', goal: 'power_endurance', kind: 'problems', equipment: ['wall'], fingerLoad: 'low', phases: ALL, stresses: [] },
  { id: 'linked_boulders', name: 'בולדרים מחוברים', hint: 'שתי בעיות מחוברות לבעיה אחת ארוכה', goal: 'power_endurance', kind: 'problems', equipment: ['wall'], fingerLoad: 'low', phases: ALL, stresses: [] },
  { id: 'four_by_four', name: '4x4', hint: '4 בעיות ברצף, 4 סבבים, 4 דק׳ מנוחה', goal: 'power_endurance', kind: 'problems', equipment: ['wall'], fingerLoad: 'low', phases: [2, 3], stresses: [] },
  { id: 'moon_circuits', name: 'מעגלים במונבורד', hint: 'בעיות במונבורד ברצף עם מנוחה קצרה', goal: 'power_endurance', kind: 'problems', equipment: ['moonboard'], fingerLoad: 'low', phases: [2, 3], stresses: ['fingers'] },

  // aerobic_endurance
  { id: 'arc', name: 'ARC', hint: 'טיפוס רציף קל, משאבה קלה בלבד, בלי לרדת', goal: 'aerobic_endurance', kind: 'timed', equipment: ['wall'], fingerLoad: 'low', phases: ALL, stresses: [] },
  { id: 'up_down', name: 'למעלה-למטה', hint: 'עולים ויורדים בעיה קלה שוב ושוב', goal: 'aerobic_endurance', kind: 'timed', equipment: ['wall'], fingerLoad: 'low', phases: ALL, stresses: [] },

  // pull_strength
  { id: 'pullups', name: 'מתח', hint: 'תנועה מלאה ומבוקרת', goal: 'pull_strength', kind: 'strength', equipment: ['pullup_bar'], fingerLoad: 'none', phases: ALL, stresses: ['shoulder', 'elbow'] },
  { id: 'weighted_pullups', name: 'מתח עם משקל', hint: 'משקל על החגורה, תנועה מלאה', goal: 'pull_strength', kind: 'strength', equipment: ['pullup_bar', 'weights'], fingerLoad: 'none', phases: [2, 3], stresses: ['shoulder', 'elbow'] },
  { id: 'lockoffs', name: 'נעילות (Lock-off)', hint: 'החזקה של 5ש׳ ב-90° וב-120°', goal: 'pull_strength', kind: 'strength', equipment: ['pullup_bar'], fingerLoad: 'none', phases: ALL, stresses: ['elbow'] },
  { id: 'ring_rows', name: 'חתירה בטבעות', hint: 'גוף ישר, משיכה לחזה', goal: 'pull_strength', kind: 'strength', equipment: ['rings'], fingerLoad: 'none', phases: ALL, stresses: [] },

  // antagonist
  { id: 'pushups', name: 'שכיבות סמיכה', hint: 'גוף ישר, ירידה מלאה', goal: 'antagonist', kind: 'strength', equipment: ['mat'], fingerLoad: 'none', phases: ALL, stresses: ['wrist'] },
  { id: 'dips', name: 'מקבילים', hint: 'ירידה עד 90° במרפק', goal: 'antagonist', kind: 'strength', equipment: ['dip_bars'], fingerLoad: 'none', phases: ALL, stresses: ['shoulder'] },
  { id: 'ring_pushups', name: 'שכיבות סמיכה בטבעות', hint: 'טבעות נמוכות, ייצוב כתפיים', goal: 'antagonist', kind: 'strength', equipment: ['rings'], fingerLoad: 'none', phases: ALL, stresses: ['shoulder'] },
  { id: 'reverse_wrist_curls', name: 'כפיפות שורש הפוכות', hint: 'משקולת קלה, תנועה איטית', goal: 'antagonist', kind: 'strength', equipment: ['weights'], fingerLoad: 'none', phases: ALL, stresses: ['wrist'] },
  { id: 'shoulder_press', name: 'לחיצת כתפיים', hint: 'משקולות יד, עמידה יציבה', goal: 'antagonist', kind: 'strength', equipment: ['weights'], fingerLoad: 'none', phases: ALL, stresses: ['shoulder'] },

  // core
  { id: 'core_antagonist_circuit', name: 'ליבה ושרירים נגדיים', hint: 'שכיבות סמיכה · הרמות רגליים, ברצף', goal: 'core', kind: 'strength', equipment: ['mat', 'pullup_bar'], fingerLoad: 'none', phases: ALL, stresses: [] },
  { id: 'hanging_leg_raises', name: 'הרמות רגליים בתלייה', hint: 'בלי תנופה, רגליים עד המוט אם אפשר', goal: 'core', kind: 'strength', equipment: ['pullup_bar'], fingerLoad: 'none', phases: ALL, stresses: [] },
  { id: 'front_lever_prog', name: 'התקדמות לפרונט לבר', hint: 'טאק או חצי טאק, 5–10ש׳ החזקה', goal: 'core', kind: 'strength', equipment: ['pullup_bar'], fingerLoad: 'none', phases: ALL, stresses: ['shoulder'] },
  { id: 'hollow_body', name: 'החזקת הולו', hint: 'גב תחתון צמוד לרצפה', goal: 'core', kind: 'timed', equipment: ['mat'], fingerLoad: 'none', phases: ALL, stresses: [] },

  // mobility
  { id: 'mobility_flow', name: 'מוביליטי ירכיים וכתפיים', hint: 'פתיחת ירכיים, הרמות רגל גבוהות, כתפיים', goal: 'mobility', kind: 'timed', equipment: ['mat'], fingerLoad: 'none', phases: ALL, stresses: [] },
  { id: 'stretching', name: 'מתיחות', hint: 'אמות, כתפיים, גב תחתון', goal: 'mobility', kind: 'timed', equipment: ['mat'], fingerLoad: 'none', phases: ALL, stresses: [] },
];

const byId = new Map(EXERCISES.map((e) => [e.id, e]));
export const exerciseById = (id: string): Exercise => byId.get(id)!;

export const GOAL_NAMES: Record<Goal, string> = {
  warmup: 'חימום',
  volume_technique: 'נפח וטכניקה',
  finger_strength: 'כוח אצבעות',
  limit_power: 'לימיט ופאוור',
  power_endurance: 'סיבולת כוח',
  aerobic_endurance: 'סיבולת אירובית',
  pull_strength: 'כוח משיכה',
  antagonist: 'שרירים נגדיים',
  core: 'ליבה',
  mobility: 'מוביליטי',
};
