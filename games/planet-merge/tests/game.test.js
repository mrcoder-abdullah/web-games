import assert from 'node:assert/strict';
import { test } from 'node:test';
import Matter from 'matter-js';
import {
  BLACK_HOLE,
  COMBO_WINDOW_STEPS,
  CONTAINER,
  DANGER_LIMIT_STEPS,
  DANGER_Y,
  DROP_COOLDOWN_STEPS,
  DROPPABLE_LEVELS,
  MAX_COMBO_MULTIPLIER,
  PLANETS,
} from '../src/config.js';
import { Game } from '../src/game.js';
import { seededRandom } from './helpers.js';

const CENTER = (CONTAINER.left + CONTAINER.right) / 2;
const SUN = PLANETS.length - 1;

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

/** Steps the game until two stacked Suns have made a Black Hole. */
function makeBlackHole(game) {
  const { radius } = PLANETS[SUN];
  game.addPlanet(SUN, CENTER, CONTAINER.bottom - radius);
  game.addPlanet(SUN, CENTER, CONTAINER.bottom - radius * 3 + 0.5);
  for (let i = 0; i < 60 && !game.blackHole; i++) game.step();
  assert.ok(game.blackHole, 'no Black Hole appeared');
}

test('two Suns make a Black Hole that gives a bonus and goes away', () => {
  const game = new Game();
  makeBlackHole(game);
  assert.deepEqual(levelsOf(game), []);
  assert.equal(game.score, BLACK_HOLE.points);
  run(game, BLACK_HOLE.totalSteps);
  assert.equal(game.blackHole, null);
  assert.deepEqual(
    game.takeEvents().map((event) => event.type),
    ['blackHoleStart', 'blackHoleEnd'],
  );
});

test('the Black Hole swallows nearby planets for their points and leaves far ones', () => {
  const game = new Game();
  makeBlackHole(game);
  const { x, y } = game.blackHole;
  const near = game.addPlanet(5, x + 120, y);
  const far = game.addPlanet(0, x, y - BLACK_HOLE.reach - 100);
  // Pinned, because it would fall into the hole otherwise.
  Matter.Body.setStatic(far.body, true);
  run(game, BLACK_HOLE.totalSteps);
  assert.equal(near.removed, true);
  assert.deepEqual(levelsOf(game), [0]);
  assert.equal(game.score, BLACK_HOLE.points + PLANETS[5].points);
});

test('the danger timer waits while a Black Hole is open', () => {
  const game = new Game();
  makeBlackHole(game);
  const planet = pinPlanet(game, 1);
  while (game.blackHole.age < BLACK_HOLE.totalSteps - 1) game.step();
  assert.equal(planet.stepsInDanger, 0);
  assert.equal(game.over, false);
});

test('a drop needs the next planet to be ready', () => {
  const game = new Game();
  assert.equal(game.drop(), true);
  assert.equal(game.drop(), false);
  run(game, DROP_COOLDOWN_STEPS);
  assert.equal(game.drop(), true);
});

test('a drop asked for just before the next planet is ready happens on its own', () => {
  const game = new Game();
  game.drop();
  run(game, 1);
  game.drop(); // far too early: ignored
  run(game, DROP_COOLDOWN_STEPS + 5);
  assert.equal(game.planets.length, 1);
  game.drop();
  run(game, DROP_COOLDOWN_STEPS - 5);
  assert.equal(game.drop(), false);
  run(game, 5);
  assert.equal(game.heldLevel, null);
  assert.equal(game.takeEvents().filter(({ type }) => type === 'drop').length, 3);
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
  const game = new Game();
  placeOnFloor(game, [2, 2]);
  run(game, 60);
  assert.equal(game.score, PLANETS[3].points);
  const [event] = game.takeEvents();
  assert.equal(event.type, 'merge');
  assert.equal(event.level, 3);
  assert.equal(event.points, PLANETS[3].points);
});

test('quick merges build a combo, slow ones start over', () => {
  const game = new Game();
  const { points } = PLANETS[1];
  game.scoreMerge(points);
  run(game, COMBO_WINDOW_STEPS);
  game.scoreMerge(points);
  assert.equal(game.score, points + points * 2);
  run(game, COMBO_WINDOW_STEPS + 1);
  game.scoreMerge(points);
  assert.equal(game.combo, 1);
  assert.equal(game.score, points * 4);
});

test('the combo multiplier has a limit', () => {
  const game = new Game();
  for (let i = 0; i < 20; i++) game.scoreMerge(10);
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

/** A planet pinned in place, with its top edge the given distance above the danger line. */
function pinPlanet(game, distanceAboveLine) {
  const { radius } = PLANETS[0];
  const planet = game.addPlanet(0, CENTER, DANGER_Y + radius - distanceAboveLine);
  Matter.Body.setStatic(planet.body, true);
  return planet;
}

test('a planet above the danger line for too long ends the game', () => {
  const game = new Game();
  pinPlanet(game, 1);
  run(game, DANGER_LIMIT_STEPS);
  assert.equal(game.over, false);
  game.step();
  assert.equal(game.over, true);
});

test('a planet just below the danger line is safe', () => {
  const game = new Game();
  pinPlanet(game, -1);
  run(game, DANGER_LIMIT_STEPS * 3);
  assert.equal(game.over, false);
});

test('going back below the line resets the timer', () => {
  const game = new Game();
  const { body } = pinPlanet(game, 1);
  run(game, DANGER_LIMIT_STEPS);
  Matter.Body.translate(body, { x: 0, y: 10 });
  game.step();
  Matter.Body.translate(body, { x: 0, y: -10 });
  run(game, DANGER_LIMIT_STEPS);
  assert.equal(game.over, false);
});

test('dropping quickly into an empty container is never game over', () => {
  const game = new Game({ random: seededRandom(3) });
  for (let i = 0; i < 12; i++) {
    game.aim(CONTAINER.left + (i % 4) * 130);
    game.drop();
    run(game, DROP_COOLDOWN_STEPS);
  }
  assert.equal(game.over, false);
});

test('nothing moves or drops once the game is over', () => {
  const game = new Game();
  const falling = game.addPlanet(2, CENTER, 400);
  game.over = true;
  run(game, 10);
  assert.equal(falling.body.position.y, 400);
  assert.equal(game.drop(), false);
});

test('careless play fills the container and ends the game', () => {
  const game = new Game({ random: seededRandom(5) });
  let drops = 0;
  while (!game.over && drops < 400) {
    if (game.drop()) drops++;
    run(game, DROP_COOLDOWN_STEPS);
  }
  assert.ok(game.over, 'still going after 400 drops');
  assert.ok(drops > 15, `ended after only ${drops} drops`);
});
