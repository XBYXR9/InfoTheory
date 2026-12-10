import { useState } from 'react';
import { ProgressProvider } from './store';
import { challengeById } from './content/challenges';
import { lessonById } from './content/lessons';
import ChallengePage, { ChallengeList } from './pages/ChallengePage';
import LessonPage, { LessonList } from './pages/LessonPage';
import { Home, Notebook, ProgressPage, Sandbox } from './pages/OtherPages';
import SubsetLab from './pages/SubsetLab';
import MergeLab from './pages/MergeLab';
import GnfaLab from './pages/GnfaLab';
import ExamMode from './pages/ExamMode';
import PumpingGame from './pages/PumpingGame';
import GrammarLab from './pages/GrammarLab';
import GrammarChallengePage from './pages/GrammarChallengePage';
import RegexChallengePage from './pages/RegexChallengePage';
import ThompsonLab from './pages/ThompsonLab';
import GraphLab from './pages/GraphLab';
import ReductionLab from './pages/ReductionLab';
import ClassMap from './pages/ClassMap';
import ToolGuide from './pages/ToolGuide';
import BugHunt from './pages/BugHunt';
import ProofWorkshop from './pages/ProofWorkshop';
import { Definitions, Dictionary } from './pages/Dictionary';

export type Route =
  | { name: 'home' }
  | { name: 'lessons' }
  | { name: 'lesson'; id: string }
  | { name: 'challenges' }
  | { name: 'challenge'; id: string }
  | { name: 'sandbox' }
  | { name: 'subsetLab'; id?: string }
  | { name: 'mergeLab'; challengeId?: string }
  | { name: 'gnfaLab'; challengeId?: string }
  | { name: 'exam' }
  | { name: 'pumping'; id?: string }
  | { name: 'grammarLab' }
  | { name: 'thompsonLab' }
  | { name: 'graphLab' }
  | { name: 'reductionLab' }
  | { name: 'classMap' }
  | { name: 'toolGuide' }
  | { name: 'bugHunt' }
  | { name: 'proofs' }
  | { name: 'dictionary' }
  | { name: 'definitions' }
  | { name: 'notebook' }
  | { name: 'progress' };

export type Nav = (r: Route) => void;

const NAV: { route: Route; label: string; icon: string; match: Route['name'][]; section?: string }[] = [
  { route: { name: 'home' }, label: 'Home', icon: '🏠', match: ['home'], section: 'Learn' },
  { route: { name: 'lessons' }, label: 'Lessons', icon: '📚', match: ['lessons', 'lesson'] },
  { route: { name: 'challenges' }, label: 'Challenges', icon: '🎯', match: ['challenges', 'challenge'] },
  { route: { name: 'subsetLab' }, label: 'Subset Lab', icon: '🧩', match: ['subsetLab'], section: 'Labs' },
  { route: { name: 'mergeLab' }, label: 'Merge Lab', icon: '🤝', match: ['mergeLab'] },
  { route: { name: 'gnfaLab' }, label: 'GNFA Lab', icon: '🔄', match: ['gnfaLab'] },
  { route: { name: 'thompsonLab' }, label: 'Thompson Lab', icon: '🧱', match: ['thompsonLab'] },
  { route: { name: 'pumping' }, label: 'Pumping Game', icon: '🎈', match: ['pumping'] },
  { route: { name: 'grammarLab' }, label: 'Grammar Lab', icon: '🌳', match: ['grammarLab'] },
  { route: { name: 'graphLab' }, label: 'Graph Lab', icon: '🕸️', match: ['graphLab'] },
  { route: { name: 'reductionLab' }, label: 'Reduction Lab', icon: '🔁', match: ['reductionLab'] },
  { route: { name: 'dictionary' }, label: 'Symbols', icon: '🔣', match: ['dictionary'], section: 'Reference' },
  { route: { name: 'definitions' }, label: 'Definitions', icon: '📐', match: ['definitions'] },
  { route: { name: 'classMap' }, label: 'Class map', icon: '🪆', match: ['classMap'] },
  { route: { name: 'toolGuide' }, label: 'Which tool?', icon: '🧭', match: ['toolGuide'] },
  { route: { name: 'exam' }, label: 'Exam Mode', icon: '⏱️', match: ['exam'], section: 'Practice' },
  { route: { name: 'bugHunt' }, label: 'Bug Hunt', icon: '🐞', match: ['bugHunt'] },
  { route: { name: 'proofs' }, label: 'Proof Workshop', icon: '📝', match: ['proofs'] },
  { route: { name: 'sandbox' }, label: 'Sandbox', icon: '🧪', match: ['sandbox'] },
  { route: { name: 'notebook' }, label: 'Mistakes', icon: '📓', match: ['notebook'] },
  { route: { name: 'progress' }, label: 'Progress', icon: '📈', match: ['progress'] },
];

const SOON = ['Flashcards'];

function Shell() {
  const [route, setRoute] = useState<Route>({ name: 'home' });
  const nav: Nav = (r) => setRoute(r);

  let page;
  switch (route.name) {
    case 'home': page = <Home nav={nav} />; break;
    case 'lessons': page = <LessonList nav={nav} />; break;
    case 'lesson': {
      const l = lessonById(route.id);
      page = l ? <LessonPage key={l.id} lesson={l} nav={nav} /> : <LessonList nav={nav} />;
      break;
    }
    case 'challenges': page = <ChallengeList nav={nav} />; break;
    case 'challenge': {
      const c = challengeById(route.id);
      page = c ? (c.grammar ? <GrammarChallengePage key={c.id} challenge={c} nav={nav} /> : c.regex ? <RegexChallengePage key={c.id} challenge={c} nav={nav} /> : <ChallengePage key={c.id} challenge={c} nav={nav} />) : <ChallengeList nav={nav} />;
      break;
    }
    case 'subsetLab': page = <SubsetLab key={route.id ?? ''} nav={nav} initialId={route.id} />; break;
    case 'grammarLab': page = <GrammarLab nav={nav} />; break;
    case 'thompsonLab': page = <ThompsonLab nav={nav} />; break;
    case 'graphLab': page = <GraphLab nav={nav} />; break;
    case 'reductionLab': page = <ReductionLab nav={nav} />; break;
    case 'classMap': page = <ClassMap nav={nav} />; break;
    case 'toolGuide': page = <ToolGuide nav={nav} />; break;
    case 'bugHunt': page = <BugHunt nav={nav} />; break;
    case 'proofs': page = <ProofWorkshop nav={nav} />; break;
    case 'dictionary': page = <Dictionary nav={nav} />; break;
    case 'definitions': page = <Definitions nav={nav} />; break;
    case 'pumping': page = <PumpingGame key={route.id ?? 'list'} nav={nav} id={route.id} />; break;
    case 'exam': page = <ExamMode nav={nav} />; break;
    case 'gnfaLab': page = <GnfaLab key={route.challengeId ?? 'free'} nav={nav} challengeId={route.challengeId} />; break;
    case 'mergeLab': page = <MergeLab key={route.challengeId ?? "free"} nav={nav} challengeId={route.challengeId} />; break;
    case 'sandbox': page = <Sandbox />; break;
    case 'notebook': page = <Notebook nav={nav} />; break;
    case 'progress': page = <ProgressPage nav={nav} />; break;
  }

  return (
    <div className="app">
      <nav className="sidebar">
        <div className="brand">
          <span className="brand-logo">◎→◉</span>
          <div>
            <div className="brand-name">Automata Gym</div>
            <div className="muted tiny">INHN0013 trainer</div>
          </div>
        </div>
        {NAV.map((n) => (
          <div key={n.label} className="nav-group">
            {n.section && <div className="nav-section">{n.section}</div>}
            <button className={`nav-item ${n.match.includes(route.name) ? 'on' : ''}`} onClick={() => nav(n.route)}>
              <span className="nav-icon">{n.icon}</span> {n.label}
            </button>
          </div>
        ))}
        <div className="nav-soon">
          <div className="muted tiny">COMING SOON</div>
          {SOON.map((s) => <div key={s} className="nav-item disabled">🚧 {s}</div>)}
        </div>
      </nav>
      <div className="content">{page}</div>
    </div>
  );
}

export default function App() {
  return (
    <ProgressProvider>
      <Shell />
    </ProgressProvider>
  );
}
