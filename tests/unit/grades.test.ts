import { expect, test } from 'vitest';
import { formatRange, shiftDown, shiftUp } from '../../src/domain/grades';

test('shiftUp narrows a range upward, then moves a single grade up', () => {
  expect(shiftUp(3, 4)).toEqual([4, 4]);
  expect(shiftUp(4, 4)).toEqual([4, 5]);
});

test('shiftDown is the inverse', () => {
  expect(shiftDown(4, 5)).toEqual([4, 4]);
  expect(shiftDown(4, 4)).toEqual([3, 4]);
});

test('formatRange', () => {
  expect(formatRange(3, 4)).toBe('V3–V4');
  expect(formatRange(4, 4)).toBe('V4');
});
