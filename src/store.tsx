import type { Verdict } from './lib/grader';
// Progress store. In the desktop app it is saved to %APPDATA%\Automata Gym\progress.json
// (through the Electron preload bridge). In a plain browser it falls back to localStorage.
import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Machine } from './lib/types';

declare global {
  interface Window {
    gymStorage?: {
      load(): string | null;
      save(data: string): void;
      saveSync(data: string): boolean;
      path: string;
      openFolder(): void;
    };
  }
}

export interface ChallengeProgress {
  solved: boolean;
  stars: number;
  hintsUsed: number;
  solutionShown: boolean;
  attempts: number;
  draft?: Machine;
  /** typed answer for regex challenges */
  text?: string;
}

export interface Mistake {
  id: string;
  challengeId: string;
  title: string;
  counterexample: string;
  verdict: Verdict;
  trace: string;
  at: number;
  /** "I understand it now" in the notebook */
  resolved?: boolean;
}

export interface ExamRecord {
  at: number;
  length: 'quick' | 'full' | 'weak';
  score: number;
  max: number;
  grade: number;
  /** points lost per topic */
  losses: { topic: string; lost: number; max: number }[];
}

export interface Progress {
  version: 1;
  challenges: Record<string, ChallengeProgress>;
  lessons: Record<string, { done: boolean; quizCorrect: number; quizTotal: number }>;
  mistakes: Mistake[];
  sandbox?: Machine;
  /** Lab completions, e.g. "subset-ends-10". */
  labs?: Record<string, { done: boolean; autoSolved: boolean }>;
  exams?: ExamRecord[];
  /** Terms and symbols marked "I mix this up" (ids like "sym:delta", "def:nfa"). */
  confused?: string[];
  /** Leitner flashcards: box 1..5 and when the card is due again (ms). */
  cards?: Record<string, { box: number; due: number }>;
}

const KEY = 'automata-gym-progress';

export const emptyProgress = (): Progress => ({ version: 1, challenges: {}, lessons: {}, mistakes: [] });

function readRaw(): string | null {
  try {
    if (window.gymStorage) return window.gymStorage.load();
  } catch (e) {
    console.warn('desktop load failed', e);
  }
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function loadProgress(): Progress {
  try {
    const raw = readRaw();
    if (!raw) return emptyProgress();
    const p = JSON.parse(raw);
    if (!p || p.version !== 1) return emptyProgress();
    return { ...emptyProgress(), ...p };
  } catch {
    return emptyProgress();
  }
}

function writeRaw(data: string, sync = false) {
  try {
    if (window.gymStorage) {
      if (sync) window.gymStorage.saveSync(data);
      else window.gymStorage.save(data);
      return;
    }
  } catch (e) {
    console.warn('desktop save failed', e);
  }
  try {
    localStorage.setItem(KEY, data);
  } catch {
    /* storage full or blocked: nothing we can do */
  }
}

export function savePath(): string {
  try {
    return window.gymStorage?.path ?? 'browser localStorage';
  } catch {
    return 'browser localStorage';
  }
}

export const defaultChallengeProgress = (): ChallengeProgress => ({ solved: false, stars: 0, hintsUsed: 0, solutionShown: false, attempts: 0 });

interface Ctx {
  progress: Progress;
  update: (fn: (p: Progress) => Progress) => void;
  challenge: (id: string) => ChallengeProgress;
  patchChallenge: (id: string, patch: Partial<ChallengeProgress>) => void;
  addMistake: (m: Omit<Mistake, 'id' | 'at'>) => void;
  reset: () => void;
}

const ProgressContext = createContext<Ctx | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress>(() => loadProgress());
  const latest = useRef(progress);
  latest.current = progress;
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => writeRaw(JSON.stringify(progress)), 400);
  }, [progress]);

  useEffect(() => {
    const flush = () => writeRaw(JSON.stringify(latest.current), true);
    window.addEventListener('beforeunload', flush);
    return () => window.removeEventListener('beforeunload', flush);
  }, []);

  const update = useCallback((fn: (p: Progress) => Progress) => setProgress((p) => fn(p)), []);
  const challenge = useCallback((id: string) => progress.challenges[id] ?? defaultChallengeProgress(), [progress]);
  const patchChallenge = useCallback(
    (id: string, patch: Partial<ChallengeProgress>) =>
      setProgress((p) => ({
        ...p,
        challenges: { ...p.challenges, [id]: { ...(p.challenges[id] ?? defaultChallengeProgress()), ...patch } },
      })),
    [],
  );
  const addMistake = useCallback(
    (m: Omit<Mistake, 'id' | 'at'>) =>
      setProgress((p) => {
        // do not store the exact same mistake twice in a row
        const last = p.mistakes[0];
        if (last && last.challengeId === m.challengeId && last.counterexample === m.counterexample && last.verdict === m.verdict) return p;
        const entry: Mistake = { ...m, id: `${Date.now()}`, at: Date.now() };
        return { ...p, mistakes: [entry, ...p.mistakes].slice(0, 300) };
      }),
    [],
  );
  const reset = useCallback(() => setProgress(emptyProgress()), []);

  return (
    <ProgressContext.Provider value={{ progress, update, challenge, patchChallenge, addMistake, reset }}>{children}</ProgressContext.Provider>
  );
}

/** Like useProgress, but null outside the provider (for tiny shared pieces). */
export function useProgressMaybe(): Ctx | null {
  return useContext(ProgressContext);
}

export function useProgress(): Ctx {
  const c = useContext(ProgressContext);
  if (!c) throw new Error('useProgress outside provider');
  return c;
}
