import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { loadAll } from '../../src/storage/db';
import { DATA } from '../fixtures/data';
import { renderApp } from './helpers';

// jsdom Blob bytes are not readable under vitest; give the File a text() like a browser's.
const jsonFile = (text: string) => Object.assign(new File([text], 'b.json', { type: 'application/json' }), { text: () => Promise.resolve(text) });

const toProfile = async () => {
  await renderApp({ ...DATA, active: null });
  await userEvent.click(await screen.findByRole('button', { name: 'פרופיל' }));
};

test('grade pickers are LTR', async () => {
  await toProfile();
  expect(screen.getByRole('group', { name: 'הדרגה הכי גבוהה שסגרת לאחרונה' })).toHaveAttribute('dir', 'ltr');
  expect(screen.getByRole('group', { name: 'הדרגה שאתה מטפס בה רוב הזמן' })).toHaveAttribute('dir', 'ltr');
});

test('editing the profile saves it', async () => {
  await toProfile();
  await userEvent.click(within(screen.getByRole('group', { name: 'הדרגה הכי גבוהה שסגרת לאחרונה' })).getByRole('button', { name: 'V6–7' }));
  await userEvent.click(screen.getByRole('button', { name: 'עדכן את התוכנית' }));
  expect((await loadAll()).profile?.maxGrade).toBe(7);
});

test('import error message shown and data kept', async () => {
  await toProfile();
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
  const file = jsonFile('{oops');
  fireEvent.change(screen.getByLabelText('ייבוא גיבוי'), { target: { files: [file] } });
  expect(await screen.findByText('הקובץ לא תקין')).toBeInTheDocument();
  expect(confirm).not.toHaveBeenCalled();
  expect((await loadAll()).profile).toEqual(DATA.profile);
});

test('valid import asks first and replaces the data', async () => {
  await toProfile();
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  const other = { ...DATA, active: null, profile: { ...DATA.profile!, maxGrade: 8 }, schemaVersion: 1 };
  const file = jsonFile(JSON.stringify(other));
  fireEvent.change(screen.getByLabelText('ייבוא גיבוי'), { target: { files: [file] } });
  expect(await screen.findByRole('heading', { name: 'האימון הבא' })).toBeInTheDocument();
  expect((await loadAll()).profile?.maxGrade).toBe(8);
});
