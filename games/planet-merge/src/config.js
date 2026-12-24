// All sizes are in world units. The renderer scales the world to fit the screen.

export const VIEW = { width: 460, height: 750 };

// Inner edges of the container.
export const CONTAINER = { left: 30, right: 430, top: 200, bottom: 720 };

// Height at which the held planet waits before it is dropped.
export const DROP_Y = 135;

// A planet reaching above this line for longer than the limit ends the game.
export const DANGER_Y = 225;
export const DANGER_LIMIT_STEPS = 120;

export const STEP_MS = 1000 / 60;

// Physics updates per step. Smaller updates keep fast or crowded planets out of the walls.
export const SUBSTEPS = 4;

// Steps between a drop and the next planet appearing.
export const DROP_COOLDOWN_STEPS = 30;

// Largest sideways nudge given to each drop. Too small to see, but without it planets dropped
// on the same spot would balance on top of each other in a tower.
export const DROP_NUDGE = 0.5;

// A drop asked for this close to the next planet being ready happens as soon as it is,
// so players who tap quickly do not feel ignored.
export const DROP_BUFFER_STEPS = 15;

// Steps a merged planet takes to grow to full size. Appearing at full size would
// shove its neighbours into the walls.
export const GROW_STEPS = 10;

// The merge ladder, smallest to biggest. `points` is the score for creating that planet,
// so the Asteroid, which is only ever dropped, has none.
export const PLANETS = [
  { name: 'Asteroid', radius: 14, points: 0 },
  { name: 'Moon', radius: 20, points: 10 },
  { name: 'Mercury', radius: 27, points: 20 },
  { name: 'Mars', radius: 34, points: 40 },
  { name: 'Venus', radius: 43, points: 70 },
  { name: 'Earth', radius: 53, points: 110 },
  { name: 'Neptune', radius: 64, points: 160 },
  { name: 'Uranus', radius: 76, points: 220 },
  { name: 'Saturn', radius: 89, points: 290 },
  { name: 'Jupiter', radius: 104, points: 370 },
  { name: 'Sun', radius: 120, points: 500 },
];

// Only the smallest planets can be dropped.
export const DROPPABLE_LEVELS = 5;

// A merge within this many steps of the last one continues the combo. The combo count
// multiplies the points, up to the maximum.
export const COMBO_WINDOW_STEPS = 45;
export const MAX_COMBO_MULTIPLIER = 5;

// Two Suns make a Black Hole. Its reach grows from nothing to `reach`; every planet whose
// centre it touches is captured and spirals in. All times are in steps.
export const BLACK_HOLE = {
  points: 2000,
  reach: 230,
  growSteps: 60,
  captureSteps: 110, // captures nothing new after this
  swallowSteps: 36, // from being captured to being gone
  totalSteps: 160,
};
