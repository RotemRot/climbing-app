import { useRegisterSW } from 'virtual:pwa-register/react';

/** A new version was downloaded in the background: offer to reload into it. Data is in IndexedDB, so a reload mid-workout loses nothing. */
export function UpdatePrompt() {
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, r) {
      // an installed app can stay open for days: look for a new version whenever it comes back to the foreground
      if (r) document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void r.update(); });
    },
  });
  if (!needRefresh) return null;
  return (
    <div role="alert" className="toast">
      <span className="grow">גרסה חדשה הותקנה</span>
      <button type="button" className="btn ghost" onClick={() => setNeedRefresh(false)}>אחר כך</button>
      <button type="button" className="btn primary" onClick={() => void updateServiceWorker(true)}>רענן</button>
    </div>
  );
}
