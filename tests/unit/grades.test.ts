import { expect, test } from 'vitest';
import { formatBand, formatRange, shiftDown, shiftUp } from '../../src/domain/grades';

test('shiftUp moves one gym band up', () => {
  expect(shiftUp(3, 4)).toEqual([4, 5]);
  expect(shiftUp(4, 4)).toEqual([4, 5]); // an old single grade becomes a band
});

test('shiftDown moves one gym band down and stops at V0–1', () => {
  expect(shiftDown(3, 4)).toEqual([2, 3]);
  expect(shiftDown(4, 4)).toEqual([3, 4]);
  expect(shiftDown(0, 1)).toEqual([0, 1]);
});

test('formatRange writes a band the way the gym does', () => {
  expect(formatRange(3, 4)).toBe('V3–4');
  expect(formatRange(4, 4)).toBe('V4');
});

test('formatBand names the band by its top grade', () => {
  expect(formatBand(5)).toBe('V4–5');
  expect(formatBand(0)).toBe('V0');
});
