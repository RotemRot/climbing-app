import { render } from '@testing-library/react';
import { clear } from 'idb-keyval';
import App from '../../src/App';
import type { AppData } from '../../src/domain/types';
import { saveAll } from '../../src/storage/db';

export async function renderApp(seed?: AppData) {
  await clear();
  if (seed) await saveAll(seed);
  return render(<App />);
}

import { screen } from '@testing-library/react';

/** Finds text that NumText split into several nodes. */
export const findFullText = (t: string) => screen.findAllByText((_, el) => el?.textContent === t);
