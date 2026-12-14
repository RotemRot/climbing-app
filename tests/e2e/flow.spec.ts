import { expect, test } from '@playwright/test';

test('onboarding → workout → reload → swap → summary → offline', async ({ page, context }) => {
  await page.goto('./');

  // 1. Onboarding
  await page.getByRole('group', { name: 'הדרגה הכי גבוהה שסגרת לאחרונה' }).getByRole('button', { name: 'V5–6' }).click();
  await page.getByRole('group', { name: 'הדרגה שאתה מטפס בה רוב הזמן' }).getByRole('button', { name: 'V4–5' }).click();
  await page.getByRole('button', { name: /1–3/ }).click();
  await page.getByRole('button', { name: 'בנה לי תוכנית' }).click();
  const card = page.getByRole('region', { name: 'האימון הבא' });
  await expect(card).toContainText('בולדרים בנפח');
  await expect(card).toContainText('V3–4');

  // 2. Tired is shorter
  await page.getByRole('button', { name: 'עייף' }).click();
  await expect(card).toContainText('60 דק׳');

  // 3. Start, tap holds, rate
  await page.getByRole('button', { name: 'התחל אימון' }).click();
  const vol = page.getByRole('region', { name: 'בולדרים בנפח' });
  const count = await vol.getByRole('button', { name: /^בעיה \d+$/ }).count();
  for (let i = 1; i <= count; i++) await vol.getByRole('button', { name: `בעיה ${i}`, exact: true }).click();
  await vol.getByRole('button', { name: 'קל' }).click();

  // 4. Hang timer
  await vol.getByRole('button', { name: /סיים ועבור/ }).click();
  const hang = page.getByRole('region', { name: 'תלייה מינימלית' });
  await hang.getByRole('button', { name: 'התחל', exact: true }).click();
  await expect(hang.getByRole('timer')).toContainText('תלייה!', { timeout: 8000 });

  // 5. Reload mid-workout: everything is back
  const clockBefore = await page.getByRole('button', { name: /אימון$/ }).first().textContent();
  await page.reload();
  await expect(page.getByRole('button', { name: 'מזער את האימון' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'תלייה מינימלית' }).getByRole('timer')).not.toContainText('היכון');
  await page.getByRole('button', { name: /^בולדרים בנפח/ }).click();
  await expect(page.getByRole('button', { name: `בעיה ${count}`, exact: true })).toHaveAttribute('aria-pressed', 'true');
  const clockAfter = await page.getByRole('button', { name: /אימון$/ }).first().textContent();
  expect(clockAfter! >= clockBefore!).toBe(true);

  // 6. Swap the core block for today
  await page.getByRole('button', { name: /^ליבה ושרירים נגדיים/ }).click();
  await page.getByRole('button', { name: 'החלף את ליבה ושרירים נגדיים' }).click();
  const sheet = page.getByRole('dialog', { name: 'להחליף את: ליבה ושרירים נגדיים' });
  await sheet.getByRole('radio').first().click();
  await sheet.getByRole('button', { name: 'החלף', exact: true }).click();
  await expect(page.getByRole('button', { name: /^ליבה ושרירים נגדיים/ })).toHaveCount(0);

  // 7. Finish
  await page.getByRole('button', { name: 'סיים אימון' }).click();
  await page.getByRole('group', { name: 'כמה קשה היה האימון כולו?' }).getByRole('button', { name: '6' }).click();
  await expect(page.getByText(/בולדרים בנפח: עולים ל-/)).toBeVisible();
  await page.getByRole('button', { name: 'שמור ועדכן את התוכנית' }).click();
  await expect(page.getByRole('region', { name: 'האימון הבא' }).getByRole('heading', { name: 'תנועה ודינמיות' })).toBeVisible();

  // 8. Offline reload still loads
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'האימון הבא' })).toBeVisible();
  await context.setOffline(false);
});
