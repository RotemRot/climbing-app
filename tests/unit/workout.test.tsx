import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { buildNextSession, prescribedToday } from '../../src/domain/session';
import type { ActiveSession, AppData, SessionLog } from '../../src/domain/types';
import { loadAll } from '../../src/storage/db';
import { DATA, PLAN, PROFILE } from '../fixtures/data';
import { findFullText, renderApp } from './helpers';

const active = (over: Partial<ActiveSession> = {}): ActiveSession => ({
  plan: buildNextSession(PLAN, PROFILE, [], 'ok', Date.now()), startedAt: Date.now() - 60_000, pauses: [], openSlot: 'main', hang: null, ...over,
});
const seed = (over: Partial<ActiveSession> = {}, data: Partial<AppData> = {}): AppData => ({ ...DATA, active: active(over), ...data });
const block = async (slot: string) => (await loadAll()).active!.plan.blocks.find((b) => b.slot === slot)!;

test('problem counter taps and untaps the last hold', async () => {
  await renderApp(seed());
  await userEvent.click(await screen.findByRole('button', { name: 'בעיה 3' }));
  expect((await block('main')).done).toBe(3);
  await userEvent.click(screen.getByRole('button', { name: 'בעיה 3' }));
  expect((await block('main')).done).toBe(2);
});

test('problem grid is LTR', async () => {
  await renderApp(seed());
  expect(await screen.findByRole('group', { name: 'בעיות שסגרת' })).toHaveAttribute('dir', 'ltr');
});

test('rating easy shows the next-time preview and is saved', async () => {
  await renderApp(seed());
  await userEvent.click(within(await screen.findByRole('region', { name: 'בולדרים בנפח' })).getByRole('button', { name: 'קל' }));
  expect(await findFullText('בפעם הבאה: 12 בעיות')).not.toHaveLength(0);
  expect((await block('main')).rating).toBe('easy');
});

test('hang card shows calibrated chips and starts the timer', async () => {
  await renderApp(seed({ openSlot: 'fingers' }));
  const hang = await screen.findByRole('region', { name: 'תלייה מינימלית' });
  expect(hang.textContent).toContain('20 מ״מ');
  expect(hang.textContent).toContain('שתי רגליים');
  await userEvent.click(within(hang).getByRole('button', { name: 'התחל' }));
  expect((await loadAll()).active!.hang).toMatchObject({ slot: 'fingers', pauses: [] });
  expect(within(hang).getByRole('timer').textContent).toContain('היכון');
});

test('hang timer is computed from the saved start, so it survives reload', async () => {
  await renderApp(seed({ openSlot: 'fingers', hang: { slot: 'fingers', startedAt: Date.now() - 6500, pauses: [] } }));
  const timer = within(await screen.findByRole('region', { name: 'תלייה מינימלית' })).getByRole('timer');
  expect(timer.textContent).toContain('תלייה!');
  expect(timer.textContent).toContain('חזרה 1 מתוך 5');
});

describe('pickups', () => {
  const pickups = (hang: number | null = null) => {
    const plan = buildNextSession({ ...PLAN, queue: ['P1C'] }, PROFILE, [], 'ok', Date.now());
    return seed({ plan, openSlot: 'fingers', hang: hang === null ? null : { slot: 'fingers', startedAt: Date.now() - hang * 1000, pauses: [] } });
  };
  const card = () => screen.findByRole('region', { name: 'פיק-אפ' });

  test('the weight can be set on the card', async () => {
    await renderApp(pickups());
    await userEvent.click(within(await card()).getByRole('button', { name: 'הוסף משקל' }));
    await userEvent.click(within(await card()).getByRole('button', { name: 'הוסף משקל' }));
    expect(await block('fingers')).toMatchObject({ edited: true, planned: { addedKg: 10 }, prescribed: { sets: 3, reps: 5, addedKg: 12 } });
  });

  // 5s prep, then 10s right, 5s switch, 10s left, 5s switch; a set is 145s, then 60s rest
  test.each([
    [6, 'יד ימין', 'חזרה 1 מתוך 5', 'סט 1 מתוך 3'],
    [16, 'החלף יד', 'חזרה 1 מתוך 5', 'סט 1 מתוך 3'],
    [21, 'יד שמאל', 'חזרה 1 מתוך 5', 'סט 1 מתוך 3'],
    [36, 'יד ימין', 'חזרה 2 מתוך 5', 'סט 1 מתוך 3'],
    [152, 'מנוחה בין סטים', 'חזרה 5 מתוך 5', 'סט 1 מתוך 3'],
    [212, 'יד ימין', 'חזרה 1 מתוך 5', 'סט 2 מתוך 3'],
  ])('timer at %ss: %s', async (at, ...texts) => {
    await renderApp(pickups(at));
    const timer = within(await card()).getByRole('timer');
    for (const t of texts) expect(timer.textContent).toContain(t);
  });
});

test('the global clock pauses and resumes', async () => {
  await renderApp(seed());
  await userEvent.click(await screen.findByRole('button', { name: /השהה אימון/ }));
  expect((await loadAll()).active!.pauses[0].to).toBeUndefined();
  await userEvent.click(screen.getByRole('button', { name: /המשך אימון/ }));
  expect((await loadAll()).active!.pauses[0].to).toBeTypeOf('number');
});

test('collapsed blocks open on tap', async () => {
  await renderApp(seed());
  await userEvent.click(await screen.findByRole('button', { name: /^תלייה מינימלית/ }));
  expect(await screen.findByRole('region', { name: 'תלייה מינימלית' })).toBeInTheDocument();
  expect((await loadAll()).active!.openSlot).toBe('fingers');
});

test('edit target marks the block as edited', async () => {
  await renderApp(seed());
  await userEvent.click(within(await screen.findByRole('region', { name: 'בולדרים בנפח' })).getByRole('button', { name: 'ערוך יעד' }));
  await userEvent.click(screen.getByRole('button', { name: 'הוסף בעיות' }));
  expect(await block('main')).toMatchObject({ edited: true, prescribed: { count: 11 } });
});

test('each block has an info button', async () => {
  await renderApp(seed());
  expect(await screen.findByRole('button', { name: 'איך מבצעים: בולדרים בנפח' })).toBeInTheDocument();
});

test('an exercise can be marked as not done, and back', async () => {
  await renderApp(seed());
  const card = within(await screen.findByRole('region', { name: 'בולדרים בנפח' }));
  await userEvent.click(card.getByRole('button', { name: 'קל' }));
  await userEvent.click(card.getByRole('button', { name: 'לא ביצעתי את התרגיל' }));
  expect((await block('main')).skipped).toBe(true);
  expect((await block('main')).rating).toBeUndefined();
  expect((await loadAll()).active!.openSlot).toBe('fingers');
  await userEvent.click(screen.getByRole('button', { name: /בולדרים בנפח.*לא בוצע/ }));
  await userEvent.click(within(screen.getByRole('region', { name: 'בולדרים בנפח' })).getByRole('button', { name: 'בטל' }));
  expect((await block('main')).skipped).toBe(false);
});

test('rating an exercise marked as not done counts it again', async () => {
  const a = active();
  await renderApp(seed({ plan: { ...a.plan, blocks: a.plan.blocks.map((b) => (b.slot === 'main' ? { ...b, skipped: true } : b)) } }));
  await userEvent.click(within(await screen.findByRole('region', { name: 'בולדרים בנפח' })).getByRole('button', { name: 'קל' }));
  expect(await block('main')).toMatchObject({ skipped: false, rating: 'easy' });
});

test('finish opens the summary', async () => {
  await renderApp(seed());
  await userEvent.click(await screen.findByRole('button', { name: 'סיים אימון' }));
  expect(await screen.findByRole('heading', { name: 'אימון הושלם' })).toBeInTheDocument();
});

test('adding an exercise appends an extra block', async () => {
  await renderApp(seed());
  await userEvent.click(await screen.findByRole('button', { name: '+ תרגיל' }));
  await userEvent.click(within(screen.getByRole('dialog', { name: 'הוספת תרגיל' })).getByRole('button', { name: /מתח/ }));
  const blocks = (await loadAll()).active!.plan.blocks;
  expect(blocks.at(-1)).toMatchObject({ slot: 'extra-1', exerciseId: 'pullups' });
});

describe('swap sheet', () => {
  const openSwap = async (data: Partial<AppData> = {}) => {
    await renderApp(seed({}, data));
    await userEvent.click(within(await screen.findByRole('region', { name: 'בולדרים בנפח' })).getByRole('button', { name: 'החלף את בולדרים בנפח' }));
    return screen.getByRole('dialog', { name: 'להחליף את: בולדרים בנפח' });
  };

  test('swap today changes only the active session', async () => {
    const d = await openSwap();
    await userEvent.click(within(d).getByRole('radio', { name: /בולדרים דינמיים/ }));
    await userEvent.click(within(d).getByRole('button', { name: 'החלף' }));
    expect(await block('main')).toMatchObject({ exerciseId: 'dyno_boulders', swappedFrom: 'volume_boulders' });
    expect((await loadAll()).plan!.permanentSwaps).toEqual({});
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  test('a swap on a tired day gets the tired version of the new exercise', async () => {
    const tired = buildNextSession(PLAN, PROFILE, [], 'tired', Date.now());
    await renderApp(seed({ plan: tired }));
    await userEvent.click(within(await screen.findByRole('region', { name: 'בולדרים בנפח' })).getByRole('button', { name: 'החלף את בולדרים בנפח' }));
    const d = screen.getByRole('dialog', { name: 'להחליף את: בולדרים בנפח' });
    await userEvent.click(within(d).getByRole('radio', { name: /בולדרים דינמיים/ }));
    await userEvent.click(within(d).getByRole('button', { name: 'החלף' }));
    const main = tired.blocks.find((b) => b.slot === 'main')!;
    expect((await block('main')).prescribed).toEqual(prescribedToday('dyno_boulders', PLAN, PROFILE, main.minutes, 'tired', Date.now()));
    expect((await block('main')).prescribed).toMatchObject({ count: 8 });
  });

  test('swap always writes permanentSwaps', async () => {
    const d = await openSwap();
    await userEvent.click(within(d).getByRole('radio', { name: /רגליים שקטות/ }));
    await userEvent.click(within(d).getByRole('button', { name: 'מעכשיו והלאה' }));
    await userEvent.click(within(d).getByRole('button', { name: 'החלף' }));
    expect((await loadAll()).plan!.permanentSwaps).toEqual({ volume_boulders: 'silent_feet' });
  });

  test('skip only today', async () => {
    const d = await openSwap();
    await userEvent.click(within(d).getByRole('button', { name: 'דלג רק היום' }));
    expect((await block('main')).skipped).toBe(true);
  });

  test('remove asks for confirmation, then fills the slot', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const d = await openSwap();
    await userEvent.click(within(d).getByRole('button', { name: 'הסר מהתוכנית' }));
    expect(confirm).toHaveBeenCalledWith('להסיר את בולדרים בנפח מהתוכנית? אפשר להחזיר אותו במסך התוכנית.');
    expect((await loadAll()).plan!.removed).toEqual(['volume_boulders']);
    expect((await block('main')).exerciseId).toBe('dyno_boulders');
  });

  test('swap banner after 3 swaps in 30 days', async () => {
    const s = (i: number): SessionLog => ({ ...(DATA.active!.plan), id: String(i), startedAt: Date.now() - i * 86_400_000, endedAt: Date.now() - i * 86_400_000, pausedMs: 0, rpe: 5, pain: [], notesText: '', changes: [], phase: 1, deload: false,
      blocks: [{ slot: 'main', exerciseId: 'silent_feet', minutes: 30, prescribed: { kind: 'timed', minutes: 1 }, swappedFrom: 'volume_boulders' }] });
    const d = await openSwap({ sessions: [s(9), s(6), s(3)] });
    expect(d.textContent).toContain('החלפת את התרגיל הזה 3 פעמים בחודש האחרון');
  });
});

test('hang added weight cannot go below 0 kg', async () => {
  const plan = buildNextSession(PLAN, PROFILE, [], 'ok', Date.now());
  plan.blocks = [{ slot: 'fingers', exerciseId: 'max_hang', minutes: 15, prescribed: { kind: 'hang', edgeMm: 20, assist: null, addedKg: 0, hangS: 10, restS: 180, reps: 5, sets: 1, setRestS: 180 } }];
  await renderApp(seed({ plan, openSlot: 'fingers' }));
  await userEvent.click(await screen.findByRole('button', { name: 'ערוך יעד' }));
  await userEvent.click(screen.getByRole('button', { name: 'הורד משקל' }));
  expect((await block('fingers')).prescribed).toMatchObject({ addedKg: 0 });
});
