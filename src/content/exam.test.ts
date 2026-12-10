import { describe, expect, it } from 'vitest';
import { buildPaper, markPaper, markTask, maxPoints, quizBank, topicLosses } from './exam';
import { challengeById } from './challenges';
import { germanGrade, rng, pickN, formatClock } from '../lib/exam';
import { emptyMachine } from '../lib/types';

describe('exam helpers', () => {
  it('rng is deterministic', () => {
    const a = rng(42), b = rng(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
  it('pickN picks distinct items', () => {
    const got = pickN([1, 2, 3, 4, 5], 3, rng(1));
    expect(new Set(got).size).toBe(3);
    expect(pickN([1, 2], 5, rng(1))).toHaveLength(2);
  });
  it('german grade scale', () => {
    expect(germanGrade(100)).toBe(1.0);
    expect(germanGrade(50)).toBe(4.0);
    expect(germanGrade(49.9)).toBe(5.0);
    expect(germanGrade(82)).toBe(2.0);
  });
  it('formats the clock', () => expect(formatClock(61_000)).toBe('1:01'));
});

describe('exam papers', () => {
  it('has a quiz bank from the lessons', () => expect(quizBank().length).toBeGreaterThanOrEqual(20));
  it('same seed, same paper', () => {
    expect(buildPaper(7, 'full')).toEqual(buildPaper(7, 'full'));
    expect(buildPaper(7, 'quick').tasks).toHaveLength(7);
    expect(buildPaper(7, 'full').tasks).toHaveLength(15);
  });
  it('weak-spot papers use the given challenges', () => {
    const p = buildPaper(3, 'weak', ['bin-div3', 're-no-11']);
    expect(p.tasks.filter((t) => t.kind !== 'quiz').map((t) => 'challengeId' in t && t.challengeId).sort()).toEqual(['bin-div3', 're-no-11']);
  });
  for (const seed of [1, 2, 3, 4, 5]) {
    it(`model answers get full marks (seed ${seed})`, () => {
      const p = buildPaper(seed, 'full');
      const answers = Object.fromEntries(
        p.tasks.map((t) => {
          if (t.kind === 'quiz') return [t.id, { choice: t.answer }];
          const c = challengeById(t.challengeId)!;
          return [t.id, t.kind === 'regex' ? { text: c.regex!.answer } : t.kind === 'grammar' ? { text: c.grammar!.answer } : { machine: c.solution() }];
        }),
      );
      const res = markPaper(p, answers);
      expect(res.filter((r) => r.points !== r.max)).toEqual([]);
      expect(res.reduce((s, r) => s + r.points, 0)).toBe(maxPoints(p));
    });
  }
  it('empty answers score 0', () => {
    const p = buildPaper(9, 'quick');
    const res = markPaper(p, {});
    expect(res.every((r) => r.points === 0 && r.status === 'empty')).toBe(true);
    expect(topicLosses(res)[0].lost).toBeGreaterThan(0);
  });
  it('wrong machines show a counterexample, missing meanings cost 2 points', () => {
    const task = { kind: 'draw' as const, id: 't0', challengeId: 'bin-div3', topic: 'x', points: 10 };
    const wrong = emptyMachine('DFA', ['0', '1']);
    wrong.states.push({ id: 'a', name: 'a', x: 0, y: 0, start: true, accepting: true, meaning: 'all' });
    wrong.edges.push({ id: 'e', from: 'a', to: 'a', labels: ['0', '1'] });
    const r = markTask(task, { machine: wrong });
    expect(r.status).toBe('wrong');
    expect(r.counterexample).toBe('1');
    const sol = challengeById('bin-div3')!.solution();
    sol.states[0].meaning = '';
    expect(markTask(task, { machine: sol }).points).toBe(8);
  });
  it('grammar answers are marked on all short strings', () => {
    const task = { kind: 'grammar' as const, id: 't0', challengeId: 'cfg-0n1n', topic: 'x', points: 8 };
    expect(markTask(task, { text: 'S -> 0S1 | ε' }).points).toBe(8);
    expect(markTask(task, { text: 'S -> 0S1 | 01' }).counterexample).toBe('');
    expect(markTask(task, { text: 's -> 0' }).status).toBe('invalid');
  });
  it('regex answers are marked by meaning', () => {
    const task = { kind: 'regex' as const, id: 't0', challengeId: 're-ends-01', topic: 'x', points: 8 };
    expect(markTask(task, { text: '(0|1)*0 1' }).points).toBe(8);
    expect(markTask(task, { text: '(0|1)*' }).counterexample).toBe('');
    expect(markTask(task, { text: '(0' }).status).toBe('invalid');
  });
});
