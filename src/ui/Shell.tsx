import type { ReactElement } from 'react';
import { useApp, useAppLoaded, useLoadError, type Tab } from '../app/store';
import { exerciseById } from '../domain/exercises';
import { elapsedMs, formatClock } from '../domain/timer';
import { ChartIcon, Hold, RouteIcon, UserIcon } from './icons';
import { Num } from './Num';
import { Plan } from './screens/Plan';
import { Profile } from './screens/Profile';
import { Progress } from './screens/Progress';
import { SessionDetail } from './screens/SessionDetail';
import { Summary } from './screens/Summary';
import { SwapSheet } from './screens/SwapSheet';
import { Today } from './screens/Today';
import { Workout } from './screens/Workout';
import { useNow } from './useNow';

const TABS: [Tab, string, typeof RouteIcon][] = [
  ['today', 'היום', (p) => <Hold {...p} color="currentColor" hole="#16191d" />],
  ['plan', 'תוכנית', RouteIcon],
  ['progress', 'התקדמות', ChartIcon],
  ['profile', 'פרופיל', UserIcon],
];

function MiniBar() {
  const { data, actions } = useApp();
  const now = useNow();
  const a = data.active!;
  const block = a.plan.blocks.find((b) => b.slot === a.openSlot);
  const name = block ? exerciseById(block.exerciseId)?.name : undefined;
  return (
    <button type="button" className="minibar" onClick={actions.resume}>
      <span className="grow" style={{ textAlign: 'start' }}>אימון פעיל{name ? ` · ${name}` : ''}</span>
      <Num>{formatClock(elapsedMs(a.startedAt, a.pauses, now))}</Num>
    </button>
  );
}

function ShellInner() {
  const { data, view, actions } = useApp();
  if (!data.profile) return <Profile onboarding />;
  // Workout overlays need an active session; fall back to the tab if it just ended.
  const overlay = view.overlay !== 'session-detail' && !data.active ? null : view.overlay;
  const screens: Record<Tab, () => ReactElement> = { today: Today, plan: Plan, progress: Progress, profile: () => <Profile /> };
  const Screen = screens[view.tab];
  return (
    <div className="app">
      {overlay === null && <Screen />}
      {(overlay === 'workout' || overlay === 'swap') && data.active && <Workout />}
      {overlay === 'swap' && data.active && <SwapSheet slot={view.param!} />}
      {overlay === 'summary' && data.active && <Summary />}
      {overlay === 'session-detail' && <SessionDetail id={view.param!} />}
      {data.active && overlay === null && <MiniBar />}
      {overlay === null && (
        <nav className="tabbar">
          {TABS.map(([id, label, Icon]) => (
            <button key={id} type="button" aria-current={view.tab === id ? 'page' : undefined} onClick={() => actions.setTab(id)}>
              <Icon size={22} />{label}
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}

export function Shell() {
  const loaded = useAppLoaded();
  if (useLoadError()) {
    return (
      <main className="screen">
        <p role="alert">לא הצלחנו לפתוח את הנתונים בטלפון. אם הדפדפן במצב גלישה פרטית, פתח את האפליקציה במצב רגיל. אחרת סגור אותה לגמרי ונסה שוב.</p>
      </main>
    );
  }
  return loaded ? <ShellInner /> : null;
}
