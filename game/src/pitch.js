// Draws the snow pitch: floodlit ground, markings, goals, stands and crowd.
// Everything is vector-drawn on the canvas; no images are loaded.

import { PITCH, PITCH_CX, PITCH_CY, GOAL_HALF, GOAL_DEPTH, VIEW_W, VIEW_H } from './config.js';

const CROWD_COLORS = ['#d94f3d', '#f2c14e', '#4e9fd8', '#e8e8e8', '#7bc47f', '#b678d8', '#e88ca0'];

function crowdSeed(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >> 13)) | 0;
  h = Math.imul(h, 1274126177);
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

export function drawStands(ctx, time, excitement) {
  // Top and bottom stands, packed with spectators.
  const strips = [
    { y0: 66, y1: 102 },
    { y0: 654, y1: 710 },
  ];
  for (const strip of strips) {
    ctx.fillStyle = '#232a3d';
    ctx.fillRect(0, strip.y0, VIEW_W, strip.y1 - strip.y0);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, strip.y0, VIEW_W, 3);
    const rows = 3;
    for (let r = 0; r < rows; r++) {
      const y = strip.y0 + 8 + r * 11;
      for (let x = 8; x < VIEW_W - 8; x += 13) {
        const s = crowdSeed(x, y);
        if (s < 0.12) continue;
        const jump = excitement > 0.25 ? Math.abs(Math.sin(time * 0.012 + x * 0.05 + r)) * excitement * 7 : 0;
        ctx.fillStyle = CROWD_COLORS[Math.floor(s * CROWD_COLORS.length) % CROWD_COLORS.length];
        ctx.beginPath();
        ctx.arc(x, y - jump, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // Floodlight glow in the four corners.
  const glows = [
    [70, 60], [VIEW_W - 70, 60], [70, VIEW_H - 60], [VIEW_W - 70, VIEW_H - 60],
  ];
  for (const [gx, gy] of glows) {
    const g = ctx.createRadialGradient(gx, gy, 4, gx, gy, 150);
    g.addColorStop(0, 'rgba(255,244,200,0.55)');
    g.addColorStop(1, 'rgba(255,244,200,0)');
    ctx.fillStyle = g;
    ctx.fillRect(gx - 150, gy - 150, 300, 300);
  }
}

export function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;
  // Snow ground with mow stripes.
  ctx.fillStyle = '#dfe9f2';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 8; i++) {
    if (i % 2 === 0) ctx.fillRect(x + (i * w) / 8, y, w / 8, h);
  }
  // Faint blue tint at the edges, like packed snow under lights.
  const edge = ctx.createLinearGradient(x, y, x, y + h);
  edge.addColorStop(0, 'rgba(120,160,210,0.18)');
  edge.addColorStop(0.5, 'rgba(120,160,210,0)');
  edge.addColorStop(1, 'rgba(120,160,210,0.18)');
  ctx.fillStyle = edge;
  ctx.fillRect(x, y, w, h);

  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(PITCH_CX, y);
  ctx.lineTo(PITCH_CX, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH_CX, PITCH_CY, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.arc(PITCH_CX, PITCH_CY, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, six-yard boxes and spots, both ends.
  for (const dir of [1, -1]) {
    const bx = dir === 1 ? x : x + w;
    const s = dir;
    ctx.strokeRect(dir === 1 ? x : x + w - 168, PITCH_CY - 150, 168, 300);
    ctx.strokeRect(dir === 1 ? x : x + w - 78, PITCH_CY - 92, 78, 184);
    ctx.beginPath();
    ctx.arc(bx + s * 118, PITCH_CY, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty arc.
    ctx.beginPath();
    ctx.arc(bx + s * 118, PITCH_CY, 62, dir === 1 ? -Math.PI / 3.2 : Math.PI - Math.PI / 3.2, dir === 1 ? Math.PI / 3.2 : Math.PI + Math.PI / 3.2, dir === -1);
    ctx.stroke();
  }
  // Corner arcs (quarter circles inside the pitch).
  const corners = [
    { cx: x, cy: y, a0: 0, a1: Math.PI / 2 },
    { cx: x, cy: y + h, a0: -Math.PI / 2, a1: 0 },
    { cx: x + w, cy: y, a0: Math.PI / 2, a1: Math.PI },
    { cx: x + w, cy: y + h, a0: Math.PI, a1: Math.PI * 1.5 },
  ];
  for (const c of corners) {
    ctx.beginPath();
    ctx.arc(c.cx, c.cy, 18, c.a0, c.a1);
    ctx.stroke();
  }
}

export function drawGoals(ctx) {
  const { x, y, w, h } = PITCH;
  for (const [gx, dir] of [[x, -1], [x + w, 1]]) {
    const top = PITCH_CY - GOAL_HALF;
    const bottom = PITCH_CY + GOAL_HALF;
    // Net, drawn as a grid behind the line.
    ctx.fillStyle = 'rgba(240,244,248,0.85)';
    ctx.fillRect(gx + (dir === 1 ? 0 : -GOAL_DEPTH), top, GOAL_DEPTH, bottom - top);
    ctx.strokeStyle = 'rgba(90,110,140,0.55)';
    ctx.lineWidth = 1;
    for (let ny = top; ny <= bottom; ny += 13) {
      ctx.beginPath();
      ctx.moveTo(gx + (dir === 1 ? 0 : -GOAL_DEPTH), ny);
      ctx.lineTo(gx + (dir === 1 ? GOAL_DEPTH : 0), ny);
      ctx.stroke();
    }
    for (let nx = 0; nx <= GOAL_DEPTH; nx += 13) {
      ctx.beginPath();
      ctx.moveTo(gx + dir * nx, top);
      ctx.lineTo(gx + dir * nx, bottom);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(gx, top);
    ctx.lineTo(gx + dir * GOAL_DEPTH, top);
    ctx.lineTo(gx + dir * GOAL_DEPTH, bottom);
    ctx.lineTo(gx, bottom);
    ctx.stroke();
    ctx.fillStyle = '#ff5a3c';
    ctx.beginPath();
    ctx.arc(gx, top, 5, 0, Math.PI * 2);
    ctx.arc(gx, bottom, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  void y; void h;
}

export function drawSnowfall(ctx, flakes, dt) {
  const k = dt * 60;
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (const f of flakes) {
    f.y += f.speed * k;
    f.x += Math.sin(f.y * 0.02 + f.phase) * 0.4;
    if (f.y > VIEW_H) {
      f.y = -4;
      f.x = Math.random() * VIEW_W;
    }
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function makeSnowflakes(n, random) {
  const flakes = [];
  for (let i = 0; i < n; i++) {
    flakes.push({
      x: random() * VIEW_W,
      y: random() * VIEW_H,
      r: 1 + random() * 2.2,
      speed: 0.5 + random() * 1.1,
      phase: random() * Math.PI * 2,
    });
  }
  return flakes;
}
