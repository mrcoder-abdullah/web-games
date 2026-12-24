import Matter from 'matter-js';

const { Bodies, Collision, Pair } = Matter;

// matter-js treats a circle as a polygon with many sides, and comparing those took most of
// the game's time. Every planet is a true circle and every wall an upright rectangle, so
// the exact answer is a few sums. This replaces the comparison and nothing else: matter-js
// still finds the candidates and solves the contacts.

const SIDES = 16;
const collidePolygons = Collision.collides;

/** A round body. Only collides as a circle after `body.radius` is set, as done here. */
export function createCircle(x, y, radius, options) {
  // matter-js picks candidates by their polygon's bounds, so the polygon goes around the
  // circle, not inside it. Otherwise light contacts would be missed.
  const body = Bodies.polygon(x, y, SIDES, radius / Math.cos(Math.PI / SIDES), options);
  body.radius = radius;
  return body;
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// Runs thousands of times per frame, so it creates no objects and gives up early.
function collide(first, second, pairs) {
  if (!first.radius && !second.radius) return collidePolygons(first, second, pairs);

  const a = first.id < second.id ? first : second;
  const b = a === first ? second : first;
  // The point of each body that is closest to the other: a circle's own centre, or the
  // nearest point on the wall.
  let { x: aX, y: aY } = a.position;
  let { x: bX, y: bY } = b.position;
  if (!a.radius) {
    aX = clamp(bX, a.bounds.min.x, a.bounds.max.x);
    aY = clamp(bY, a.bounds.min.y, a.bounds.max.y);
  } else if (!b.radius) {
    bX = clamp(aX, b.bounds.min.x, b.bounds.max.x);
    bY = clamp(aY, b.bounds.min.y, b.bounds.max.y);
  }
  const dx = aX - bX;
  const dy = aY - bY;
  const reach = (a.radius || 0) + (b.radius || 0);
  const distanceSquared = dx * dx + dy * dy;
  if (distanceSquared >= reach * reach) return null;
  // Same centre, or a centre inside a wall: there is no direction to push in.
  if (distanceSquared === 0) return collidePolygons(first, second, pairs);
  const distance = Math.sqrt(distanceSquared);
  const depth = reach - distance;

  const collision = pairs?.table[Pair.id(a, b)]?.collision ?? Collision.create(a, b);
  const { normal, tangent, penetration, supports } = collision;
  collision.collided = true;
  collision.depth = depth;
  // The normal points from b to a.
  normal.x = dx / distance;
  normal.y = dy / distance;
  tangent.x = -normal.y;
  tangent.y = normal.x;
  penetration.x = normal.x * depth;
  penetration.y = normal.y * depth;
  // Circles touch at one point. Reusing the object tells matter-js it is the same contact.
  collision.contactPoint ??= { x: 0, y: 0 };
  collision.contactPoint.x = bX + normal.x * (b.radius || 0);
  collision.contactPoint.y = bY + normal.y * (b.radius || 0);
  supports[0] = collision.contactPoint;
  supports[1] = null;
  collision.supportCount = 1;
  return collision;
}

Collision.collides = collide;
