import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';
import { CHALLENGES } from './challenges';
import { DFA_LIBRARY } from './dfaLibrary';
import { gradeFA } from '../lib/grader';
import { validateFA } from '../lib/validate';
import { gradeEquivalence } from '../lib/grader';
import { checkConstraints } from '../lib/constraints';
import { gradeGrammar, parseGrammar } from '../lib/cfg';
import { gradePDA, validatePDA } from '../lib/pda';
import { gradeTMCompute, gradeTMDecide, validateTM } from '../lib/tm';
import { GRAPH_PUZZLES } from './graphPuzzles';
import { MAP_LANGUAGES, RING_ORDER } from './classMap';
import { TOOL_TREE } from './toolGuide';
import { maxClique, minVertexCover, minDominatingSet, coloringWith, chromaticNumber, eulerInfo } from '../lib/graph';

describe('every challenge solution is correct', () => {
  for (const c of CHALLENGES.filter((x) => x.grammar)) {
    it(c.id, () => {
      const r = gradeGrammar(parseGrammar(c.grammar!.answer), c.predicate, c.alphabet, c.maxLen ?? 10);
      expect(r.ok).toBe(true);
      for (const w of c.examples.yes) expect(c.predicate(w === 'ε' ? '' : w)).toBe(true);
      for (const w of c.examples.no) expect(c.predicate(w === 'ε' ? '' : w)).toBe(false);
    });
  }
  for (const c of CHALLENGES.filter((x) => x.kind === 'PDA' && !x.grammar)) {
    it(c.id, () => {
      const sol = c.solution();
      expect(validatePDA(sol).filter((i) => i.level !== 'info')).toEqual([]);
      expect(gradePDA(sol, c.predicate, c.maxLen ?? 10).status).toBe('correct');
      for (const w of c.examples.yes) expect(c.predicate(w === 'ε' ? '' : w)).toBe(true);
      for (const w of c.examples.no) expect(c.predicate(w === 'ε' ? '' : w)).toBe(false);
      for (const s of sol.states) expect(s.meaning.length).toBeGreaterThan(0);
      for (const idea of c.words!.ideas) expect(new RegExp(idea.re, 'i').test(c.words!.model), idea.text).toBe(true);
    });
  }
  for (const c of CHALLENGES.filter((x) => x.kind === 'TM')) {
    it(c.id, () => {
      const sol = c.solution();
      expect(validateTM(sol).filter((i) => i.level !== 'info')).toEqual([]);
      const g = c.compute ? gradeTMCompute(sol, c.compute.f, c.maxLen ?? 8, c.compute.anchored) : gradeTMDecide(sol, c.predicate, c.maxLen ?? 8);
      expect(g).toMatchObject({ status: 'correct' });
      for (const st of sol.states) expect(st.meaning.length).toBeGreaterThan(0);
      for (const idea of c.words!.ideas) expect(new RegExp(idea.re, 'i').test(c.words!.model), idea.text).toBe(true);
    });
  }
  for (const c of CHALLENGES.filter((x) => !x.grammar && x.kind !== 'PDA' && x.kind !== 'TM')) {
    it(c.id, () => {
      const sol = c.solution();
      // a full product grid may contain unreachable pairs; that is fine (and expected on paper)
      const unreachableOk = (t: string) => !!c.product && t.endsWith('can never be reached from the start state.');
      expect(validateFA(sol).filter((i) => i.level !== 'info' && !unreachableOk(i.text))).toEqual([]);
      const r = gradeFA(sol, c.predicate, c.maxLen ?? 12);
      expect(r.status).toBe('correct');
      for (const w of c.examples.yes) expect(c.predicate(w === 'ε' ? '' : w)).toBe(true);
      for (const w of c.examples.no) expect(c.predicate(w === 'ε' ? '' : w)).toBe(false);
      for (const s of sol.states) expect(s.meaning.length).toBeGreaterThan(0);
      expect(checkConstraints(sol, c.constraints)).toEqual([]);
      if (c.reference) expect(gradeEquivalence(sol, c.reference()).status).toBe('correct');
      expect(sol.kind).toBe(c.kind);
    });
  }
  it('every small DFA in the library matches its predicate', () => {
    for (const d of DFA_LIBRARY) {
      const m = d.machine();
      expect(validateFA(m).filter((i) => i.level !== 'info')).toEqual([]);
      expect(gradeFA(m, d.predicate).status).toBe('correct');
    }
  });
  it('ids are unique', () => {
    expect(new Set(CHALLENGES.map((c) => c.id)).size).toBe(CHALLENGES.length);
  });
});

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : /\.(tsx?|css)$/.test(p) ? [p] : [];
  });
}

describe('style rule: no em dashes or en dashes anywhere in the source', () => {
  it('has none', () => {
    const dashes = new RegExp('[' + String.fromCharCode(0x2013) + String.fromCharCode(0x2014) + ']');
    const bad = walk(join(__dirname, '..')).filter((f) => dashes.test(readFileSync(f, 'utf8')));
    expect(bad).toEqual([]);
  });
});

describe('graph puzzles are solvable as stated', () => {
  for (const p of GRAPH_PUZZLES)
    it(p.id, () => {
      const g = p.graph();
      expect(g.vertices.length).toBeGreaterThan(2);
      if (p.kind === 'clique') expect(maxClique(g).length).toBeGreaterThanOrEqual(p.k!);
      if (p.kind === 'cover') expect(minVertexCover(g).length).toBeLessThanOrEqual(p.k!);
      if (p.kind === 'dominate') expect(minDominatingSet(g).length).toBeLessThanOrEqual(p.k!);
      if (p.kind === 'color') {
        expect(coloringWith(g, p.k!)).not.toBeNull();
        expect(chromaticNumber(g)).toBe(p.k);
      }
      if (p.kind === 'euler-cycle') expect(eulerInfo(g).cycle).toBe(true);
      if (p.kind === 'whichK') expect(p.measure).toBeDefined();
    });
});

describe('class map and tool guide', () => {
  it('every language has a ring and a reason', () => {
    for (const l of MAP_LANGUAGES) {
      expect(RING_ORDER).toContain(l.cls);
      expect(l.why.length).toBeGreaterThan(10);
    }
    for (const r of RING_ORDER) expect(MAP_LANGUAGES.some((l) => l.cls === r)).toBe(true);
  });
  it('every tool guide branch leads somewhere', () => {
    const seen = new Set<string>();
    const walk = (id: string) => {
      if (seen.has(id)) return;
      seen.add(id);
      const n = TOOL_TREE[id];
      expect(n, id).toBeDefined();
      for (const o of n.options) {
        expect(!!o.next !== !!o.result, o.label).toBe(true);
        if (o.next) walk(o.next);
        if (o.result) expect(o.result.steps.length).toBeGreaterThan(0);
      }
    };
    walk('start');
    expect(seen.size).toBe(Object.keys(TOOL_TREE).length);
  });
});
