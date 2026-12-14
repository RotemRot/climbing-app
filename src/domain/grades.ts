// The gym grades problems in overlapping two-grade bands: V0–1, V1–2, V2–3… A prescription is one band.
export const formatRange = (low: number, high: number): string => (low === high ? `V${low}` : `V${low}–${high}`);

/** A band named by its top grade, e.g. 5 → V4–5 (the profile stores bands this way). */
export const formatBand = (top: number): string => formatRange(Math.max(0, top - 1), top);

export const shiftUp = (_low: number, high: number): [number, number] => [high, high + 1];

export const shiftDown = (low: number, _high: number): [number, number] => [Math.max(0, low - 1), Math.max(1, low)];
