import { useState } from 'react';
import { Block, Lesson, LESSONS, UPCOMING_LESSONS } from '../content/lessons';
import { challengeById } from '../content/challenges';
import { MachineDemo, Rich, SymbolsPanel, WordsCard } from '../components/bits';
import { libraryNFA } from '../content/nfaLibrary';
import { subsetConstruction } from '../lib/constructions';
import { useProgress } from '../store';
import { Nav } from '../App';

function Quiz({ block, onAnswer }: { block: Extract<Block, { t: 'quiz' }>; onAnswer: (correct: boolean) => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <div className="card quiz">
      <div className="card-title">❓ Quick check</div>
      <div><Rich text={block.q} /></div>
      <div className="quiz-options">
        {block.options.map((o, i) => {
          const cls = picked === null ? '' : i === block.answer ? 'right' : i === picked ? 'wrong' : 'faded';
          return (
            <button key={i} className={`quiz-opt ${cls}`} disabled={picked !== null} onClick={() => { setPicked(i); onAnswer(i === block.answer); }}>
              {o}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div className={`msg ${picked === block.answer ? 'ok' : 'warn'}`}>
          {picked === block.answer ? 'Yes! ' : 'Not quite. '}
          <Rich text={block.why} />
        </div>
      )}
    </div>
  );
}

function BlockView({ b, nav, onQuiz }: { b: Block; nav: Nav; onQuiz: (c: boolean) => void }) {
  switch (b.t) {
    case 'say':
      return <p className="say"><Rich text={b.text} /></p>;
    case 'formal':
      return (
        <div className="formal">
          <div className="formal-label">The formal version</div>
          {b.text.split('\n').map((l, i) => <div key={i}><Rich text={l} /></div>)}
        </div>
      );
    case 'example':
      return (
        <div className="example">
          <div className="formal-label">{b.title ?? 'Example'}</div>
          <Rich text={b.text} />
        </div>
      );
    case 'tip':
      return <div className="card tip"><div className="card-title">🎓 Exam tip</div><Rich text={b.text} /></div>;
    case 'demo':
      return <MachineDemo machine={b.machine()} caption={b.caption} tryStrings={b.tryStrings} />;
    case 'quiz':
      return <Quiz block={b} onAnswer={onQuiz} />;
    case 'subsetTable': {
      const nfa = libraryNFA(b.nfaId)!.machine();
      const { rows } = subsetConstruction(nfa);
      const label = (k: string) => rows.find((r) => r.key === k)!.label;
      return (
        <table className="subset-table lesson-table">
          <thead><tr><th>DFA state</th>{nfa.alphabet.map((a) => <th key={a}>on {a}</th>)}<th>accepting?</th></tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.key}>
                <td className="mono">{i === 0 ? '→ ' : ''}{r.label}</td>
                {nfa.alphabet.map((a) => <td key={a} className="mono">{label(r.on[a])}</td>)}
                <td>{r.accepting ? '✅ yes' : 'no'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    }
    case 'lab':
      return (
        <div className="card your-turn">
          <div className="card-title">🧩 Lab time</div>
          <p><Rich text={b.text} /></p>
          <button className="primary" onClick={() => nav({ name: 'subsetLab', id: b.nfaId })}>Open the Subset Construction Lab →</button>
        </div>
      );
    case 'words':
      return <WordsCard words={b} title={b.title} intro={b.prompt} />;
    case 'goto':
      return (
        <div className="card your-turn">
          <div className="card-title">{b.title}</div>
          <p><Rich text={b.text} /></p>
          <button className="primary" onClick={() => nav(b.route)}>{b.button}</button>
        </div>
      );
    case 'yourTurn': {
      const c = challengeById(b.challengeId);
      return (
        <div className="card your-turn">
          <div className="card-title">🫵 Your turn</div>
          <p><Rich text={b.text} /></p>
          {c && <button className="primary" onClick={() => nav({ name: 'challenge', id: c.id })}>Open "{c.title}" →</button>}
        </div>
      );
    }
  }
}

export default function LessonPage({ lesson, nav }: { lesson: Lesson; nav: Nav }) {
  const [step, setStep] = useState(0);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const { update } = useProgress();
  const s = lesson.steps[step];
  const last = step === lesson.steps.length - 1;

  const finish = () => {
    update((p) => ({ ...p, lessons: { ...p.lessons, [lesson.id]: { done: true, quizCorrect: score.right, quizTotal: score.total } } }));
    nav({ name: 'lessons' });
  };

  return (
    <div className="page lesson">
      <button className="link small" onClick={() => nav({ name: 'lessons' })}>← All lessons</button>
      <h1>{lesson.emoji} {lesson.title}</h1>
      <div className="steps-dots">
        {lesson.steps.map((_, i) => (
          <button key={i} className={`dot ${i === step ? 'on' : ''} ${i < step ? 'done' : ''}`} onClick={() => setStep(i)} title={lesson.steps[i].heading} />
        ))}
        <span className="muted small">Step {step + 1} of {lesson.steps.length}</span>
      </div>
      <SymbolsPanel text={JSON.stringify(lesson)} />
      <h2>{s.heading}</h2>
      <div className="blocks" key={step}>
        {s.blocks.map((b, i) => (
          <BlockView key={i} b={b} nav={nav} onQuiz={(c) => setScore((x) => ({ right: x.right + (c ? 1 : 0), total: x.total + 1 }))} />
        ))}
      </div>
      <div className="row lesson-nav">
        <button disabled={step === 0} onClick={() => setStep(step - 1)}>← Back</button>
        {!last && <button className="primary" onClick={() => setStep(step + 1)}>Next →</button>}
        {last && <button className="primary" onClick={finish}>✅ Finish lesson</button>}
      </div>
    </div>
  );
}

export function LessonList({ nav }: { nav: Nav }) {
  const { progress } = useProgress();
  return (
    <div className="page">
      <h1>📚 Lessons</h1>
      <p className="muted">Short and interactive. Every step: plain English first, then the symbols, then an example, then you.</p>
      <div className="lesson-list">
        {LESSONS.map((l, i) => {
          const done = progress.lessons[l.id]?.done;
          return (
            <button key={l.id} className={`lesson-tile ${done ? 'done' : ''}`} onClick={() => nav({ name: 'lesson', id: l.id })}>
              <div className="lesson-emoji">{l.emoji}</div>
              <div>
                <div className="tile-title">{i + 1}. {l.title} {done && '✅'}</div>
                <div className="muted small">{l.summary}</div>
              </div>
            </button>
          );
        })}
        {UPCOMING_LESSONS.map((t) => (
          <div key={t} className="lesson-tile locked">
            <div className="lesson-emoji">🚧</div>
            <div><div className="tile-title">{t}</div><div className="muted small">Coming in a later phase</div></div>
          </div>
        ))}
      </div>
    </div>
  );
}

export { LESSONS };
