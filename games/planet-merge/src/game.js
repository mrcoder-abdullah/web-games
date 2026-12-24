import Matter from 'matter-js';
import { createCircle } from './circleCollision.js';
import {
  BLACK_HOLE,
  CLEAR,
  COMBO_WINDOW_STEPS,
  CONTAINER,
  DANGER_LIMIT_STEPS,
  DANGER_Y,
  DROP_BUFFER_STEPS,
  DROP_COOLDOWN_STEPS,
  DROP_NUDGE,
  DROP_Y,
  DROPPABLE_LEVELS,
  FREE_UNDOS,
  GROW_STEPS,
  MAX_COMBO_MULTIPLIER,
  PLANETS,
  RARE_DROP_CHANCE,
  RARE_DROP_LEVEL,
  RESCUE,
  STEP_MS,
  SUBSTEPS,
  UNDO_HISTORY,
} from './config.js';

const { Bodies, Body, Composite, Engine, Events } = Matter;

const WALL_THICKNESS = 200;
// The walls carry on far above the visible container so nothing can escape sideways.
const WALL_HEIGHT = 4000;

const PLANET_PHYSICS = {
  density: 0.001,
  friction: 0.15,
  frictionStatic: 0.3,
  frictionAir: 0.005,
  restitution: 0.1,
};

function clampToContainer(x, radius) {
  return Math.min(CONTAINER.right - radius, Math.max(CONTAINER.left + radius, x));
}

/** Where a captured planet is on its spiral into the hole, `age` steps after its capture. */
export function pathIntoHole(hole, captured, age) {
  const progress = Math.min(1, Math.max(0, age / BLACK_HOLE.swallowSteps)) ** 2;
  const distance = captured.distance * (1 - progress);
  const direction = captured.direction + progress * 2.6;
  return {
    x: hole.x + Math.cos(direction) * distance,
    y: hole.y + Math.sin(direction) * distance,
    radius: captured.radius * (1 - progress),
    angle: captured.angle + progress * 5,
  };
}

/** Game rules and physics. Knows nothing about the screen, so it also runs in tests. */
export class Game {
  constructor({ random = Math.random } = {}) {
    this.random = random;
    this.planets = [];
    this.touchingPairs = [];
    this.cooldown = 0;
    this.dropWaiting = false;
    this.stepsHeld = 0;
    this.score = 0;
    this.combo = 0;
    this.stepsSinceMerge = Infinity;
    this.over = false;
    this.undosLeft = FREE_UNDOS;
    this.history = []; // the game just before each of the latest drops
    this.rescueUsed = false;
    this.clearsLeft = CLEAR.uses;
    this.safeDrops = 0;
    this.blackHole = null;
    // What happened in the latest step or drop, for effects and sounds. See takeEvents().
    this.events = [];
    this.aimX = (CONTAINER.left + CONTAINER.right) / 2;

    this.engine = Engine.create();
    this.engine.gravity.y = 1.4;
    Composite.add(this.engine.world, this.createWalls());

    const collectPairs = (event) => {
      for (const { bodyA, bodyB } of event.pairs) {
        if (bodyA.planet && bodyB.planet) this.touchingPairs.push([bodyA.planet, bodyB.planet]);
      }
    };
    Events.on(this.engine, 'collisionStart', collectPairs);
    Events.on(this.engine, 'collisionActive', collectPairs);

    this.heldLevel = this.pickLevel();
    this.nextLevel = this.pickLevel();
  }

  createWalls() {
    const { left, right, bottom } = CONTAINER;
    const options = { isStatic: true, friction: 0.15 };
    const half = WALL_THICKNESS / 2;
    const wallY = bottom + WALL_THICKNESS - WALL_HEIGHT / 2;
    const floorWidth = right - left + WALL_THICKNESS * 2;
    return [
      Bodies.rectangle(left - half, wallY, WALL_THICKNESS, WALL_HEIGHT, options),
      Bodies.rectangle(right + half, wallY, WALL_THICKNESS, WALL_HEIGHT, options),
      Bodies.rectangle((left + right) / 2, bottom + half, floorWidth, WALL_THICKNESS, options),
    ];
  }

  pickLevel() {
    if (this.random() < RARE_DROP_CHANCE) return RARE_DROP_LEVEL;
    return Math.floor(this.random() * DROPPABLE_LEVELS);
  }

  /** Where the held planet hangs: the aimed position, kept inside the walls. */
  get heldX() {
    if (this.heldLevel === null) return this.aimX;
    return clampToContainer(this.aimX, PLANETS[this.heldLevel].radius);
  }

  aim(x) {
    this.aimX = x;
  }

  /** Drops the held planet. Returns false if there is none ready or the game is over. */
  drop() {
    if (this.over) return false;
    if (this.heldLevel === null) {
      this.dropWaiting = this.cooldown <= DROP_BUFFER_STEPS;
      return false;
    }
    this.history.push(this.takeSnapshot());
    if (this.history.length > UNDO_HISTORY) this.history.shift();
    if (this.safeDrops > 0) this.safeDrops--;

    const nudge = (this.random() * 2 - 1) * DROP_NUDGE;
    const x = clampToContainer(this.heldX + nudge, PLANETS[this.heldLevel].radius);
    this.addPlanet(this.heldLevel, x, DROP_Y);
    this.heldLevel = null;
    this.cooldown = DROP_COOLDOWN_STEPS;
    this.events.push({ type: 'drop' });
    return true;
  }

  takeSnapshot() {
    return {
      planets: this.planets.map(({ body, level, radius, growth }) => ({
        level,
        radius,
        growth,
        x: body.position.x,
        y: body.position.y,
        angle: body.angle,
        velocity: Body.getVelocity(body),
        spin: Body.getAngularVelocity(body),
      })),
      heldLevel: this.heldLevel,
      nextLevel: this.nextLevel,
      score: this.score,
      combo: this.combo,
      stepsSinceMerge: this.stepsSinceMerge,
      safeDrops: this.safeDrops,
      blackHole: structuredClone(this.blackHole),
    };
  }

  restoreSnapshot({ planets, ...state }) {
    for (const planet of [...this.planets]) this.removePlanet(planet);
    for (const { level, x, y, radius, growth, angle, velocity, spin } of planets) {
      const planet = this.addPlanet(level, x, y, radius);
      planet.growth = growth;
      planet.previousAngle = angle;
      Body.setAngle(planet.body, angle);
      Body.setVelocity(planet.body, velocity);
      Body.setAngularVelocity(planet.body, spin);
    }
    Object.assign(this, state);
    this.cooldown = 0;
    this.dropWaiting = false;
    this.stepsHeld = 0;
  }

  get canUndo() {
    return !this.over && this.history.length > 0;
  }

  /** Takes back the last drop and everything it caused, including its points. */
  undo() {
    if (!this.canUndo || this.undosLeft === 0) return false;
    this.undosLeft--;
    this.restoreSnapshot(this.history.pop());
    this.events = [{ type: 'undo' }];
    return true;
  }

  /** The second chance: carries on after the game was over. Works once per game. */
  rescue() {
    if (!this.over || this.rescueUsed) return false;
    this.rescueUsed = true;
    this.over = false;
    this.safeDrops = RESCUE.safeDrops;
    // The past is gone, or an undo could bring back the pile that ended the game.
    this.history = [];
    const top = ({ body, radius }) => body.position.y - radius;
    const highest = [...this.planets].sort((a, b) => top(a) - top(b));
    this.vanish(highest.slice(0, RESCUE.removedPlanets));
    this.events.push({ type: 'rescue' });
    return true;
  }

  /** Not with fewer planets than it removes, so that nobody watches an ad for half a reward. */
  get canClearSmall() {
    return !this.over && this.clearsLeft > 0 && this.planets.length >= CLEAR.planets;
  }

  /** The power-up: removes the smallest planets, without giving points for them. */
  clearSmall() {
    if (!this.canClearSmall) return false;
    this.clearsLeft--;
    // An undo would bring the planets back, and the player paid for this with an ad.
    this.history = [];
    const smallest = [...this.planets].sort(
      (a, b) => a.level - b.level || a.body.position.y - b.body.position.y,
    );
    this.vanish(smallest.slice(0, CLEAR.planets));
    this.events.push({ type: 'clearSmall' });
    return true;
  }

  vanish(planets) {
    for (const planet of planets) {
      const { level, radius, body } = planet;
      const { x, y } = body.position;
      this.events.push({ type: 'vanish', x, y, level, radius, angle: body.angle });
      this.removePlanet(planet);
    }
  }

  /** Returns everything that happened since the last call. */
  takeEvents() {
    const events = this.events;
    this.events = [];
    return events;
  }

  /** A `radius` below the planet's full size makes it grow to full size over GROW_STEPS. */
  addPlanet(level, x, y, radius = PLANETS[level].radius) {
    const body = createCircle(x, y, radius, PLANET_PHYSICS);
    const growth = (PLANETS[level].radius - radius) / GROW_STEPS;
    const planet = {
      level,
      body,
      radius,
      growth,
      previousX: x,
      previousY: y,
      previousAngle: 0,
      stepsInDanger: 0,
      removed: false,
    };
    body.planet = planet;
    this.planets.push(planet);
    Composite.add(this.engine.world, body);
    return planet;
  }

  removePlanet(planet) {
    planet.removed = true;
    Composite.remove(this.engine.world, planet.body);
    this.planets.splice(this.planets.indexOf(planet), 1);
  }

  /** Advances the game by exactly one fixed step (STEP_MS). Does nothing once it is over. */
  step() {
    if (this.over) return;

    for (const planet of this.planets) {
      planet.previousX = planet.body.position.x;
      planet.previousY = planet.body.position.y;
      planet.previousAngle = planet.body.angle;
      this.grow(planet);
    }

    this.stepsSinceMerge++;
    this.touchingPairs.length = 0;
    for (let i = 0; i < SUBSTEPS; i++) Engine.update(this.engine, STEP_MS / SUBSTEPS);
    for (const [a, b] of this.touchingPairs) this.tryMerge(a, b);
    this.updateBlackHole();
    this.checkDanger();

    this.stepsHeld++;
    if (this.heldLevel === null && --this.cooldown <= 0) this.readyNextPlanet();
  }

  readyNextPlanet() {
    this.heldLevel = this.nextLevel;
    this.nextLevel = this.pickLevel();
    this.stepsHeld = 0;
    if (this.dropWaiting) {
      this.dropWaiting = false;
      this.drop();
    }
  }

  /** Each planet has its own timer, so planets falling past the line never add up. */
  checkDanger() {
    // No danger while a Black Hole makes room or while safe drops are left. Every planet
    // gets its full time again afterwards.
    if (this.blackHole || this.safeDrops > 0) {
      for (const planet of this.planets) planet.stepsInDanger = 0;
      return;
    }
    for (const planet of this.planets) {
      const isAbove = planet.body.position.y - planet.radius < DANGER_Y;
      planet.stepsInDanger = isAbove ? planet.stepsInDanger + 1 : 0;
      if (planet.stepsInDanger > DANGER_LIMIT_STEPS) this.over = true;
    }
    if (this.over) this.events.push({ type: 'over' });
  }

  grow(planet) {
    const fullRadius = PLANETS[planet.level].radius;
    if (planet.radius === fullRadius) return;
    const radius = Math.min(fullRadius, planet.radius + planet.growth);
    const factor = radius / planet.radius;
    Body.scale(planet.body, factor, factor);
    planet.radius = radius;
    planet.body.radius = radius;
  }

  tryMerge(a, b) {
    // A planet that already merged this step cannot merge a second time.
    if (a.removed || b.removed || a.level !== b.level) return;
    const makesBlackHole = a.level === PLANETS.length - 1;
    if (makesBlackHole && this.blackHole) return;

    const radius = Math.max(a.radius, b.radius);
    const x = (a.body.position.x + b.body.position.x) / 2;
    const y = (a.body.position.y + b.body.position.y) / 2;
    if (makesBlackHole) {
      this.removePlanet(a);
      this.removePlanet(b);
      this.blackHole = { x, y, age: 0, captured: [] };
      this.score += BLACK_HOLE.points;
      this.events.push({ type: 'blackHoleStart', x, y, points: BLACK_HOLE.points });
      return;
    }

    // getVelocity, unlike body.velocity, does not depend on the number of substeps.
    const velocityA = Body.getVelocity(a.body);
    const velocityB = Body.getVelocity(b.body);
    const velocity = {
      x: (velocityA.x + velocityB.x) / 2,
      y: (velocityA.y + velocityB.y) / 2,
    };

    this.removePlanet(a);
    this.removePlanet(b);
    Body.setVelocity(this.addPlanet(a.level + 1, x, y, radius).body, velocity);
    const level = a.level + 1;
    const points = this.scoreMerge(PLANETS[level].points);
    this.events.push({ type: 'merge', x, y, level, points, multiplier: this.comboMultiplier });
  }

  updateBlackHole() {
    const hole = this.blackHole;
    if (!hole) return;
    hole.age++;

    for (const captured of hole.captured) captured.age++;
    const isSwallowed = ({ age }) => age >= BLACK_HOLE.swallowSteps;
    for (const { level } of hole.captured.filter(isSwallowed)) {
      this.score += PLANETS[level].points;
      this.events.push({ type: 'swallow', level });
    }
    hole.captured = hole.captured.filter((captured) => !isSwallowed(captured));

    if (hole.age <= BLACK_HOLE.captureSteps) {
      const reach = BLACK_HOLE.reach * Math.min(1, hole.age / BLACK_HOLE.growSteps);
      for (const planet of [...this.planets]) this.captureWithin(reach, planet);
    }
    if (hole.age >= BLACK_HOLE.totalSteps) {
      this.blackHole = null;
      this.events.push({ type: 'blackHoleEnd', x: hole.x, y: hole.y });
    }
  }

  /** Captured planets leave the physics world, so the pile above them can fall freely. */
  captureWithin(reach, planet) {
    const hole = this.blackHole;
    const { position, angle } = planet.body;
    const dx = position.x - hole.x;
    const dy = position.y - hole.y;
    const distance = Math.hypot(dx, dy);
    if (distance > reach) return;
    this.removePlanet(planet);
    hole.captured.push({
      level: planet.level,
      radius: planet.radius,
      distance,
      direction: Math.atan2(dy, dx),
      angle,
      age: 0,
    });
  }

  /** Adds the points for a merge, multiplied by the combo, and returns how many it gave. */
  scoreMerge(points) {
    this.combo = this.stepsSinceMerge <= COMBO_WINDOW_STEPS ? this.combo + 1 : 1;
    this.stepsSinceMerge = 0;
    const total = points * this.comboMultiplier;
    this.score += total;
    return total;
  }

  /** What the latest merge's points were multiplied by. */
  get comboMultiplier() {
    return Math.min(this.combo, MAX_COMBO_MULTIPLIER);
  }
}
