# Web Games Repo — Instructions for Claude

This repo holds HTML5 web games made for game portals (CrazyGames first, Poki later).
We do NOT build a website. Each game lives in its own folder, gets built into a zip, and is uploaded to the portal.
The old "free tools site" plan is cancelled. Ignore anything related to it.

---

## 1. Repo structure

```
/
├── CLAUDE.md
├── README.md                 ← list of games + status
└── games/
    └── planet-merge/         ← first game
        ├── index.html
        ├── package.json
        ├── src/
        ├── assets/           ← images, sounds
        ├── PROGRESS.md       ← what was done each session
        └── dist/             ← build output (not committed)
```

New games go in `games/<game-name>/` with the same layout.

## 2. Tech rules (all games)

- Vite + vanilla JavaScript + HTML5 Canvas. No heavy engines.
- Libraries installed through npm and bundled into the build. No CDN links at runtime: the game must work fully offline from its zip.
- Physics: `matter-js`.
- Works with mouse AND touch. Test at desktop size and at a phone size (375px wide).
- Fast first load: the game should show its first screen within a couple of seconds. Compress images, keep sounds short.
- Pause correctly when the browser tab is hidden.
- No external links, no third-party ads, no tracking scripts. Portal ads come only through the portal's own SDK, added later.
- Save best score in localStorage, wrapped in try/catch.
- All art is original (drawn in code or made by us). No copied sprites, no brand names, no real logos.

## 3. Game 1: Planet Merge (working title "Cosmic Merge")

### Core idea
Suika-style merge puzzle in space. The player drops planets into a container. Two identical planets touching merge into the next bigger one. If planets stack above the danger line for more than ~2 seconds, game over.

### Merge ladder (small → big)
1. Asteroid
2. Moon
3. Mercury
4. Mars
5. Venus
6. Earth
7. Neptune
8. Uranus
9. Saturn (with ring)
10. Jupiter
11. Sun

Only the first 5 can appear as the next drop. Show a "Next" preview.

### Special twist: Black Hole
Two Suns merging create a Black Hole. It pulls in and swallows nearby planets for a short moment (clears space), gives a big score bonus, then disappears. Make it a dramatic moment: screen shake, glow, sound.

### Scoring
Each merge gives points based on the new planet's size. Combo bonus for merges that happen quickly one after another.

### Feel (this is what makes people keep playing)
- Satisfying merge effect: particles, small flash, pop sound.
- Planets look clean and cute but recognizable (Earth blue/green, Mars red, Saturn ring, etc.).
- Dark space background with slow-moving stars.
- Smooth, fair physics: no jitter, no planets passing through walls.
- "Play again" in one click after game over.

### Screens
1. Title screen: game name, Play button, best score.
2. Game screen: container, score, best score, next planet, pause button.
3. Game over: score, best score, "Play again".
4. Settings: sound on/off.

### Portal requirements to keep in mind
- Start in Basic Launch: no SDK needed, no ads. Focus only on fun, play time and players coming back the next day.
- Make a strong thumbnail/cover (bright planets, clear focal point). It affects click-through rate.
- Full Launch later: integrate the CrazyGames SDK (ads, gameplay start/stop events). Keep code structured so this is easy to add: one file `src/portal.js` with empty functions like `gameplayStart()`, `gameplayStop()`, `showMidgameAd()`.

## 4. Build plan (one step per session)

| Step | Work |
|------|------|
| 1 | Project setup (Vite, matter-js), container, dropping planets, merging works |
| 2 | Full merge ladder, planet visuals, next preview, score |
| 3 | Game over logic, title screen, game over screen, best score |
| 4 | Black Hole twist, effects, sounds, screen shake |
| 5 | Mobile/touch testing, performance, bug fixes, polish |
| 6 | Build script that creates `planet-merge.zip` from `dist/`, cover images, store text |

After each step: run the game, test it, fix bugs, update PROGRESS.md, commit and push.

## 5. Submission package (step 6)

Create `games/planet-merge/submission/` with:
- `planet-merge.zip` (contents of dist/, index.html at the root of the zip)
- Cover images in the sizes the CrazyGames developer portal asks for at upload time
- `store-text.md`: game name, short description, "How to play", controls

Before naming the game, search CrazyGames to make sure the name is not already taken.

## 6. Rules Claude must not break

- Never copy code or art from existing games.
- Never use the names "Suika" or "Watermelon Game" in the game, store text or files.
- Do not add any ads or SDK code until told to.
- Do not touch other game folders when working on one game.
