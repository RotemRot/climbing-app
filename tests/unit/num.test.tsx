import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import { Num } from '../../src/ui/Num';

test('Num isolates numbers left-to-right', () => {
  const { container } = render(<p>היה <Num>60–90</Num> דק׳</p>);
  const bdi = container.querySelector('bdi')!;
  expect(bdi.getAttribute('dir')).toBe('ltr');
  expect(bdi.textContent).toBe('60–90');
});

import { NumText } from '../../src/ui/Num';

test('NumText isolates numbers, ranges and products inside Hebrew text', () => {
  const { container } = render(<p><NumText text={'בולדרים בנפח: עולים ל-V3–V4 · 5×10ש׳ · +2 ק״ג · −10 ק״ג'} /></p>);
  expect([...container.querySelectorAll('bdi')].map((b) => b.textContent)).toEqual(['V3–V4', '5×10', '+2', '−10']);
  expect(container.textContent).toBe('בולדרים בנפח: עולים ל-V3–V4 · 5×10ש׳ · +2 ק״ג · −10 ק״ג');
});
