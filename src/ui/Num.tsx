import type { ReactNode } from 'react';

/** Isolates a numeric value so it always reads left-to-right inside Hebrew text. */
export function Num({ children }: { children: ReactNode }) {
  return <bdi dir="ltr" className="num">{children}</bdi>;
}
