// Draw orchestration: stands, pitch, goals, players, ball, confetti,
// snow, HUD and the phase screens, in that order.

import { VIEW_W, VIEW_H } from './config.js';
import { drawStands, drawPitch, drawGoals, drawSnowfall } from './pitch.js';
import { drawHUD, drawGoalBanner, drawTitleScreen, drawFullTimeScreen } from './hud.js';

export function drawGame(ctx, match, flakes, dt) {
  // Night sky behind the stands.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#0e1626');
  sky.addColorStop(1, '#1b2b47');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  drawStands(ctx, match.time * 1000, match.excitement);
  drawPitch(ctx);
  drawGoals(ctx);

  // Confetti falls over the pitch after a goal.
  for (const c of match.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size / 2, -c.size / 2, c.size, c.size * 0.6);
    ctx.restore();
  }

  // Players, sorted so lower ones draw on top; ball after them.
  const players = [...match.home, ...match.away].sort((a, b) => a.y - b.y);
  for (const p of players) p.draw(ctx);
  match.ball.draw(ctx);

  drawSnowfall(ctx, flakes, dt);

  drawHUD(ctx, match);
  if (match.phase === 'goal') drawGoalBanner(ctx, match, match.time * 1000);
  if (match.phase === 'title') drawTitleScreen(ctx, match);
  if (match.phase === 'fulltime') drawFullTimeScreen(ctx, match);
}
