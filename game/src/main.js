// NEON SERPENT — entry point: canvas sizing, loop, wiring, screenshot modes.

import { createState, resetRun, update, queueDirection } from './world.js';
import { resize, drawBackground, drawOrbs, drawSnake, drawParticles, drawFlash, drawHUD, drawTitle, drawPaused, drawGameOver, metrics } from './render.js';
import { attachInput } from './input.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });
const statusEl = document.getElementById('status');

const state = createState();
const shot = setupShot(state, window.location.search);
const isShot = shot !== null;

let running = true;
let last = 0;
let rafId = 0;

function announce(msg) {
  if (statusEl) statusEl.textContent = msg;
}

function sizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  resize(ctx, w, h, dpr);
}

function startGame() {
  if (state.phase === 'playing') return;
  if (state.phase === 'paused') {
    state.phase = 'playing';
    announce('Resumed.');
    return;
  }
  resetRun(state);
  announce('Playing. Wave 1. Score 0.');
}

function restartGame() {
  resetRun(state);
  announce('Restarted. Wave 1. Score 0.');
}

function togglePause() {
  if (state.phase === 'playing') {
    state.phase = 'paused';
    announce('Paused.');
  } else if (state.phase === 'paused') {
    state.phase = 'playing';
    announce('Resumed.');
  }
}

function handleDir(dir) {
  if (state.phase === 'title' || state.phase === 'dead') {
    // Starting via a direction key is friendly.
    startGame();
  }
  queueDirection(state, dir);
}

attachInput({
  canvas,
  onDir: handleDir,
  onStart: () => {
    if (state.phase === 'title' || state.phase === 'dead') startGame();
    else if (state.phase === 'paused') togglePause();
  },
  onRestart: () => {
    if (state.phase === 'dead' || state.phase === 'playing' || state.phase === 'paused') restartGame();
    else startGame();
  },
  onPause: togglePause,
});

function render() {
  const m = metrics();
  ctx.save();
  if (state.shake > 0) {
    const s = state.shake * 6;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }

  drawBackground(ctx, state);
  drawOrbs(ctx, state);
  if (state.phase !== 'title') drawSnake(ctx, state);
  drawParticles(ctx, state);
  drawFlash(ctx, state);

  if (state.phase === 'title') {
    drawTitle(ctx, state);
  } else {
    drawHUD(ctx, state);
    if (state.phase === 'paused') drawPaused(ctx);
    if (state.phase === 'dead') drawGameOver(ctx, state);
  }
  ctx.restore();
  void m;
}

function frame(now) {
  rafId = requestAnimationFrame(frame);
  if (!running) return;
  const dt = Math.min(64, now - last || 16);
  last = now;

  if (!isShot) {
    update(state, dt);
  } else {
    state.time += dt;
  }
  render();
}

function onVisibility() {
  if (document.hidden) {
    running = false;
    if (state.phase === 'playing') {
      state.phase = 'paused';
      announce('Paused (tab hidden).');
    }
  } else {
    running = true;
    last = performance.now();
  }
}

window.addEventListener('resize', sizeCanvas);
document.addEventListener('visibilitychange', onVisibility);

sizeCanvas();
canvas.focus();

if (isShot) {
  // Static deterministic frame; keep the time frozen-ish but redraw once.
  state.time = state.time || 1000;
  render();
  announce('Screenshot scene: ' + shot.shot);
} else {
  last = performance.now();
  rafId = requestAnimationFrame(frame);
  announce('Neon Serpent. Press Enter or click to play.');
}

window.addEventListener('beforeunload', () => cancelAnimationFrame(rafId));
