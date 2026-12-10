// Core data model shared by every "pen" (automata now; PDA, TM, trees and graphs later).

export const EPS = 'ε';

/** Which kind of machine a drawing is. The label syntax on arrows depends on this. */
export type MachineKind = 'DFA' | 'NFA' | 'PDA' | 'TM';

export interface StateNode {
  id: string;
  name: string;
  x: number;
  y: number;
  start: boolean;
  accepting: boolean;
  /** One line: "what does this state remember?" Earns marks on the exam. */
  meaning: string;
}

export interface Edge {
  id: string;
  from: string;
  to: string;
  /**
   * Arrow labels in the syntax of the machine kind.
   * DFA/NFA: one symbol per entry ("0", "1", "ε").
   * PDA (later): "a, ε -> A". TM (later): "0 -> 1, R".
   */
  labels: string[];
}

export interface Machine {
  kind: MachineKind;
  alphabet: string[];
  states: StateNode[];
  edges: Edge[];
}

export function emptyMachine(kind: MachineKind = 'DFA', alphabet: string[] = ['0', '1']): Machine {
  return { kind, alphabet, states: [], edges: [] };
}

export function stateById(m: Machine, id: string): StateNode | undefined {
  return m.states.find((s) => s.id === id);
}

export function stateName(m: Machine, id: string): string {
  return stateById(m, id)?.name ?? id;
}

let counter = 0;
export function freshId(prefix: string): string {
  counter += 1;
  return `${prefix}${Date.now().toString(36)}${counter.toString(36)}`;
}

/** Next free name like q0, q1, ... */
export function nextStateName(m: Machine, prefix = 'q'): string {
  const used = new Set(m.states.map((s) => s.name));
  for (let i = 0; ; i++) if (!used.has(prefix + i)) return prefix + i;
}

/** Turns the many ways people type epsilon into the one we use. */
export function normalizeSymbol(raw: string): string {
  const s = raw.trim();
  const low = s.toLowerCase();
  if (s === 'ε' || s === 'λ' || low === 'eps' || low === 'epsilon') return EPS;
  return s;
}

/** "0, 1" -> ["0","1"]. Removes blanks and duplicates. */
export function parseSymbolList(text: string): string[] {
  const out: string[] = [];
  for (const part of text.split(',')) {
    const s = normalizeSymbol(part);
    if (s && !out.includes(s)) out.push(s);
  }
  return out;
}

export function cloneMachine(m: Machine): Machine {
  return {
    kind: m.kind,
    alphabet: [...m.alphabet],
    states: m.states.map((s) => ({ ...s })),
    edges: m.edges.map((e) => ({ ...e, labels: [...e.labels] })),
  };
}
