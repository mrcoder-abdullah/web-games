import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  COMBO_WINDOW_STEPS,
  CONTAINER,
  DROP_COOLDOWN_STEPS,
  DROPPABLE_LEVELS,
  MAX_COMBO_MULTIPLIER,
  PLANETS,
} from '../src/config.js';
import { Game } from '../src/game.js';

const CENTER = (CONTAINER.left + CONTAINER.right) / 2;
const SUN = PLANETS.length - 1;

function seededRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function run(game, steps) {
  for (let i = 0; i < steps; i++) game.step();
}

/** Puts planets side by side on the floor, just touching. */
function placeOnFloor(game, levels) {
  let x = CONTAINER.left + 1;
  for (const level of levels) {
    const { radius } = PLANETS[level];
    game.addPlanet(level, x + radius, CONTAINER.bottom - radius);
    x += radius * 2 - 0.5;
  }
}

const levelsOf = (game) => game.planets.map((planet) => planet.level).sort((a, b) => a - b);

test('every matching pair below the Sun merges into the next planet', () => {
  for (let level = 0; level < SUN; level++) {
    const game = new Game();
    // Stacked, because two Jupiters do not fit side by side.
    const { radius } = PLANETS[level];
    game.addPlanet(level, CENTER, CONTAINER.bottom - radius);
    game.addPlanet(level, CENTER, CONTAINER.bottom - radius * 3 + 0.5);
    run(game, 60);
    assert.deepEqual(levelsOf(game), [level + 1], PLANETS[level].name);
  }
});

test('different planets do not merge', () => {
  const game = new Game();
  placeOnFloor(game, [0, 1, 2, 3]);
  run(game, 300);
  assert.deepEqual(levelsOf(game), [0, 1, 2, 3]);
});

test('three touching planets merge only once', () => {
  const game = new Game();
  placeOnFloor(game, [2, 2, 2]);
  run(game, 120);
  assert.deepEqual(levelsOf(game), [2, 3]);
});

test('two Suns stay as they are for now', () => {
  const game = new Game();
  game.addPlanet(SUN, CENTER, CONTAINER.bottom - 120);
  game.addPlanet(SUN, CENTER, CONTAINER.bottom - 360);
  run(game, 120);
  assert.deepEqual(levelsOf(game), [SUN, SUN]);
});

test('a drop needs the next planet to be ready', () => {
  const game = new Game();
  assert.equal(game.drop(), true);
  assert.equal(game.drop(), false);
  run(game, DROP_COOLDOWN_STEPS);
  assert.equal(game.drop(), true);
});

test('the previewed planet is the one you get next', () => {
  const game = new Game({ random: seededRandom(7) });
  for (let i = 0; i < 20; i++) {
    const previewed = game.nextLevel;
    game.drop();
    assert.equal(game.nextLevel, previewed, 'the preview must not change during the wait');
    run(game, DROP_COOLDOWN_STEPS);
    assert.equal(game.heldLevel, previewed);
  }
});

test('a merge scores the points of the planet it creates', () => {
  for (let level = 0; level < SUN; level++) {
    const game = new Game();
    game.scoreMerge(level + 1);
    assert.equal(game.score, PLANETS[level + 1].points);
  }
  const game = new Game();
  placeOnFloor(game, [2, 2]);
  run(game, 60);
  assert.equal(game.score, PLANETS[3].points);
});

test('quick merges build a combo, slow ones start over', () => {
  const game = new Game();
  const { points } = PLANETS[1];
  game.scoreMerge(1);
  run(game, COMBO_WINDOW_STEPS);
  game.scoreMerge(1);
  assert.equal(game.score, points + points * 2);
  run(game, COMBO_WINDOW_STEPS + 1);
  game.scoreMerge(1);
  assert.equal(game.combo, 1);
  assert.equal(game.score, points * 4);
});

test('the combo multiplier has a limit', () => {
  const game = new Game();
  for (let i = 0; i < 20; i++) game.scoreMerge(1);
  assert.equal(game.comboMultiplier, MAX_COMBO_MULTIPLIER);
});

test('only the smallest planets are handed out', () => {
  const game = new Game({ random: seededRandom(1) });
  const seen = new Set(Array.from({ length: 500 }, () => game.pickLevel()));
  assert.deepEqual([...seen].sort(), Array.from({ length: DROPPABLE_LEVELS }, (_, i) => i));
});

test('aiming outside the container still drops inside it', () => {
  for (const x of [-1000, 1000]) {
    const game = new Game();
    game.aim(x);
    game.drop();
    run(game, 120);
    const { position } = game.planets[0].body;
    assert.ok(position.x > CONTAINER.left && position.x < CONTAINER.right);
  }
});

test('planets stay inside the walls through long random games', () => {
  for (let seed = 1; seed <= 5; seed++) {
    const random = seededRandom(seed);
    const game = new Game({ random });
    let worst = 0;
    for (let drops = 0; drops < 60; drops++) {
      game.aim(CONTAINER.left + random() * (CONTAINER.right - CONTAINER.left));
      game.drop();
      for (let i = 0; i < 40; i++) {
        game.step();
        for (const { radius, body } of game.planets) {
          worst = Math.max(
            worst,
            CONTAINER.left - (body.position.x - radius),
            body.position.x + radius - CONTAINER.right,
            body.position.y + radius - CONTAINER.bottom,
          );
        }
      }
    }
    assert.ok(worst < 4, `seed ${seed}: a planet sank ${worst.toFixed(2)} units into a wall`);
  }
});
