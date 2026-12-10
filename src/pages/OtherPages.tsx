// Home, Sandbox, Mistake Notebook, Progress.
import { useMemo, useState } from 'react';
import { CHALLENGES, GROUPS, challengeById, challengesInGroup } from '../content/challenges';
import { LESSONS } from '../content/lessons';
import { emptyMachine, Machine, MachineKind } from '../lib/types';
import { validateFA } from '../lib/validate';
import { showString } from '../lib/grader';
import AutomatonEditor, { Highlight } from '../components/AutomatonEditor';
import TestPanel from '../components/TestPanel';
import PdaTestPanel from '../components/PdaTestPanel';
import { validatePDA } from '../lib/pda';
import { validateTM } from '../lib/tm';
import TmTestPanel from '../components/TmTestPanel';
import { VERDICT_LABEL } from '../lib/grader';
import { IssuesList, MeaningsTable, Rich, Stars } from '../components/bits';
import { Mistake, savePath, useProgress } from '../store';
import { DEFINITIONS, SYMBOLS } from '../content/glossary';
import { Nav } from '../App';

export function Home({ nav }: { nav: Nav }) {
  const { progress } = useProgress();
  const solved = CHALLENGES.filter((c) => progress.challenges[c.id]?.solved).length;
  const stars = CHALLENGES.reduce((s, c) => s + (progress.challenges[c.id]?.stars ?? 0), 0);
  const lessonsDone = LESSONS.filter((l) => progress.lessons[l.id]?.done).length;
  const nextLesson = LESSONS.find((l) => !progress.lessons[l.id]?.done);
  const nextChallenge = CHALLENGES.find((c) => !progress.challenges[c.id]?.solved);
  return (
    <div className="page home">
      <h1>Welcome to Automata Gym 🏋️</h1>
      <p className="lead">Theory of Computation, one tiny machine at a time. No prior knowledge needed. Bring curiosity, leave with exam points.</p>
      <div className="stats">
        <div className="stat"><div className="stat-n">{lessonsDone}/{LESSONS.length}</div><div className="muted small">lessons done</div></div>
        <div className="stat"><div className="stat-n">{solved}/{CHALLENGES.length}</div><div className="muted small">challenges solved</div></div>
        <div className="stat"><div className="stat-n">{stars} ★</div><div className="muted small">stars</div></div>
        <div className="stat"><div className="stat-n">{progress.mistakes.length}</div><div className="muted small">mistakes to learn from</div></div>
      </div>
      <div className="home-cards">
        {nextLesson && (
          <button className="home-card" onClick={() => nav({ name: 'lesson', id: nextLesson.id })}>
            <div className="home-card-emoji">{nextLesson.emoji}</div>
            <div className="tile-title">Continue learning</div>
            <div className="muted small">{nextLesson.title}</div>
          </button>
        )}
        {nextChallenge && (
          <button className="home-card" onClick={() => nav({ name: 'challenge', id: nextChallenge.id })}>
            <div className="home-card-emoji">🎯</div>
            <div className="tile-title">Next challenge</div>
            <div className="muted small">{nextChallenge.title}</div>
          </button>
        )}
        <button className="home-card" onClick={() => nav({ name: 'sandbox' })}>
          <div className="home-card-emoji">🧪</div>
          <div className="tile-title">Sandbox</div>
          <div className="muted small">Draw anything, test anything</div>
        </button>
      </div>
      <div className="card">
        <div className="card-title">🗺️ Roadmap</div>
        <div className="small">
          <div>✅ Phase 1: editor, DFA simulator, grader, warm-up challenges, first lessons</div>
          <div>✅ Phase 2: NFAs, ε-closure, NFA design and NFA to DFA challenges, Subset Construction Lab</div>
          <div>✅ Phase 3: product construction (AND/OR), complement, Merge Lab, 8 AND/OR challenges</div>
          <div>✅ Phase 4: binary numbers, prefix balance, regular expressions, Thompson NFAs, GNFA Lab, 21 new challenges</div>
          <div>✅ Phase 5: Exam Mode (timed papers, German grade), Mistake Notebook with retry and "I get it now", per-module progress and weak spots</div>
          <div>✅ Phase 6: pumping lemma game, context-free grammars, parse trees, ambiguity, CNF</div>
          <div>✅ Phase 6c: pushdown automata with a stack animation, 7 PDA challenges, describe-it-in-words checks</div>
          <div>✅ Phase 6d: Turing machines with a tape animation, 6 TM challenges, high-level descriptions</div>
          <div>✅ Phase 7: Thompson Lab, build NFAs from regex building blocks</div>
          <div>✅ Phase 8: Graph Lab (clique, cover, coloring, Euler) and the 3SAT Reduction Lab</div>
          <div>✅ Phase 9: decidability and P vs NP lessons, language class map, "Which tool?" guide</div>
          <div>✅ Phase 10: 4 more PDAs, describe L(G), Bug Hunt, Proof Workshop</div>
          <div>✅ Phase 11: symbol dictionary, formal definitions, tooltips everywhere</div>
          <div>✅ Phase 12: flashcards with Leitner boxes and four more drills</div>
          <div>🎉 Everything from the three specs is built. Good luck in the exam!</div>
        </div>
      </div>
      <p className="muted small">Your progress is saved automatically to: <span className="mono">{savePath()}</span></p>
    </div>
  );
}

export function Sandbox() {
  const { progress, update } = useProgress();
  const [m, setM] = useState<Machine>(() => progress.sandbox ?? emptyMachine('DFA'));
  const [hl, setHl] = useState<Highlight | null>(null);
  const [alpha, setAlpha] = useState(m.alphabet.join(','));
  const issues = useMemo(() => (m.kind === 'TM' ? validateTM(m) : m.kind === 'PDA' ? validatePDA(m) : validateFA(m)), [m]);
  const change = (next: Machine) => {
    setM(next);
    update((p) => ({ ...p, sandbox: next }));
  };
  return (
    <div className="challenge-page sandbox">
      <aside className="panel left">
        <h2>🧪 Sandbox</h2>
        <p className="muted small">Free drawing. Nothing is graded here.</p>
        <div className="card">
          <label>Machine type
            <select value={m.kind} onChange={(e) => {
              const kind = e.target.value as MachineKind;
              // FA labels and PDA labels do not mix, so switching to or from PDA starts a fresh canvas
              const family = (k: MachineKind) => (k === 'DFA' || k === 'NFA' ? 'FA' : k);
              change(family(kind) !== family(m.kind) ? emptyMachine(kind, m.alphabet) : { ...m, kind });
            }}>
              <option value="DFA">DFA (deterministic)</option>
              <option value="NFA">NFA (may guess, ε allowed)</option>
              <option value="PDA">PDA (NFA + a stack)</option>
              <option value="TM">Turing machine (tape + head)</option>
            </select>
          </label>
          <label>Alphabet (single characters, comma separated)
            <input value={alpha} onChange={(e) => setAlpha(e.target.value)} onBlur={() => {
              const syms = [...new Set(alpha.split(',').map((s) => s.trim()).filter((s) => s.length === 1))];
              if (syms.length) change({ ...m, alphabet: syms });
              setAlpha((syms.length ? syms : m.alphabet).join(','));
            }} />
          </label>
          <button className="link small" onClick={() => change(emptyMachine(m.kind, m.alphabet))}>Clear canvas</button>
        </div>
        <div className="card"><div className="card-title">Write-up</div><MeaningsTable machine={m} /></div>
      </aside>
      <main className="center">
        <AutomatonEditor value={m} onChange={change} highlight={hl} issues={issues} historyKey="sandbox" />
      </main>
      <aside className="panel right">
        <div className="card"><div className="card-title">🔎 Live check</div><IssuesList issues={issues} /></div>
        {m.kind === 'TM' ? <TmTestPanel machine={m} onHighlight={setHl} showOutput /> : m.kind === 'PDA' ? <PdaTestPanel machine={m} onHighlight={setHl} /> : <TestPanel machine={m} onHighlight={setHl} />}
      </aside>
    </div>
  );
}

function describeConfused(id: string): string {
  const [kind, key] = id.split(':');
  if (kind === 'sym') {
    const x = SYMBOLS.find((y) => y.id === key);
    return x ? `${x.sym} (say ${x.say}): ${x.plain}` : id;
  }
  const d = DEFINITIONS.find((y) => y.id === key);
  return d ? `${d.term}: ${d.plain}` : id;
}

export function Notebook({ nav }: { nav: Nav }) {
  const { progress, update } = useProgress();
  const [showResolved, setShowResolved] = useState(false);
  const groups = useMemo(() => {
    const by = new Map<string, Mistake[]>();
    for (const m of progress.mistakes) {
      if (!!m.resolved !== showResolved) continue;
      by.set(m.challengeId, [...(by.get(m.challengeId) ?? []), m]);
    }
    return [...by.entries()].sort((a, b) => b[1].length - a[1].length);
  }, [progress.mistakes, showResolved]);
  const open = progress.mistakes.filter((m) => !m.resolved).length;
  const setResolved = (challengeId: string, resolved: boolean) =>
    update((p) => ({ ...p, mistakes: p.mistakes.map((m) => (m.challengeId === challengeId ? { ...m, resolved } : m)) }));

  return (
    <div className="page">
      <h1>📓 Mistake Notebook</h1>
      <p className="muted">Every wrong grade lands here with the shortest string that broke your answer. These are YOUR weak spots: re-read them, retry the challenge, then tick "I get it now".</p>
      <div className="row">
        <button className={`chip ${!showResolved ? 'on' : ''}`} onClick={() => setShowResolved(false)}>Open ({open})</button>
        <button className={`chip ${showResolved ? 'on' : ''}`} onClick={() => setShowResolved(true)}>Understood ({progress.mistakes.length - open})</button>
        <div className="spacer" />
        {open > 0 && <button className="primary" onClick={() => nav({ name: 'exam' })}>🔥 Practise these in a weak-spot paper</button>}
      </div>
      {(progress.confused ?? []).length > 0 && !showResolved && (
        <div className="card">
          <div className="card-title">🤯 Terms and symbols to review ({progress.confused!.length})</div>
          {progress.confused!.map((id) => {
            const hit = describeConfused(id);
            return (
              <div key={id} className="mistake-line small row">
                <span>{hit}</span>
                <div className="spacer" />
                <button className="small" onClick={() => update((p) => ({ ...p, confused: (p.confused ?? []).filter((x) => x !== id) }))}>✅ I get it now</button>
              </div>
            );
          })}
          <div className="row">
            <button className="link small" onClick={() => nav({ name: 'dictionary' })}>Symbol dictionary →</button>
            <button className="link small" onClick={() => nav({ name: 'definitions' })}>Definitions →</button>
          </div>
        </div>
      )}
      {groups.length === 0 && (
        <div className="card">{showResolved ? 'Nothing marked as understood yet.' : 'No open mistakes. Either you are a genius or you have not graded anything. 😄'}</div>
      )}
      {groups.map(([cid, list]) => {
        const c = challengeById(cid);
        return (
          <div key={cid} className="card mistake">
            <div className="row">
              <strong>{c?.title ?? list[0].title}</strong>
              <span className="pill warn">{list.length} mistake{list.length > 1 ? 's' : ''}</span>
              <div className="spacer" />
              {c && <button className="link small" onClick={() => nav({ name: 'challenge', id: cid })}>Retry →</button>}
              <button className="small" onClick={() => setResolved(cid, !showResolved)}>{showResolved ? 'Move back to open' : '✅ I get it now'}</button>
            </div>
            {c && <div className="small think-line">🤔 <Rich text={c.think} /></div>}
            {list.slice(0, 4).map((m) => (
              <div key={m.id} className="mistake-line small">
                <span className="mono">{showString(m.counterexample)}</span>
                <span className={`pill ${m.verdict === 'wrongly-accepted' ? 'warn' : 'bad'}`}>{VERDICT_LABEL[m.verdict].toLowerCase()}</span>
                <span className="muted">{new Date(m.at).toLocaleString()}</span>
                <div className="trace mono">{m.trace}</div>
              </div>
            ))}
            {list.length > 4 && <div className="muted small">...and {list.length - 4} older ones</div>}
          </div>
        );
      })}
      {progress.mistakes.length > 0 && (
        <button className="link small" onClick={() => update((p) => ({ ...p, mistakes: [] }))}>Clear the whole notebook</button>
      )}
    </div>
  );
}

function Bar({ value, max }: { value: number; max: number }) {
  const pct = max ? Math.round((100 * value) / max) : 0;
  return (
    <div className="bar" title={`${value} of ${max}`}>
      <div className="bar-fill" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function ProgressPage({ nav }: { nav: Nav }) {
  const { progress, reset } = useProgress();
  const [confirm, setConfirm] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const openMistakes = progress.mistakes.filter((m) => !m.resolved);
  const modules = GROUPS.map((g) => {
    const list = challengesInGroup(g.id);
    const solved = list.filter((c) => progress.challenges[c.id]?.solved).length;
    const stars = list.reduce((s, c) => s + (progress.challenges[c.id]?.stars ?? 0), 0);
    const mistakes = openMistakes.filter((m) => list.some((c) => c.id === m.challengeId)).length;
    return { g, list, solved, stars, mistakes };
  });
  // weak spots: modules with open mistakes, plus the topic that cost the most points in recent exams
  const weak = modules.filter((m) => m.mistakes > 0).sort((a, b) => b.mistakes - a.mistakes);
  const examLoss = new Map<string, number>();
  for (const e of (progress.exams ?? []).slice(0, 5)) for (const l of e.losses) examLoss.set(l.topic, (examLoss.get(l.topic) ?? 0) + l.lost);
  const examWeak = [...examLoss.entries()].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const labs = Object.keys(progress.labs ?? {});
  const lessonsDone = LESSONS.filter((l) => progress.lessons[l.id]?.done).length;

  return (
    <div className="page">
      <h1>📈 Progress</h1>
      <div className="card">
        <div className="card-title">🔥 Weak spots</div>
        {weak.length === 0 && examWeak.length === 0 && <div className="small muted">None right now. Grade some challenges or write an exam paper and this fills in.</div>}
        {weak.map((m) => (
          <div key={m.g.id} className="progress-row weak">
            <span>{m.g.emoji} {m.g.title}</span>
            <span className="muted small">{m.mistakes} open mistake{m.mistakes > 1 ? 's' : ''}</span>
            <div className="spacer" />
            <button className="link small" onClick={() => nav({ name: 'notebook' })}>Review</button>
          </div>
        ))}
        {examWeak.map(([topic, lost]) => (
          <div key={topic} className="progress-row weak">
            <span>⏱️ {topic}</span>
            <span className="muted small">{lost} points lost in your last exam papers</span>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-title">🧩 Modules</div>
        {modules.map((m) => (
          <div key={m.g.id}>
            <div className="progress-row module-row" onClick={() => setOpen(open === m.g.id ? null : m.g.id)}>
              <span className="module-name">{m.g.emoji} {m.g.title}</span>
              <Bar value={m.solved} max={m.list.length} />
              <span className="muted small">{m.solved}/{m.list.length} solved · {m.stars}/{m.list.length * 3} ★{m.mistakes ? ` · ${m.mistakes} open mistakes` : ''}</span>
              <span className="muted">{open === m.g.id ? '▾' : '▸'}</span>
            </div>
            {open === m.g.id &&
              m.list.map((c) => {
                const p = progress.challenges[c.id];
                const nMist = openMistakes.filter((x) => x.challengeId === c.id).length;
                return (
                  <div key={c.id} className={`progress-row sub ${nMist >= 3 && !p?.solved ? 'weak' : ''}`}>
                    <button className="link" onClick={() => nav({ name: 'challenge', id: c.id })}>{c.title}</button>
                    <Stars n={p?.stars ?? 0} />
                    <span className="muted small">{p?.attempts ?? 0} attempts · {nMist} open mistakes{nMist >= 3 && !p?.solved ? ' · weak spot 🔥' : ''}</span>
                  </div>
                );
              })}
          </div>
        ))}
        <div className="progress-row">
          <span className="module-name">🧪 Labs</span>
          <span className="muted small">{labs.length} lab run{labs.length === 1 ? '' : 's'} finished (Subset, Merge, GNFA)</span>
        </div>
      </div>

      <div className="card">
        <div className="card-title">📚 Lessons</div>
        <div className="progress-row"><Bar value={lessonsDone} max={LESSONS.length} /><span className="muted small">{lessonsDone}/{LESSONS.length} done</span></div>
        {LESSONS.map((l) => {
          const lp = progress.lessons[l.id];
          return <div key={l.id} className="progress-row sub"><span>{l.emoji} {l.title}</span><span className="muted small">{lp?.done ? `done · quiz ${lp.quizCorrect}/${lp.quizTotal}` : 'not yet'}</span></div>;
        })}
      </div>

      {(progress.exams ?? []).length > 0 && (
        <div className="card">
          <div className="card-title">⏱️ Exam papers</div>
          {(progress.exams ?? []).slice(0, 8).map((e) => (
            <div key={e.at} className="progress-row">
              <span>{new Date(e.at).toLocaleDateString()} · {e.length}</span>
              <Bar value={e.score} max={e.max} />
              <span className="muted small">{e.score}/{e.max} · grade {e.grade.toFixed(1)}</span>
            </div>
          ))}
        </div>
      )}

      <div className="card">
        <div className="card-title">💾 Save file</div>
        <div className="small mono">{savePath()}</div>
        <div className="row">
          {window.gymStorage && <button onClick={() => window.gymStorage!.openFolder()}>Open save folder</button>}
          {!confirm ? <button className="danger" onClick={() => setConfirm(true)}>Reset all progress</button> : (
            <>
              <span className="small">Really erase everything?</span>
              <button className="danger" onClick={() => { reset(); setConfirm(false); }}>Yes, erase</button>
              <button onClick={() => setConfirm(false)}>No</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
