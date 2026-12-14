import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import { Num } from '../../src/ui/Num';

test('Num isolates numbers left-to-right', () => {
  const { container } = render(<p>היה <Num>60–90</Num> דק׳</p>);
  const bdi = container.querySelector('bdi')!;
  expect(bdi.getAttribute('dir')).toBe('ltr');
  expect(bdi.textContent).toBe('60–90');
});
