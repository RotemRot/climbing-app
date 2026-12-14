import type { ReactNode } from 'react';

/** Isolates a numeric value so it always reads left-to-right inside Hebrew text. */
export function Num({ children }: { children: ReactNode }) {
  return <bdi dir="ltr" className="num">{children}</bdi>;
}

// Grades (V3–V4), numbers with . : , and joined by × – / (5×10, 60–90), signed with + or − (not ASCII '-', which is Hebrew "ל-").
const NUM = /([+−]?V?\d+(?:[.:,]\d+)*(?:[×–/]V?\d+(?:[.:,]\d+)*)*%?)/;

/** Renders Hebrew text with every numeric run isolated LTR. */
export function NumText({ text }: { text: string }) {
  return <>{text.split(NUM).map((part, i) => (i % 2 ? <Num key={i}>{part}</Num> : part))}</>;
}
