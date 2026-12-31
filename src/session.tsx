import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { LATER, SUPABASE_KEY, SUPABASE_URL } from './config';
import { previewBackend } from './data/preview';
import { supabaseBackend } from './data/supabase';
import { AppError, type Backend, type Problem, type Snapshot } from './data/types';

const backend: Backend = SUPABASE_URL && SUPABASE_KEY ? supabaseBackend(SUPABASE_URL, SUPABASE_KEY) : previewBackend(AsyncStorage, true);

type Session = Snapshot & {
  backend: Backend;
  ready: boolean;
  /** Set when the first load failed, so the app shows the connection screen rather than signing anyone out. */
  loadProblem: Problem | null;
  refresh(): Promise<Snapshot>;
};
const Context = createContext<Session | null>(null);

export const problemOf = (e: unknown): Problem => (e instanceof AppError ? e.problem : 'unknown');

export function SessionProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<Snapshot>({ person: null, kitchen: null, visiting: [] });
  const [ready, setReady] = useState(false);
  const [loadProblem, setLoadProblem] = useState<Problem | null>(null);

  const refresh = useCallback(async () => {
    const now = await backend.load();
    const next = LATER ? now : { ...now, visiting: [] };
    setSnapshot(next);
    setLoadProblem(null);
    return next;
  }, []);

  useEffect(() => {
    refresh().catch((e) => setLoadProblem(problemOf(e))).finally(() => setReady(true));
  }, [refresh]);

  const value = useMemo(() => ({ ...snapshot, backend, ready, loadProblem, refresh }), [snapshot, ready, loadProblem, refresh]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useSession() {
  const session = useContext(Context);
  if (!session) throw new Error('useSession needs SessionProvider');
  return session;
}

/** Runs one request at a time and keeps its problem, so a screen can show it without losing what was typed. */
export function useTask() {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const run = async (task: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try { await task(); } catch (e) { setProblem(problemOf(e)); } finally { setBusy(false); }
  };
  return { busy, problem, run };
}
