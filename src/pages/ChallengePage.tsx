// One challenge: task + thinking prompt + hint ladder | editor | validation, test, grade.
import { useMemo, useState } from 'react';
import { Challenge, CHALLENGES, GROUPS, challengesInGroup } from '../content/challenges';
import { emptyMachine, Machine, cloneMachine } from '../lib/types';
import { validateFA } from '../lib/validate';
import { gradePDA, validatePDA } from '../lib/pda';
import { WordsCard, SymbolsPanel } from '../components/bits';
import PdaTestPanel from '../components/PdaTestPanel';
import TmTestPanel from '../components/TmTestPanel';
import { gradeTMCompute, gradeTMDecide, validateTM } from '../lib/tm';
import { explainWrong, gradeEquivalence, gradeFA, GradeResult, showString, VERDICT_LABEL } from '../lib/grader';
import { checkConstraints } from '../lib/constraints';
import { checkProduct, MergeProblem, pairGrid } from '../lib/merge';
import { allStrings } from '../lib/fa';
import { smallDFA } from '../content/dfaLibrary';
import { computeStars, isUnlocked } from '../lib/progressRules';
import AutomatonEditor, { Highlight } from '../components/AutomatonEditor';
import TestPanel from '../components/TestPanel';
import { IssuesList, MachineDemo, MeaningsTable, Modal, Rich, Stars } from '../components/bits';
import { Progress, useProgress } from '../store';
import { Nav } from '../App';

interface Part {
  key: 'A' | 'B' | 'C';
  label: string;
  /** the language this tab grades, in words ("starts with 1") */
  lang: string;
  /** progress key: the main challenge id for the final part, `${id}#A` / `${id}#B` for sub-parts */
  pid: string;
  predicate: (w: string) => boolean;
  solution: () => Machine;
  examples: { yes: string[]; no: string[] };
}

function partsOf(c: Challenge): Part[] {
  const main: Part = { key: 'C', label: c.product ? 'Combined' : c.title, lang: c.title, pid: c.id, predicate: c.predicate, solution: c.solution, examples: c.examples };
  if (!c.product) return [main];
  const A = smallDFA(c.product.a), B = smallDFA(c.product.b);
  const ex = (pred: (w: string) => boolean) => {
    const yes: string[] = [], no: string[] = [];
    for (const w of allStrings(['0', '1'], 4)) {
      const show = w === '' ? 'ε' : w;
      if (pred(w)) { if (yes.length < 3) yes.push(show); } else if (no.length < 3) no.push(show);
    }
    return { yes, no };
  };
  return [
    { key: 'A', label: `A: ${A.title}`, lang: A.title, pid: `${c.id}#A`, predicate: A.predicate, solution: A.machine, examples: ex(A.predicate) },
    { key: 'B', label: `B: ${B.title}`, lang: B.title, pid: `${c.id}#B`, predicate: B.predicate, solution: B.machine, examples: ex(B.predicate) },
    { ...main, label: `Combined (${c.product.op.toUpperCase()})` },
  ];
}

const looksLikePair = (name: string) => /^\(.+,.+\)$/.test(name.trim());

export default function ChallengePage({ challenge: c, nav }: { challenge: Challenge; nav: Nav }) {
  const { challenge: getP, patchChallenge, addMistake, progress } = useProgress();
  const p = getP(c.id);
  const parts = useMemo(() => partsOf(c), [c]);
  const [active, setActive] = useState<Part['key']>(() => parts.find((x) => !getP(x.pid).solved)?.key ?? parts[parts.length - 1].key);
  const part = parts.find((x) => x.key === active)!;
  const pp = getP(part.pid);
  const [drafts, setDrafts] = useState<Record<string, Machine>>(() =>
    Object.fromEntries(parts.map((x) => [x.key, getP(x.pid).draft ? cloneMachine(getP(x.pid).draft!) : emptyMachine(c.kind, c.alphabet)])),
  );
  const machine = drafts[active];
  const [hl, setHl] = useState<Highlight | null>(null);
  const [results, setResults] = useState<Record<string, GradeResult | null>>({});
  const result = results[active] ?? null;
  /** In tab A or B, did they draw the machine for the WHOLE task instead? */
  const drewCombined = useMemo(
    () => !!c.product && active !== 'C' && result?.status === 'wrong' && gradeFA(machine, c.predicate, 8).status === 'correct',
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [result],
  );
  const [play, setPlay] = useState<{ w: string; nonce: number } | null>(null);
  const [confirmSolution, setConfirmSolution] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [viewKey, setViewKey] = useState(0);
  const [mergeProblems, setMergeProblems] = useState<MergeProblem[] | null>(null);
  const issues = useMemo(() => {
    const base = [...(c.kind === 'TM' ? validateTM(machine) : c.kind === 'PDA' ? validatePDA(machine) : validateFA(machine)), ...checkConstraints(machine, c.constraints)];
    // in a full product grid, unreachable pairs are normal
    return c.product && active === 'C' ? base.map((i) => (i.text.endsWith('can never be reached from the start state.') ? { ...i, level: 'info' as const, text: i.text + ' (fine in a product grid)' } : i)) : base;
  }, [machine, c, active]);
  const reference = useMemo(() => c.reference?.(), [c]);
  const subSolved = parts.filter((x) => x.key !== 'C').every((x) => getP(x.pid).solved);
  const locked = active === 'C' && !!c.product && !subSolved;

  const change = (m: Machine) => {
    setDrafts((d) => ({ ...d, [active]: m }));
    setResults((r) => ({ ...r, [active]: null }));
    setMergeProblems(null);
    patchChallenge(part.pid, { draft: m });
  };

  const grade = () => {
    const broken = checkConstraints(machine, c.constraints).map((i) => ({ ...i, level: 'error' as const }));
    const r: GradeResult = broken.length
      ? { status: 'invalid', issues: broken }
      : reference && active === 'C'
        ? gradeEquivalence(machine, reference)
        : c.kind === 'TM'
          ? ((c.compute ? gradeTMCompute(machine, c.compute.f, c.maxLen ?? 8, c.compute.anchored) : gradeTMDecide(machine, part.predicate, c.maxLen ?? 8)) as GradeResult)
          : c.kind === 'PDA'
          ? (gradePDA(machine, part.predicate, c.maxLen ?? 10) as GradeResult)
          : gradeFA(machine, part.predicate, c.maxLen ?? 12);
    setResults((x) => ({ ...x, [active]: r }));
    if (r.status === 'wrong') {
      patchChallenge(part.pid, { attempts: pp.attempts + 1 });
      addMistake({ challengeId: c.id, title: parts.length > 1 ? `${c.title} (${part.label})` : c.title, counterexample: r.counterexample, verdict: r.verdict, trace: r.trace });
    } else if (r.status === 'correct') {
      if (part.key === 'C') {
        const stars = computeStars(p.hintsUsed, p.solutionShown);
        patchChallenge(c.id, { attempts: p.attempts + 1, solved: true, stars: Math.max(p.stars, stars) });
      } else {
        patchChallenge(part.pid, { attempts: pp.attempts + 1, solved: true });
      }
    }
  };

  const startFromGrid = () => {
    if (!c.product) return;
    change(pairGrid(drafts.A, drafts.B));
    setViewKey((k) => k + 1);
  };
  const checkMerge = () => c.product && setMergeProblems(checkProduct(machine, drafts.A, drafts.B, c.product.op));

  const group = challengesInGroup(c.group);
  const idx = group.findIndex((x) => x.id === c.id);
  const next = group[idx + 1];
  const nextOpen = next && isUnlocked(idx + 1, group.map((g) => progress.challenges[g.id]?.solved ?? false));
  const solution = useMemo(() => part.solution(), [part]);
  const libId = c.group === 'convert' ? c.id.replace(/^convert-/, '') : null;
  const problemStates = useMemo(() => new Set((mergeProblems ?? []).map((m) => ('stateId' in m ? m.stateId : '')).filter(Boolean)), [mergeProblems]);

  // exam-style marking for product constructions
  const checklist =
    c.product && result?.status === 'correct' && active === 'C'
      ? [
          { ok: true, text: 'Drew both small DFAs first, and they are correct' },
          {
            ok: [drafts.A, drafts.B, machine].every((m) => m.states.every((s) => s.meaning.trim())),
            text: 'Every state in all three machines has a meaning note',
          },
          { ok: machine.states.every((s) => looksLikePair(s.name)), text: 'Combined states are named as pairs, like (p,q)' },
          { ok: true, text: `Remember to write the rule: (p,q) on a goes to (δ1(p,a), δ2(q,a)); accept when ${c.product.op === 'and' ? 'both accept' : 'at least one accepts'}` },
        ]
      : null;

  return (
    <div className="challenge-page">
      <aside className="panel left">
        <button className="link small" onClick={() => nav({ name: 'challenges' })}>← All challenges</button>
        <h2>{c.title}</h2>
        <div className="row"><Stars n={p.stars} />{p.solved && <span className="pill ok">solved</span>}</div>
        <div className="card">
          <div className="card-title">📝 Task</div>
          <Rich text={c.task} />
          {c.compute ? (
            <div className="examples small io-pairs">
              {c.examples.yes.map((w) => <span key={w} className="mono">{w} ↦ {c.compute!.f(w === 'ε' ? '' : w) || '(blank)'}</span>)}
            </div>
          ) : (
            <div className="examples small">
              {parts.length > 1 && <div className="muted">Examples for the tab you are on ({part.key === 'C' ? 'the whole task' : `DFA ${part.key}: ${part.lang}`}):</div>}
              <div><span className="pill ok">in</span> {part.examples.yes.join(', ')}</div>
              <div><span className="pill bad">not in</span> {part.examples.no.join(', ')}</div>
            </div>
          )}
        </div>
        {reference && (
          <div className="card">
            <div className="card-title">🔮 The NFA to convert</div>
            <MachineDemo machine={reference} height={190} />
            {libId && <button className="link small" onClick={() => nav({ name: 'subsetLab', id: libId })}>Practise this one in the Subset Construction Lab →</button>}
          </div>
        )}
        <SymbolsPanel text={[c.task, c.think, ...c.hints].join(' ')} />
        <div className="card think">
          <div className="card-title">🤔 What do I need to remember?</div>
          <Rich text={c.think} />
        </div>
        <div className="card">
          <div className="card-title">🪜 Hints</div>
          {c.hints.slice(0, p.hintsUsed).map((h, i) => (
            <div key={i} className="hint"><span className="hint-n">{i + 1}</span><Rich text={h} /></div>
          ))}
          {p.hintsUsed < 3 ? (
            <button onClick={() => patchChallenge(c.id, { hintsUsed: p.hintsUsed + 1 })}>
              Show hint {p.hintsUsed + 1} of 3 {p.hintsUsed === 2 && !p.solved ? '(costs a star ⭐)' : ''}
            </button>
          ) : (
            <div className="muted small">That was the last hint.</div>
          )}
        </div>
        <div className="card tip">
          <div className="card-title">🎓 What to write in the exam</div>
          <Rich text={c.examTip} />
        </div>
        {c.words && <WordsCard words={c.words} />}
        <div className="row">
          <button onClick={() => (p.solutionShown || p.solved || part.key !== 'C' ? setShowSolution(true) : setConfirmSolution(true))}>
            👀 Show solution{parts.length > 1 ? ` (${part.key === 'C' ? 'combined' : 'DFA ' + part.key})` : ''}
          </button>
          <button className="link small" onClick={() => change(emptyMachine(c.kind, c.alphabet))}>Start over</button>
        </div>
      </aside>

      <main className="center">
        {parts.length > 1 && (
          <div className="part-tabs">
            {parts.map((x) => {
              const done = x.key === 'C' ? p.solved : getP(x.pid).solved;
              return (
                <button key={x.key} className={`part-tab ${x.key === active ? 'on' : ''}`} onClick={() => { setActive(x.key); setHl(null); setMergeProblems(null); }}>
                  {done ? '✅' : x.key === 'C' && !subSolved ? '🔒' : '✏️'} {x.label}
                </button>
              );
            })}
          </div>
        )}
        {parts.length > 1 && part.key !== 'C' && !locked && (
          <div className="msg info small part-banner">
            ✏️ This tab is only <strong>DFA {part.key}</strong>: the strings that <strong>{part.lang}</strong>. Ignore the other condition here; it gets its own tab, and the Combined tab glues both together.
          </div>
        )}
        {locked ? (
          <div className="locked-part">
            <div className="big">🔒 Draw both small machines first</div>
            <p className="muted">Exam graders look for DFA A and DFA B before the product. Solve tabs A and B, then come back here and build the grid of pairs.</p>
          </div>
        ) : (
          <AutomatonEditor
            key={active}
            value={machine}
            onChange={change}
            highlight={hl ?? (problemStates.size ? { active: [...problemStates], edges: [] } : null)}
            issues={issues}
            historyKey={`${c.id}-${active}-${viewKey}`}
          />
        )}
      </main>

      <aside className="panel right">
        {c.product && active === 'C' && !locked && (
          <div className="card">
            <div className="card-title">🧱 Product helper</div>
            <p className="small muted">Uses YOUR DFA A and DFA B.</p>
            <div className="row">
              <button onClick={startFromGrid}>Start from the pair grid</button>
              <button onClick={checkMerge} disabled={!machine.states.length}>Check my arrows</button>
            </div>
            {mergeProblems && mergeProblems.length === 0 && <div className="msg ok">Every pair, arrow, start and accepting state follows the product rules. 👌</div>}
            {mergeProblems && mergeProblems.length > 0 && (
              <div className="merge-problems">
                <div className="msg warn">{mergeProblems.length} thing{mergeProblems.length > 1 ? 's' : ''} to fix (glowing states):</div>
                {mergeProblems.slice(0, 6).map((m, i) => <div key={i} className="small problem">• {m.text}</div>)}
                {mergeProblems.length > 6 && <div className="muted small">...and {mergeProblems.length - 6} more</div>}
              </div>
            )}
            <button className="link small" onClick={() => nav({ name: 'mergeLab', challengeId: c.id })}>Open these two DFAs in the Merge Lab →</button>
          </div>
        )}
        {!locked && (
          <>
            <div className="card">
              <div className="card-title">🔎 Live check</div>
              <IssuesList issues={issues} />
            </div>
            {c.kind === 'TM' ? (
              <TmTestPanel machine={machine} onHighlight={setHl} request={play} suggestions={[...part.examples.yes.slice(0, 2), ...part.examples.no.slice(0, 2)]} showOutput={!!c.compute} />
            ) : c.kind === 'PDA' ? (
              <PdaTestPanel machine={machine} onHighlight={setHl} request={play} suggestions={[...part.examples.yes.slice(0, 2), ...part.examples.no.slice(0, 2)]} />
            ) : (
              <TestPanel machine={machine} onHighlight={setHl} request={play} suggestions={[...part.examples.yes.slice(0, 2), ...part.examples.no.slice(0, 2)]} />
            )}
            <button className="primary big-btn" onClick={grade} disabled={!machine.states.length}>
              🎯 Grade {parts.length > 1 ? (part.key === 'C' ? 'the combined machine' : `DFA ${part.key} (${part.lang})`) : 'my machine'}
            </button>
          </>
        )}
        {result && !locked && (
          <div className="card grade">
            {result.status === 'invalid' && (
              <>
                <div className="msg error">Fix these first, then grade again:</div>
                {result.issues.map((i, k) => <div key={k} className="small">• {i.text}</div>)}
              </>
            )}
            {result.status === 'wrong' && (
              <>
                <div className="card-title">Not yet! Here is a string that breaks it 🔍</div>
                <div className="counterexample mono">{showString(result.counterexample)}</div>
                <div className={`msg ${result.verdict === 'wrongly-accepted' ? 'warn' : 'error'}`}>{VERDICT_LABEL[result.verdict]}</div>
                {parts.length > 1 && part.key !== 'C' && (
                  <p className="small">Tab {part.key} checks only <strong>{part.lang}</strong>, so "the language" below means only that, not the whole task.</p>
                )}
                {drewCombined && (
                  <div className="msg warn small">🤔 Your drawing is a correct machine for the WHOLE task. It belongs in the <strong>Combined</strong> tab. Here, draw a smaller DFA for just "{part.lang}".</div>
                )}
                <p className="small">{explainWrong(result)}</p>
                {result.expected !== undefined && result.got !== undefined && (
                  <div className="small mono">expected: {result.expected || '(blank)'}<br />yours: {result.got || '(blank)'}</div>
                )}
                <div className="small">Your machine's path:</div>
                <div className="trace mono">{result.trace}</div>
                <p className="small muted">This is the shortest string where your machine and the language disagree (checked in order of length).</p>
                <button onClick={() => setPlay({ w: result.counterexample, nonce: Date.now() })}>▶ Watch it run</button>
              </>
            )}
            {result.status === 'correct' && (
              <>
                <div className="card-title">
                  {Number.isFinite(result.checked)
                    ? `🎉 Correct! Checked all ${result.checked.toLocaleString()} strings up to length ${result.maxLen}.`
                    : '🎉 Correct! Your DFA is exactly equivalent to the NFA (checked for ALL strings, not just short ones).'}
                </div>
                {part.key === 'C' && <Stars n={computeStars(p.hintsUsed, p.solutionShown)} />}
                {checklist && (
                  <div className="checklist">
                    <div className="small"><strong>Exam marking:</strong></div>
                    {checklist.map((x, i) => <div key={i} className={`small ${x.ok ? 'ok-line' : 'bad-line'}`}>{x.ok ? '✅' : '⚠️'} {x.text}</div>)}
                  </div>
                )}
                <div className="small">Your write-up (this is what earns marks):</div>
                <MeaningsTable machine={machine} />
                {part.key !== 'C' && (
                  <button className="primary" onClick={() => { const nx = parts.find((x) => x.key !== 'C' && !getP(x.pid).solved && x.key !== part.key); setActive(nx ? nx.key : 'C'); }}>
                    Next part →
                  </button>
                )}
                {part.key === 'C' && next && nextOpen && <button className="primary" onClick={() => nav({ name: 'challenge', id: next.id })}>Next: {next.title} →</button>}
                {part.key === 'C' && !next && <button onClick={() => nav({ name: 'challenges' })}>Back to the list</button>}
              </>
            )}
          </div>
        )}
      </aside>

      {confirmSolution && (
        <Modal title="Peek at the solution?" onClose={() => setConfirmSolution(false)}>
          <p>Looking at the solution costs one star ⭐ for this challenge. Sure?</p>
          <p className="muted small">Tip: try the next hint first. Struggling a bit is how it sticks.</p>
          <div className="row">
            <button className="primary" onClick={() => { patchChallenge(c.id, { solutionShown: true }); setConfirmSolution(false); setShowSolution(true); }}>Yes, show me</button>
            <button onClick={() => setConfirmSolution(false)}>Keep trying</button>
          </div>
        </Modal>
      )}
      {showSolution && (
        <Modal title={`Solution: ${parts.length > 1 ? part.label : c.title}`} onClose={() => setShowSolution(false)} wide>
          {part.key !== 'C' && <p className="small muted">Peeking at a small sub-DFA is free. Only the combined solution costs a star.</p>}
          <MachineDemo machine={solution} tryStrings={[...part.examples.yes.slice(0, 3), ...part.examples.no.slice(0, 3)]} height={330} />
          <MeaningsTable machine={solution} />
          <div className="row">
            <button onClick={() => { change(cloneMachine(solution)); setViewKey((k) => k + 1); setShowSolution(false); }}>Copy into my editor</button>
            <button onClick={() => setShowSolution(false)}>Close</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

export function ChallengeList({ nav }: { nav: Nav }) {
  const { progress } = useProgress();
  const groups = [...new Set(CHALLENGES.map((c) => c.group))];
  return <ChallengeGroups nav={nav} groups={groups} progress={progress} />;
}

function ChallengeGroups({ nav, progress }: { nav: Nav; groups: string[]; progress: Progress }) {
  return (
    <div className="page">
      <h1>🏋️ Challenges</h1>
      <p className="muted">Each challenge: read the task, ask "what do I need to remember?", draw, test, grade. Hints are free until the last one.</p>
      {GROUPS.map((g) => {
        const list = challengesInGroup(g.id);
        const solved = list.map((c) => progress.challenges[c.id]?.solved ?? false);
        const stars = list.reduce((s, c) => s + (progress.challenges[c.id]?.stars ?? 0), 0);
        return (
          <section key={g.id} className="group">
            <div className="group-head">
              <h2>{g.emoji} {g.title}</h2>
              <span className="muted">{stars} / {list.length * 3} ★</span>
            </div>
            <p className="muted small">{g.blurb}</p>
            <div className="tiles">
              {list.map((c, i) => {
                const open = isUnlocked(i, solved);
                const cp = progress.challenges[c.id];
                return (
                  <button key={c.id} className={`tile ${open ? '' : 'locked'} ${cp?.solved ? 'done' : ''}`} disabled={!open} onClick={() => nav({ name: 'challenge', id: c.id })}>
                    <div className="tile-n">{i + 1}</div>
                    <div className="tile-title">{open ? c.title : '🔒 ' + c.title}</div>
                    <Stars n={cp?.stars ?? 0} />
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
      <section className="group coming">
        <h2>🚧 Coming next</h2>
        <p className="muted small">Bug hunts, PDAs, Turing machines, grammars, graphs and reductions. See the roadmap on the home screen.</p>
      </section>
    </div>
  );
}
