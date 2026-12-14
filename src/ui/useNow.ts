import { useEffect, useState } from 'react';

/** Re-renders every `ms` while `active`; values are always recomputed from timestamps. */
export function useNow(ms = 1000, active = true) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms, active]);
  return now;
}

/** The time the app was last brought to the foreground: an installed PWA can sit in memory for days. */
export function useForegroundNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const onShow = () => document.visibilityState === 'visible' && setNow(Date.now());
    document.addEventListener('visibilitychange', onShow);
    return () => document.removeEventListener('visibilitychange', onShow);
  }, []);
  return now;
}
