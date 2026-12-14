import { beforeEach, expect, test, vi } from 'vitest';

const notes: { freq: number; type: string; peak: number; at: number }[] = [];
class FakeCtx {
  state = 'running';
  currentTime = 0;
  destination = {};
  resume() {}
  createOscillator() {
    const o = { type: 'sine', frequency: { value: 0 }, connect: (g: { node: { peak: number } }) => { o.gain = g; return g; }, gain: null as unknown, start: (at = 0) => notes.push({ freq: o.frequency.value, type: o.type, peak: (o.gain as { node: { peak: number } }).node.peak, at }), stop: () => {} };
    return o;
  }
  createGain() {
    const node = { peak: 0 };
    return { node, gain: { setValueAtTime: (v: number) => { node.peak = Math.max(node.peak, v); }, linearRampToValueAtTime: (v: number) => { node.peak = Math.max(node.peak, v); }, exponentialRampToValueAtTime: () => {} }, connect: () => ({}) };
  }
}

beforeEach(() => { notes.length = 0; vi.stubGlobal('AudioContext', FakeCtx); });

test('end of a hang is a loud two-note falling chime, unlike the go beep', async () => {
  const { beep } = await import('../../src/app/cues');
  beep('stop');
  expect(notes).toHaveLength(2);
  expect(notes[0].freq).toBeGreaterThan(notes[1].freq);
  expect(notes[1].at).toBeGreaterThan(notes[0].at);
  expect(Math.min(...notes.map((n) => n.peak))).toBeGreaterThanOrEqual(0.5);
  expect(notes.every((n) => n.type !== 'sine')).toBe(true);
});
