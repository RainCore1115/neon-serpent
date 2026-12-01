// Pure game state + logic for NEON SERPENT. No DOM, no canvas.

import {
  COLS,
  ROWS,
  BASE_STEP_MS,
  MIN_STEP_MS,
  STEP_DECAY_PER_WAVE,
  ORB_POINTS,
  BONUS_POINTS,
  WAVE_LENGTH,
  MAX_WAVE_MULT,
  BONUS_INTERVAL_MS,
  BONUS_LIFETIME_MS,
  START_LIVES,
  RESPAWN_FLASH_MS,
  START_LENGTH,
  PARTICLE,
} from './config.js';
import { makeRng, randInt, randRange } from './random.js';

export const DIRS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };

export function createState(seed) {
  const state = {
    rng: makeRng(seed),
    seeded: seed !== undefined && seed !== null,
    phase: 'title', // title | playing | paused | dead
    cols: COLS,
    rows: ROWS,
    snake: [],
    dir: 'right',
    queuedDir: 'right',
    food: null,
    bonus: null,
    bonusTimer: BONUS_INTERVAL_MS,
    bonusLife: 0,
    score: 0,
    best: 0,
    lives: START_LIVES,
    wave: 1,
    orbsEaten: 0,
    stepMs: BASE_STEP_MS,
    acc: 0,
    particles: [],
    flash: 0,
    deathFlash: 0,
    time: 0,
    eatPulse: 0,
    shake: 0,
  };
  return state;
}

export function resetRun(state) {
  state.phase = 'playing';
  state.score = 0;
  state.lives = START_LIVES;
  state.wave = 1;
  state.orbsEaten = 0;
  state.stepMs = BASE_STEP_MS;
  state.acc = 0;
  state.particles.length = 0;
  state.bonus = null;
  state.bonusTimer = BONUS_INTERVAL_MS;
  state.bonusLife = 0;
  state.flash = 0;
  state.deathFlash = 0;
  state.shake = 0;
  state.eatPulse = 0;
  spawnSnake(state);
  spawnFood(state);
}

export function spawnSnake(state) {
  const cx = Math.floor(state.cols / 2);
  const cy = Math.floor(state.rows / 2);
  state.snake = [];
  for (let i = 0; i < START_LENGTH; i++) {
    state.snake.push({ x: cx - i, y: cy });
  }
  state.dir = 'right';
  state.queuedDir = 'right';
}

export function occupied(state, x, y, ignoreTail) {
  const n = state.snake.length;
  const limit = ignoreTail ? n - 1 : n;
  for (let i = 0; i < limit; i++) {
    const s = state.snake[i];
    if (s.x === x && s.y === y) return true;
  }
  return false;
}

function freeCell(state) {
  const total = state.cols * state.rows;
  for (let tries = 0; tries < total * 2; tries++) {
    const x = randInt(state.rng, state.cols);
    const y = randInt(state.rng, state.rows);
    if (occupied(state, x, y, false)) continue;
    if (state.food && state.food.x === x && state.food.y === y) continue;
    if (state.bonus && state.bonus.x === x && state.bonus.y === y) continue;
    return { x, y };
  }
  return { x: 0, y: 0 };
}

export function spawnFood(state) {
  const cell = freeCell(state);
  state.food = { x: cell.x, y: cell.y, born: state.time };
}

export function spawnBonus(state) {
  const cell = freeCell(state);
  state.bonus = { x: cell.x, y: cell.y, born: state.time };
  state.bonusLife = BONUS_LIFETIME_MS;
}

export function queueDirection(state, dir) {
  if (!DIRS[dir]) return;
  if (state.phase !== 'playing') return;
  if (OPPOSITE[dir] === state.dir) return;
  state.queuedDir = dir;
}

export function waveMultiplier(state) {
  return Math.min(state.wave, MAX_WAVE_MULT);
}

export function stepMsForWave(wave) {
  return Math.max(MIN_STEP_MS, BASE_STEP_MS - (wave - 1) * STEP_DECAY_PER_WAVE);
}

function burst(state, x, y, count, palette) {
  for (let i = 0; i < count; i++) {
    if (state.particles.length >= PARTICLE.max) break;
    const ang = randRange(state.rng, 0, Math.PI * 2);
    const spd = randRange(state.rng, 0.6, 4.2);
    const life = randRange(state.rng, PARTICLE.lifeMin, PARTICLE.lifeMax);
    state.particles.push({
      x: x + 0.5,
      y: y + 0.5,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      life,
      maxLife: life,
      color: palette[randInt(state.rng, palette.length)],
      size: randRange(state.rng, 0.06, 0.2),
    });
  }
}

const ORB_PALETTE = ['#ff3ea5', '#ff8ccb', '#ffd6ec', '#ff5fb4'];
const BONUS_PALETTE = ['#ffd23f', '#fff6cf', '#ffb020', '#ffe98a'];
const DEATH_PALETTE = ['#ff3ea5', '#39ffb0', '#12d6ff', '#eafff4'];

export function updateParticles(state, dt) {
  const arr = state.particles;
  for (let i = arr.length - 1; i >= 0; i--) {
    const p = arr[i];
    p.life -= dt;
    if (p.life <= 0) {
      arr.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt * 0.06;
    p.y += p.vy * dt * 0.06;
    p.vx *= PARTICLE.drag;
    p.vy *= PARTICLE.drag;
    p.vy += PARTICLE.gravity * dt;
  }
}

function die(state) {
  state.lives -= 1;
  state.deathFlash = RESPAWN_FLASH_MS;
  state.shake = 1;
  const head = state.snake[0] || { x: 0, y: 0 };
  burst(state, head.x, head.y, PARTICLE.perDeath, DEATH_PALETTE);
  if (state.lives <= 0) {
    state.phase = 'dead';
    state.best = Math.max(state.best, state.score);
    return;
  }
  spawnSnake(state);
  spawnFood(state);
  state.bonus = null;
  state.bonusTimer = BONUS_INTERVAL_MS;
  state.bonusLife = 0;
  state.acc = 0;
}

export function step(state) {
  if (state.phase !== 'playing') return;

  state.dir = state.queuedDir;
  const d = DIRS[state.dir];
  const head = state.snake[0];
  const nx = head.x + d.x;
  const ny = head.y + d.y;

  // Wall collision.
  if (nx < 0 || ny < 0 || nx >= state.cols || ny >= state.rows) {
    die(state);
    return;
  }

  // Self collision (tail moves away this step, so ignore it).
  if (occupied(state, nx, ny, true)) {
    die(state);
    return;
  }

  state.snake.unshift({ x: nx, y: ny });

  let grew = false;

  if (state.food && nx === state.food.x && ny === state.food.y) {
    grew = true;
    const mult = waveMultiplier(state);
    state.score += ORB_POINTS * mult;
    state.orbsEaten += 1;
    state.eatPulse = 1;
    burst(state, nx, ny, PARTICLE.perOrb, ORB_PALETTE);
    if (state.orbsEaten % WAVE_LENGTH === 0) {
      state.wave += 1;
      state.stepMs = stepMsForWave(state.wave);
    }
    spawnFood(state);
  }

  if (state.bonus && nx === state.bonus.x && ny === state.bonus.y) {
    grew = true;
    state.score += BONUS_POINTS;
    state.eatPulse = 1;
    burst(state, nx, ny, PARTICLE.perBonus, BONUS_PALETTE);
    state.bonus = null;
    state.bonusLife = 0;
    state.bonusTimer = BONUS_INTERVAL_MS;
  }

  if (!grew) {
    state.snake.pop();
  }
}

export function update(state, dt) {
  state.time += dt;
  updateParticles(state, dt);
  if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);
  if (state.deathFlash > 0) state.deathFlash = Math.max(0, state.deathFlash - dt);
  if (state.eatPulse > 0) state.eatPulse = Math.max(0, state.eatPulse - dt * 0.004);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 0.004);

  if (state.phase !== 'playing') return;

  // Bonus orb cadence.
  if (state.bonus) {
    state.bonusLife -= dt;
    if (state.bonusLife <= 0) {
      state.bonus = null;
      state.bonusLife = 0;
      state.bonusTimer = BONUS_INTERVAL_MS;
    }
  } else {
    state.bonusTimer -= dt;
    if (state.bonusTimer <= 0) {
      spawnBonus(state);
    }
  }

  state.acc += dt;
  let guard = 0;
  while (state.acc >= state.stepMs && guard < 8) {
    state.acc -= state.stepMs;
    step(state);
    guard += 1;
    if (state.phase !== 'playing') break;
  }
}
