import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONTAINER } from '../src/config.js';
import { Game } from '../src/game.js';
import { seededRandom } from './helpers.js';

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
