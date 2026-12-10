// One challenge: task + thinking prompt + hint ladder | editor | validation, test, grade.
import { useMemo, useState } from 'react';
import { Challenge, CHALLENGES, GROUPS, challengesInGroup } from '../content/challenges';
import { emptyMachine, Machine, cloneMachine } from '../lib/types';
import { validateFA } from '../lib/validate';
import { explainWrong, gradeEquivalence, gradeFA, GradeResult, showString } from '../lib/grader';
import { checkConstraints } from '../lib/constraints';
import { computeStars, isUnlocked } from '../lib/progressRules';
import AutomatonEditor, { Highlight } from '../components/AutomatonEditor';
import TestPanel from '../components/TestPanel';
import { IssuesList, MachineDemo, MeaningsTable, Modal, Rich, Stars } from '../components/bits';
import { Progress, useProgress } from '../store';
import { Nav } from '../App';

export default function ChallengePage({ challenge: c, nav }: { challenge: Challenge; nav: Nav }) {
  const { challenge: getP, patchChallenge, addMistake, progress } = useProgress();
  const p = getP(c.id);
  const [machine, setMachine] = useState<Machine>(() => (p.draft ? cloneMachine(p.draft) : emptyMachine(c.kind, c.alphabet)));
  const [hl, setHl] = useState<Highlight | null>(null);
  const [result, setResult] = useState<GradeResult | null>(null);
  const [play, setPlay] = useState<{ w: string; nonce: number } | null>(null);
  const [confirmSolution, setConfirmSolution] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [viewKey, setViewKey] = useState(0);
  const issues = useMemo(() => [...validateFA(machine), ...checkConstraints(machine, c.constraints)], [machine, c]);
  const reference = useMemo(() => c.reference?.(), [c]);

  const change = (m: Machine) => {
    setMachine(m);
    setResult(null);
    patchChallenge(c.id, { draft: m });
  };

  const grade = () => {
    const broken = checkConstraints(machine, c.constraints).map((i) => ({ ...i, level: 'error' as const }));
    const r: GradeResult = broken.length
      ? { status: 'invalid', issues: broken }
      : reference
        ? gradeEquivalence(machine, reference)
        : gradeFA(machine, c.predicate, c.maxLen ?? 12);
    setResult(r);
    if (r.status === 'wrong') {
      patchChallenge(c.id, { attempts: p.attempts + 1 });
      addMistake({ challengeId: c.id, title: c.title, counterexample: r.counterexample, verdict: r.verdict, trace: r.trace });
    } else if (r.status === 'correct') {
      const stars = computeStars(p.hintsUsed, p.solutionShown);
      patchChallenge(c.id, { attempts: p.attempts + 1, solved: true, stars: Math.max(p.stars, stars) });
    }
  };

  const group = challengesInGroup(c.group);
  const idx = group.findIndex((x) => x.id === c.id);
  const next = group[idx + 1];
  const nextOpen = next && isUnlocked(idx + 1, group.map((g) => progress.challenges[g.id]?.solved ?? false));
  const solution = useMemo(() => c.solution(), [c]);
  const libId = c.group === 'convert' ? c.id.replace(/^convert-/, '') : null;

  return (
    <div className="challenge-page">
      <aside className="panel left">
        <button className="link small" onClick={() => nav({ name: 'challenges' })}>← All challenges</button>
        <h2>{c.title}</h2>
        <div className="row"><Stars n={p.stars} />{p.solved && <span className="pill ok">solved</span>}</div>
        <div className="card">
          <div className="card-title">📝 Task</div>
          <Rich text={c.task} />
          <div className="examples small">
            <div><span className="pill ok">in</span> {c.examples.yes.join(', ')}</div>
            <div><span className="pill bad">not in</span> {c.examples.no.join(', ')}</div>
          </div>
        </div>
        {reference && (
          <div className="card">
            <div className="card-title">🔮 The NFA to convert</div>
            <MachineDemo machine={reference} height={190} />
            {libId && <button className="link small" onClick={() => nav({ name: 'subsetLab', id: libId })}>Practise this one in the Subset Construction Lab →</button>}
          </div>
        )}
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
        <div className="row">
          <button onClick={() => (p.solutionShown || p.solved ? setShowSolution(true) : setConfirmSolution(true))}>👀 Show solution</button>
          <button className="link small" onClick={() => change(emptyMachine(c.kind, c.alphabet))}>Start over</button>
        </div>
      </aside>

      <main className="center">
        <AutomatonEditor value={machine} onChange={change} highlight={hl} issues={issues} historyKey={`${c.id}-${viewKey}`} />
      </main>

      <aside className="panel right">
        <div className="card">
          <div className="card-title">🔎 Live check</div>
          <IssuesList issues={issues} />
        </div>
        <TestPanel machine={machine} onHighlight={setHl} request={play} suggestions={[...c.examples.yes.slice(0, 2), ...c.examples.no.slice(0, 2)]} />
        <button className="primary big-btn" onClick={grade} disabled={!machine.states.length}>
          🎯 Grade my machine
        </button>
        {result && (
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
                <div className={`msg ${result.verdict === 'wrongly-accepted' ? 'warn' : 'error'}`}>
                  {result.verdict === 'wrongly-accepted' ? 'Wrongly ACCEPTED' : 'Wrongly REJECTED'}
                </div>
                <p className="small">{explainWrong(result)}</p>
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
                <Stars n={computeStars(p.hintsUsed, p.solutionShown)} />
                <div className="small">Your write-up (this is what earns marks):</div>
                <MeaningsTable machine={machine} />
                {next && nextOpen && <button className="primary" onClick={() => nav({ name: 'challenge', id: next.id })}>Next: {next.title} →</button>}
                {!next && <button onClick={() => nav({ name: 'challenges' })}>Back to the list</button>}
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
        <Modal title={`Solution: ${c.title}`} onClose={() => setShowSolution(false)} wide>
          <MachineDemo machine={solution} tryStrings={[...c.examples.yes.slice(0, 3), ...c.examples.no.slice(0, 3)]} height={330} />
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
        <p className="muted small">Product AND/OR, binary multiples, prefix balance, bug hunts, PDAs, Turing machines, grammars, graphs and reductions. See the roadmap on the home screen.</p>
      </section>
    </div>
  );
}
