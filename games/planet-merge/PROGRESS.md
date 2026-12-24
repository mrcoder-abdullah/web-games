# Planet Merge: Progress

## 2026-12-25: Repo setup
- Created the folder structure. No game code yet.
- Next: Step 1 (Vite, matter-js, container, dropping planets, merging).

## 2026-12-25: Step 1, container, dropping and merging
- Vite and matter-js set up. `npm run dev`, `npm test`, `npm run build`.
- Container, held planet with aim line, short wait between drops. Mouse: move and click. Touch: drag and lift.
- Two identical planets merge into the next one, all the way up to the Sun. Two Suns do nothing until the Black Hole (Step 4).
- Merged planets grow to full size over 10 steps, and physics runs 4 substeps per step. Without both, planets were pushed up to 28 units into the walls; now it is under 4.
- Files: `src/config.js` (sizes and tuning), `src/game.js` (rules and physics, no browser code), `src/renderer.js`, `src/input.js`, `src/main.js`.
- Tested in the browser at desktop size and 375px wide, using mouse input. Not yet tried on a real phone.
- Planets are flat coloured circles for now. There is no game over yet, so the pile can grow past the top.
- Next: Step 2 (planet visuals, next preview, score).
