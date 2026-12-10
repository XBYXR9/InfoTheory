import { describe, expect, it } from 'vitest';
import { makeGraph, checkClique, checkVertexCover, checkDominatingSet, checkColoring, eulerInfo, checkEulerWalk, maxClique, minVertexCover, minDominatingSet, chromaticNumber, findEulerWalk } from './graph';
import { parseFormula, satToClique, satToVertexCover, cliqueFromAssignment, coverFromAssignment, satisfyingAssignment, assignmentFromNodes, diffEdges, SAMPLE_FORMULAS, showFormula, satisfies } from './reductions';

const house = makeGraph('a-b b-c c-d d-a a-e b-e');

describe('graph checks', () => {
  it('clique with a reason', () => {
    expect(checkClique(house, ['a', 'b', 'e']).ok).toBe(true);
    const r = checkClique(house, ['a', 'b', 'c']);
    expect(r.ok).toBe(false);
    expect(r.why).toContain('a and c are not connected');
  });
  it('vertex cover and dominating set', () => {
    expect(checkVertexCover(house, ['a', 'c']).badEdges?.length).toBeGreaterThan(0);
    expect(checkVertexCover(house, ['a', 'b', 'c']).ok).toBe(true);
    expect(checkVertexCover(house, ['a', 'b', 'c', 'd'], 3).ok).toBe(false);
    expect(checkDominatingSet(house, ['a', 'c']).ok).toBe(true);
    expect(checkDominatingSet(house, ['e']).why).toContain('c is not picked');
  });
  it('coloring', () => {
    expect(checkColoring(house, { a: 0, b: 1, e: 2, c: 0, d: 1 }, 3).ok).toBe(true);
    expect(checkColoring(house, { a: 0, b: 0, e: 2, c: 1, d: 1 }, 3).why).toContain('same color');
    expect(chromaticNumber(house)).toBe(3);
  });
  it('optimum values', () => {
    expect(maxClique(house)).toHaveLength(3);
    expect(minVertexCover(house)).toHaveLength(3);
    expect(minDominatingSet(house)).toHaveLength(2);
  });
  it('Euler paths and cycles', () => {
    const info = eulerInfo(house);
    expect(info.odd.sort()).toEqual(['a', 'b']);
    expect(info.path).toBe(true);
    expect(info.cycle).toBe(false);
    const sq = makeGraph('a-b b-c c-d d-a');
    expect(eulerInfo(sq).cycle).toBe(true);
    expect(checkEulerWalk(sq, ['a', 'b', 'c', 'd', 'a'], true).ok).toBe(true);
    expect(checkEulerWalk(sq, ['a', 'b', 'c', 'd'], true).ok).toBe(false);
    expect(checkEulerWalk(sq, ['a', 'b', 'a'], false).why).toContain('used twice');
    const w = findEulerWalk(house)!;
    expect(checkEulerWalk(house, w, false).ok).toBe(true);
    expect(eulerInfo(makeGraph('a-b c-d')).path).toBe(false);
    expect(eulerInfo(makeGraph('a-b a-c a-d')).why).toContain('at most 2');
  });
});

describe('3SAT reductions', () => {
  it('parses formulas', () => {
    const f = parseFormula('(x1 v !x2 v x3) & (~x1 | x2 | x2)');
    expect(showFormula(f)).toBe('(x1 ∨ ¬x2 ∨ x3) ∧ (¬x1 ∨ x2 ∨ x2)');
    expect(() => parseFormula('(x1 ∨ x2)')).toThrow('exactly 3');
  });
  it('3SAT -> CLIQUE: satisfiable iff k-clique', () => {
    for (const s of SAMPLE_FORMULAS) {
      const f = parseFormula(s);
      const g = satToClique(f);
      const a = satisfyingAssignment(f);
      const hasK = maxClique(g.graph).length >= g.k;
      expect(hasK, s).toBe(a !== null);
      if (a) {
        const S = cliqueFromAssignment(g, f, a);
        expect(checkClique(g.graph, S, g.k).ok).toBe(true);
        expect(satisfies(f, assignmentFromNodes(g, S)!)).toBe(true);
      }
    }
    // Sipser's example: 9 nodes, edges only across clauses
    const g = satToClique(parseFormula(SAMPLE_FORMULAS[0]));
    expect(g.graph.vertices).toHaveLength(9);
    expect(diffEdges(g.graph, g.graph.edges)).toEqual({ missing: [], extra: [] });
  });
  it('3SAT -> VERTEX COVER: satisfiable iff cover of size k', () => {
    for (const s of SAMPLE_FORMULAS) {
      const f = parseFormula(s);
      const g = satToVertexCover(f);
      const a = satisfyingAssignment(f);
      if (a) expect(checkVertexCover(g.graph, coverFromAssignment(g, f, a), g.k).ok, s).toBe(true);
      expect(minVertexCover(g.graph).length <= g.k, s).toBe(a !== null);
    }
  });
});
