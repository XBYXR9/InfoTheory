// "Which tool do I use?" decision guide: a small tree of questions ending in a recipe.
import type { Route } from '../App';

export interface ToolResult {
  title: string;
  steps: string[];
  exam: string;
  go?: { route: Route; label: string };
}

export interface ToolNode {
  q: string;
  options: { label: string; next?: string; result?: ToolResult }[];
}

export const TOOL_TREE: Record<string, ToolNode> = {
  start: {
    q: 'What does the task ask you to do?',
    options: [
      { label: 'Show a language IS in some class (build something)', next: 'build' },
      { label: 'Show a language is NOT in some class', next: 'notin' },
      { label: 'Convert one kind of machine/expression into another', next: 'convert' },
      { label: 'Something about P, NP or a graph problem', next: 'np' },
    ],
  },
  build: {
    q: 'Which class?',
    options: [
      {
        label: 'Regular',
        result: {
          title: 'Draw a DFA, an NFA or write a regex',
          steps: ['Ask: what is the least I must remember? Each answer becomes a state.', 'Write a meaning next to every state.', 'Combining two regular languages (and, or, not)? Use closure: product construction or complement.'],
          exam: 'Give the machine AND one sentence per state. Closure arguments are short and safe.',
          go: { route: { name: 'challenges' }, label: 'DFA and NFA challenges' },
        },
      },
      {
        label: 'Context-free',
        result: {
          title: 'Write a grammar (or draw a PDA)',
          steps: ['Build matched things from the outside in: S → aSb.', 'Glue independent parts: S → AB.', 'Or: a PDA pushes for the first part and pops for the second.'],
          exam: 'Explain what each rule builds; show one derivation.',
          go: { route: { name: 'grammarLab' }, label: 'Grammar Lab' },
        },
      },
      {
        label: 'Decidable',
        result: {
          title: 'Describe a TM that ALWAYS halts',
          steps: ['M = "On input w: 1. ... 2. ... 3. accept / reject."', 'Argue every step finishes (finite loops, bounded search).', 'Often: convert to a DFA/CFG and use a known decider (A_DFA, E_DFA, E_CFG).'],
          exam: 'The halting argument is where the points are. Say WHY each loop ends.',
          go: { route: { name: 'lesson', id: 'decidability' }, label: 'Decidability lesson' },
        },
      },
      {
        label: 'Turing-recognizable',
        result: {
          title: 'A TM that accepts the members (may loop otherwise)',
          steps: ['Simulate, or try all candidates in parallel (dovetailing).', 'Accept as soon as you find the witness.'],
          exam: 'Say clearly that looping on non-members is allowed for a recognizer.',
        },
      },
      {
        label: 'NP',
        result: {
          title: 'Give a certificate and a polynomial verifier',
          steps: ['Certificate: what would convince you (e.g. the clique itself).', 'Verifier: check it in polynomial time.'],
          exam: 'Name the certificate, its size, and the running time of the check.',
        },
      },
    ],
  },
  notin: {
    q: 'Not in which class?',
    options: [
      {
        label: 'Not regular',
        result: {
          title: 'Pumping lemma (or closure with a known non-regular language)',
          steps: ['Assume regular, let p be the pumping length.', 'Pick s ∈ L with |s| ≥ p, chosen so that y lands where it hurts.', 'For EVERY split xyz with |xy| ≤ p, |y| ≥ 1, find i with xyⁱz ∉ L. Contradiction.', 'Shortcut: L ∩ (regular) = known non-regular ⇒ L not regular.'],
          exam: 'Order of quantifiers: ∃p (adversary) ∀s (you) ∀split (adversary) ∃i (you).',
          go: { route: { name: 'pumping' }, label: 'Pumping Game' },
        },
      },
      {
        label: 'Not context-free',
        result: {
          title: 'Pumping lemma for context-free languages',
          steps: ['s = uvxyz with |vxy| ≤ p and |vy| ≥ 1.', 'Typical s: 0ᵖ1ᵖ2ᵖ. vxy touches at most two letter blocks, so pumping breaks the balance.'],
          exam: 'Do the case split on where vxy sits. Every case needs an i.',
        },
      },
      {
        label: 'Not decidable',
        result: {
          title: 'Reduce a known undecidable problem to it',
          steps: ['Pick A_TM or HALT_TM.', 'Assume a decider R for your language.', 'Build a decider for A_TM using R. Contradiction.', 'Or Rice\'s theorem: a non-trivial property of L(M) is undecidable.'],
          exam: 'Direction matters: A_TM ≤ L shows L is hard. Never the other way round.',
          go: { route: { name: 'lesson', id: 'decidability' }, label: 'Decidability lesson' },
        },
      },
      {
        label: 'Not recognizable',
        result: {
          title: 'Complement trick',
          steps: ['Show the complement IS recognizable.', 'Show L is undecidable.', 'If both L and its complement were recognizable, L would be decidable. So L is not recognizable.'],
          exam: 'The classic example is the complement of A_TM.',
        },
      },
    ],
  },
  convert: {
    q: 'From what to what?',
    options: [
      { label: 'NFA → DFA', result: { title: 'Subset construction', steps: ['Start: ε-closure of the start state.', 'For each set and symbol: where can I be next? (then ε-closure)', 'Accepting: sets that contain an accepting state.'], exam: 'Write the table; draw only reachable sets.', go: { route: { name: 'subsetLab' }, label: 'Subset Lab' } } },
      { label: 'Regex → NFA', result: { title: 'Thompson construction', steps: ['One mini-NFA per symbol.', 'Glue with ε: concatenation, union, star.'], exam: 'Keep every ε-arrow; build innermost first.', go: { route: { name: 'thompsonLab' }, label: 'Thompson Lab' } } },
      { label: 'DFA → regex', result: { title: 'GNFA state elimination', steps: ['Add new start and accept states.', 'Remove states one by one: R(p,r) ∪ R(p,q) R(q,q)* R(q,r).'], exam: 'Show the label after each removal.', go: { route: { name: 'gnfaLab' }, label: 'GNFA Lab' } } },
      { label: 'Two DFAs → one (and / or)', result: { title: 'Product construction', steps: ['States are pairs (p, q).', 'Move both machines at once.', 'Accept: both (and) or at least one (or).'], exam: 'Write the pair meanings in the table.', go: { route: { name: 'mergeLab' }, label: 'Merge Lab' } } },
      { label: 'CFG → CNF', result: { title: 'Chomsky normal form in 5 steps', steps: ['New start, remove ε-rules, remove unit rules, terminals into variables, split long rules.'], exam: 'Do the steps in this order and show each grammar.', go: { route: { name: 'grammarLab' }, label: 'Grammar Lab' } } },
      { label: '3SAT → graph', result: { title: 'Gadget reduction', steps: ['CLIQUE: one vertex per literal, connect compatible literals in different clauses, k = #clauses.', 'VERTEX-COVER: variable edges, clause triangles, links; k = #vars + 2 #clauses.'], exam: 'Prove both directions and say it is polynomial.', go: { route: { name: 'reductionLab' }, label: 'Reduction Lab' } } },
    ],
  },
  np: {
    q: 'What exactly?',
    options: [
      { label: 'Show a problem is in NP', result: { title: 'Certificate + polynomial verifier', steps: ['Name the certificate (a clique, an assignment, a path).', 'Check it in polynomial time.'], exam: 'Both the size of the certificate and the checking time must be polynomial.' } },
      { label: 'Show a problem is NP-complete', result: { title: 'In NP + reduction FROM a known NP-complete problem', steps: ['1. It is in NP (certificate).', '2. Pick a known NP-complete problem (3SAT, CLIQUE, VERTEX-COVER).', '3. Reduce it TO your problem in polynomial time, prove both directions.'], exam: 'Direction: known ≤p yours.', go: { route: { name: 'reductionLab' }, label: 'Reduction Lab' } } },
      { label: 'Solve a graph question (clique, cover, coloring, Euler)', result: { title: 'Use the definition, then explain failures', steps: ['Clique: every pair connected.', 'Cover: every edge touched.', 'Coloring: neighbours differ.', 'Euler: count odd degrees.'], exam: 'To refute, name ONE bad pair / edge / vertex.', go: { route: { name: 'graphLab' }, label: 'Graph Lab' } } },
    ],
  },
};
