import { clear } from 'idb-keyval';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { exerciseById } from '../domain/exercises';
import { createInitialPlanState, prescribedToday } from '../domain/session';
import { acceptSuggestion as accept, dismissSuggestion as dismiss } from '../domain/suggestions';
import { alternativesFor, removeExercise, restoreExercise, swapExercise } from '../domain/swap';
import type { ActiveSession, AppData, Phase, PlannedSession, Profile, SessionBlock, SessionLog, Suggestion } from '../domain/types';
import { exportBackup, parseBackup } from '../storage/backup';
import { loadAll, requestPersist, saveAll, saveChanges } from '../storage/db';
import { connectGist, gistConfig, pullGist, pushGist, saveGistConfig, type GistConfig } from '../storage/gist';
import { backupName, downloadText } from './download';
import { finishPreview, type FinishInput } from './finish';

export type Tab = 'today' | 'plan' | 'progress' | 'profile';
export type Overlay = null | 'workout' | 'swap' | 'summary' | 'session-detail';
export interface View { tab: Tab; overlay: Overlay; param?: string }

const byDate = (list: SessionLog[]) => [...list].sort((a, b) => a.endedAt - b.endedAt);

const EMPTY: AppData = { profile: null, plan: null, sessions: [], active: null };

function persist(prev: AppData, next: AppData) {
  const patch: Partial<AppData> = {};
  if (prev.profile !== next.profile && next.profile) patch.profile = next.profile;
  if (prev.plan !== next.plan && next.plan) patch.plan = next.plan;
  if (prev.sessions !== next.sessions) patch.sessions = next.sessions;
  if (prev.active !== next.active) patch.active = next.active;
  return saveChanges(patch);
}

function useAppState() {
  const [data, setData] = useState<AppData | null>(null);
  const [view, setView] = useState<View>({ tab: 'today', overlay: null });
  const ref = useRef<AppData>(EMPTY);
  const finishing = useRef(false);
  const [loadError, setLoadError] = useState(false);
  const [cloud, setCloud] = useState<GistConfig | null>(() => gistConfig());
  const cloudTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const backupToCloud = useCallback(async () => {
    const c = gistConfig();
    if (!c) return;
    let next: GistConfig;
    try {
      await pushGist(c, exportBackup(ref.current));
      next = { ...c, lastAt: Date.now(), lastError: undefined };
    } catch (e) {
      next = { ...c, lastError: (e as Error).message };
    }
    if (gistConfig()?.gistId !== c.gistId) return; // disconnected while uploading
    saveGistConfig(next);
    setCloud(next);
  }, []);
  // a few seconds of quiet first, so a burst of edits is one upload
  const scheduleCloud = useCallback(() => {
    if (!gistConfig()) return;
    clearTimeout(cloudTimer.current);
    cloudTimer.current = setTimeout(() => void backupToCloud(), 2000);
  }, [backupToCloud]);

  useEffect(() => {
    void loadAll().then((d) => {
      ref.current = d;
      setData(d);
      if (d.active) setView({ tab: 'today', overlay: 'workout' });
    }).catch(() => setLoadError(true));
  }, []);

  const commit = useCallback((fn: (d: AppData) => AppData) => {
    const prev = ref.current;
    const next = fn(prev);
    if (next === prev) return Promise.resolve();
    ref.current = next;
    setData(next);
    // workout taps wait for the finish; everything else that is saved goes up too
    if (!next.active && (prev.sessions !== next.sessions || prev.plan !== next.plan || prev.profile !== next.profile)) scheduleCloud();
    // Memory is already ahead of disk here; tell the user while an export can still save the data.
    return persist(prev, next).catch(() => window.alert('השמירה נכשלה, הנתונים עלולים לא להישמר. כדאי לייצא גיבוי עכשיו (פרופיל ← ייצוא גיבוי).'));
  }, []);

  const updateActive = useCallback(
    (fn: (a: ActiveSession) => ActiveSession) => commit((d) => (d.active ? { ...d, active: fn(d.active) } : d)),
    [commit],
  );
  const updateBlock = useCallback(
    (slot: string, fn: (b: SessionBlock) => SessionBlock) =>
      updateActive((a) => ({ ...a, plan: { ...a.plan, blocks: a.plan.blocks.map((b) => (b.slot === slot ? fn(b) : b)) } })),
    [updateActive],
  );

  const actions = useMemo(() => {
    const now = () => Date.now();
    const swapBlock = (d: AppData, slot: string, toId: string): AppData => {
      if (!d.active) return d;
      const blocks = d.active.plan.blocks.map((b) =>
        b.slot !== slot ? b : {
          slot: b.slot, minutes: b.minutes, bonus: b.bonus, exerciseId: toId,
          swappedFrom: b.swappedFrom ?? b.exerciseId,
          prescribed: prescribedToday(toId, d.plan!, d.profile!, b.minutes, d.active!.plan.readiness, now()),
        },
      );
      const hang = d.active.hang?.slot === slot ? null : d.active.hang;
      return { ...d, active: { ...d.active, hang, plan: { ...d.active.plan, blocks } } };
    };

    async function importBackup(text: string, confirmReplace: () => boolean): Promise<{ ok: boolean; error?: string }> {
      const res = parseBackup(text);
      if (!res.ok) return res;
      if (!confirmReplace()) return { ok: false };
      downloadText(backupName(), exportBackup(ref.current));
      await saveAll(res.data);
      ref.current = res.data;
      setData(res.data);
      setView({ tab: 'today', overlay: res.data.active ? 'workout' : null });
      scheduleCloud();
      return { ok: true };
    }

    return {
      async saveProfile(p: Profile) {
        const first = !ref.current.plan;
        await commit((d) => {
          let next: AppData = { ...d, profile: p, plan: d.plan ?? createInitialPlanState(p, now()) };
          // blocks still ahead in an open workout must not need equipment that was just unticked
          for (const b of next.active?.plan.blocks ?? []) {
            const ex = exerciseById(b.exerciseId);
            if (b.rating || b.skipped || !ex || ex.equipment.every((q) => p.equipment.includes(q))) continue;
            const alt = alternativesFor(ex.goal, next.plan!.phase, next.plan!, p, { exclude: [ex.id] })[0];
            if (alt) { next = swapBlock(next, b.slot, alt.id); continue; }
            const blocks = next.active!.plan.blocks.map((x) => (x.slot === b.slot ? { ...x, skipped: true } : x));
            next = { ...next, active: { ...next.active!, plan: { ...next.active!.plan, blocks } } };
          }
          return next;
        });
        if (first) void requestPersist();
        setView({ tab: 'today', overlay: null });
      },
      startSession(plan: PlannedSession, paused = false) {
        const t = now();
        const first = plan.blocks.find((b) => b.slot !== 'warmup') ?? plan.blocks[0];
        void commit((d) => ({ ...d, active: { plan, startedAt: t, pauses: paused ? [{ from: t }] : [], openSlot: first?.slot ?? '', hang: null } }));
        setView((v) => ({ ...v, overlay: 'workout' }));
      },
      updateActive,
      updateBlock,
      toggleWorkoutPause() {
        const t = now();
        void updateActive((a) => {
          const last = a.pauses.at(-1);
          const pauses = last && last.to === undefined ? [...a.pauses.slice(0, -1), { ...last, to: t }] : [...a.pauses, { from: t }];
          return { ...a, pauses };
        });
      },
      minimize: () => setView((v) => ({ ...v, overlay: null })),
      resume: () => setView((v) => ({ ...v, overlay: 'workout' })),
      open: (overlay: Overlay, param?: string) => setView((v) => ({ ...v, overlay, param })),
      setTab: (tab: Tab) => setView({ tab, overlay: null }),
      async finishSession(input: FinishInput) {
        if (finishing.current || !ref.current.active) return;
        finishing.current = true;
        try {
          const { log, plan } = finishPreview(ref.current, input, now());
          await commit((d) => ({ ...d, plan, sessions: [...d.sessions, log], active: null }));
          setView({ tab: 'today', overlay: null });
        } finally {
          finishing.current = false;
        }
      },
      // a workout started by mistake: drop it without touching history or progression
      async discardSession() {
        await commit((d) => ({ ...d, active: null }));
        setView({ tab: 'today', overlay: null });
      },
      swap(slot: string, toId: string, scope: 'today' | 'always') {
        void commit((d) => {
          const from = d.active?.plan.blocks.find((b) => b.slot === slot)?.exerciseId;
          const next = swapBlock(d, slot, toId);
          return scope === 'always' && from ? { ...next, plan: swapExercise(next.plan!, from, toId, 'always') } : next;
        });
      },
      skip: (slot: string) => updateBlock(slot, (b) => ({ ...b, skipped: true, rating: undefined })),
      removeForever(slot: string) {
        void commit((d) => {
          const b = d.active?.plan.blocks.find((x) => x.slot === slot);
          const ex = b && exerciseById(b.exerciseId);
          if (!b || !ex) return d;
          const plan = removeExercise(d.plan!, ex.id);
          const alt = alternativesFor(ex.goal, plan.phase, plan, d.profile!, { exclude: [ex.id] })[0];
          const next = { ...d, plan };
          if (alt) return swapBlock(next, slot, alt.id);
          return { ...next, active: { ...next.active!, plan: { ...next.active!.plan, blocks: next.active!.plan.blocks.map((x) => (x.slot === slot ? { ...x, skipped: true } : x)) } } };
        });
      },
      restore: (id: string) => commit((d) => ({ ...d, plan: restoreExercise(d.plan!, id) })),
      reorderQueue: (from: number, to: number) =>
        commit((d) => {
          const queue = [...d.plan!.queue];
          const [x] = queue.splice(from, 1);
          queue.splice(to, 0, x);
          return { ...d, plan: { ...d.plan!, queue } };
        }),
      acceptSuggestion: (s: Suggestion) => commit((d) => ({ ...d, plan: accept(d.plan!, s, now()) })),
      dismissSuggestion: () => commit((d) => ({ ...d, plan: dismiss(d.plan!, now()) })),
      setPhase: (to: Phase) => commit((d) => ({ ...d, plan: accept(d.plan!, { type: 'phase', to, reason: '' }, now()) })),
      answerPain: (stillHurts: boolean) =>
        commit((d) => ({
          ...d,
          plan: { ...d.plan!, pain: stillHurts ? { ...d.plan!.pain, sessionsLeft: Math.max(1, d.plan!.pain.sessionsLeft) } : { areas: [], sessionsLeft: 0, askAgain: false } },
        })),
      // history stays in date order: the engine reads the last entry as the latest session
      updateSession: (id: string, patch: Partial<SessionLog>) =>
        commit((d) => ({ ...d, sessions: byDate(d.sessions.map((s) => (s.id === id ? { ...s, ...patch } : s))) })),
      async addSession(log: SessionLog) {
        await commit((d) => ({ ...d, sessions: byDate([...d.sessions, log]) }));
        setView({ tab: 'plan', overlay: 'session-detail', param: log.id });
      },
      deleteSession: (id: string) => commit((d) => ({ ...d, sessions: d.sessions.filter((s) => s.id !== id) })),
      async connectCloud(token: string): Promise<{ found: boolean; error?: string }> {
        try {
          const { config, found } = await connectGist(token, exportBackup(ref.current));
          const c = found ? config : { ...config, lastAt: Date.now() };
          saveGistConfig(c);
          setCloud(c);
          return { found };
        } catch (e) {
          return { found: false, error: (e as Error).message };
        }
      },
      async restoreCloud(): Promise<{ ok: boolean; error?: string }> {
        const c = gistConfig();
        if (!c) return { ok: false };
        try {
          return await importBackup(await pullGist(c), () => true);
        } catch (e) {
          return { ok: false, error: (e as Error).message };
        }
      },
      backupNow: () => backupToCloud(),
      disconnectCloud() {
        clearTimeout(cloudTimer.current);
        saveGistConfig(null);
        setCloud(null);
      },
      exportNow: () => downloadText(backupName(), exportBackup(ref.current)),
      importBackup,
      async resetAll() {
        // an empty app must not overwrite the online backup
        clearTimeout(cloudTimer.current);
        saveGistConfig(null);
        setCloud(null);
        await clear();
        ref.current = EMPTY;
        setData(EMPTY);
        setView({ tab: 'today', overlay: null });
      },
    };
  }, [commit, updateActive, updateBlock, backupToCloud, scheduleCloud]);

  return { data, view, actions, loadError, cloud };
}

type AppCtx = ReturnType<typeof useAppState>;
const Ctx = createContext<AppCtx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  return <Ctx.Provider value={useAppState()}>{children}</Ctx.Provider>;
}

export function useApp() {
  const c = useContext(Ctx);
  if (!c || !c.data) throw new Error('useApp outside a loaded AppProvider');
  return { ...c, data: c.data };
}

export const useAppLoaded = () => useContext(Ctx)?.data !== null;
export const useLoadError = () => useContext(Ctx)?.loadError ?? false;
