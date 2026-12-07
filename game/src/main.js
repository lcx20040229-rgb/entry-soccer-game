// Snowline Cup boot: canvas, fixed-step loop, demo mode from the URL,
// and the screenshot hook the maker polls while capturing real frames.

import { VIEW_W, VIEW_H } from './config.js';
import { Match } from './match.js';
import { Input } from './input.js';
import { drawGame } from './render.js';
import { makeSnowflakes } from './pitch.js';
import { mulberry32 } from './rng.js';

const params = new URLSearchParams(window.location.search);
const demo = params.get('demo') === '1';
const seed = Number.parseInt(params.get('seed') || '7', 10) || 7;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const match = new Match(demo, seed);
const input = new Input(canvas);
const flakes = makeSnowflakes(90, mulberry32(seed + 101));

// Exposed for the maker's screenshot run only: live match state.
window.__SNOWLINE__ = {
  match,
  snapshot() {
    return match.snapshotForShots();
  },
};

let last = performance.now();
let acc = 0;
const STEP = 1 / 60;

function frame(now) {
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  acc += elapsed;
  while (acc >= STEP) {
    match.update(STEP, input);
    acc -= STEP;
  }
  drawGame(ctx, match, flakes, elapsed);
  requestAnimationFrame(frame);
}

canvas.addEventListener('mousedown', () => match.sfx.ensure());
window.addEventListener('keydown', () => match.sfx.ensure(), { once: true });
requestAnimationFrame(frame);
