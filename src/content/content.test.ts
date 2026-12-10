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
import { CARDS, DECODES, DEF_CLOZES, QUANT_PUZZLES, TRUE_FALSE, dueCards, parseSet, review, tupleOf } from './drills';
import { DEFINITIONS, SYMBOLS, lookup, symbolsIn, TIP_SYMBOLS, TIP_WORDS } from './glossary';
import { DESCRIBE_ITEMS } from './describeGrammar';
import { BUG_HUNTS } from './bugHunts';
import { CLOSURE_PROOFS, parseTemplate } from './proofTemplates';
import { makeRecognizer } from '../lib/cfg';
import { pdaAccepts } from '../lib/pda';
import { accepts } from '../lib/fa';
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

describe('describe L(G) items', () => {
  for (const it2 of DESCRIBE_ITEMS)
    it(it2.grammar.split('\n')[0], () => {
      const inG = makeRecognizer(parseGrammar(it2.grammar));
      const strings: string[] = [''];
      for (let n = 1; n <= 8; n++) for (let m = 0; m < 1 << n; m++) strings.push(Array.from({ length: n }, (_, b) => ((m >> (n - 1 - b)) & 1 ? '1' : '0')).join(''));
      for (const w of strings) expect(it2.options[it2.answer].pred(w), w).toBe(inG(w));
      it2.options.forEach((o, k) => { if (k !== it2.answer) expect(strings.some((w) => o.pred(w) !== inG(w)), o.text).toBe(true); });
    });
});

describe('bug hunts really have a bug', () => {
  for (const h of BUG_HUNTS)
    it(h.id, () => {
      const m = h.machine();
      const run = (w: string) => (m.kind === 'PDA' ? pdaAccepts(m, w) : accepts(m, w));
      const g = m.kind === 'PDA' ? null : gradeFA(m, h.predicate, 10);
      if (g) expect(g.status).toBe('wrong');
      let found = false;
      for (let n = 0; n <= 8 && !found; n++) for (let k = 0; k < 1 << n; k++) {
        const w = Array.from({ length: n }, (_, b) => ((k >> (n - 1 - b)) & 1 ? '1' : '0')).join('');
        if (run(w) !== h.predicate(w)) { found = true; break; }
      }
      expect(found).toBe(true);
      for (const s of m.states) expect(s.meaning.length).toBeGreaterThan(0);
    });
});

describe('proof templates parse', () => {
  for (const p of CLOSURE_PROOFS)
    it(p.id, () => {
      const parts = parseTemplate(p.text);
      const blanks = parts.filter((x) => typeof x !== 'string');
      expect(blanks.length).toBeGreaterThan(2);
      for (const b of blanks) if (typeof b !== 'string') {
        expect(b.options.length).toBeGreaterThanOrEqual(2);
        expect(b.options).toContain(b.answer);
      }
      for (const x of parts) if (typeof x === 'string') expect(x).not.toMatch(/\{\{|\}\}/);
    });
});

describe('glossary', () => {
  it('ids are unique and entries complete', () => {
    expect(new Set(SYMBOLS.map((s) => s.id)).size).toBe(SYMBOLS.length);
    expect(new Set(DEFINITIONS.map((s) => s.id)).size).toBe(DEFINITIONS.length);
    for (const s of SYMBOLS) for (const f of [s.sym, s.say, s.plain, s.example]) expect(f.length).toBeGreaterThan(0);
    for (const d of DEFINITIONS) for (const f of [d.plain, d.formal, d.exam]) expect(f.length).toBeGreaterThan(10);
  });
  it('every tooltip token resolves', () => {
    for (const t of [...TIP_SYMBOLS, ...TIP_WORDS]) expect(lookup(t), t).not.toBeNull();
  });
  it('finds symbols in text, longest first', () => {
    const found = symbolsIn('L ⊆ Σ* and δ(q, a)').map((s) => s.sym);
    expect(found).toContain('Σ*');
    expect(found).toContain('δ');
    expect(found).toContain('⊆');
  });
});

describe('practice drills', () => {
  it('content is well formed', () => {
    expect(new Set(CARDS.map((c) => c.id)).size).toBe(CARDS.length);
    expect(TRUE_FALSE.some((t) => t.answer) && TRUE_FALSE.some((t) => !t.answer)).toBe(true);
    for (const d of DECODES) expect(d.answer).toBeLessThan(d.options.length);
    for (const c of DEF_CLOZES) expect(parseTemplate(c.text).filter((x) => typeof x !== 'string').length).toBeGreaterThan(1);
    for (const q of QUANT_PUZZLES) expect(new Set(q.pieces.map((p) => p.text)).size).toBe(q.pieces.length);
  });
  it('Leitner boxes move up when right and back to 1 when wrong', () => {
    const t = 1_000_000;
    let s = review(undefined, true, t);
    expect(s.box).toBe(1);
    s = review(s, true, t);
    expect(s.box).toBe(2);
    expect(s.due).toBe(t + 2 * 86400000);
    s = review(s, false, t);
    expect(s.box).toBe(1);
    expect(dueCards(CARDS, {}, t, 5).length).toBe(5);
    expect(dueCards(CARDS, { [CARDS[0].id]: { box: 1, due: t - 1 } }, t, 0).map((c) => c.id)).toEqual([CARDS[0].id]);
  });
  it('parses sets and builds tuples of challenge machines', () => {
    expect(parseSet('{q1, q0}')).toEqual(['q0', 'q1']);
    expect(parseSet('∅')).toEqual([]);
    expect(parseSet('(r0,ev), (r1, od)')).toEqual(['(r0,ev)', '(r1,od)']);
    for (const c of CHALLENGES.filter((x) => x.kind === 'DFA')) {
      const t = tupleOf(c.solution());
      for (const q of t.Q) for (const a of t.sigma) expect(t.delta![q][a].length, `${c.id} ${q} ${a}`).toBe(1);
      expect(t.F.every((f) => t.Q.includes(f))).toBe(true);
    }
    const tm = CHALLENGES.find((x) => x.kind === 'TM')!;
    expect(tupleOf(tm.solution()).gamma).toContain('_');
  });
});
