// All sizes are in world units. The renderer scales the world to fit the screen.

export const VIEW = { width: 460, height: 720 };

// Inner edges of the container.
export const CONTAINER = { left: 30, right: 430, top: 170, bottom: 690 };

// Height at which the held planet waits before it is dropped.
export const DROP_Y = 100;

export const STEP_MS = 1000 / 60;

// Physics updates per step. Smaller updates keep fast or crowded planets out of the walls.
export const SUBSTEPS = 4;

// Steps between a drop and the next planet appearing.
export const DROP_COOLDOWN_STEPS = 30;

// Steps a merged planet takes to grow to full size. Appearing at full size would
// shove its neighbours into the walls.
export const GROW_STEPS = 10;

// Smallest to biggest. Flat colours stand in until the planet art is drawn.
export const PLANETS = [
  { name: 'Asteroid', radius: 14, color: '#9a8f86' },
  { name: 'Moon', radius: 20, color: '#d5d8df' },
  { name: 'Mercury', radius: 27, color: '#b08d6e' },
  { name: 'Mars', radius: 34, color: '#e2583e' },
  { name: 'Venus', radius: 43, color: '#f0c070' },
  { name: 'Earth', radius: 53, color: '#3f8fe0' },
  { name: 'Neptune', radius: 64, color: '#4059d6' },
  { name: 'Uranus', radius: 76, color: '#8fe0e0' },
  { name: 'Saturn', radius: 89, color: '#e6cf94' },
  { name: 'Jupiter', radius: 104, color: '#d99a6c' },
  { name: 'Sun', radius: 120, color: '#ffc72e' },
];

// Only the smallest planets can be dropped.
export const DROPPABLE_LEVELS = 5;
