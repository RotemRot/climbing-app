export const formatRange = (low: number, high: number): string => (low === high ? `V${low}` : `V${low}–V${high}`);

export const shiftUp = (low: number, high: number): [number, number] => (low < high ? [low + 1, high] : [low, high + 1]);

export const shiftDown = (low: number, high: number): [number, number] => (low < high ? [low, high - 1] : [low - 1, high]);
