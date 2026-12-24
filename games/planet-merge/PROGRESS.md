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

## 2026-12-25: Step 2, planet visuals, next preview and score
- All 11 planets drawn in code in `src/planetArt.js`, each with a small face. They roll with the physics while the light stays at the top left.
- Saturn's ring and the Sun's glow are only decoration: planets collide with the round body. Bigger planets are drawn first so these never cover a smaller one.
- Score: each merge gives the new planet's points, from 10 (Moon) to 500 (Sun). See `PLANETS` in `src/config.js`.
- Combo: a merge within 0.75 seconds of the last one raises the multiplier, up to x5. In simulated games at a relaxed pace, most merges are x1 and few reach x5.
- "Next" panel at the top right. The container moved down a little to make room for it and the score.
- Tested in the browser at desktop size and 375px wide. Not yet tried on a real phone.
- Next: Step 3 (game over, title screen, game over screen, best score).
