// Players: movement, stamina, kits and drawing. A player has one job on
// the pitch (goalkeeper, defender, midfielder, forward) and a home spot
// in the formation; AI and input steer them by setting a move target.

import { PLAYER_R, PITCH, PITCH_CX, PITCH_CY, SPRINT_SPEED, WALK_SPEED, DRIBBLE_FACTOR } from './config.js';
import { clamp } from './rng.js';

const NAMES = {
  home: ['Ash', 'Bram', 'Cole', 'Dara', 'Emil'],
  away: ['Finn', 'Greta', 'Hugo', 'Ines', 'Jona'],
};

export class Player {
  constructor(team, role, number, homeX, homeY) {
    this.team = team;
    this.role = role;
    this.number = number;
    this.name = NAMES[team.key][number - 1];
    this.homeX = homeX;
    this.homeY = homeY;
    this.x = homeX;
    this.y = homeY;
    this.vx = 0;
    this.vy = 0;
    this.tx = homeX;
    this.ty = homeY;
    this.faceAngle = team.attackDir > 0 ? 0 : Math.PI;
    this.stamina = 100;
    this.sprinting = false;
    this.controlled = false;
    this.diving = 0;
    this.diveX = 0;
    this.diveY = 0;
    this.stealCooldown = 0;
  }

  get speed() {
    return Math.hypot(this.vx, this.vy);
  }

  reset(homeX, homeY) {
    this.x = homeX;
    this.y = homeY;
    this.vx = 0;
    this.vy = 0;
    this.tx = homeX;
    this.ty = homeY;
    this.stamina = 100;
    this.diving = 0;
    this.stealCooldown = 0;
  }

  setTarget(x, y, sprint) {
    this.tx = clamp(x, PITCH.x + 14, PITCH.x + PITCH.w - 14);
    this.ty = clamp(y, PITCH.y + 14, PITCH.y + PITCH.h - 14);
    const wantSprint = !!sprint && this.stamina > 15;
    this.sprinting = wantSprint;
  }

  startDive(dx, dy) {
    this.diving = 18;
    this.diveX = dx;
    this.diveY = dy;
  }

  update(dt, hasBall) {
    // Speeds are px per frame at 60fps; k converts the step to frames.
    const k = dt * 60;
    if (this.diving > 0) {
      this.diving -= k;
      this.x += this.diveX * k;
      this.y += this.diveY * k;
      this.x = clamp(this.x, PITCH.x - 20, PITCH.x + PITCH.w + 20);
      this.y = clamp(this.y, PITCH.y, PITCH.y + PITCH.h);
      return;
    }
    const dx = this.tx - this.x;
    const dy = this.ty - this.y;
    const d = Math.hypot(dx, dy);
    const maxSpeed = (this.sprinting ? SPRINT_SPEED : WALK_SPEED) * (hasBall ? DRIBBLE_FACTOR : 1);
    if (d > 2) {
      const want = Math.min(maxSpeed, d * 0.25);
      this.vx += ((dx / d) * want - this.vx) * 0.35;
      this.vy += ((dy / d) * want - this.vy) * 0.35;
      this.faceAngle = Math.atan2(this.vy, this.vx);
    } else {
      this.vx *= 0.8;
      this.vy *= 0.8;
    }
    this.x += this.vx * k;
    this.y += this.vy * k;
    this.x = clamp(this.x, PITCH.x + 10, PITCH.x + PITCH.w - 10);
    this.y = clamp(this.y, PITCH.y + 10, PITCH.y + PITCH.h - 10);
    if (this.sprinting && this.speed > 2.5) {
      this.stamina = Math.max(0, this.stamina - 0.85 * k);
    } else {
      this.stamina = Math.min(100, this.stamina + 0.35 * k);
    }
    if (this.stealCooldown > 0) this.stealCooldown -= dt;
  }

  draw(ctx) {
    // Shadow.
    ctx.fillStyle = 'rgba(30,50,90,0.25)';
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + PLAYER_R * 0.9, PLAYER_R, PLAYER_R * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Controlled-player ring.
    if (this.controlled) {
      ctx.strokeStyle = '#ffd23e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.x, this.y, PLAYER_R + 6, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Body: kit circle with trim ring and number.
    const stretch = this.diving > 0 ? 1.35 : 1;
    ctx.save();
    ctx.translate(this.x, this.y);
    if (this.diving > 0) ctx.rotate(Math.atan2(this.diveY, this.diveX));
    ctx.scale(stretch, 1 / Math.sqrt(stretch));
    ctx.fillStyle = this.team.color;
    ctx.beginPath();
    ctx.arc(0, 0, PLAYER_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = this.team.trim;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(this.number), 0, 0.5);
    ctx.restore();
    // Facing tick.
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x + Math.cos(this.faceAngle) * (PLAYER_R + 5), this.y + Math.sin(this.faceAngle) * (PLAYER_R + 5));
    ctx.stroke();
    // Stamina arc under the controlled player.
    if (this.controlled) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(this.x, this.y, PLAYER_R + 11, Math.PI * 0.75, Math.PI * 2.25);
      ctx.stroke();
      ctx.strokeStyle = this.stamina > 30 ? '#7be382' : '#ff8a5c';
      ctx.beginPath();
      ctx.arc(this.x, this.y, PLAYER_R + 11, Math.PI * 0.75, Math.PI * 0.75 + (Math.PI * 1.5 * this.stamina) / 100);
      ctx.stroke();
    }
  }
}

export function formationSpots(teamKey) {
  // 5-a-side: GK, two defenders, one midfielder, one forward.
  const dir = teamKey === 'home' ? 1 : -1;
  const gx = teamKey === 'home' ? PITCH.x + 64 : PITCH.x + PITCH.w - 64;
  const mid = (f) => PITCH.x + PITCH.w * f;
  const cx = (f) => (teamKey === 'home' ? mid(f) : PITCH.x + PITCH.w - PITCH.w * f);
  void mid;
  return [
    { role: 'GK', x: gx, y: PITCH_CY },
    { role: 'DF', x: cx(0.24), y: PITCH_CY - 150 },
    { role: 'DF', x: cx(0.24), y: PITCH_CY + 150 },
    { role: 'MF', x: cx(0.42), y: PITCH_CY },
    { role: 'FW', x: cx(0.62), y: PITCH_CY },
  ];
}

export function makeTeam(teamKey, teamDef) {
  const spots = formationSpots(teamKey);
  return spots.map((s, i) => new Player(teamDef, s.role, i + 1, s.x, s.y));
}
