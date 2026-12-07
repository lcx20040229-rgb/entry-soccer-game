// The ball: rolling physics, shot height, pass trail and shadow.
// A shot rises (z) and falls back; the shadow stays on the snow so the
// height reads even at speed.

import { BALL_FRICTION, BALL_R, PITCH, PITCH_CY, GOAL_HALF } from './config.js';
import { clamp } from './rng.js';

export class Ball {
  constructor() {
    this.reset(PITCH.x + PITCH.w / 2, PITCH_CY);
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.z = 0;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.owner = null;
    this.lastTouch = null;
    this.trail = [];
    this.spin = 0;
  }

  get speed() {
    return Math.hypot(this.vx, this.vy);
  }

  kick(angle, power, lift, kicker) {
    this.owner = null;
    this.vx = Math.cos(angle) * power;
    this.vy = Math.sin(angle) * power;
    this.vz = lift;
    this.lastTouch = kicker;
    this.trail.length = 0;
  }

  update(dt) {
    // Velocities are px per frame at 60fps; k converts the step to frames.
    const k = dt * 60;
    if (this.owner) {
      const o = this.owner;
      const a = o.faceAngle;
      this.x = o.x + Math.cos(a) * 17;
      this.y = o.y + Math.sin(a) * 17;
      this.z = 0;
      this.vx = 0;
      this.vy = 0;
      this.vz = 0;
      return;
    }
    this.x += this.vx * k;
    this.y += this.vy * k;
    this.z += this.vz * k;
    if (this.z > 0 || this.vz !== 0) {
      this.vz -= 0.55 * k;
      if (this.z <= 0) {
        this.z = 0;
        this.vz = 0;
      }
    }
    this.vx *= Math.pow(BALL_FRICTION, k);
    this.vy *= Math.pow(BALL_FRICTION, k);
    if (this.speed < 0.05) {
      this.vx = 0;
      this.vy = 0;
    }
    this.spin += this.speed * 0.05 * k;
    if (this.speed > 3) {
      this.trail.push({ x: this.x, y: this.y, z: this.z });
      if (this.trail.length > 14) this.trail.shift();
    } else if (this.trail.length > 0) {
      this.trail.shift();
    }
    this.x = clamp(this.x, PITCH.x - 26, PITCH.x + PITCH.w + 26);
    this.y = clamp(this.y, PITCH.y + BALL_R, PITCH.y + PITCH.h - BALL_R);
  }

  draw(ctx) {
    // Pass / shot trail, fading behind the ball.
    if (this.trail.length > 1) {
      for (let i = 1; i < this.trail.length; i++) {
        const p0 = this.trail[i - 1];
        const p1 = this.trail[i];
        ctx.strokeStyle = `rgba(20,40,80,${0.05 + (i / this.trail.length) * 0.25})`;
        ctx.lineWidth = 2 + (i / this.trail.length) * 3;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y - p0.z);
        ctx.lineTo(p1.x, p1.y - p1.z);
        ctx.stroke();
      }
    }
    // Shadow on the snow, shrinking as the ball rises.
    const shScale = clamp(1 - this.z / 120, 0.45, 1);
    ctx.fillStyle = `rgba(30,50,90,${0.28 * shScale})`;
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + 4, BALL_R * shScale, BALL_R * 0.45 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();
    // Ball with a spinning pentagon patch so it reads at speed.
    const by = this.y - this.z;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(this.x, by, BALL_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1c2b45';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#1c2b45';
    ctx.beginPath();
    ctx.arc(this.x + Math.cos(this.spin) * 3.5, by + Math.sin(this.spin) * 3.5, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c33';
    ctx.beginPath();
    ctx.arc(this.x - Math.cos(this.spin) * 4, by - Math.sin(this.spin) * 4, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}
