// Team AI: pressing, support runs, passing choices, shooting choices and
// goalkeeper saves. The side with the ball shapes a move; the side
// without it presses the carrier and holds its shape.

import { PITCH, PITCH_CX, PITCH_CY, GOAL_HALF, PASS_SPEED, SHOT_SPEED, attackGoalX } from './config.js';
import { clamp, dist } from './rng.js';

function nearestTo(players, x, y, exclude) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    if (p === exclude) continue;
    const d = dist(p.x, p.y, x, y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return { player: best, dist: bestD };
}

function goalAngleQuality(fromX, fromY, attackX) {
  // How open the goal mouth looks from here: 1 = dead centre, 0 = tight.
  const top = PITCH_CY - GOAL_HALF;
  const bottom = PITCH_CY + GOAL_HALF;
  const a1 = Math.atan2(top - fromY, attackX - fromX);
  const a2 = Math.atan2(bottom - fromY, attackX - fromX);
  return Math.abs(a2 - a1);
}

export function bestPassReceiver(owner, teammates, random) {
  const attackX = attackGoalX(owner.team.key);
  let best = null;
  let bestScore = -Infinity;
  for (const mate of teammates) {
    if (mate === owner || mate.role === 'GK') continue;
    const forward = (mate.x - owner.x) * owner.team.attackDir;
    const d = dist(owner.x, owner.y, mate.x, mate.y);
    if (d < 60 || d > 520) continue;
    const openness = 1 - Math.min(1, nearestTo(opponentsOf(owner) || [], mate.x, mate.y).dist / 220);
    const aheadBonus = forward > 80 ? 120 : 0;
    const score = forward * 1.6 + openness * 260 + aheadBonus + random() * 40 - Math.abs(mate.y - PITCH_CY) * 0.15;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

function opponentsOf(player) {
  return player._opponents;
}

export function decideCarrierAction(match, owner) {
  const { ball, random } = match;
  if (match.time < (owner._nextDecision || 0)) {
    // Hold the ball and dribble until the next decision window.
    const press = nearestTo(owner._opponents || [], owner.x, owner.y);
    const px = press.player ? press.player.x : owner.x;
    const py = press.player ? press.player.y : owner.y;
    const away = Math.atan2(owner.y - py, owner.x - px);
    owner.setTarget(
      owner.x + owner.team.attackDir * 110 + Math.cos(away) * 50,
      clamp(owner.y + Math.sin(away) * 50, PITCH.y + 40, PITCH.y + PITCH.h - 40),
      false,
    );
    return 'dribble';
  }
  owner._nextDecision = match.time + 0.5 + random() * 0.5;
  const attackX = attackGoalX(owner.team.key);
  const gx = attackX;
  const gy = PITCH_CY + (random() - 0.5) * GOAL_HALF * 1.2;
  const dGoal = dist(owner.x, owner.y, gx, PITCH_CY);
  const quality = goalAngleQuality(owner.x, owner.y, attackX);
  const press = nearestTo(owner._opponents || [], owner.x, owner.y);
  // Shoot when close with a decent angle, or when the press is on us.
  if ((dGoal < 330 && quality > 0.3) || (dGoal < 260 && press.dist < 60)) {
    const angle = Math.atan2(gy - owner.y, gx - owner.x);
    ball.kick(angle, SHOT_SPEED + random() * 1.5, 2.2 + random() * 2.4, owner);
    match.onShot(owner);
    return 'shoot';
  }
  // Pass when pressed or, rarely, to switch the point of attack.
  if (press.dist < 55 || random() < 0.08) {
    const mate = bestPassReceiver(owner, owner._teammates, random);
    if (mate) {
      const leadX = mate.x + mate.vx * 14;
      const leadY = mate.y + mate.vy * 14;
      const angle = Math.atan2(leadY - owner.y, leadX - owner.x);
      ball.kick(angle, PASS_SPEED, 1.1, owner);
      match.onPass(owner, mate);
      return 'pass';
    }
  }
  // Otherwise dribble up the pitch, steering away from the nearest marker.
  const px = press.player ? press.player.x : owner.x;
  const py = press.player ? press.player.y : owner.y;
  const away = Math.atan2(owner.y - py, owner.x - px);
  const tx = owner.x + owner.team.attackDir * 180 + Math.cos(away) * 60;
  const ty = clamp(owner.y + Math.sin(away) * 60, PITCH.y + 40, PITCH.y + PITCH.h - 40);
  owner.setTarget(tx, ty, dGoal > 420);
  return 'dribble';
}

export function updateTeamAI(match, teamPlayers, opponents, hasBall) {
  const { ball, random } = match;
  for (const p of teamPlayers) p._opponents = opponents;
  for (const p of teamPlayers) p._teammates = teamPlayers;
  if (hasBall) {
    const owner = ball.owner;
    for (const p of teamPlayers) {
      if (p === owner) continue;
      if (p.role === 'GK') {
        p.setTarget(p.homeX + p.team.attackDir * 30, PITCH_CY + (ball.y - PITCH_CY) * 0.2, false);
        continue;
      }
      // Support runs: push up, spread wide, stay open.
      const lane = p.number % 2 === 0 ? -1 : 1;
      const tx = clamp(p.homeX + p.team.attackDir * 230 + (ball.x - PITCH_CX) * 0.3, PITCH.x + 60, PITCH.x + PITCH.w - 60);
      const ty = clamp(PITCH_CY + lane * 170 + (ball.y - PITCH_CY) * 0.3, PITCH.y + 50, PITCH.y + PITCH.h - 50);
      p.setTarget(tx, ty, false);
    }
    if (owner && owner.team === teamPlayers[0].team) {
      decideCarrierAction(match, owner);
    }
  } else {
    const presser = nearestTo(teamPlayers.filter((p) => p.role !== 'GK'), ball.x, ball.y);
    for (const p of teamPlayers) {
      if (p.role === 'GK') {
        // Goalkeeper: hold the line, shuffle with the ball, dive at shots.
        const gx = p.team.key === 'home' ? PITCH.x + 34 : PITCH.x + PITCH.w - 34;
        const gy = clamp(PITCH_CY + (ball.y - PITCH_CY) * 0.45, PITCH_CY - 70, PITCH_CY + 70);
        p.setTarget(gx, gy, false);
        if (ball.speed > 7.5 && p.diving <= 0) {
          // dirToGoal points from midfield toward the goal this keeper defends.
          const dirToGoal = p.team.key === 'home' ? -1 : 1;
          const movingAtUs = (ball.vx * dirToGoal) > 0;
          const distToLine = Math.abs(ball.x - gx);
          if (movingAtUs && distToLine < 340 && Math.abs(ball.y - PITCH_CY) < 170) {
            const interceptY = clamp(ball.y + ball.vy * (distToLine / Math.max(1, Math.abs(ball.vx))), PITCH_CY - 110, PITCH_CY + 110);
            p.startDive((ball.x - p.x) * 0.12, (interceptY - p.y) * 0.35);
            match.onGoalkeeperDive(p);
          }
        }
        continue;
      }
      if (p === presser.player) {
        // Press the carrier: sprint to close down.
        p.setTarget(ball.x, ball.y, true);
      } else {
        // Hold shape, shifted toward the ball, marking space.
        const shift = (ball.x - PITCH_CX) * 0.3;
        const tx = clamp(p.homeX + shift * p.team.attackDir, PITCH.x + 50, PITCH.x + PITCH.w - 50);
        const ty = clamp(p.homeY + (ball.y - PITCH_CY) * 0.35, PITCH.y + 40, PITCH.y + PITCH.h - 40);
        p.setTarget(tx, ty, false);
      }
    }
  }
}

export function gkSaveChance(ball, gk) {
  // Used by the match to decide whether a diving keeper gets a touch.
  if (gk.diving <= 0) return 0;
  const d = dist(ball.x, ball.y, gk.x, gk.y);
  return d < 60 ? 0.8 : d < 90 ? 0.45 : 0;
}
