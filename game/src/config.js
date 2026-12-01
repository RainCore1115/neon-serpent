// Central tuning constants for NEON SERPENT.

export const COLS = 28;
export const ROWS = 21;

// Playfield padding (in cells) reserved for the HUD band at the top.
export const HUD_CELLS = 2;

// Timing (milliseconds per logic step) at wave 1 and the floor it approaches.
export const BASE_STEP_MS = 150;
export const MIN_STEP_MS = 62;
export const STEP_DECAY_PER_WAVE = 9;

// Scoring.
export const ORB_POINTS = 10;
export const BONUS_POINTS = 50;
export const WAVE_LENGTH = 5; // orbs eaten per wave
export const MAX_WAVE_MULT = 5;

// Bonus orb cadence.
export const BONUS_INTERVAL_MS = 12000;
export const BONUS_LIFETIME_MS = 5200;

// Lives.
export const START_LIVES = 3;
export const RESPAWN_FLASH_MS = 520;

// Starting snake length.
export const START_LENGTH = 4;

// Colors.
export const COLORS = {
  bg0: '#05070d',
  bg1: '#0a1020',
  grid: 'rgba(70, 220, 255, 0.055)',
  gridMajor: 'rgba(80, 240, 255, 0.10)',
  snakeHead: '#eafff4',
  snakeA: '#39ffb0',
  snakeB: '#12d6ff',
  snakeTail: '#0a6f8f',
  snakeGlow: 'rgba(60, 255, 190, 0.55)',
  orb: '#ff3ea5',
  orbCore: '#ffd6ec',
  orbGlow: 'rgba(255, 62, 165, 0.65)',
  bonus: '#ffd23f',
  bonusCore: '#fff6cf',
  bonusGlow: 'rgba(255, 210, 63, 0.7)',
  text: '#e8fbff',
  textDim: 'rgba(200, 240, 255, 0.55)',
  accent: '#39ffb0',
  danger: '#ff3ea5',
  hud: 'rgba(180, 245, 255, 0.85)',
  heart: '#ff3ea5',
  heartEmpty: 'rgba(255, 62, 165, 0.22)',
  flash: 'rgba(255, 62, 165, 0.35)',
};

export const PARTICLE = {
  max: 220,
  perOrb: 22,
  perBonus: 40,
  perDeath: 60,
  gravity: 0.0009,
  drag: 0.985,
  lifeMin: 320,
  lifeMax: 780,
};
