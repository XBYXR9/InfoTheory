import { describe, expect, it } from 'vitest';
import { validateFA } from './validate';
import { Machine } from './types';

const st = (id: string, extra: Partial<Machine['states'][0]> = {}) => ({ id, name: id, x: 0, y: 0, start: false, accepting: false, meaning: 'm', ...extra });

function texts(m: Machine) {
  return validateFA(m).map((i) => i.text);
}

describe('validateFA', () => {
  it('complains about a missing arrow in a DFA', () => {
    const m: Machine = {
      kind: 'DFA', alphabet: ['0', '1'],
      states: [st('q0', { start: true }), st('q2')],
      edges: [{ id: 'a', from: 'q0', to: 'q2', labels: ['0', '1'] }, { id: 'b', from: 'q2', to: 'q2', labels: ['0'] }],
    };
    expect(texts(m).some((t) => t.startsWith('State q2 has no arrow for symbol 1'))).toBe(true);
  });
  it('complains about two start states', () => {
    const m: Machine = { kind: 'NFA', alphabet: ['0'], states: [st('a', { start: true }), st('b', { start: true })], edges: [] };
    expect(texts(m).some((t) => t.startsWith('More than one start state'))).toBe(true);
  });
  it('rejects epsilon in a DFA but not in an NFA', () => {
    const base = { alphabet: ['0'], states: [st('a', { start: true })], edges: [{ id: 'e', from: 'a', to: 'a', labels: ['ε', '0'] }] };
    expect(texts({ kind: 'DFA', ...base }).some((t) => t.startsWith('Epsilon arrow is not allowed in a DFA'))).toBe(true);
    expect(texts({ kind: 'NFA', ...base }).some((t) => t.startsWith('Epsilon'))).toBe(false);
  });
  it('detects nondeterminism in a DFA', () => {
    const m: Machine = {
      kind: 'DFA', alphabet: ['0'],
      states: [st('q1', { start: true }), st('q2')],
      edges: [{ id: 'a', from: 'q1', to: 'q1', labels: ['0'] }, { id: 'b', from: 'q1', to: 'q2', labels: ['0'] }, { id: 'c', from: 'q2', to: 'q2', labels: ['0'] }],
    };
    expect(texts(m)).toContain("Two arrows with the same symbol 0 leave q1 (that's an NFA, not a DFA).");
  });
  it('flags symbols outside the alphabet and unreachable states', () => {
    const m: Machine = {
      kind: 'NFA', alphabet: ['0'],
      states: [st('a', { start: true }), st('z')],
      edges: [{ id: 'x', from: 'a', to: 'a', labels: ['2'] }],
    };
    const t = texts(m);
    expect(t.some((s) => s.includes('"2", which is not in the alphabet'))).toBe(true);
    expect(t).toContain('z can never be reached from the start state.');
  });
  it('reminds about meanings', () => {
    const m: Machine = { kind: 'NFA', alphabet: ['0'], states: [st('a', { start: true, meaning: '' })], edges: [] };
    expect(validateFA(m).find((i) => i.level === 'info')?.text).toMatch(/no meaning note/);
  });
});
