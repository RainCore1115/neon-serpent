// All canvas drawing for NEON SERPENT.

import { COLORS } from './config.js';

let W = 0;
let H = 0;
let cell = 0;
let originX = 0;
let originY = 0;
let dpr = 1;

export function resize(ctx, cssW, cssH, ratio) {
  dpr = ratio;
  W = cssW;
  H = cssH;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const cols = 28;
  const rows = 21;
  const padX = 28;
  const padTop = 84;
  const padBottom = 28;
  const availW = Math.max(1, cssW - padX * 2);
  const availH = Math.max(1, cssH - padTop - padBottom);
  cell = Math.floor(Math.min(availW / cols, availH / rows));
  cell = Math.max(6, cell);
  originX = Math.floor((cssW - cell * cols) / 2);
  originY = Math.floor(padTop + (availH - cell * rows) / 2);
}

export function metrics() {
  return { W, H, cell, originX, originY, dpr };
}

function px(cx) {
  return originX + cx * cell;
}
function py(cy) {
  return originY + cy * cell;
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function drawBackground(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, COLORS.bg1);
  g.addColorStop(0.55, COLORS.bg0);
  g.addColorStop(1, '#03050a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Subtle vignette glow.
  const rg = ctx.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, Math.max(W, H) * 0.75);
  rg.addColorStop(0, 'rgba(30, 90, 120, 0.16)');
  rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, W, H);

  // Grid.
  ctx.lineWidth = 1;
  for (let x = 0; x <= state.cols; x++) {
    const major = x % 4 === 0;
    ctx.strokeStyle = major ? COLORS.gridMajor : COLORS.grid;
    ctx.beginPath();
    ctx.moveTo(px(x) + 0.5, py(0));
    ctx.lineTo(px(x) + 0.5, py(state.rows));
    ctx.stroke();
  }
  for (let y = 0; y <= state.rows; y++) {
    const major = y % 4 === 0;
    ctx.strokeStyle = major ? COLORS.gridMajor : COLORS.grid;
    ctx.beginPath();
    ctx.moveTo(px(0), py(y) + 0.5);
    ctx.lineTo(px(state.cols), py(y) + 0.5);
    ctx.stroke();
  }

  // Playfield border glow.
  ctx.save();
  ctx.shadowColor = 'rgba(57, 255, 176, 0.35)';
  ctx.shadowBlur = 18;
  ctx.strokeStyle = 'rgba(57, 255, 176, 0.22)';
  ctx.lineWidth = 2;
  roundRect(ctx, px(0) - 1, py(0) - 1, cell * state.cols + 2, cell * state.rows + 2, 10);
  ctx.stroke();
  ctx.restore();
}

function drawOrb(ctx, orb, t, isBonus) {
  const cx = px(orb.x) + cell / 2;
  const cy = py(orb.y) + cell / 2;
  const pulse = 0.5 + 0.5 * Math.sin(t * (isBonus ? 0.012 : 0.008) + orb.x * 0.7 + orb.y * 0.4);
  const baseR = cell * (isBonus ? 0.34 : 0.3);
  const r = baseR * (0.82 + pulse * 0.28);

  ctx.save();
  ctx.shadowColor = isBonus ? COLORS.bonusGlow : COLORS.orbGlow;
  ctx.shadowBlur = cell * (isBonus ? 1.9 : 1.5);

  ctx.fillStyle = isBonus ? COLORS.bonus : COLORS.orb;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isBonus ? COLORS.bonusCore : COLORS.orbCore;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (isBonus) {
    // Rotating diamond ring.
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * 0.003);
    ctx.strokeStyle = 'rgba(255, 246, 207, 0.85)';
    ctx.lineWidth = Math.max(1, cell * 0.06);
    ctx.shadowColor = COLORS.bonusGlow;
    ctx.shadowBlur = cell;
    const rr = cell * 0.5;
    ctx.beginPath();
    ctx.moveTo(0, -rr);
    ctx.lineTo(rr, 0);
    ctx.lineTo(0, rr);
    ctx.lineTo(-rr, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

export function drawOrbs(ctx, state) {
  if (state.food) drawOrb(ctx, state.food, state.time, false);
  if (state.bonus) {
    const fade = Math.min(1, state.bonusLife / 900);
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.65 * fade;
    drawOrb(ctx, state.bonus, state.time, true);
    ctx.restore();
  }
}

export function drawSnake(ctx, state) {
  const n = state.snake.length;
  if (!n) return;
  const t = state.time;
  const flash = state.deathFlash > 0 ? Math.sin(t * 0.05) * 0.5 + 0.5 : 0;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Glow pass.
  ctx.shadowColor = COLORS.snakeGlow;
  ctx.shadowBlur = cell * 1.1;

  for (let i = n - 1; i >= 0; i--) {
    const seg = state.snake[i];
    const f = i / Math.max(1, n - 1);
    const inset = cell * (0.1 + f * 0.16);
    const x = px(seg.x) + inset;
    const y = py(seg.y) + inset;
    const s = cell - inset * 2;
    const r = Math.max(2, s * 0.42);

    const grad = ctx.createLinearGradient(x, y, x + s, y + s);
    grad.addColorStop(0, COLORS.snakeA);
    grad.addColorStop(1, f > 0.6 ? COLORS.snakeTail : COLORS.snakeB);
    ctx.fillStyle = grad;
    ctx.globalAlpha = 1 - f * 0.35;

    roundRect(ctx, x, y, s, s, r);
    ctx.fill();
  }

  // Head.
  const head = state.snake[0];
  const hx = px(head.x);
  const hy = py(head.y);
  ctx.globalAlpha = 1;
  ctx.shadowColor = 'rgba(120, 255, 220, 0.95)';
  ctx.shadowBlur = cell * 1.8;
  ctx.fillStyle = COLORS.snakeHead;
  roundRect(ctx, hx + cell * 0.06, hy + cell * 0.06, cell * 0.88, cell * 0.88, cell * 0.34);
  ctx.fill();

  // Eyes.
  const d = state.dir;
  const ex = d === 'left' ? -1 : d === 'right' ? 1 : 0;
  const ey = d === 'up' ? -1 : d === 'down' ? 1 : 0;
  const cx = hx + cell / 2;
  const cy = hy + cell / 2;
  const off = cell * 0.2;
  const perpX = ey !== 0 ? 1 : 0;
  const perpY = ex !== 0 ? 1 : 0;
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#062a24';
  for (const sign of [-1, 1]) {
    const x = cx + ex * off + perpX * off * sign;
    const y = cy + ey * off + perpY * off * sign;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(1.2, cell * 0.1), 0, Math.PI * 2);
    ctx.fill();
  }

  if (flash > 0) {
    ctx.globalAlpha = flash * 0.7;
    ctx.fillStyle = '#ffffff';
    for (const seg of state.snake) {
      roundRect(ctx, px(seg.x) + cell * 0.1, py(seg.y) + cell * 0.1, cell * 0.8, cell * 0.8, cell * 0.3);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawParticles(ctx, state) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of state.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = cell * 0.9;
    ctx.beginPath();
    ctx.arc(px(p.x), py(p.y), Math.max(1, p.size * cell * (0.4 + a)), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawFlash(ctx, state) {
  if (state.deathFlash > 0) {
    ctx.save();
    ctx.globalAlpha = (state.deathFlash / 520) * 0.5;
    ctx.fillStyle = COLORS.flash;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

function heart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  const s = size;
  ctx.moveTo(0, s * 0.32);
  ctx.bezierCurveTo(s * 0.5, -s * 0.28, s * 1.05, s * 0.3, 0, s);
  ctx.bezierCurveTo(-s * 1.05, s * 0.3, -s * 0.5, -s * 0.28, 0, s * 0.32);
  ctx.closePath();
  if (filled) {
    ctx.shadowColor = COLORS.heart;
    ctx.shadowBlur = 12;
    ctx.fillStyle = COLORS.heart;
  } else {
    ctx.fillStyle = COLORS.heartEmpty;
  }
  ctx.fill();
  ctx.restore();
}

export function drawHUD(ctx, state) {
  const top = Math.max(14, originY - 62);
  ctx.save();
  ctx.textBaseline = 'middle';

  // Score centered.
  ctx.textAlign = 'center';
  ctx.font = '700 30px ui-monospace, "SF Mono", Menlo, Consolas, monospace';
  ctx.shadowColor = 'rgba(57, 255, 176, 0.7)';
  ctx.shadowBlur = 16;
  ctx.fillStyle = COLORS.text;
  ctx.fillText(String(state.score).padStart(4, '0'), W / 2, top + 14);

  ctx.shadowBlur = 0;
  ctx.font = '600 11px ui-monospace, "SF Mono", Menlo, Consolas, monospace';
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText('SCORE', W / 2, top - 12);

  // Wave top-left.
  ctx.textAlign = 'left';
  const lx = originX;
  ctx.font = '600 11px ui-monospace, "SF Mono", Menlo, Consolas, monospace';
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText('WAVE', lx, top - 12);
  ctx.font = '700 26px ui-monospace, "SF Mono", Menlo, Consolas, monospace';
  ctx.fillStyle = COLORS.accent;
  ctx.shadowColor = 'rgba(57, 255, 176, 0.7)';
  ctx.shadowBlur = 14;
  ctx.fillText(String(state.wave), lx, top + 14);

  // Lives top-right.
  ctx.shadowBlur = 0;
  ctx.textAlign = 'right';
  ctx.font = '600 11px ui-monospace, "SF Mono", Menlo, Consolas, monospace';
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText('LIVES', originX + cell * state.cols, top - 12);
  const hs = 11;
  for (let i = 0; i < 3; i++) {
    const x = originX + cell * state.cols - 12 - i * 30;
    heart(ctx, x, top + 4, hs, i < state.lives);
  }
  ctx.restore();
}

function centerText(ctx, text, y, font, color, glow) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = font;
  if (glow) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = 26;
  }
  ctx.fillStyle = color;
  ctx.fillText(text, W / 2, y);
  ctx.restore();
}

export function drawTitle(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 6, 12, 0.55)';
  ctx.fillRect(0, 0, W, H);

  const cy = H * 0.4;
  const pulse = 0.5 + 0.5 * Math.sin(state.time * 0.004);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 clamp(34px, 9vw, 92px) ui-monospace, "SF Mono", Menlo, Consolas, monospace';
  ctx.shadowColor = 'rgba(57, 255, 176, 0.9)';
  ctx.shadowBlur = 40;
  ctx.fillStyle = COLORS.snakeA;
  ctx.fillText('NEON', W / 2, cy - 46);
  ctx.shadowColor = 'rgba(255, 62, 165, 0.9)';
  ctx.fillStyle = COLORS.orb;
  ctx.fillText('SERPENT', W / 2, cy + 30);
  ctx.restore();

  centerText(
    ctx,
    'PRESS ENTER OR CLICK TO PLAY',
    cy + 120,
    '700 clamp(13px, 2.4vw, 18px) ui-monospace, Menlo, monospace',
    `rgba(232, 251, 255, ${0.55 + pulse * 0.45})`,
    'rgba(57, 255, 176, 0.6)'
  );

  centerText(
    ctx,
    'ARROWS / WASD TO MOVE   ·   P TO PAUSE',
    cy + 168,
    '500 clamp(11px, 1.8vw, 14px) ui-monospace, Menlo, monospace',
    COLORS.textDim,
    null
  );

  if (state.best > 0) {
    centerText(
      ctx,
      `BEST  ${String(state.best).padStart(4, '0')}`,
      cy + 214,
      '700 clamp(12px, 2vw, 16px) ui-monospace, Menlo, monospace',
      COLORS.bonus,
      'rgba(255, 210, 63, 0.6)'
    );
  }
  ctx.restore();
}

export function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 6, 12, 0.6)';
  ctx.fillRect(0, 0, W, H);
  centerText(ctx, 'PAUSED', H / 2, '800 clamp(28px, 7vw, 64px) ui-monospace, Menlo, monospace', COLORS.text, 'rgba(57, 255, 176, 0.8)');
  centerText(ctx, 'PRESS P TO RESUME', H / 2 + 60, '600 clamp(11px, 2vw, 15px) ui-monospace, Menlo, monospace', COLORS.textDim, null);
  ctx.restore();
}

export function drawGameOver(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 2, 10, 0.72)';
  ctx.fillRect(0, 0, W, H);

  const cy = H * 0.36;
  centerText(ctx, 'GAME OVER', cy, '800 clamp(30px, 8vw, 80px) ui-monospace, Menlo, monospace', COLORS.danger, 'rgba(255, 62, 165, 0.9)');

  centerText(ctx, 'FINAL SCORE', cy + 84, '600 clamp(10px, 1.8vw, 13px) ui-monospace, Menlo, monospace', COLORS.textDim, null);
  centerText(ctx, String(state.score).padStart(4, '0'), cy + 126, '800 clamp(28px, 6vw, 56px) ui-monospace, Menlo, monospace', COLORS.text, 'rgba(57, 255, 176, 0.7)');

  centerText(ctx, `WAVE REACHED  ${state.wave}`, cy + 182, '600 clamp(11px, 2vw, 15px) ui-monospace, Menlo, monospace', COLORS.accent, null);
  centerText(ctx, `BEST  ${String(Math.max(state.best, state.score)).padStart(4, '0')}`, cy + 216, '600 clamp(11px, 2vw, 15px) ui-monospace, Menlo, monospace', COLORS.bonus, 'rgba(255, 210, 63, 0.5)');

  const pulse = 0.5 + 0.5 * Math.sin(state.time * 0.005);
  centerText(
    ctx,
    'PRESS R TO PLAY AGAIN',
    cy + 280,
    '700 clamp(12px, 2.2vw, 17px) ui-monospace, Menlo, monospace',
    `rgba(232, 251, 255, ${0.5 + pulse * 0.5})`,
    'rgba(57, 255, 176, 0.6)'
  );
  ctx.restore();
}
