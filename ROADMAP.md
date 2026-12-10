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

## Original spec, remaining phases
2. (done above) NFA lesson and NFA challenges (3-state NFA "a then later b"), epsilon closure, **Subset Construction Lab** (fill the table row by row, app draws the DFA), NFA to DFA challenges checked by equivalence
3. (done above) **Merge Lab** (product AND/OR with the empty pair grid you fill in, auto-solve animation), complement lesson, all AND/OR challenges
4. (done above) Binary multiples of 3, 5, 7 (state = value mod k, update 2r+b mod k); prefix balance (1 and 2); regex lesson; GNFA state elimination lesson
5. (done in phase 5) **Exam Mode** (timed, random, no hints, exam-style marking), progress per module with weak spots
6. Pumping lemma lessons and templates, CFG/PDA phase; bug hunts; closure proofs with templates; true/false flashcards (regex identities, closure, pumping claims)

## Spec 2: every kind of drawing
- Editor "pens": automaton nodes, tree nodes, graph vertices, tape cells; label syntax per mode; meaning note on every node
1. PDA editor: stack beside diagram with push/pop animation, label `read, pop -> push`, grading by bounded nondeterministic search (length 10, step cap). Challenges: more a's than b's; odd length with middle a; twice as many a's as b's; w w^R where w contains aba; a^n b^n; palindromes. Plus "describe the PDA in words" mode
2. Turing machine editor: tape + moving head, label `read -> write, L/R`, step cap. Challenges: shift right; binary +1; 0^n 1^n; high-level description mode for binary addition (checks key ideas)
3. Regex to NFA (Thompson) with drag-and-connect building blocks. Challenges: 0* ∪ (01)+; (((11)*(00)) ∪ 101)*; (0 ∪ 1)*00(0 ∪ 1)*
4. (done in phase 4) DFA to regex via GNFA: you pick states to eliminate and type labels, equivalence checked each step
5. Parse tree builder, leftmost derivations, ambiguity mode (a^i b^j c^k, i = j or j = k), guided CNF conversion, 2n - 1 derivation steps, grammar design challenges, describe L(G) in set notation
6. Graph editor: clique, vertex cover, dominating set, k-coloring, Euler cycle/path, "for which k" multiple choice, explanations of why a selection fails
7. NP reduction gadgets: 3SAT to CLIQUE and 3SAT to VERTEX COVER, checked edges, assignment mapped to clique
8. Language class diagram: drag languages into nested rings with one-line reasons
- Exam Mode across all modules; "Which tool do I use?" decision guide; per-module progress with weak spots

## Spec 3: definitions and symbols
1. Searchable Symbol Dictionary grouped by topic (say it out loud, plain meaning, tiny example)
2. Formal Definitions page (DFA, NFA, acceptance, PDA, CFG, TM, decider vs recognizer, pumping lemmas with quantifier order, P, NP, NP-complete, reductions), each with "plain English" and "how to write it in the exam" boxes
3. Tooltips on symbols and terms everywhere
4. Practice: spaced-repetition flashcards, fill in the blanks, decode-this-formula, write the 5-tuple of a drawn DFA/NFA/TM, quantifier ordering game
5. "Symbols you will need" side panel per lesson and challenge
6. Confused terms go to the mistake notebook review list
