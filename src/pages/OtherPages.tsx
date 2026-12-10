// Home, Sandbox, Mistake Notebook, Progress.
import { useMemo, useState } from 'react';
import { CHALLENGES, GROUPS, challengeById, challengesInGroup } from '../content/challenges';
import { LESSONS } from '../content/lessons';
import { emptyMachine, Machine, MachineKind } from '../lib/types';
import { validateFA } from '../lib/validate';
import { showString } from '../lib/grader';
import AutomatonEditor, { Highlight } from '../components/AutomatonEditor';
import TestPanel from '../components/TestPanel';
import { IssuesList, MeaningsTable, Stars } from '../components/bits';
import { savePath, useProgress } from '../store';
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
          <div>⏳ Next: Exam Mode, pumping lemma, CFG and PDA, Turing machines, parse trees, graphs and NP reductions, language class map, symbol dictionary and definitions practice.</div>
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
  const issues = useMemo(() => validateFA(m), [m]);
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
            <select value={m.kind} onChange={(e) => change({ ...m, kind: e.target.value as MachineKind })}>
              <option value="DFA">DFA (deterministic)</option>
              <option value="NFA">NFA (may guess, ε allowed)</option>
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
        <TestPanel machine={m} onHighlight={setHl} />
      </aside>
    </div>
  );
}

export function Notebook({ nav }: { nav: Nav }) {
  const { progress, update } = useProgress();
  const list = progress.mistakes;
  return (
    <div className="page">
      <h1>📓 Mistake Notebook</h1>
      <p className="muted">Every wrong grade lands here with the shortest string that broke your machine. Re-read these before the exam: they are YOUR weak spots.</p>
      {list.length === 0 && <div className="card">No mistakes yet. Either you are a genius or you have not graded anything. 😄</div>}
      {list.map((m) => (
        <div key={m.id} className="card mistake">
          <div className="row">
            <strong>{m.title}</strong>
            <span className={`pill ${m.verdict === 'wrongly-accepted' ? 'warn' : 'bad'}`}>{m.verdict === 'wrongly-accepted' ? 'wrongly accepted' : 'wrongly rejected'}</span>
            <span className="muted small">{new Date(m.at).toLocaleString()}</span>
            <div className="spacer" />
            {challengeById(m.challengeId) && <button className="link small" onClick={() => nav({ name: 'challenge', id: m.challengeId })}>Open challenge</button>}
          </div>
          <div className="small">String: <span className="mono">{showString(m.counterexample)}</span></div>
          <div className="trace mono small">{m.trace}</div>
        </div>
      ))}
      {list.length > 0 && (
        <button className="link small" onClick={() => update((p) => ({ ...p, mistakes: [] }))}>Clear notebook</button>
      )}
    </div>
  );
}

export function ProgressPage({ nav }: { nav: Nav }) {
  const { progress, reset } = useProgress();
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="page">
      <h1>📈 Progress</h1>
      {GROUPS.map((g) => {
        const list = challengesInGroup(g.id);
        const mistakes = progress.mistakes.filter((m) => list.some((c) => c.id === m.challengeId));
        return (
          <div key={g.id} className="card">
            <div className="card-title">{g.emoji} {g.title}</div>
            {list.map((c) => {
              const p = progress.challenges[c.id];
              const nMist = mistakes.filter((m) => m.challengeId === c.id).length;
              return (
                <div key={c.id} className={`progress-row ${nMist >= 3 && !p?.solved ? 'weak' : ''}`}>
                  <button className="link" onClick={() => nav({ name: 'challenge', id: c.id })}>{c.title}</button>
                  <Stars n={p?.stars ?? 0} />
                  <span className="muted small">{p?.attempts ?? 0} attempts · {nMist} mistakes{nMist >= 3 && !p?.solved ? ' · weak spot 🔥' : ''}</span>
                </div>
              );
            })}
          </div>
        );
      })}
      <div className="card">
        <div className="card-title">📚 Lessons</div>
        {LESSONS.map((l) => {
          const lp = progress.lessons[l.id];
          return <div key={l.id} className="progress-row"><span>{l.emoji} {l.title}</span><span className="muted small">{lp?.done ? `done · quiz ${lp.quizCorrect}/${lp.quizTotal}` : 'not yet'}</span></div>;
        })}
      </div>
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
