import assert from 'node:assert/strict';
import { test } from 'node:test';
import Matter from 'matter-js';
import {
  BLACK_HOLE,
  CLEAR,
  COMBO_WINDOW_STEPS,
  CONTAINER,
  DANGER_LIMIT_STEPS,
  DANGER_Y,
  DROP_COOLDOWN_STEPS,
  DROPPABLE_LEVELS,
  FREE_UNDOS,
  MAX_COMBO_MULTIPLIER,
  PLANETS,
  RARE_DROP_CHANCE,
  RARE_DROP_LEVEL,
  RESCUE,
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

test('the smallest planets are handed out equally often, and now and then an Earth', () => {
  const game = new Game({ random: seededRandom(1) });
  const picks = 20000;
  const counts = Array(PLANETS.length).fill(0);
  for (let i = 0; i < picks; i++) counts[game.pickLevel()]++;
  assert.equal(PLANETS[RARE_DROP_LEVEL].name, 'Earth');
  counts.forEach((count, level) => {
    let expected = 0;
    if (level < DROPPABLE_LEVELS) expected = (1 - RARE_DROP_CHANCE) / DROPPABLE_LEVELS;
    if (level === RARE_DROP_LEVEL) expected = RARE_DROP_CHANCE;
    assert.ok(Math.abs(count / picks - expected) < 0.015, `${PLANETS[level].name}: ${count}`);
  });
});

/** Everything the player can see, for comparing two moments. */
function visibleState(game) {
  return {
    planets: game.planets.map(({ level, body }) => [level, body.position.x, body.position.y]),
    held: game.heldLevel,
    next: game.nextLevel,
    score: game.score,
  };
}

function dropAt(game, x) {
  game.aim(x);
  assert.equal(game.drop(), true);
}

test('an undo takes back the last drop, its merges and its points', () => {
  const game = new Game({ random: seededRandom(2) });
  game.addPlanet(3, CENTER, CONTAINER.bottom - PLANETS[3].radius);
  run(game, 60);
  game.heldLevel = 3;
  const before = visibleState(game);
  dropAt(game, CENTER);
  run(game, 120);
  assert.equal(game.score, PLANETS[4].points);
  assert.equal(game.undo(), true);
  assert.deepEqual(visibleState(game), before);
  assert.equal(game.drop(), true, 'the planet must be ready to drop again');
});

test('undos go back one drop at a time and run out', () => {
  const game = new Game({ random: seededRandom(4) });
  assert.equal(game.undo(), false, 'nothing to undo yet');
  assert.equal(game.undosLeft, FREE_UNDOS);
  const states = [];
  for (let i = 0; i < FREE_UNDOS + 2; i++) {
    states.push(visibleState(game));
    dropAt(game, CONTAINER.left + 60 + i * 60);
    run(game, 90);
  }
  for (let i = 0; i < FREE_UNDOS; i++) {
    assert.equal(game.undo(), true);
    assert.deepEqual(visibleState(game), states.pop());
  }
  assert.equal(game.canUndo, true);
  assert.equal(game.undo(), false, 'no undos left');
  game.undosLeft++;
  assert.equal(game.undo(), true, 'an extra undo works');
  assert.deepEqual(visibleState(game), states.pop());
});

test('an undo works while a Black Hole is open', () => {
  const game = new Game({ random: seededRandom(6) });
  const { radius } = PLANETS[SUN];
  game.addPlanet(SUN, CENTER, CONTAINER.bottom - radius);
  run(game, 30);
  dropAt(game, CONTAINER.left);
  game.addPlanet(SUN, CENTER, CONTAINER.bottom - radius * 3 + 0.5);
  run(game, 20);
  assert.ok(game.blackHole);
  game.undo();
  assert.equal(game.blackHole, null);
  assert.equal(game.score, 0);
  run(game, 60);
  assert.deepEqual(levelsOf(game), [SUN]);
});

/** Plays without aiming until the game is over. */
function playUntilOver(game) {
  for (let i = 0; i < 400 && !game.over; i++) {
    game.drop();
    run(game, DROP_COOLDOWN_STEPS);
  }
  assert.ok(game.over);
}

test('the second chance clears the top and gives safe drops, once per game', () => {
  const game = new Game({ random: seededRandom(5) });
  assert.equal(game.rescue(), false, 'only after the game is over');
  playUntilOver(game);
  const { score } = game;
  const before = [...game.planets];
  const top = ({ body, radius }) => body.position.y - radius;
  assert.equal(game.rescue(), true);
  assert.equal(game.over, false);
  assert.equal(game.score, score);
  assert.equal(game.planets.length, before.length - RESCUE.removedPlanets);
  const removed = before.filter((planet) => planet.removed);
  assert.ok(Math.max(...removed.map(top)) <= Math.min(...game.planets.map(top)));
  assert.equal(game.canUndo, false, 'an undo must not bring the old pile back');

  for (let i = 0; i < RESCUE.safeDrops; i++) {
    run(game, DANGER_LIMIT_STEPS * 2);
    assert.equal(game.over, false, `ended before safe drop ${i + 1}`);
    dropAt(game, CENTER);
  }
  assert.equal(game.safeDrops, 0);
  playUntilOver(game);
  assert.equal(game.rescue(), false, 'only once');
  assert.equal(game.over, true);
});

test('the power-up removes the smallest planets, a limited number of times', () => {
  const game = new Game({ random: seededRandom(3) });
  assert.equal(game.clearSmall(), false, 'too few planets to be worth an ad');
  const levels = [7, 0, 6, 2, 1, 5, 3, 0, 4, 8];
  levels.forEach((level, i) => {
    const column = i % 5;
    const y = CONTAINER.bottom - 80 - (i >= 5 ? 200 : 0);
    game.addPlanet(level, CONTAINER.left + 50 + column * 92, y);
  });
  const { score } = game;
  assert.equal(game.clearSmall(), true);
  const kept = levels.sort((a, b) => a - b).slice(CLEAR.planets);
  assert.deepEqual(levelsOf(game).sort((a, b) => a - b), kept);
  assert.equal(game.score, score);
  const types = game.takeEvents().map(({ type }) => type);
  assert.deepEqual(types, [...Array(CLEAR.planets).fill('vanish'), 'clearSmall']);

  while (game.clearsLeft > 0) assert.equal(game.clearSmall(), true);
  for (let i = 0; i < CLEAR.planets; i++) game.addPlanet(i, CONTAINER.left + 50 + i * 92, 400);
  assert.equal(game.clearSmall(), false, 'no uses left');
  assert.equal(game.planets.length, CLEAR.planets);
});

test('an undo cannot bring cleared planets back or give a use back', () => {
  const game = new Game({ random: seededRandom(3) });
  for (let i = 0; i < 7; i++) {
    game.heldLevel = i % 5;
    dropAt(game, CONTAINER.left + 40 + i * 65);
    run(game, 60);
  }
  assert.equal(game.clearSmall(), true);
  const { clearsLeft } = game;
  assert.equal(game.canUndo, false);
  const before = visibleState(game);
  dropAt(game, CENTER);
  run(game, 60);
  assert.equal(game.undo(), true, 'later drops can be undone');
  assert.deepEqual(visibleState(game), before);
  assert.equal(game.clearsLeft, clearsLeft);
});

test('the game goes on after a Black Hole, even with a pile above the line', () => {
  const game = new Game({ random: seededRandom(8) });
  const { body } = pinPlanet(game, 1);
  run(game, DANGER_LIMIT_STEPS - 10);
  makeBlackHole(game);
  while (game.blackHole) game.step();
  assert.equal(game.score, BLACK_HOLE.points);
  run(game, DANGER_LIMIT_STEPS - 10);
  assert.equal(game.over, false, 'the pile must get its full time again');
  Matter.Body.translate(body, { x: 0, y: 60 });
  for (let i = 0; i < 5; i++) {
    dropAt(game, CONTAINER.left + 60 + i * 70);
    run(game, 60);
  }
  assert.equal(game.over, false);
  assert.ok(game.score >= BLACK_HOLE.points);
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
