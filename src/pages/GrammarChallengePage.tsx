// A grammar design challenge: write a CFG, try strings with parse trees, grade on all short strings.
import { useMemo, useState } from 'react';
import { Challenge, challengesInGroup } from '../content/challenges';
import { gradeGrammar, leftmostDerivation, parseTrees } from '../lib/cfg';
import { showString } from '../lib/grader';
import { computeStars, isUnlocked } from '../lib/progressRules';
import { Modal, Rich, Stars, SymbolsPanel } from '../components/bits';
import { GrammarBox, ParseTreeView, useGrammar } from '../components/grammar';
import { useProgress } from '../store';
import { Nav } from '../App';

type Result = { status: 'correct'; checked: number } | { status: 'wrong'; counterexample: string; generates: boolean } | { status: 'error'; text: string };

export default function GrammarChallengePage({ challenge: c, nav }: { challenge: Challenge; nav: Nav }) {
  const { challenge: getP, patchChallenge, addMistake, progress } = useProgress();
  const p = getP(c.id);
  const [text, setText] = useState(p.text ?? '');
  const [result, setResult] = useState<Result | null>(null);
  const [probe, setProbe] = useState('');
  const [confirmSolution, setConfirmSolution] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const { g, error } = useGrammar(text);
  const tree = useMemo(() => (g && [...probe].every((x) => c.alphabet.includes(x)) ? parseTrees(g, probe, 1)[0] ?? null : null), [g, probe, c.alphabet]);

  const edit = (t: string) => {
    setText(t);
    setResult(null);
    patchChallenge(c.id, { text: t });
  };
  const grade = () => {
    if (!g) return setResult({ status: 'error', text: error ?? 'Write a grammar first.' });
    const r = gradeGrammar(g, c.predicate, c.alphabet, c.maxLen ?? 10);
    if (r.ok) {
      setResult({ status: 'correct', checked: r.checked });
      patchChallenge(c.id, { attempts: p.attempts + 1, solved: true, stars: Math.max(p.stars, computeStars(p.hintsUsed, p.solutionShown)) });
    } else {
      setResult({ status: 'wrong', counterexample: r.counterexample, generates: r.generates });
      patchChallenge(c.id, { attempts: p.attempts + 1 });
      addMistake({ challengeId: c.id, title: c.title, counterexample: r.counterexample, verdict: r.generates ? 'wrongly-accepted' : 'wrongly-rejected', trace: text.replace(/\n/g, '; ') });
    }
  };

  const group = challengesInGroup(c.group);
  const idx = group.findIndex((x) => x.id === c.id);
  const next = group[idx + 1];
  const nextOpen = next && isUnlocked(idx + 1, group.map((x) => progress.challenges[x.id]?.solved ?? false));
  const inL = c.predicate(probe);

  return (
    <div className="challenge-page regex">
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
        <SymbolsPanel text={[c.task, c.think, ...c.hints].join(' ')} />
        <div className="card think">
          <div className="card-title">🤔 What do I need to remember?</div>
          <Rich text={c.think} />
        </div>
        <div className="card">
          <div className="card-title">🪜 Hints</div>
          {c.hints.slice(0, p.hintsUsed).map((h, i) => <div key={i} className="hint"><span className="hint-n">{i + 1}</span><Rich text={h} /></div>)}
          {p.hintsUsed < 3 ? (
            <button onClick={() => patchChallenge(c.id, { hintsUsed: p.hintsUsed + 1 })}>Show hint {p.hintsUsed + 1} of 3 {p.hintsUsed === 2 && !p.solved ? '(costs a star ⭐)' : ''}</button>
          ) : <div className="muted small">That was the last hint.</div>}
        </div>
        <div className="card tip">
          <div className="card-title">🎓 What to write in the exam</div>
          <Rich text={c.examTip} />
        </div>
        <button onClick={() => (p.solutionShown || p.solved ? setShowSolution(true) : setConfirmSolution(true))}>👀 Show solution</button>
      </aside>

      <main className="center regex-center">
        <div className="card">
          <div className="card-title">🌳 Your grammar</div>
          <GrammarBox value={text} onChange={edit} placeholder={"S → ...\nA → ..."} />
        </div>
        {g && (
          <div className="card">
            <div className="card-title">🔍 Try a string</div>
            <div className="row">
              <input className="mono" value={probe} onChange={(e) => setProbe(e.target.value.replace(/\s/g, ''))} placeholder="string (empty = ε)" />
              {tree ? <span className="pill ok">your grammar generates it</span> : <span className="pill bad">your grammar can not generate it</span>}
              <span className={`pill ${inL ? 'ok' : 'bad'}`}>it is {inL ? '' : 'NOT '}in the language</span>
            </div>
            {tree && (
              <>
                <ParseTreeView tree={tree} />
                <div className="small mono derivation">{leftmostDerivation(tree).join(' ⇒ ')}</div>
              </>
            )}
          </div>
        )}
      </main>

      <aside className="panel right">
        <button className="primary big-btn" onClick={grade} disabled={!text.trim()}>🎯 Grade my grammar</button>
        {result && (
          <div className="card grade">
            {result.status === 'error' && <div className="msg error">{result.text}</div>}
            {result.status === 'wrong' && (
              <>
                <div className="card-title">Not yet! Here is a string that breaks it 🔍</div>
                <div className="counterexample mono">{showString(result.counterexample)}</div>
                <div className={`msg ${result.generates ? 'warn' : 'error'}`}>
                  {result.generates ? 'Your grammar GENERATES it, but it is not in the language.' : 'Your grammar can NOT generate it, but it is in the language.'}
                </div>
                <button onClick={() => setProbe(result.counterexample)}>Try it in the panel</button>
              </>
            )}
            {result.status === 'correct' && (
              <>
                <div className="card-title">🎉 Correct on all {result.checked.toLocaleString()} strings up to length {c.maxLen ?? 10}!</div>
                <Stars n={computeStars(p.hintsUsed, p.solutionShown)} />
                <p className="small muted">For grammars no program can check ALL lengths (equivalence of CFGs is undecidable!), so we test every short string.</p>
                {next && nextOpen && <button className="primary" onClick={() => nav({ name: 'challenge', id: next.id })}>Next: {next.title} →</button>}
                {!next && <button onClick={() => nav({ name: 'challenges' })}>Back to the list</button>}
              </>
            )}
          </div>
        )}
        <div className="card">
          <div className="card-title">📖 Grammar cheat sheet</div>
          <div className="small cheat">
            <div><span className="mono">S → 0S1</span> wrap: one symbol each side</div>
            <div><span className="mono">S → SS</span> glue two pieces</div>
            <div><span className="mono">S → A | B</span> either kind</div>
            <div><span className="mono">S → ε</span> stop (empty)</div>
            <div className="muted">Tip: test the empty string and the shortest strings first.</div>
          </div>
        </div>
        <button className="link small" onClick={() => nav({ name: 'grammarLab' })}>Open the Grammar Lab (ambiguity, CNF) →</button>
      </aside>

      {confirmSolution && (
        <Modal title="Peek at the solution?" onClose={() => setConfirmSolution(false)}>
          <p>Looking at the solution costs one star ⭐ for this challenge. Sure?</p>
          <div className="row">
            <button className="primary" onClick={() => { patchChallenge(c.id, { solutionShown: true }); setConfirmSolution(false); setShowSolution(true); }}>Yes, show me</button>
            <button onClick={() => setConfirmSolution(false)}>Keep trying</button>
          </div>
        </Modal>
      )}
      {showSolution && (
        <Modal title={`Solution: ${c.title}`} onClose={() => setShowSolution(false)}>
          <pre className="mono big">{c.grammar!.answer.replace(/->/g, '→')}</pre>
          <p className="small"><Rich text={c.hints[1]} /></p>
          <div className="row">
            <button onClick={() => { edit(c.grammar!.answer.replace(/->/g, '→')); setShowSolution(false); }}>Copy into my answer</button>
            <button onClick={() => setShowSolution(false)}>Close</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
