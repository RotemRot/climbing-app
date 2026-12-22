import type { Exercise, Goal } from './types';

const ALL = [1, 2, 3] as Exercise['phases'];

export const EXERCISES: Exercise[] = [
  // warmup
  { id: 'warmup_easy', name: 'חימום ותנועה', hint: 'מוביליטי, ואז מעבר הדרגתי לבעיות קלות', howTo: ['5 דק׳ מוביליטי: סיבובי כתפיים, ירכיים ושורשי כף יד', '5 בעיות קלות מאוד (V0–1), תנועה רגועה ונשימה', 'עולים בהדרגה עד שתי דרגות מתחת לדרגה הרגילה'], goal: 'warmup', kind: 'timed', equipment: ['wall'], fingerLoad: 'none', phases: ALL, stresses: [] },
  { id: 'warmup_traverse', name: 'טרוורס חימום', hint: 'טרוורס רציף על אחיזות גדולות, נשימה רגועה', howTo: ['בוחרים קטע קיר עם אחיזות גדולות', 'טרוורס רציף 3–4 דק׳, ידיים ישרות ככל האפשר', 'מנוחה של דקה, וחוזרים 2–3 פעמים'], goal: 'warmup', kind: 'timed', equipment: ['wall'], fingerLoad: 'none', phases: ALL, stresses: [] },
  { id: 'warmup_bands', name: 'חימום כתפיים וגומיות', hint: 'סיבובי כתפיים, גומיות, תלייה פסיבית קצרה', howTo: ['סיבובי כתפיים ומשיכות גומייה, 15 חזרות לכל תרגיל', 'פתיחה וסגירה של אצבעות ושורשי כף יד', '2–3 תליות פסיביות של 10ש׳ על אחיזה גדולה, עם רגליים על הקרקע'], goal: 'warmup', kind: 'timed', equipment: ['mat'], fingerLoad: 'none', phases: ALL, stresses: [] },
  { id: 'warmup_ladder', name: 'סולם דרגות', hint: 'בעיה אחת בכל דרגה מ-V0 ועד שתיים מתחת לדרגה הרגילה', howTo: ['בעיה אחת בכל דרגה, מ-V0 ועד שתי דרגות מתחת לדרגה הרגילה', 'מנוחה של דקה בין בעיות', 'אם בעיה מרגישה קשה — עוצרים בדרגה הזו'], goal: 'warmup', kind: 'timed', equipment: ['wall'], fingerLoad: 'low', phases: ALL, stresses: [] },

  // volume_technique
  { id: 'volume_boulders', name: 'בולדרים בנפח', hint: 'בעיות שנסגרות בניסיון 1–2. רגליים שקטות, מנוחה של 2 דק׳ בין בעיות', howTo: ['בוחרים בעיות בטווח הדרגות שביעד', 'כל בעיה צריכה להיסגר בניסיון 1–2', 'דגש על רגליים שקטות ומדויקות וידיים רפויות', 'מנוחה של 2 דק׳ בין בעיות. מסמנים כל בעיה שנסגרה'], goal: 'volume_technique', kind: 'problems', equipment: ['wall'], fingerLoad: 'low', phases: ALL, stresses: [] },
  { id: 'dyno_boulders', name: 'בולדרים דינמיים', hint: 'תנועות דינמיות ברמה נוחה: דדפוינטים, קפיצות קטנות', howTo: ['בוחרים בעיות קלות עם תנועה דינמית אחת לפחות', 'יוצאים מהרגליים, לא מהידיים, ותופסים עם הבטן קרובה לקיר', 'עדיף נחיתה מבוקרת על המזרן מאשר לשרוף ניסיונות'], goal: 'volume_technique', kind: 'problems', equipment: ['wall'], fingerLoad: 'low', phases: ALL, stresses: ['shoulder'] },
  { id: 'silent_feet', name: 'רגליים שקטות', hint: 'כל דריכה בלי רעש. אם נשמעה — יורדים ומתחילים שוב', howTo: ['בעיות קלות בטווח היעד', 'מסתכלים על האחיזה עד שהרגל נוחתת עליה', 'כל דריכה בלי רעש. אם נשמעה — יורדים ומתחילים את הבעיה שוב'], goal: 'volume_technique', kind: 'problems', equipment: ['wall'], fingerLoad: 'low', phases: ALL, stresses: [] },
  { id: 'moon_easy', name: 'בנצ׳מרקים קלים במונבורד', hint: 'בעיות בנצ׳מרק קלות, דגש על דיוק', howTo: ['בוחרים בנצ׳מרקים בטווח הדרגות שביעד', 'מתכננים את הבעיה מהקרקע לפני שעולים', 'מנוחה של 2–3 דק׳ בין בעיות'], goal: 'volume_technique', kind: 'problems', equipment: ['moonboard'], fingerLoad: 'low', phases: ALL, stresses: ['fingers'] },
  { id: 'flash_pyramid', name: 'פירמידת פלאש', hint: 'ניסיון פלאש אחד לכל בעיה, מהקל לקשה', howTo: ['בוחרים בעיות שלא טיפסת, מהקלה לקשה', 'ניסיון פלאש אחד לכל בעיה — קוראים אותה היטב מהקרקע', 'נכשלת? ממשיכים לבעיה הבאה בלי ניסיון נוסף'], goal: 'volume_technique', kind: 'problems', equipment: ['wall'], fingerLoad: 'low', phases: ALL, stresses: [] },

  // finger_strength
  { id: 'min_hang', name: 'תלייה מינימלית', hint: 'חצי כיווץ, הורדת עומס עם הרגליים לפי הרמה', howTo: ['אחיזת 20 מ״מ, חצי כיווץ: אצבעות ב-90°, אגודל לא עוטף', 'מורידים עומס עם הרגליים לפי הרמה: שתי רגליים / רגל אחת / קצות אצבעות / בלי רגליים', '10ש׳ תלייה ו-50ש׳ מנוחה, 5 חזרות. הטיימר סופר בשבילך', 'כתפיים פעילות ולא תלויות. כאב חד באצבעות — עוצרים'], goal: 'finger_strength', kind: 'hang', equipment: ['hangboard'], fingerLoad: 'low', phases: [1], stresses: ['fingers'] },
  { id: 'pickups', name: 'פיק-אפ', hint: 'מרימים משקולת מהרצפה עם קצות האצבעות, 10ש׳ לכל יד', howTo: ['ציוד: בלוק אחיזה נייד (מדף עץ קטן, בערך 20 מ״מ) שמחובר ברצועה או בקרבינר למשקולת על הרצפה', 'עומדים מעל המשקולת ומניחים 4 אצבעות על המדף בחצי כיווץ: אצבעות ב-90°, אגודל לא עוטף', 'הזרוע והגב ישרים. קמים עם הרגליים, כמו כשמרימים מזוודה, עד שהמשקולת באוויר', 'מחזיקים 10ש׳ בלי שהאצבעות נפתחות, מניחים בשליטה ומחליפים יד. מתחילים בימין', 'חזרה אחת = שתי הידיים. הטיימר סופר בשבילך', 'האצבעות נפתחות? מורידים משקל. כאב חד — עוצרים. אין בלוק אחיזה? מחליפים תרגיל'], goal: 'finger_strength', kind: 'strength', equipment: ['weights'], fingerLoad: 'low', phases: ALL, stresses: ['fingers'], hold: { hangS: 10, restS: 5, setRestS: 60 } },
  { id: 'small_holds', name: 'בולדרים על אחיזות קטנות', hint: 'בעיות קלות שכולן על קרימפים', howTo: ['בעיות קלות (2–3 דרגות מתחת לרגיל) שכולן על קרימפים', 'מתמקדים במיקום מדויק של האצבעות על האחיזה', 'מנוחה של 2 דק׳ בין בעיות'], goal: 'finger_strength', kind: 'problems', equipment: ['wall'], fingerLoad: 'low', phases: ALL, stresses: ['fingers'] },
  { id: 'max_hang', name: 'תלייה מקסימלית', hint: '10ש׳ בחצי כיווץ, עם משקל על החגורה', howTo: ['חימום אצבעות מלא לפני: לפחות 3 תליות הדרגתיות', 'אחיזה לפי היעד, חצי כיווץ, משקל על החגורה לפי היעד', '10ש׳ תלייה ו-3 דק׳ מנוחה, 5 חזרות', 'אם לא מחזיקים 10ש׳ — מסמנים "לא סיימתי" ולא מוסיפים משקל'], goal: 'finger_strength', kind: 'hang', equipment: ['hangboard', 'weights'], fingerLoad: 'high', phases: [2, 3], stresses: ['fingers'] },

  // limit_power
  { id: 'moon_project', name: 'פרויקט במונבורד', hint: 'בעיות בדרגה המקסימלית, עד 5 ניסיונות לבעיה', howTo: ['בוחרים 2–4 בעיות בדרגה המקסימלית', 'עד 5 ניסיונות לבעיה, מנוחה של 3–4 דק׳ בין ניסיונות', 'עובדים על תנועות בודדות ואז מחברים'], goal: 'limit_power', kind: 'problems', equipment: ['moonboard'], fingerLoad: 'high', phases: [2, 3], stresses: ['fingers'] },
  { id: 'limit_boulders', name: 'לימיט בולדרים', hint: 'בעיות בדרגה המקסימלית על הקיר, מנוחה מלאה', howTo: ['בוחרים בעיות בדרגה המקסימלית על הקיר', 'ניסיונות איכותיים בלבד, מנוחה מלאה של 3–4 דק׳', 'מסיימים כשהאיכות יורדת, גם אם נשארו ניסיונות'], goal: 'limit_power', kind: 'problems', equipment: ['wall'], fingerLoad: 'high', phases: [2, 3], stresses: ['fingers'] },
  { id: 'dyno_limit', name: 'פאוור דינמי', hint: 'תנועות דינמיות קשות ודאבל דיינו, מנוחה מלאה', howTo: ['בעיות עם תנועות דינמיות קשות או דאבל דיינו', 'ניסיון מלא בכל פעם — יוצאים מהרגליים', 'מנוחה של 3 דק׳. נחיתה מבוקרת, ברכיים רכות'], goal: 'limit_power', kind: 'problems', equipment: ['wall'], fingerLoad: 'high', phases: [2, 3], stresses: ['shoulder'] },

  // power_endurance
  { id: 'light_circuits', name: 'מעגלים קלים', hint: '3 בעיות קלות ברצף בלי לרדת מהקיר', howTo: ['בוחרים 3 בעיות קלות קרובות זו לזו', 'מטפסים אותן ברצף בלי לרדת מהמזרן לנוח', 'מנוחה של 3 דק׳ בין סבבים. משאבה בינונית בלבד'], goal: 'power_endurance', kind: 'problems', equipment: ['wall'], fingerLoad: 'low', phases: ALL, stresses: [] },
  { id: 'linked_boulders', name: 'בולדרים מחוברים', hint: 'שתי בעיות מחוברות לבעיה אחת ארוכה', howTo: ['מחברים שתי בעיות קלות לבעיה אחת ארוכה (סוף הראשונה לתחילת השנייה)', 'מטפסים את כל הרצף בלי לרדת', 'מנוחה של 3 דק׳ בין ניסיונות'], goal: 'power_endurance', kind: 'problems', equipment: ['wall'], fingerLoad: 'low', phases: ALL, stresses: [] },
  { id: 'four_by_four', name: '4x4', hint: '4 בעיות ברצף, 4 סבבים, 4 דק׳ מנוחה', howTo: ['בוחרים 4 בעיות בדרגת היעד', 'מטפסים את 4 הבעיות ברצף, יורדים בין בעיות בלי לנוח', 'זה סבב אחד. 4 דק׳ מנוחה, ו-4 סבבים בסך הכול', 'אם נופלים — עוברים לבעיה הבאה ולא מנסים שוב'], goal: 'power_endurance', kind: 'problems', equipment: ['wall'], fingerLoad: 'low', phases: [2, 3], stresses: [] },
  { id: 'moon_circuits', name: 'מעגלים במונבורד', hint: 'בעיות במונבורד ברצף עם מנוחה קצרה', howTo: ['בוחרים 4–5 בנצ׳מרקים קלים במונבורד', 'מטפסים ברצף עם 30ש׳ מנוחה בין בעיות', 'מנוחה של 4 דק׳ בין סבבים'], goal: 'power_endurance', kind: 'problems', equipment: ['moonboard'], fingerLoad: 'low', phases: [2, 3], stresses: ['fingers'] },

  // aerobic_endurance
  { id: 'arc', name: 'ARC', hint: 'טיפוס רציף קל, משאבה קלה בלבד, בלי לרדת', howTo: ['טיפוס רציף על אחיזות גדולות לאורך הזמן שביעד, בלי לרדת', 'עוצמה נמוכה: משאבה קלה בלבד, אפשר לדבר', 'אם המשאבה עולה — עוברים לאחיזות גדולות יותר ומנערים ידיים'], goal: 'aerobic_endurance', kind: 'timed', equipment: ['wall'], fingerLoad: 'low', phases: ALL, stresses: [] },
  { id: 'up_down', name: 'למעלה-למטה', hint: 'עולים ויורדים בעיה קלה שוב ושוב', howTo: ['בוחרים בעיה קלה מאוד', 'עולים ויורדים בה ברצף, בלי לרדת לקרקע', 'ממשיכים לאורך הזמן שביעד בקצב רגוע'], goal: 'aerobic_endurance', kind: 'timed', equipment: ['wall'], fingerLoad: 'low', phases: ALL, stresses: [] },

  // pull_strength
  { id: 'pullups', name: 'מתח', hint: 'תנועה מלאה ומבוקרת', howTo: ['אחיזה ברוחב כתפיים, מתחילים מידיים ישרות', 'מושכים עד שהסנטר מעל המוט, בלי תנופה', 'ירידה איטית ומבוקרת. מנוחה של 2–3 דק׳ בין סטים'], goal: 'pull_strength', kind: 'strength', equipment: ['pullup_bar'], fingerLoad: 'none', phases: ALL, stresses: ['shoulder', 'elbow'] },
  { id: 'weighted_pullups', name: 'מתח עם משקל', hint: 'משקל על החגורה, תנועה מלאה', howTo: ['משקל על חגורה לפי היעד', 'תנועה מלאה: מידיים ישרות עד סנטר מעל המוט', 'מנוחה של 3 דק׳ בין סטים'], goal: 'pull_strength', kind: 'strength', equipment: ['pullup_bar', 'weights'], fingerLoad: 'none', phases: [2, 3], stresses: ['shoulder', 'elbow'] },
  { id: 'lockoffs', name: 'נעילות (Lock-off)', hint: 'החזקה של 5ש׳ ב-90° וב-120°', howTo: ['עולים במתח ועוצרים עם המרפק ב-90°', 'מחזיקים 5ש׳, ואז עוד עצירה ב-120°', 'חזרה אחת = עצירה בשתי הזוויות. יורדים לאט'], goal: 'pull_strength', kind: 'strength', equipment: ['pullup_bar'], fingerLoad: 'none', phases: ALL, stresses: ['elbow'] },
  { id: 'ring_rows', name: 'חתירה בטבעות', hint: 'גוף ישר, משיכה לחזה', howTo: ['טבעות בגובה המותן, גוף ישר בזווית לרצפה', 'מושכים את החזה לטבעות, שכמות נסגרות', 'ירידה איטית. מקשים ע״י הזזת הרגליים קדימה'], goal: 'pull_strength', kind: 'strength', equipment: ['rings'], fingerLoad: 'none', phases: ALL, stresses: [] },

  // antagonist
  { id: 'pushups', name: 'שכיבות סמיכה', hint: 'גוף ישר, ירידה מלאה', howTo: ['ידיים ברוחב כתפיים, גוף ישר מהראש לעקבים', 'יורדים עד שהחזה כמעט נוגע ברצפה', 'מרפקים בזווית של 45° מהגוף, לא לצדדים'], goal: 'antagonist', kind: 'strength', equipment: ['mat'], fingerLoad: 'none', phases: ALL, stresses: ['wrist'] },
  { id: 'dips', name: 'מקבילים', hint: 'ירידה עד 90° במרפק', howTo: ['תמיכה על המקבילים, ידיים ישרות', 'יורדים עד מרפק ב-90°, כתפיים לא קורסות קדימה', 'עולים בשליטה. כאב בכתף — מחליפים לשכיבות סמיכה'], goal: 'antagonist', kind: 'strength', equipment: ['dip_bars'], fingerLoad: 'none', phases: ALL, stresses: ['shoulder'] },
  { id: 'ring_pushups', name: 'שכיבות סמיכה בטבעות', hint: 'טבעות נמוכות, ייצוב כתפיים', howTo: ['טבעות נמוכות, ליד הרצפה', 'שכיבת סמיכה רגילה תוך ייצוב הטבעות שלא יזוזו לצדדים', 'בסוף כל חזרה מסובבים את הידיים החוצה'], goal: 'antagonist', kind: 'strength', equipment: ['rings'], fingerLoad: 'none', phases: ALL, stresses: ['shoulder'] },
  { id: 'reverse_wrist_curls', name: 'כפיפות שורש הפוכות', hint: 'משקולת קלה, תנועה איטית', howTo: ['יושבים, אמה על הירך, כף היד כלפי מטה', 'מרימים משקולת קלה עם שורש כף היד בלבד', 'הורדה איטית של 3ש׳'], goal: 'antagonist', kind: 'strength', equipment: ['weights'], fingerLoad: 'none', phases: ALL, stresses: ['wrist'] },
  { id: 'shoulder_press', name: 'לחיצת כתפיים', hint: 'משקולות יד, עמידה יציבה', howTo: ['עמידה יציבה, משקולות בגובה הכתפיים', 'לוחצים מעלה עד ידיים ישרות בלי לקמר את הגב', 'הורדה איטית'], goal: 'antagonist', kind: 'strength', equipment: ['weights'], fingerLoad: 'none', phases: ALL, stresses: ['shoulder'] },

  // general_strength
  { id: 'goblet_squat', name: 'סקוואט גביע', hint: 'משקולת צמודה לחזה, ירידה עמוקה וגב זקוף', howTo: ['מחזיקים משקולת או קטלבל צמודה לחזה, רגליים ברוחב כתפיים', 'יורדים עמוק ככל שהגב נשאר זקוף והעקבים על הרצפה', 'עולים בכוח דרך כל כף הרגל. מנוחה של 90ש׳ בין סטים'], goal: 'general_strength', kind: 'strength', equipment: ['weights'], fingerLoad: 'none', phases: ALL, stresses: [] },
  { id: 'bulgarian_split_squat', name: 'סקוואט בולגרי', hint: 'רגל אחורית על ספסל, החזרות לכל רגל', howTo: ['רגל אחורית מונחת על ספסל או קופסה, הקדמית כצעד גדול קדימה', 'יורדים עד שהברך האחורית כמעט נוגעת ברצפה, ברך קדמית מעל כף הרגל', 'מספר החזרות שביעד לכל רגל. אפשר להחזיק משקולות כשזה נהיה קל'], goal: 'general_strength', kind: 'strength', equipment: [], fingerLoad: 'none', phases: ALL, stresses: [] },
  { id: 'romanian_deadlift', name: 'דדליפט רומני', hint: 'ציר מהירכיים, גב ישר, מתיחה בירך האחורית', howTo: ['משקולות ביד, ברכיים כפופות מעט', 'דוחפים את הירכיים אחורה ומורידים את המשקולות לאורך הרגליים, גב ישר', 'עוצרים כשמרגישים מתיחה בירך האחורית, ועולים בכיווץ הישבן'], goal: 'general_strength', kind: 'strength', equipment: ['weights'], fingerLoad: 'none', phases: ALL, stresses: [] },
  { id: 'hip_thrust', name: 'גשר ירכיים', hint: 'כיווץ ישבן בחלק העליון, שנייה החזקה', howTo: ['גב עליון על ספסל או שוכבים על המזרן, כפות רגליים על הרצפה', 'מרימים את הירכיים עד קו ישר מהכתפיים לברכיים, שנייה של כיווץ למעלה', 'ירידה מבוקרת. אפשר להוסיף משקולת על הירכיים או לעבוד על רגל אחת'], goal: 'general_strength', kind: 'strength', equipment: ['mat'], fingerLoad: 'none', phases: ALL, stresses: [] },
  { id: 'pistol_progression', name: 'התקדמות לפיסטול', hint: 'סקוואט על רגל אחת לקופסה, החזרות לכל רגל', howTo: ['עומדים על רגל אחת מול ספסל או קופסה, הרגל השנייה קדימה', 'יורדים לאט עד שהישבן נוגע בקופסה, ועולים בלי תנופה', 'כשזה קל, מנמיכים את הקופסה. מספר החזרות שביעד לכל רגל'], goal: 'general_strength', kind: 'strength', equipment: [], fingerLoad: 'none', phases: ALL, stresses: [] },
  { id: 'kb_swing', name: 'סווינג', hint: 'הכוח מגיע מהירכיים, לא מהידיים', howTo: ['קטלבל בשתי ידיים, רגליים מעט רחבות מהכתפיים', 'ציר מהירכיים: הקטלבל עובר בין הרגליים, ואז דחיפה חדה של הירכיים קדימה', 'הקטלבל עולה עד גובה החזה. גב ישר לאורך כל התנועה'], goal: 'general_strength', kind: 'strength', equipment: ['weights'], fingerLoad: 'none', phases: ALL, stresses: [] },

  // core
  { id: 'core_free', name: 'ליבה', hint: 'תרגילי בטן וליבה לבחירתך, לפי הזמן שביעד', howTo: ['תרגילי בטן וליבה לבחירתך', 'עובדים לאורך הזמן שביעד, עם הפסקות קצרות כשצריך'], goal: 'core', kind: 'timed', equipment: [], fingerLoad: 'none', phases: ALL, stresses: [] },
  { id: 'core_antagonist_circuit', name: 'ליבה ושרירים נגדיים', hint: 'שכיבות סמיכה · הרמות רגליים, ברצף', howTo: ['סבב: שכיבות סמיכה ואז הרמות רגליים בתלייה, ברצף', 'מספר החזרות לכל תרגיל בסבב לפי היעד', 'מנוחה של 90ש׳ בין סבבים'], goal: 'core', kind: 'strength', equipment: ['mat', 'pullup_bar'], fingerLoad: 'none', phases: ALL, stresses: [] },
  { id: 'hanging_leg_raises', name: 'הרמות רגליים בתלייה', hint: 'בלי תנופה, רגליים עד המוט אם אפשר', howTo: ['תלייה על מוט המתח, כתפיים פעילות', 'מרימים רגליים ישרות (או ברכיים כפופות) עד 90° ומעלה', 'בלי תנופה. הורדה איטית'], goal: 'core', kind: 'strength', equipment: ['pullup_bar'], fingerLoad: 'none', phases: ALL, stresses: [] },
  { id: 'front_lever_prog', name: 'התקדמות לפרונט לבר', hint: 'טאק או חצי טאק, 5–10ש׳ החזקה', howTo: ['תלייה על המוט, ידיים ישרות', 'מרימים את הגוף לאופקי בגרסת טאק (ברכיים לחזה) או חצי טאק', 'מחזיקים 5–10ש׳ לכל חזרה'], goal: 'core', kind: 'strength', equipment: ['pullup_bar'], fingerLoad: 'none', phases: ALL, stresses: ['shoulder'] },
  { id: 'hollow_body', name: 'החזקת הולו', hint: 'גב תחתון צמוד לרצפה', howTo: ['שוכבים על הגב, גב תחתון צמוד לרצפה', 'מרימים כתפיים ורגליים מעט מהרצפה, ידיים מעל הראש', 'מחזיקים לאורך הזמן שביעד, עם הפסקות קצרות כשצריך'], goal: 'core', kind: 'timed', equipment: ['mat'], fingerLoad: 'none', phases: ALL, stresses: [] },

  // mobility
  { id: 'mobility_flow', name: 'מוביליטי ירכיים וכתפיים', hint: 'פתיחת ירכיים, הרמות רגל גבוהות, כתפיים', howTo: ['פתיחת ירכיים: צפרדע ולאנג׳ עמוק, דקה לכל תרגיל', 'הרמות רגל גבוהות לצד ולפנים', 'כתפיים: מתיחה על הקיר וסיבובים עם גומייה'], goal: 'mobility', kind: 'timed', equipment: ['mat'], fingerLoad: 'none', phases: ALL, stresses: [] },
  { id: 'stretching', name: 'מתיחות', hint: 'אמות, כתפיים, גב תחתון', howTo: ['מתיחות אמה: כף יד כלפי מעלה ומטה, 30ש׳ לכל צד', 'כתפיים וגב עליון', 'גב תחתון וירך אחורית'], goal: 'mobility', kind: 'timed', equipment: ['mat'], fingerLoad: 'none', phases: ALL, stresses: [] },
];

const byId = new Map(EXERCISES.map((e) => [e.id, e]));
/** undefined when a saved id is no longer in the library (the library may change after beta). */
export const exerciseById = (id: string): Exercise | undefined => byId.get(id);

export const GOAL_NAMES: Record<Goal, string> = {
  warmup: 'חימום',
  volume_technique: 'נפח וטכניקה',
  finger_strength: 'כוח אצבעות',
  limit_power: 'לימיט ופאוור',
  power_endurance: 'סיבולת כוח',
  aerobic_endurance: 'סיבולת אירובית',
  pull_strength: 'כוח משיכה',
  antagonist: 'שרירים נגדיים',
  general_strength: 'כוח כללי',
  core: 'ליבה',
  mobility: 'מוביליטי',
};
