// Collisions and the goal line: ball pickups, tackles, player
// separation, wall bounces and goals. Returns events the match
// turns into goals, saves and throw-in style resets.

import { PITCH, PITCH_CY, GOAL_HALF, GOAL_DEPTH, BALL_BOUNCE, PLAYER_R, BALL_R } from './config.js';
import { dist } from './rng.js';
import { gkSaveChance } from './ai.js';

export function stepPhysics(match, dt) {
  const { ball, home, away, random } = match;
  const players = [...home, ...away];

  // Ball pickup: a slow loose ball near a player is trapped and dribbled.
  if (!ball.owner && ball.speed < 4.5 && ball.z < 12) {
    let best = null;
    let bestD = Infinity;
    for (const p of players) {
      const d = dist(p.x, p.y, ball.x, ball.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (best && bestD < PLAYER_R + BALL_R + 4) {
      ball.owner = best;
      ball.lastTouch = best;
      best.faceAngle = Math.atan2(ball.y - best.y, ball.x - best.x);
    }
  }

  // Tackle: an opponent closing on the carrier knocks the ball loose.
  if (ball.owner) {
    const carrier = ball.owner;
    for (const p of players) {
      if (p.team === carrier.team || p.stealCooldown > 0) continue;
      if (dist(p.x, p.y, carrier.x, carrier.y) < PLAYER_R * 2 + 2) {
        p.stealCooldown = 1.2;
        carrier.stealCooldown = 0.6;
        const angle = Math.atan2(carrier.y - p.y, carrier.x - p.x) + (random() - 0.5) * 1.2;
        ball.kick(angle, 3.5 + random() * 2, 0.8, p);
        match.onTackle(p, carrier);
        break;
      }
    }
  }

  // Player separation so kits never stack on one spot.
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER_R * 2 - 2;
      if (d > 0.01 && d < min) {
        const push = ((min - d) / 2) * 0.6;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }

  // Goalkeeper save: a diving keeper touching a fast ball parries it.
  if (!ball.owner && ball.speed > 6) {
    for (const p of players) {
      if (p.role !== 'GK') continue;
      const chance = gkSaveChance(ball, p);
      if (chance > 0 && random() < chance) {
        const angle = Math.atan2(ball.y - PITCH_CY, (p.team.key === 'home' ? 1 : -1) * 300) + (random() - 0.5);
        ball.kick(angle + Math.PI / 2 + (random() - 0.5), 6 + random() * 2, 2.5, p);
        match.onSave(p);
        break;
      }
    }
  }

  // Walls: bounce everywhere except inside a goal mouth, where the ball
  // runs into the net until it is deep enough to count as a goal.
  const top = PITCH_CY - GOAL_HALF;
  const bottom = PITCH_CY + GOAL_HALF;
  const inMouth = ball.y > top && ball.y < bottom;
  if (ball.x < PITCH.x) {
    if (inMouth) {
      if (ball.x < PITCH.x - GOAL_DEPTH + 6) return goalScored(match, 'away');
    } else {
      ball.x = PITCH.x;
      ball.vx = Math.abs(ball.vx) * BALL_BOUNCE;
      match.onBounce();
    }
  } else if (ball.x > PITCH.x + PITCH.w) {
    if (inMouth) {
      if (ball.x > PITCH.x + PITCH.w + GOAL_DEPTH - 6) return goalScored(match, 'home');
    } else {
      ball.x = PITCH.x + PITCH.w;
      ball.vx = -Math.abs(ball.vx) * BALL_BOUNCE;
      match.onBounce();
    }
  }
  if (ball.y < PITCH.y + BALL_R) {
    ball.y = PITCH.y + BALL_R;
    ball.vy = Math.abs(ball.vy) * BALL_BOUNCE;
  } else if (ball.y > PITCH.y + PITCH.h - BALL_R) {
    ball.y = PITCH.y + PITCH.h - BALL_R;
    ball.vy = -Math.abs(ball.vy) * BALL_BOUNCE;
  }
  return null;
}

function goalScored(match, scoringTeamKey) {
  match.onGoal(scoringTeamKey);
  return { goal: scoringTeamKey };
}
