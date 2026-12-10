# Automata Gym 🏋️

A desktop learning game for Theory of Computation (TUM INHN0013). Draw automata, test them, get graded with the shortest counterexample.

## Run it

```
npm install
npm run dev
```

`npm run dev` starts Vite and opens the desktop window. (`npm run dev:web` runs it in a browser instead.)

Progress is saved to `%APPDATA%\Automata Gym\progress.json` (with a `.bak` of the previous save). In browser mode it uses localStorage.

## Other commands

| Command | What it does |
| --- | --- |
| `npm test` | Run the unit tests (vitest) |
| `npm run build` | Type-check and build the renderer into `dist/` |
| `npm start` | Run the desktop app from the built `dist/` |
| `npm run dist` | Build a Windows installer into `release/` |

## Layout

- `src/lib/` plain TypeScript course logic (simulation, validation, grading, subset/product constructions) with tests
- `src/content/` lessons and challenges (every challenge solution is tested against its reference predicate)
- `src/components/`, `src/pages/` React UI
- `electron/` desktop shell and the save-file bridge

See `ROADMAP.md` for what is coming next.

## Desktop shortcut

```
npm run shortcut
```

Builds the app and puts an "Automata Gym" shortcut (with its own icon) on your desktop. The shortcut opens the built version, so run it again after pulling new changes.
