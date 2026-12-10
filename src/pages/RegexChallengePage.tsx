// A regex challenge: type a regular expression, see it as an NFA, grade it by exact equivalence.
import { useMemo, useRef, useState } from 'react';
import { Challenge, challengesInGroup } from '../content/challenges';
import { parseRegex, show, thompson, tryParse, foreignSymbol } from '../lib/regex';
import { equivalent } from '../lib/constructions';
import { accepts } from '../lib/fa';
import { showString } from '../lib/grader';
import { computeStars, isUnlocked } from '../lib/progressRules';
import { MachineDemo, Modal, Rich, Stars, SymbolsPanel } from '../components/bits';
import { useProgress } from '../store';
import { Nav } from '../App';

type Result =
  | { status: 'correct' }
  | { status: 'wrong'; counterexample: string; matchesButShouldNot: boolean }
  | { status: 'error'; text: string };

const KEYS = ['0', '1', '∪', '*', '(', ')', 'ε', '+'];

export default function RegexChallengePage({ challenge: c, nav }: { challenge: Challenge; nav: Nav }) {
  const { challenge: getP, patchChallenge, addMistake, progress } = useProgress();
  const p = getP(c.id);
  const [text, setText] = useState(p.text ?? '');
  const [result, setResult] = useState<Result | null>(null);
  const [probe, setProbe] = useState('');
  const [confirmSolution, setConfirmSolution] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const parsed = useMemo(() => (text.trim() ? tryParse(text) : null), [text]);
  const stranger = parsed?.ok ? foreignSymbol(parsed.regex, c.alphabet) : null;
  const nfa = useMemo(() => (parsed?.ok && !stranger ? thompson(parsed.regex, c.alphabet) : null), [parsed, stranger, c.alphabet]);
  const truth = useMemo(() => c.solution(), [c]);
  const fromDFA = useMemo(() => c.regex?.fromDFA?.(), [c]);

  const edit = (raw: string) => {
    const t = raw.replace(/\|/g, '∪');
    setText(t);
    setResult(null);
    patchChallenge(c.id, { text: t });
  };
  const insert = (k: string) => {
    const el = input.current;
    const at = el?.selectionStart ?? text.length;
    const next = text.slice(0, at) + k + text.slice(el?.selectionEnd ?? at);
    edit(next);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(at + k.length, at + k.length);
    });
  };

  const grade = () => {
    if (!parsed) return setResult({ status: 'error', text: 'Type a regular expression first.' });
    if (!parsed.ok) return setResult({ status: 'error', text: parsed.error });
    if (stranger) return setResult({ status: 'error', text: `"${stranger}" is not in the alphabet {${c.alphabet.join(',')}}.` });
    const r = equivalent(nfa!, truth, c.alphabet);
    if (r.equal) {
      setResult({ status: 'correct' });
      patchChallenge(c.id, { attempts: p.attempts + 1, solved: true, stars: Math.max(p.stars, computeStars(p.hintsUsed, p.solutionShown)) });
    } else {
      const matchesButShouldNot = r.acceptedBy === 'first';
      setResult({ status: 'wrong', counterexample: r.counterexample, matchesButShouldNot });
      patchChallenge(c.id, { attempts: p.attempts + 1 });
      addMistake({
        challengeId: c.id,
        title: c.title,
        counterexample: r.counterexample,
        verdict: matchesButShouldNot ? 'wrongly-accepted' : 'wrongly-rejected',
        trace: `regex ${show(parsed.regex)}`,
      });
    }
  };

  const group = challengesInGroup(c.group);
  const idx = group.findIndex((x) => x.id === c.id);
  const next = group[idx + 1];
  const nextOpen = next && isUnlocked(idx + 1, group.map((g) => progress.challenges[g.id]?.solved ?? false));
  const probeOk = nfa && [...probe].every((x) => c.alphabet.includes(x));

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
        <button onClick={() => (p.solutionShown || p.solved ? setShowSolution(true) : setConfirmSolution(true))}>👀 Show solution</button>
      </aside>

      <main className="center regex-center">
        {fromDFA && (
          <div className="card">
            <div className="card-title">The DFA to translate</div>
            <MachineDemo machine={fromDFA} height={230} tryStrings={c.examples.yes.slice(0, 2).concat(c.examples.no.slice(0, 2))} />
            <button className="link small" onClick={() => nav({ name: 'gnfaLab', challengeId: c.id })}>Do it step by step in the GNFA Lab →</button>
          </div>
        )}
        <div className="card">
          <div className="card-title">✍️ Your regular expression</div>
          <input
            ref={input}
            className="regex-input mono"
            value={text}
            placeholder="for example (0 ∪ 1)*01"
            spellCheck={false}
            onChange={(e) => edit(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && grade()}
          />
          <div className="row keys">
            {KEYS.map((k) => <button key={k} className="chip mono" onClick={() => insert(k)}>{k}</button>)}
            <span className="muted small">You can also type | for ∪ and eps for ε.</span>
          </div>
          {parsed && !parsed.ok && <div className="msg error">{parsed.error}</div>}
          {stranger && <div className="msg error">"{stranger}" is not in the alphabet {'{'}{c.alphabet.join(',')}{'}'}.</div>}
          {parsed?.ok && !stranger && <div className="small muted">I read it as: <span className="mono">{show(parsed.regex)}</span></div>}
        </div>
        {nfa && (
          <div className="card">
            <div className="card-title">🔍 Your regex as an NFA (Thompson construction)</div>
            <MachineDemo machine={nfa} height={260} />
            <div className="row">
              <input className="mono" value={probe} onChange={(e) => setProbe(e.target.value.replace(/\s/g, ''))} placeholder="check one string" />
              {probe !== '' && probeOk && (
                <span className={`pill ${accepts(nfa, probe) === c.predicate(probe) ? 'ok' : 'bad'}`}>
                  {accepts(nfa, probe) ? 'your regex matches it' : 'your regex does not match it'} · it {c.predicate(probe) ? 'IS' : 'is NOT'} in the language
                </span>
              )}
            </div>
          </div>
        )}
      </main>

      <aside className="panel right">
        <button className="primary big-btn" onClick={grade} disabled={!text.trim()}>🎯 Grade my regex</button>
        {result && (
          <div className="card grade">
            {result.status === 'error' && <div className="msg error">{result.text}</div>}
            {result.status === 'wrong' && (
              <>
                <div className="card-title">Not yet! Here is a string that breaks it 🔍</div>
                <div className="counterexample mono">{showString(result.counterexample)}</div>
                <div className={`msg ${result.matchesButShouldNot ? 'warn' : 'error'}`}>
                  {result.matchesButShouldNot ? 'Your regex MATCHES it, but it is not in the language.' : 'Your regex does NOT match it, but it is in the language.'}
                </div>
                <p className="small muted">This is the shortest such string. Try to see which part of your regex is too generous or too strict.</p>
              </>
            )}
            {result.status === 'correct' && (
              <>
                <div className="card-title">🎉 Correct! Your regex describes exactly this language (checked for ALL strings, any length).</div>
                <Stars n={computeStars(p.hintsUsed, p.solutionShown)} />
                <p className="small">Model answer: <span className="mono">{c.regex!.answer}</span>. Different spellings of the same language are all fine.</p>
                {next && nextOpen && <button className="primary" onClick={() => nav({ name: 'challenge', id: next.id })}>Next: {next.title} →</button>}
                {!next && <button onClick={() => nav({ name: 'challenges' })}>Back to the list</button>}
              </>
            )}
          </div>
        )}
        <div className="card">
          <div className="card-title">📖 Regex cheat sheet</div>
          <div className="small cheat">
            <div><span className="mono">r ∪ s</span> either r or s</div>
            <div><span className="mono">rs</span> r, then s</div>
            <div><span className="mono">r*</span> r repeated 0 or more times</div>
            <div><span className="mono">r+</span> 1 or more times (= rr*)</div>
            <div><span className="mono">ε</span> the empty string</div>
            <div><span className="mono">∅</span> nothing at all</div>
            <div className="muted">Strongest first: * then gluing then ∪. So 01* means 0(1*).</div>
          </div>
        </div>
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
          <p className="mono big">{c.regex!.answer}</p>
          <p className="small">{c.hints[1]}</p>
          <div className="row">
            <button onClick={() => { edit(show(parseRegex(c.regex!.answer))); setShowSolution(false); }}>Copy into my answer</button>
            <button onClick={() => setShowSolution(false)}>Close</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
