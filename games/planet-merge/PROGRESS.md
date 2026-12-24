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

## 2026-12-25: Step 5, touch testing, performance and polish
- Tested in Chrome with real touch events, a 375px screen and the processor slowed 6 times. Not yet tried on a real phone.
- Performance: old and new build side by side, playing about 90 drops each. Work per frame fell from 6.9 to 1.7 ms, and slow frames from 6% to 0%. Results vary with what else the computer is doing (one older-build run had 53% slow frames, and new-build runs before the last change ranged from 0% to 65%), so only compare builds that run at the same time.
  - `src/circleCollision.js` replaces matter-js's polygon comparison with exact circles, about 3 times faster.
  - Planet pictures are painted ahead of time, one per frame. The Black Hole's noise is made once. Floating points are drawn once per label.
- Because circles are now exact, each drop gets a sideways nudge of up to half a unit (`DROP_NUDGE`). Without it, planets dropped on one spot balance in a tower and end the game after about 14 drops.
- Polish: a drop tapped up to a quarter second early happens as soon as the next planet is ready. The next planet grows into view. The pause button has a bigger touch area. Sound restarts by itself if the phone stopped it.
- Checked: second finger, cancelled touch, release at the screen edge, tap bursts, pausing, and screens of 320x568, 667x375 and 768x1024.
- Open question, Black Hole: a careful simulated player ended after 109 to 138 drops and never got past Saturn, but two Suns need about 330 drops. With planets 20% smaller, two of three runs reached Jupiter by about 117 drops and were still going when the test stopped. Not changed, needs a decision.
- Next: Step 6 (zip, cover images, store text).

## 2026-12-25: Balance change, planets 20% smaller
- All planet sizes reduced by 20% (`PLANETS` in `src/config.js`), so games last longer and the Black Hole is easier to reach. Points and all other rules are unchanged.
- Simulated careless games now end after 146 to 179 drops (86 to 131 before). A careful simulated player lasted 216 to 300 drops (109 to 138 before) and reached Jupiter in two of three games, but still made no Black Hole.
- More planets fit now, 45 to 58 at the end of a game. The circle check was made cheaper to help with that. On a heavily slowed phone, an overfilled container of 50 planets still runs at about 30 fps.
- Next: the owner plays it and decides if the balance feels right, then Step 6 (zip, cover images, store text).

## 2026-12-25: Playtest changes: Earth drops, undo, second chance, ad placeholder
- Earth is now a rare drop (12% of drops, `RARE_DROP_CHANCE` in `src/config.js`). Planet sizes are unchanged. This replaces the rule in `CLAUDE.md` that only the first 5 planets are dropped.
- **Goal not reached: 1 in 4 games making a Black Hole.** Measured with simulated players that aim carefully and see the next planet, playing on through the second chance but not using undo:
  - 12% Earths: a Sun in 15 of 31 games. No Black Hole in any run at 45% Earths or less, except 1 of 8 games at 20% with a less precise player.
  - 60% Earths: 0 of 10 games. 80%: 8 of 16. So a fixed rate would have to be somewhere around 70%, which is not rare.
  - 12%, raised to 70% while a Sun is in the container: 2 of 31 games. Not built.
  - Why: at normal rates the container is full at about the planet mass that two Suns need, so a second Sun rarely fits. It needs another rule change, which is the owner's decision.
- Undo button: 3 free per game, each takes back the last drop with its merges and points (also a best score it made). Up to 10 drops back in a row. After that, each watched ad gives one more undo.
- Second chance, once per game: when the line is crossed, "Watch an ad to continue" removes the 3 highest planets and gives 4 safe drops, during which the danger line does nothing. Undo cannot go back past it. Numbers are in `RESCUE`.
- Ads: `src/portal.js` is the only place for them. `showRewardedAd()` gives the reward at once for now, no SDK. Where `isRewardedAdAvailable()` is false, the ad undo and the second chance are hidden. To see that, open the game with `?ads=off`.
- Black Hole: the bonus is now a fixed 10,000 points (was 2,000 times the combo). The game went on afterwards already, but the danger timers continued where they had stopped, so it could end right after. Now every planet gets its full 2 seconds again.
- The top bar was rearranged to fit the undo button; the best score is now under the score.
- Tested with real touches in Chrome at 375x667: every new flow with ads on, off, not watched and failing, and the touch checks from Step 5 again. Not yet tried on a real phone.
- Next: the owner plays it and decides about the Black Hole, then Step 6 (zip, cover images, store text, SDK).

## 2026-12-25: Wider container, "clear small planets", space background, music
- The container is 20% wider (`CONTAINER`, `VIEW` in `src/config.js`), Earth stays at 12%. Measured in about 80 simulated games per width: a Black Hole in 10% of games (8 of 83) and a Sun in 78%, against 0 of 82 and 38% before. 10% wider gave 3 of 81, 30% wider 6 of 81. The owner decided that about 1 in 10 is right, so balance tuning is finished. These games were played without the new power-up, which probably makes a Black Hole somewhat more likely.
- Planets look about 15% smaller on a phone in portrait. Buttons, score and panels were enlarged in world units to make up for it.
- New power-up, "clear small planets": after a rewarded ad it removes the 5 smallest planets, twice per game (`CLEAR`). No points. It is greyed out with fewer than 5 planets. Undo cannot go back past it, or it would bring the planets back. Hidden when ads are off.
- `src/background.js`: nebulas, two galaxies and three far planets that drift slowly behind the stars. They are painted once per screen size and then only moved.
- `src/music.js`: a 54 second ambient loop, composed for this game and made in code with Web Audio. **There are no music files and no licences to track.** It starts after Play, stops when paused or in a hidden tab, and is much quieter than the merge sounds (`MUSIC_VOLUME`).
- The sound button is now two: "Effects" and "Music". Both choices are remembered.
- Speed on a simulated phone (375x667, Chrome):
  - Normal play stays at 60 fps with the processor slowed 6 times, the same as the version before. The background makes no measurable difference.
  - With the container full, at the very end of a game: 60 fps at 4 times slower, about 40 at 6 times slower (48 with the old width). The physics of more planets causes this.
- Tested with real touches: the power-up, music, undo, second chance, Black Hole, ads off, not watched and failing, and the touch checks from Step 5. Not yet tried on a real phone. Nobody has judged the music by ear yet.
- Next: the owner plays it, then Step 6 (zip, cover images, store text, SDK).
