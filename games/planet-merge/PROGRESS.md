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

## 2026-12-25: Step 3, game over, screens and best score
- Danger line near the top of the container. A planet reaching above it for more than 2 seconds in a row ends the game. Each planet has its own timer, so fast drops falling past the line never count.
- Warning: the line and the planet's outline turn red as its time runs out. At the end the game freezes for 0.9 seconds, then the game over screen appears.
- Title screen (name, Play, best score) and game over screen (score, best score or "New best!", Play again). They are HTML over the canvas: `src/screens.js`, `src/style.css`.
- Best score is saved in localStorage as soon as it is beaten, and the game still works if storage is blocked: `src/storage.js`.
- Fixed: on phones the HTML layer widened the page and sat out of place. The renderer now measures the canvas, not the window.
- In 8 simulated games with careless play, the game ended after 79 to 113 drops and no planet left the container.
- Tested full rounds in the browser at desktop size and 375px wide, and turning the screen in the middle of a game. Not yet tried on a real phone.
- Still to do, not listed in any step: pause button and the settings screen (sound on/off). Best done in Step 4 together with the sounds.
- Next: Step 4 (Black Hole, effects, sounds, screen shake).

## 2026-12-25: Step 4, Black Hole, effects, sounds and screen shake
- Two Suns make a Black Hole for about 2.7 seconds. It gives 2,000 points (times the combo), pulls in planets within 230 units, gives their points too, then closes. The danger timers wait while it is open. Numbers are in `BLACK_HOLE` in `src/config.js`.
- `src/game.js` reports what happens as events (`takeEvents()`). Effects and sounds react to those, and the later portal code can do the same.
- Effects (`src/effects.js`): particles, flash and floating points on every merge. The screen shakes for big merges, the Black Hole and game over, but not if the device asks for reduced motion.
- Sounds (`src/sound.js`) are made in code, so there are no audio files. They start after the first click, as browsers require.
- Slow-moving stars in the background.
- Pause button and pause screen. Switching to another tab pauses the game. Sound on/off is on the title and pause screens, and is remembered.
- Tested in the browser at desktop size and 375px wide. The sounds were measured (no clipping), but nobody has judged them by ear yet. Not yet tried on a real phone.
- To check in Step 5: the Black Hole needs roughly 330 drops at best, so see whether real players ever reach it.
- Next: Step 5 (mobile/touch testing, performance, bug fixes, polish).
