# Automata Gym roadmap

Everything requested so far, in build order. Tick items off as they ship.

## Phase 1: foundation (done)
- [x] Desktop app (Electron + Vite + React + TS), progress saved to `%APPDATA%\Automata Gym\progress.json`
- [x] Course logic in `src/lib` with vitest tests
- [x] Automaton editor: add, drag, rename, start/accepting, arrows with symbol picker, self-loops, curved pairs, delete, undo/redo, auto-layout, zoom/pan
- [x] "What this state means" note on every state, shown in the write-up
- [x] Test panel with step-by-step animation (state sets for NFAs)
- [x] Live validation (missing arrows, two start states, epsilon in DFA, nondeterminism, unknown symbols, unreachable states)
- [x] Grader on all strings up to length 12, shortest counterexample, wrongly accepted/rejected, trace
- [x] 7 warm-up challenges with thinking prompt, 3-hint ladder, stars, show-solution (costs a star), exam tips
- [x] Lessons: alphabet/strings/languages, DFA basics, drawing conventions and dead states
- [x] Mistake notebook, progress page, sandbox

## Phase 2: NFAs (done)
- [x] NFA lesson (clones, ε-arrows, why not more powerful) and subset construction lesson with worked tables
- [x] 5 NFA design challenges with state limits and "must guess" / "must use ε" rules
- [x] 6 NFA to DFA conversion challenges graded by exact equivalence (all strings)
- [x] Subset Construction Lab: start closure, row-by-row table with per-cell checks, "show me how", auto-solve animation, resulting DFA
- [x] Arrows bend around states they would otherwise cross

## Phase 3: product construction (done)
- [x] Product lesson (two goldfish, formal Q1 × Q2, worked grid, accepting rules) and complement lesson (complete DFAs, NFA trap, closure proof template)
- [x] 8 AND/OR challenges, each in three tabs: DFA A, DFA B, combined (locked until A and B are correct)
- [x] "Start from the pair grid" built from YOUR A and B, "Check my arrows" with per-arrow explanations, exam marking checklist
- [x] Merge Lab: pick any two small DFAs, AND or OR, empty grid, checks, auto-solve animation
- [x] Arrow labels drawn above meaning notes; wider product grids

## Phase 4: numbers, balance, regex (done)
- [x] Binary multiples (2, 3, 4, 5 and remainder 1 mod 3) with the 2r+b rule; prefix balance challenges (4)
- [x] Regex parser (∪ or |, *, +, ε, ∅), printer, Thompson construction, exact regex equivalence
- [x] 7 "write a regex" challenges and 5 "DFA to regex" challenges, graded by exact equivalence, regex shown live as an NFA
- [x] GNFA Lab: pick the state to remove, type every new label, each label checked by meaning, final regex verified
- [x] Lessons: counting tricks (remainders, balance), regular expressions, the GNFA method

## Phase 5: exam practice (done)
- [x] Exam Mode: quick (25 min), full (75 min) and weak-spot papers built from challenges plus the lesson quiz bank; timer, no hints, no test runs, no live checks
- [x] Marking: drawings by language (shortest counterexample), regexes by exact equivalence, -2 for missing state meanings; German grade scale (50% = 4.0); points lost per topic; history saved
- [x] Mistake Notebook grouped by challenge, with Retry, "I get it now" (resolved) and a weak-spot paper button
- [x] Progress: weak spots (open mistakes + exam topic losses), per-module bars, lessons, exam history

## Phase 6a: pumping lemma (done)
- [x] Pumping game logic: all legal splits, smallest breaking i, "does this s beat every split" check, adversary strategy
- [x] Pumping Game: 9 languages (7 non-regular incl. primes and squares, 2 secretly regular), you vs the adversary, all-splits table, exam proof template
- [x] Lesson: pigeonhole intuition, quantifiers as a game, worked 0ⁿ1ⁿ proof, classic mistakes

## Phase 6b: context-free grammars (done)
- [x] Grammar parser (S -> 0S1 | ε, variables S, A, S_0, A'), Sipser CNF conversion in 5 explained steps, CYK membership, parse trees, leftmost derivations, shortest-ambiguous-string search
- [x] 7 grammar design challenges graded on every string up to length 10 (7 for three letters), with live parse trees; grammar tasks in Exam Mode
- [x] Grammar Lab: parse a string (both trees if ambiguous), ambiguity hunt, CNF step by step with the 2n - 1 fact
- [x] Lessons: CFGs and parse trees, Chomsky normal form
- [x] Desktop shortcut with an app icon (npm run shortcut)

## Phase 6c: pushdown automata (done)
- [x] PDA pen: arrow labels "read, pop → push" (eps, ->, / accepted), several moves per arrow with ;, quick-pick chips
- [x] Nondeterministic simulation (BFS over configurations, stack-height and step caps for ε-loops), stack animation in the test panel
- [x] 7 PDA challenges graded on every string up to length 10, each with a "describe it in words" key-ideas check
- [x] PDAs in the Sandbox, PDA tasks in Exam Mode, PDA lesson with a live demo

## Phase 6d: Turing machines (done)
- [x] TM pen: labels "read → write, move" (0 -> X, R; 0,1 -> R; _ is the blank), L/R/S, determinism check
- [x] Two-way infinite tape, simulation with a 5000-step cap, tape animation with a moving head and 3 speeds
- [x] 6 challenges: flip bits, shift right (anchored #w), binary +1 (computing, graded on the output tape), 0ⁿ1ⁿ, palindromes, 0ⁿ1ⁿ2ⁿ (deciding); each with a "describe it in words" check
- [x] Turing machine lesson with a live demo and a high-level description exercise for binary addition
- [x] TMs in the Sandbox and Exam Mode; new verdicts "wrong output" and "never stops"

## Phase 7: Thompson Lab (done)
- [x] Regex to NFA with building blocks: make symbol/ε blocks, drag or click them into slots, glue with ·, ∪, *, +
- [x] Exercises 0* ∪ (01)+, (((11)*(00)) ∪ 101)*, (0 ∪ 1)*00(0 ∪ 1)*, (0 ∪ ε)1* and your own regex; next-piece hint, split, undo, "build it for me"

## Phase 8: graphs and NP reductions (done)
- [x] Graph Lab: 14 puzzles (clique, vertex cover, dominating set, k-coloring, Euler path/cycle, "for which k"), each check explains WHY a selection fails; free graph editor
- [x] Reduction Lab: 3SAT to CLIQUE and 3SAT to VERTEX-COVER, build the gadget edge by edge (missing and wrong edges shown), assignments mapped to cliques and covers

## Phase 9: decidability and the big picture (done)
- [x] Lessons: decidability and the halting problem (deciders vs recognizers, diagonalization, reductions, Rice), P, NP and NP-completeness
- [x] Language class map: drag 16 languages into the nested rings regular ⊂ context-free ⊂ decidable ⊂ recognizable ⊂ all, with one-line reasons
- [x] "Which tool do I use?" decision guide with recipes, exam tips and links to the matching lab

## Phase 10: more practice for CFLs and proofs (done)
- [x] 4 PDA challenges: more a's than b's, odd length with a in the middle, twice as many a's as b's, wwᴿ where w contains aba
- [x] Grammar Lab: "Describe L(G)" in set notation (the ambiguity mode for aⁱbʲcᵏ is an example there already)
- [x] Bug Hunt: 6 buggy machines (DFA, NFA, PDA), find the string that exposes the bug
- [x] Proof Workshop: closure proofs as fill-in-the-blank templates

## Phase 11: symbols and definitions (done)
- [x] Symbol Dictionary (50 symbols: say it out loud, plain meaning, tiny example), searchable, grouped by topic
- [x] Formal Definitions (19 terms) with plain English, formal and "how to write it in the exam" boxes, and a test-me mode
- [x] Tooltips on terms and symbols in all lesson and challenge text; click to put a term on your review list
- [x] "Symbols you will need" panel on every lesson and challenge; review list in the Mistake Notebook

## Phase 12: drills (done)
- [x] Flashcards with Leitner boxes (true/false claims, symbols, definitions), saved in the progress file
- [x] Fill in the definition, decode the formula, write the tuple of a DFA/NFA/TM, quantifier ordering game

## All three specs are covered
Spec 1 (phases 1 to 6), spec 2 (every kind of drawing: PDA, TM, Thompson, GNFA, grammars, graphs, reductions, class map, tool guide) and spec 3 (dictionary, definitions, tooltips, drills, symbol panels, review list) are done. Ideas for later: more exam papers with the new task types (graphs, reductions), a parse tree you build by hand, CFL pumping game.
