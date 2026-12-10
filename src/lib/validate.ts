// Live validation: friendly messages for the classic beginner mistakes.
import { EPS, Machine, stateName } from './types';
import { moves, startStates } from './fa';

export type IssueLevel = 'error' | 'warn' | 'info';

export interface Issue {
  level: IssueLevel;
  text: string;
  stateId?: string;
  edgeId?: string;
}

export function validateFA(m: Machine): Issue[] {
  const issues: Issue[] = [];
  const isDFA = m.kind === 'DFA';
  if (m.states.length === 0) {
    issues.push({ level: 'info', text: 'Empty canvas. Click anywhere to add your first state.' });
    return issues;
  }

  const starts = startStates(m);
  if (starts.length === 0) {
    issues.push({ level: 'error', text: 'No start state yet. Select a state and tick "Start".' });
  } else if (starts.length > 1) {
    issues.push({
      level: 'error',
      text: `More than one start state (${starts.map((s) => stateName(m, s)).join(', ')}). Pick exactly one.`,
    });
  }

  const alphabet = new Set(m.alphabet);
  for (const e of m.edges) {
    const where = `${stateName(m, e.from)} -> ${stateName(m, e.to)}`;
    if (e.labels.length === 0) {
      issues.push({ level: 'error', text: `Arrow ${where} has no symbol on it.`, edgeId: e.id });
    }
    for (const sym of e.labels) {
      if (sym === EPS) {
        if (isDFA) issues.push({ level: 'error', text: `Epsilon arrow is not allowed in a DFA (${where}).`, edgeId: e.id });
      } else if (!alphabet.has(sym)) {
        issues.push({
          level: 'error',
          text: `Arrow ${where} uses "${sym}", which is not in the alphabet {${m.alphabet.join(',')}}.`,
          edgeId: e.id,
        });
      }
    }
  }

  if (isDFA) {
    for (const s of m.states) {
      for (const a of m.alphabet) {
        const outs = m.edges.filter((e) => e.from === s.id && e.labels.includes(a));
        const targets = moves(m, s.id, a);
        if (outs.length === 0) {
          issues.push({
            level: 'error',
            text: `State ${s.name} has no arrow for symbol ${a}. A DFA must be complete (tip: send it to a dead state).`,
            stateId: s.id,
          });
        } else if (outs.length > 1 || targets.length > 1) {
          issues.push({
            level: 'error',
            text: `Two arrows with the same symbol ${a} leave ${s.name} (that's an NFA, not a DFA).`,
            stateId: s.id,
          });
        }
      }
    }
  }

  const names = new Map<string, number>();
  for (const s of m.states) names.set(s.name, (names.get(s.name) ?? 0) + 1);
  for (const [n, c] of names) if (c > 1) issues.push({ level: 'warn', text: `Two states are both called "${n}". Rename one.` });

  if (starts.length >= 1) {
    const seen = new Set<string>(starts);
    const stack = [...starts];
    while (stack.length) {
      const q = stack.pop()!;
      for (const e of m.edges) if (e.from === q && !seen.has(e.to)) { seen.add(e.to); stack.push(e.to); }
    }
    for (const s of m.states) {
      if (!seen.has(s.id)) issues.push({ level: 'warn', text: `${s.name} can never be reached from the start state.`, stateId: s.id });
    }
  }

  for (const s of m.states) {
    if (!s.meaning.trim()) {
      issues.push({ level: 'info', text: `${s.name} has no meaning note yet. Write what it remembers (exam marks!).`, stateId: s.id });
    }
  }
  return issues;
}

export function hasErrors(issues: Issue[]): boolean {
  return issues.some((i) => i.level === 'error');
}
