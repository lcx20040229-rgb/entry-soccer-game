// Scoreboard, clock, banners and screens. The HUD is drawn every frame
// so every screenshot shows the score, the clock and the teams.

import { VIEW_W, TEAMS, MATCH_SECONDS } from './config.js';

export function formatClock(secondsLeft) {
  const s = Math.max(0, Math.ceil(secondsLeft));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

export function drawHUD(ctx, match) {
  // Top bar.
  ctx.fillStyle = '#141b2e';
  ctx.fillRect(0, 0, VIEW_W, 62);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(0, 58, VIEW_W, 4);
  // Cup label.
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SNOWLINE CUP', 24, 24);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '13px sans-serif';
  ctx.fillText('5-a-side  •  snow  •  3:00', 24, 44);
  // Score in the middle, clock beside it.
  const cx = VIEW_W / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = TEAMS.home.color;
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('FOX', cx - 250, 34);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${match.score.home}  -  ${match.score.away}`, cx - 110, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px monospace';
  ctx.fillText(formatClock(match.clock), cx + 70, 34);
  ctx.fillStyle = TEAMS.away.color;
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('OWL', cx + 230, 34);
  // Right side: phase + demo tag.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 14px sans-serif';
  const phaseLabel = match.phase === 'title' ? 'KICK-OFF' : match.phase === 'goal' ? 'GOAL!' : match.phase === 'fulltime' ? 'FULL TIME' : 'LIVE';
  ctx.fillText(phaseLabel, VIEW_W - 24, 24);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '13px sans-serif';
  ctx.fillText(match.demo ? 'AUTO-PLAY DEMO' : 'WASD move  •  SPACE pass / shoot  •  SHIFT sprint', VIEW_W - 24, 44);
  // Controlled player + stamina, bottom left.
  const c = match.controlled;
  if (c && match.phase === 'play') {
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(20,27,46,0.8)';
    ctx.fillRect(16, 668, 300, 40);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(`${c.name}  #${c.number}  ${c.team.name}`, 28, 682);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(28, 694, 180, 7);
    ctx.fillStyle = c.stamina > 30 ? '#7be382' : '#ff8a5c';
    ctx.fillRect(28, 694, (180 * c.stamina) / 100, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '12px sans-serif';
    ctx.fillText('STAMINA', 216, 698);
  }
}

export function drawGoalBanner(ctx, match, time) {
  const cx = VIEW_W / 2;
  const cy = 300;
  const pulse = 1 + Math.sin(time * 0.02) * 0.03;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = 'rgba(20,27,46,0.82)';
  ctx.fillRect(-260, -58, 520, 116);
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.strokeRect(-260, -58, 520, 116);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('GOAL!', 0, 2);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  const scorer = match.lastScorer;
  ctx.fillText(scorer ? `${scorer.name}  •  ${scorer.team.name}` : '', 0, 38);
  ctx.restore();
}

export function drawTitleScreen(ctx, match) {
  ctx.fillStyle = 'rgba(16,22,40,0.72)';
  ctx.fillRect(0, 62, VIEW_W, 592);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 58px sans-serif';
  ctx.fillText('SNOWLINE CUP', VIEW_W / 2, 260);
  ctx.fillStyle = '#ffffff';
  ctx.font = '24px sans-serif';
  ctx.fillText('Snowline Foxes  vs  Glacier Owls', VIEW_W / 2, 310);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('5-a-side under the floodlights  •  3-minute match', VIEW_W / 2, 348);
  ctx.fillText('WASD / arrows to move  •  SPACE to pass or shoot  •  SHIFT to sprint', VIEW_W / 2, 380);
  ctx.fillText('Click anywhere to pass or shoot toward it  •  M to mute', VIEW_W / 2, 408);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(match.demo ? 'AUTO-PLAY DEMO — KICKING OFF…' : 'Press ENTER or click to kick off', VIEW_W / 2, 462);
}

export function drawFullTimeScreen(ctx, match) {
  ctx.fillStyle = 'rgba(16,22,40,0.78)';
  ctx.fillRect(0, 62, VIEW_W, 592);
  ctx.textAlign = 'center';
  const winner =
    match.score.home > match.score.away ? 'Snowline Foxes win!' :
    match.score.away > match.score.home ? 'Glacier Owls win!' : 'A snowy draw!';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText('FULL TIME', VIEW_W / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText(`FOX ${match.score.home}  -  ${match.score.away} OWL`, VIEW_W / 2, 320);
  ctx.font = '26px sans-serif';
  ctx.fillText(winner, VIEW_W / 2, 372);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '18px sans-serif';
  ctx.fillText(`Shots: FOX ${match.stats.shots.home}  •  OWL ${match.stats.shots.away}    Saves: ${match.stats.saves}`, VIEW_W / 2, 414);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Press R to play again', VIEW_W / 2, 470);
}
