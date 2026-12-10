// Exam Mode: a timed paper with no hints, no test runs and no live checks. Marked at the end.
import { useEffect, useMemo, useState } from 'react';
import { buildPaper, ExamAnswer, ExamTask, markPaper, maxPoints, Paper, PaperLength, TaskResult, topicLosses } from '../content/exam';
import { challengeById } from '../content/challenges';
import { emptyMachine, Machine } from '../lib/types';
import { formatClock, germanGrade, gradeLabel } from '../lib/exam';
import { showString } from '../lib/grader';
import AutomatonEditor from '../components/AutomatonEditor';
import { MachineDemo, Rich } from '../components/bits';
import { useProgress } from '../store';
import { Nav } from '../App';

const LENGTHS: { id: PaperLength; title: string; text: string }[] = [
  { id: 'quick', title: '⚡ Quick paper', text: '25 minutes. 2 drawings, 1 regex, 4 quick questions.' },
  { id: 'full', title: '📜 Full paper', text: '75 minutes. 4 drawings (DFA, NFA, NFA to DFA, product), 2 regex tasks, 1 grammar, 8 questions.' },
];

/** Challenge ids with open (unresolved) mistakes, most mistakes first. */
export function weakChallengeIds(mistakes: { challengeId: string; resolved?: boolean }[]): string[] {
  const count = new Map<string, number>();
  for (const m of mistakes) if (!m.resolved && challengeById(m.challengeId)) count.set(m.challengeId, (count.get(m.challengeId) ?? 0) + 1);
  return [...count.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

function TaskView({ task, n, answer, onAnswer }: { task: ExamTask; n: number; answer?: ExamAnswer; onAnswer: (a: ExamAnswer) => void }) {
  if (task.kind === 'quiz') {
    return (
      <div className="exam-task page-narrow">
        <div className="muted small">Question {n} · {task.points} points · {task.topic}</div>
        <h2>{task.q}</h2>
        <div className="quiz-options">
          {task.options.map((o, i) => (
            <button key={i} className={`quiz-opt ${answer?.choice === i ? "chosen" : ""}`} onClick={() => onAnswer({ choice: i })}>{o}</button>
          ))}
        </div>
      </div>
    );
  }
  const c = challengeById(task.challengeId)!;
  if (task.kind === 'grammar') {
    return (
      <div className="exam-task page-narrow">
        <div className="muted small">Task {n} · {task.points} points · {task.topic}</div>
        <h2>{c.title}</h2>
        <p><Rich text={c.task} /></p>
        <textarea className="grammar-input mono" rows={6} value={answer?.text ?? ''} placeholder={'S -> 0S1 | ε'} spellCheck={false} onChange={(e) => onAnswer({ text: e.target.value })} />
        <div className="muted small">One rule per line, alternatives with |, ε for the empty string. Variables are capital letters.</div>
      </div>
    );
  }
  if (task.kind === 'regex') {
    const dfa = c.regex?.fromDFA?.();
    return (
      <div className="exam-task page-narrow">
        <div className="muted small">Task {n} · {task.points} points · {task.topic}</div>
        <h2>{c.title}</h2>
        <p><Rich text={c.task} /></p>
        {dfa && <MachineDemo machine={dfa} height={220} />}
        <input
          className="regex-input mono"
          value={answer?.text ?? ''}
          placeholder="your regular expression"
          spellCheck={false}
          onChange={(e) => onAnswer({ text: e.target.value.replace(/\|/g, '∪') })}
        />
        <div className="muted small">Type | for ∪ and eps for ε.</div>
      </div>
    );
  }
  return (
    <div className="exam-task draw">
      <div className="exam-task-head">
        <div className="muted small">Task {n} · {task.points} points · {task.topic}</div>
        <strong>{c.title}</strong>
        <div className="small"><Rich text={c.task} /></div>
        {c.reference && <MachineDemo machine={c.reference()} height={160} />}
        {c.product && <div className="small muted">In Exam Mode only the final combined machine is marked.</div>}
      </div>
      <div className="exam-editor">
        <AutomatonEditor value={answer?.machine ?? emptyMachine(c.kind, c.alphabet)} onChange={(m: Machine) => onAnswer({ machine: m })} historyKey={`exam-${task.id}-${c.id}`} />
      </div>
    </div>
  );
}

function Report({ paper, results, nav, onAgain }: { paper: Paper; results: TaskResult[]; nav: Nav; onAgain: () => void }) {
  const score = results.reduce((s, r) => s + r.points, 0);
  const max = maxPoints(paper);
  const pct = (100 * score) / max;
  const grade = germanGrade(pct);
  const losses = topicLosses(results).filter((l) => l.lost > 0);
  return (
    <div className="page">
      <h1>📝 Your result</h1>
      <div className="card exam-score">
        <div className="big">{score} / {max} points ({Math.round(pct)}%)</div>
        <div className="grade-number">Grade {grade.toFixed(1)} · {gradeLabel(grade)}</div>
        <p className="small muted">Scale: 50% passes with 4.0, every 5% more is one step better, 95% is a 1.0.</p>
      </div>
      {losses.length > 0 && (
        <div className="card">
          <div className="card-title">🎯 Where the points went</div>
          {losses.map((l) => <div key={l.topic} className="progress-row"><span>{l.topic}</span><span className="muted small">lost {l.lost} of {l.max}</span></div>)}
        </div>
      )}
      {paper.tasks.map((t, i) => {
        const r = results[i];
        const c = t.kind === 'quiz' ? null : challengeById(t.challengeId);
        return (
          <div key={t.id} className={`card exam-result ${r.status}`}>
            <div className="row">
              <strong>{i + 1}. {t.kind === 'quiz' ? t.q : c!.title}</strong>
              <div className="spacer" />
              <span className={`pill ${r.points === r.max ? 'ok' : r.points > 0 ? 'warn' : 'bad'}`}>{r.points} / {r.max}</span>
            </div>
            <div className="small">{r.detail}</div>
            {r.counterexample !== undefined && <div className="small">Shortest string where it goes wrong: <span className="mono">{showString(r.counterexample)}</span></div>}
            {c && r.points < r.max && <button className="link small" onClick={() => nav({ name: 'challenge', id: c.id })}>Practise this one (with hints) →</button>}
          </div>
        );
      })}
      <div className="row">
        <button className="primary" onClick={onAgain}>Another paper</button>
        <button onClick={() => nav({ name: 'notebook' })}>Open the Mistake Notebook</button>
      </div>
    </div>
  );
}

export default function ExamMode({ nav }: { nav: Nav }) {
  const { progress, update, addMistake } = useProgress();
  const [paper, setPaper] = useState<Paper | null>(null);
  const [answers, setAnswers] = useState<Record<string, ExamAnswer>>({});
  const [current, setCurrent] = useState(0);
  const [endsAt, setEndsAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [results, setResults] = useState<TaskResult[] | null>(null);
  const [confirmHandIn, setConfirmHandIn] = useState(false);
  const weak = useMemo(() => weakChallengeIds(progress.mistakes), [progress.mistakes]);

  const start = (length: PaperLength) => {
    const p = buildPaper(Date.now() % 1_000_000, length, weak);
    setPaper(p);
    setAnswers({});
    setCurrent(0);
    setResults(null);
    setEndsAt(Date.now() + p.minutes * 60_000);
  };

  const handIn = () => {
    if (!paper) return;
    const res = markPaper(paper, answers);
    setResults(res);
    setConfirmHandIn(false);
    const score = res.reduce((s, r) => s + r.points, 0), max = maxPoints(paper);
    update((pr) => ({
      ...pr,
      exams: [{ at: Date.now(), length: paper.length, score, max, grade: germanGrade((100 * score) / max), losses: topicLosses(res) }, ...(pr.exams ?? [])].slice(0, 50),
    }));
    paper.tasks.forEach((t, i) => {
      const r = res[i];
      if (t.kind !== 'quiz' && r.status === 'wrong' && r.counterexample !== undefined) {
        const c = challengeById(t.challengeId)!;
        addMistake({ challengeId: c.id, title: `Exam: ${c.title}`, counterexample: r.counterexample, verdict: r.verdict ?? (r.detail.includes('should reject') || r.detail.includes('not in the language') ? 'wrongly-accepted' : 'wrongly-rejected'), trace: r.detail });
      }
    });
  };

  useEffect(() => {
    if (!paper || results) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [paper, results]);
  const left = endsAt - now;
  useEffect(() => {
    if (paper && !results && left <= 0) handIn();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left <= 0]);

  if (paper && results) return <Report paper={paper} results={results} nav={nav} onAgain={() => setPaper(null)} />;

  if (!paper) {
    const history = progress.exams ?? [];
    return (
      <div className="page">
        <h1>⏱️ Exam Mode</h1>
        <p className="muted">Practise like it is the real thing: a timer, <strong>no hints, no test runs, no live checks</strong>. You get your points and a grade when you hand in.</p>
        <div className="tiles exam-choices">
          {LENGTHS.map((l) => (
            <button key={l.id} className="tile big-tile" onClick={() => start(l.id)}>
              <div className="tile-title">{l.title}</div>
              <div className="small muted">{l.text}</div>
            </button>
          ))}
          <button className="tile big-tile" disabled={weak.length === 0} onClick={() => start('weak')}>
            <div className="tile-title">🔥 Weak-spot paper</div>
            <div className="small muted">{weak.length ? `Built from the ${Math.min(4, weak.length)} challenge${weak.length > 1 ? 's' : ''} in your Mistake Notebook, plus 4 questions.` : 'Unlocks once your Mistake Notebook has open mistakes.'}</div>
          </button>
        </div>
        <div className="card tip">
          <div className="card-title">🎓 Exam habits that earn points</div>
          <div className="small">Write a meaning for every state (missing meanings cost 2 points here, like in a real exam). Do the task you are surest about first. Keep 5 minutes at the end to check start arrows and accepting states.</div>
        </div>
        {history.length > 0 && (
          <div className="card">
            <div className="card-title">📈 Past papers</div>
            {history.slice(0, 10).map((h) => (
              <div key={h.at} className="progress-row">
                <span>{new Date(h.at).toLocaleDateString()} · {h.length}</span>
                <span className="mono">{h.score}/{h.max}</span>
                <span className="muted small">grade {h.grade.toFixed(1)}{h.losses[0]?.lost ? ` · most points lost in ${h.losses[0].topic}` : ''}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  const task = paper.tasks[current];
  const answered = (t: ExamTask) => {
    const a = answers[t.id];
    return t.kind === 'quiz' ? a?.choice !== undefined : t.kind === 'regex' || t.kind === 'grammar' ? !!a?.text?.trim() : !!a?.machine?.states.length;
  };
  return (
    <div className="exam-page">
      <aside className="panel left exam-nav">
        <div className={`exam-clock ${left < 5 * 60_000 ? 'low' : ''}`}>⏱️ {formatClock(left)}</div>
        {paper.tasks.map((t, i) => (
          <button key={t.id} className={`exam-tab ${i === current ? 'on' : ''}`} onClick={() => setCurrent(i)}>
            <span>{answered(t) ? '●' : '○'}</span> {i + 1}. {t.kind === 'quiz' ? 'Question' : challengeById(t.challengeId)!.title}
            <span className="muted small"> ({t.points})</span>
          </button>
        ))}
        {!confirmHandIn ? (
          <button className="primary" onClick={() => setConfirmHandIn(true)}>Hand in</button>
        ) : (
          <div className="card">
            <div className="small">Hand in now? {paper.tasks.filter((t) => !answered(t)).length} task(s) not answered yet.</div>
            <div className="row">
              <button className="primary" onClick={handIn}>Yes, mark it</button>
              <button onClick={() => setConfirmHandIn(false)}>Not yet</button>
            </div>
          </div>
        )}
      </aside>
      <main className="center exam-center">
        <TaskView key={task.id} task={task} n={current + 1} answer={answers[task.id]} onAnswer={(a) => setAnswers((x) => ({ ...x, [task.id]: a }))} />
        <div className="row exam-pager">
          <button disabled={current === 0} onClick={() => setCurrent(current - 1)}>← Previous</button>
          <button disabled={current === paper.tasks.length - 1} onClick={() => setCurrent(current + 1)}>Next →</button>
        </div>
      </main>
    </div>
  );
}
