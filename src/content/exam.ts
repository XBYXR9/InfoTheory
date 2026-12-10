// Exam Mode: building papers from the course content and marking answers.
import { Machine } from '../lib/types';
import { explainWrong, gradeEquivalence, gradeFA, GradeResult, Verdict } from '../lib/grader';
import { checkConstraints } from '../lib/constraints';
import { tryParse, thompson, foreignSymbol } from '../lib/regex';
import { equivalent } from '../lib/constructions';
import { pickN, rng } from '../lib/exam';
import { gradeGrammar, parseGrammar } from '../lib/cfg';
import { gradePDA } from '../lib/pda';
import { gradeTMCompute, gradeTMDecide } from '../lib/tm';
import { Challenge, challengeById, CHALLENGES, ChallengeGroupId, GROUPS } from './challenges';
import { LESSONS } from './lessons';

export type ExamTask =
  | { kind: 'draw'; id: string; challengeId: string; topic: string; points: number }
  | { kind: 'regex'; id: string; challengeId: string; topic: string; points: number }
  | { kind: 'grammar'; id: string; challengeId: string; topic: string; points: number }
  | { kind: 'quiz'; id: string; lessonId: string; topic: string; q: string; options: string[]; answer: number; why: string; points: number };

export interface ExamAnswer {
  machine?: Machine;
  text?: string;
  choice?: number;
}

export interface TaskResult {
  taskId: string;
  topic: string;
  points: number;
  max: number;
  status: 'correct' | 'wrong' | 'empty' | 'invalid';
  detail: string;
  counterexample?: string;
  verdict?: Verdict;
}

export type PaperLength = 'quick' | 'full' | 'weak';

export interface Paper {
  seed: number;
  length: PaperLength;
  minutes: number;
  tasks: ExamTask[];
}

const DRAW_POINTS = 10;
const REGEX_POINTS = 8;
const QUIZ_POINTS = 2;

const groupTitle = (g: ChallengeGroupId) => GROUPS.find((x) => x.id === g)?.title ?? g;

export interface QuizItem {
  lessonId: string;
  topic: string;
  q: string;
  options: string[];
  answer: number;
  why: string;
}

/** Every quiz question from every lesson, so the exam reuses them as a question bank. */
export function quizBank(): QuizItem[] {
  const out: QuizItem[] = [];
  for (const l of LESSONS)
    for (const s of l.steps)
      for (const b of s.blocks) if (b.t === 'quiz') out.push({ lessonId: l.id, topic: l.title, q: b.q, options: b.options, answer: b.answer, why: b.why });
  return out;
}

function taskFor(c: Challenge, i: number): ExamTask {
  if (c.grammar) return { kind: 'grammar', id: `t${i}`, challengeId: c.id, topic: groupTitle(c.group), points: REGEX_POINTS };
  return c.regex
    ? { kind: 'regex', id: `t${i}`, challengeId: c.id, topic: groupTitle(c.group), points: REGEX_POINTS }
    : { kind: 'draw', id: `t${i}`, challengeId: c.id, topic: groupTitle(c.group), points: DRAW_POINTS };
}

const inGroups = (...gs: ChallengeGroupId[]) => CHALLENGES.filter((c) => gs.includes(c.group));

/** Builds an exam paper. The same seed always gives the same paper. */
export function buildPaper(seed: number, length: PaperLength, focusChallengeIds: string[] = []): Paper {
  const rand = rng(seed);
  let picks: Challenge[];
  let quizzes: number;
  let minutes: number;
  if (length === 'weak') {
    const focus = focusChallengeIds.map((id) => challengeById(id)).filter((c): c is Challenge => !!c);
    picks = pickN(focus, 4, rand);
    quizzes = 4;
    minutes = 10 * picks.length + 5;
  } else if (length === 'quick') {
    picks = [
      ...pickN(inGroups('warmup', 'binary', 'balance'), 1, rand),
      ...pickN(inGroups('nfa', 'convert', 'and', 'or'), 1, rand),
      ...pickN(inGroups('regex', 'toregex'), 1, rand),
    ];
    quizzes = 4;
    minutes = 25;
  } else {
    picks = [
      ...pickN(inGroups('warmup', 'binary', 'balance'), 1, rand),
      ...pickN(inGroups('nfa'), 1, rand),
      ...pickN(inGroups('convert'), 1, rand),
      ...pickN(inGroups('and', 'or', 'pda', 'tm'), 1, rand),
      ...pickN(inGroups('regex'), 1, rand),
      ...pickN(inGroups('toregex'), 1, rand),
      ...pickN(inGroups('cfg'), 1, rand),
    ];
    quizzes = 8;
    minutes = 75;
  }
  const tasks: ExamTask[] = picks.map((c, i) => taskFor(c, i));
  for (const q of pickN(quizBank(), quizzes, rand)) tasks.push({ kind: 'quiz', id: `t${tasks.length}`, points: QUIZ_POINTS, ...q });
  return { seed, length, minutes, tasks };
}

export function maxPoints(p: Paper): number {
  return p.tasks.reduce((s, t) => s + t.points, 0);
}

function fromGrade(t: ExamTask, r: GradeResult, m: Machine): TaskResult {
  const base = { taskId: t.id, topic: t.topic, max: t.points };
  if (r.status === 'invalid') return { ...base, points: 0, status: 'invalid', detail: `Not a valid answer: ${r.issues[0]?.text ?? 'fix the machine'}` };
  if (r.status === 'wrong')
    return {
      ...base,
      points: 0,
      status: 'wrong',
      counterexample: r.counterexample,
      verdict: r.verdict,
      detail: explainWrong(r),
    };
  const missing = m.states.filter((s) => !s.meaning.trim()).length;
  if (missing)
    return { ...base, points: Math.max(0, t.points - 2), status: 'correct', detail: `Correct machine, but ${missing} state${missing > 1 ? 's have' : ' has'} no meaning note (-2: graders want to know what each state remembers).` };
  return { ...base, points: t.points, status: 'correct', detail: 'Correct, with a meaning for every state.' };
}

/** Marks one answer. */
export function markTask(t: ExamTask, a: ExamAnswer | undefined): TaskResult {
  const base = { taskId: t.id, topic: t.topic, max: t.points };
  if (t.kind === 'quiz') {
    if (a?.choice === undefined) return { ...base, points: 0, status: 'empty', detail: 'Not answered.' };
    return a.choice === t.answer
      ? { ...base, points: t.points, status: 'correct', detail: t.why }
      : { ...base, points: 0, status: 'wrong', detail: `The answer was "${t.options[t.answer]}". ${t.why}` };
  }
  const c = challengeById(t.challengeId)!;
  if (t.kind === 'grammar') {
    const text = a?.text?.trim();
    if (!text) return { ...base, points: 0, status: 'empty', detail: 'Not answered.' };
    let g;
    try {
      g = parseGrammar(text);
    } catch (e) {
      return { ...base, points: 0, status: 'invalid', detail: `Not a valid grammar: ${e instanceof Error ? e.message : e}` };
    }
    const r = gradeGrammar(g, c.predicate, c.alphabet, c.maxLen ?? 10);
    if (r.ok) return { ...base, points: t.points, status: 'correct', detail: `Correct on all ${r.checked.toLocaleString()} strings checked.` };
    return {
      ...base,
      points: 0,
      status: 'wrong',
      counterexample: r.counterexample,
      detail: r.generates ? 'Your grammar generates a string that is not in the language.' : 'Your grammar can not generate a string that is in the language.',
    };
  }
  if (t.kind === 'regex') {
    const text = a?.text?.trim();
    if (!text) return { ...base, points: 0, status: 'empty', detail: 'Not answered.' };
    const parsed = tryParse(text);
    if (!parsed.ok) return { ...base, points: 0, status: 'invalid', detail: `Not a valid regex: ${parsed.error}` };
    const stranger = foreignSymbol(parsed.regex, c.alphabet);
    if (stranger) return { ...base, points: 0, status: 'invalid', detail: `"${stranger}" is not in the alphabet.` };
    const r = equivalent(thompson(parsed.regex, c.alphabet), c.solution(), c.alphabet);
    if (r.equal) return { ...base, points: t.points, status: 'correct', detail: 'Correct: exactly the right language.' };
    return {
      ...base,
      points: 0,
      status: 'wrong',
      counterexample: r.counterexample,
      detail: r.acceptedBy === 'first' ? 'Your regex matches a string that is not in the language.' : 'Your regex misses a string that is in the language.',
    };
  }
  const m = a?.machine;
  if (!m || m.states.length === 0) return { ...base, points: 0, status: 'empty', detail: 'Nothing drawn.' };
  const broken = checkConstraints(m, c.constraints).map((i) => ({ ...i, level: 'error' as const }));
  if (broken.length) return fromGrade(t, { status: 'invalid', issues: broken }, m);
  const ref = c.reference?.();
  if (c.kind === 'TM')
    return fromGrade(t, (c.compute ? gradeTMCompute(m, c.compute.f, c.maxLen ?? 8, c.compute.anchored) : gradeTMDecide(m, c.predicate, c.maxLen ?? 8)) as GradeResult, m);
  if (c.kind === 'PDA') return fromGrade(t, gradePDA(m, c.predicate, c.maxLen ?? 10) as GradeResult, m);
  return fromGrade(t, ref ? gradeEquivalence(m, ref) : gradeFA(m, c.predicate, c.maxLen ?? 12), m);
}

export function markPaper(p: Paper, answers: Record<string, ExamAnswer>): TaskResult[] {
  return p.tasks.map((t) => markTask(t, answers[t.id]));
}

/** Points lost per topic, biggest loss first. */
export function topicLosses(results: TaskResult[]): { topic: string; lost: number; max: number }[] {
  const by = new Map<string, { lost: number; max: number }>();
  for (const r of results) {
    const e = by.get(r.topic) ?? { lost: 0, max: 0 };
    e.lost += r.max - r.points;
    e.max += r.max;
    by.set(r.topic, e);
  }
  return [...by.entries()].map(([topic, e]) => ({ topic, ...e })).sort((a, b) => b.lost - a.lost);
}
