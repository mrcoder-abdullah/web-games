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

function collide(first, second, pairs) {
  if (!first.radius && !second.radius) return collidePolygons(first, second, pairs);

  const [a, b] = first.id < second.id ? [first, second] : [second, first];
  // The point of each body that is closest to the other: a circle's own centre, or the
  // nearest point on the wall.
  const nearA = a.radius ? a.position : nearestPointOnWall(a, b.position);
  const nearB = b.radius ? b.position : nearestPointOnWall(b, a.position);
  const dx = nearA.x - nearB.x;
  const dy = nearA.y - nearB.y;
  const distance = Math.hypot(dx, dy);
  const depth = (a.radius ?? 0) + (b.radius ?? 0) - distance;
  if (depth <= 0) return null;
  // Same centre, or a centre inside a wall: there is no direction to push in.
  if (distance === 0) return collidePolygons(first, second, pairs);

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
  const reach = b.radius ?? 0;
  collision.contactPoint.x = nearB.x + normal.x * reach;
  collision.contactPoint.y = nearB.y + normal.y * reach;
  supports[0] = collision.contactPoint;
  supports[1] = null;
  collision.supportCount = 1;
  return collision;
}

function nearestPointOnWall({ bounds }, { x, y }) {
  return {
    x: Math.min(bounds.max.x, Math.max(bounds.min.x, x)),
    y: Math.min(bounds.max.y, Math.max(bounds.min.y, y)),
  };
}

Collision.collides = collide;
