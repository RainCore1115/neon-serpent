// Deterministic screenshot scenes for ?shot=start|play|end&seed=N.

import { createState, resetRun, spawnFood, spawnBonus, DIRS, step } from './world.js';

function parseParams(search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  if (!shot) return null;
  const seedRaw = params.get('seed');
  const seed = seedRaw !== null && seedRaw !== '' ? Number(seedRaw) >>> 0 : 1337;
  return { shot, seed };
}

// Build a mid-game scene: a long, curvy snake, orbs on the field, HUD values.
function buildPlayScene(state) {
  resetRun(state);
  state.score = 0;
  state.wave = 1;
  state.orbsEaten = 0;
  state.lives = 3;

  // Hand-authored serpentine path that reads well in a screenshot.
  const path = [
    [8, 14], [9, 14], [10, 14], [11, 14], [12, 14], [13, 14],
    [13, 13], [13, 12], [13, 11], [13, 10],
    [14, 10], [15, 10], [16, 10], [17, 10], [18, 10],
    [18, 11], [18, 12], [18, 13], [18, 14], [18, 15],
    [17, 15], [16, 15], [15, 15], [14, 15],
    [14, 16], [14, 17], [14, 18],
    [13, 18], [12, 18], [11, 18], [10, 18], [9, 18],
  ];
  // Head first.
  const head = path[path.length - 1];
  const ordered = path.slice().reverse();
  state.snake = ordered.map(([x, y]) => ({ x, y }));
  state.dir = 'right';
  state.queuedDir = 'right';
  void head;

  state.score = 340;
  state.wave = 4;
  state.orbsEaten = 15;
  state.lives = 2;
  state.stepMs = 150 - (state.wave - 1) * 9;

  state.food = { x: 22, y: 6, born: 0 };
  state.bonus = { x: 5, y: 5, born: 0 };
  state.bonusLife = 4200;
  state.bonusTimer = 8000;

  // A few lingering particles for life.
  state.particles = [
    { x: 21.5, y: 6.4, vx: 0.4, vy: -0.3, life: 400, maxLife: 700, color: '#ff3ea5', size: 0.14 },
    { x: 22.4, y: 5.6, vx: -0.3, vy: 0.5, life: 300, maxLife: 700, color: '#ffd6ec', size: 0.1 },
    { x: 5.5, y: 5.5, vx: 0.2, vy: 0.2, life: 500, maxLife: 700, color: '#ffd23f', size: 0.12 },
  ];
  state.time = 2400;
  state.phase = 'playing';
}

function buildEndScene(state) {
  resetRun(state);
  state.score = 680;
  state.wave = 6;
  state.orbsEaten = 25;
  state.lives = 0;
  state.best = 1240;
  state.phase = 'dead';
  state.time = 1200;
  state.snake = [
    { x: 14, y: 10 }, { x: 13, y: 10 }, { x: 12, y: 10 }, { x: 11, y: 10 },
    { x: 11, y: 11 }, { x: 11, y: 12 },
  ];
  state.food = { x: 20, y: 8, born: 0 };
  state.particles = [
    { x: 14.5, y: 10.5, vx: 0.6, vy: 0.3, life: 420, maxLife: 700, color: '#ff3ea5', size: 0.16 },
    { x: 14.2, y: 10.2, vx: -0.5, vy: 0.4, life: 380, maxLife: 700, color: '#39ffb0', size: 0.12 },
  ];
}

export function setupShot(state, search) {
  const parsed = parseParams(search);
  if (!parsed) return null;

  // Re-seed the state RNG deterministically.
  const fresh = createState(parsed.seed);
  state.rng = fresh.rng;
  state.seeded = true;

  if (parsed.shot === 'start') {
    state.phase = 'title';
    state.best = 1240;
    state.time = 900;
    return { shot: 'start' };
  }

  if (parsed.shot === 'play') {
    buildPlayScene(state);
    return { shot: 'play' };
  }

  if (parsed.shot === 'end') {
    buildEndScene(state);
    return { shot: 'end' };
  }

  return null;
}

// Exported for potential reuse/testing.
export { DIRS, spawnFood, spawnBonus, step };
