import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement> & { size?: number };
const svg = ({ size = 22, ...p }: P) => ({ width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': true, ...p });
const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export const HOLD_PATH = 'M5 9c1-4 5-6 9-5s6 5 5 9-5 7-9 6-6-6-5-10z';
export const Hold = ({ color = 'currentColor', hole = 'var(--bg)', ...p }: P & { color?: string; hole?: string }) => (
  <svg {...svg(p)}><path d={HOLD_PATH} fill={color} /><circle cx="12" cy="12" r="2" fill={hole} /></svg>
);
export const RouteIcon = (p: P) => <svg {...svg(p)} {...stroke}><path d="M6 20c2-5 9-4 10-9s-3-6-3-8" /><circle cx="6" cy="20" r="1.5" /><circle cx="13" cy="3" r="1.5" /></svg>;
export const ChartIcon = (p: P) => <svg {...svg(p)} {...stroke}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>;
export const UserIcon = (p: P) => <svg {...svg(p)} {...stroke}><circle cx="12" cy="8" r="4" /><path d="M4 21c1-5 5-7 8-7s7 2 8 7" /></svg>;
/** Play is never mirrored. */
export const PlayIcon = (p: P) => <svg {...svg(p)} fill="currentColor"><path d="M18 12 7 19V5z" /></svg>;
export const PauseIcon = (p: P) => <svg {...svg(p)} fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg>;
export const PencilIcon = (p: P) => <svg {...svg(p)} {...stroke}><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m13 7 4 4" /></svg>;
export const ChevronDown = (p: P) => <svg {...svg(p)} {...stroke}><path d="m6 9 6 6 6-6" /></svg>;
/** RTL: "back" points right. */
export const BackIcon = (p: P) => <svg {...svg(p)} {...stroke}><path d="m9 6 6 6-6 6" /></svg>;
/** RTL: "forward / open" points left. */
export const ForwardIcon = (p: P) => <svg {...svg(p)} {...stroke}><path d="m15 6-6 6 6 6" /></svg>;
export const CloseIcon = (p: P) => <svg {...svg(p)} {...stroke}><path d="M6 6l12 12M18 6 6 18" /></svg>;
export const InfoIcon = (p: P) => <svg {...svg(p)} {...stroke}><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></svg>;
export const SwapIcon = (p: P) => <svg {...svg(p)} {...stroke}><path d="M4 8h14l-3-3M20 16H6l3 3" /></svg>;
export const MoreIcon = (p: P) => <svg {...svg(p)} fill="currentColor"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>;
export const ClockIcon = (p: P) => <svg {...svg(p)} {...stroke}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
export const RefreshIcon = (p: P) => <svg {...svg(p)} {...stroke}><path d="M20 12a8 8 0 1 1-3-6.2" /><path d="M20 4v5h-5" /></svg>;
export const DragIcon = (p: P) => <svg {...svg(p)} fill="currentColor"><circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" /><circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" /><circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" /></svg>;
export const UpIcon = (p: P) => <svg {...svg(p)} {...stroke}><path d="m6 15 6-6 6 6" /></svg>;
