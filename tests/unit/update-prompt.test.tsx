import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { UpdatePrompt } from '../../src/ui/UpdatePrompt';

const update = vi.fn();
const setNeedRefresh = vi.fn();
let needRefresh = false;
vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({ needRefresh: [needRefresh, setNeedRefresh], offlineReady: [false, vi.fn()], updateServiceWorker: update }),
}));

test('nothing shows until a new version is waiting', () => {
  needRefresh = false;
  render(<UpdatePrompt />);
  expect(screen.queryByRole('alert')).toBeNull();
});

test('refresh activates the new version; later hides the prompt', async () => {
  needRefresh = true;
  render(<UpdatePrompt />);
  expect(screen.getByRole('alert')).toHaveTextContent('גרסה חדשה הותקנה');
  await userEvent.click(screen.getByRole('button', { name: 'רענן' }));
  expect(update).toHaveBeenCalledWith(true);
  await userEvent.click(screen.getByRole('button', { name: 'אחר כך' }));
  expect(setNeedRefresh).toHaveBeenCalledWith(false);
});
