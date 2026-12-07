// Match state machine: title, play, goal banner, full time, kickoff
// resets. Owns the clock, the score, the stats and every event the
// HUD, the crowd and the screenshot hook read.

import { MATCH_SECONDS, GOAL_BANNER_MS, PITCH, PITCH_CX, PITCH_CY, TEAMS, PASS_SPEED, SHOT_SPEED, attackGoalX } from './config.js';
import { Ball } from './ball.js';
import { makeTeam, formationSpots } from './players.js';
import { updateTeamAI, bestPassReceiver } from './ai.js';
import { stepPhysics } from './physics.js';
import { SoundFX } from './audio.js';
import { mulberry32, dist, clamp } from './rng.js';

export class Match {
  constructor(demo, seed) {
    this.demo = demo;
    this.random = mulberry32(seed);
    this.sfx = new SoundFX();
    this.ball = new Ball();
    this.home = makeTeam('home', TEAMS.home);
    this.away = makeTeam('away', TEAMS.away);
    this.score = { home: 0, away: 0 };
    this.clock = MATCH_SECONDS;
    this.phase = 'title';
    this.time = 0;
    this.goalTimer = 0;
    this.lastScorer = null;
    this.lastPassAt = -99;
    this.lastShotAt = -99;
    this.lastGoalAt = -99;
    this.lastSaveAt = -99;
    this.lastDiveAt = -99;
    this.stats = { shots: { home: 0, away: 0 }, saves: 0, passes: 0 };
    this.controlled = this.home[4];
    this.excitement = 0;
    this.confetti = [];
    this.kickoffTeam = 'home';
    this.resetPositions('home');
  }

  resetPositions(kickoffTeam) {
    this.kickoffTeam = kickoffTeam;
    const homeSpots = formationSpots('home');
    const awaySpots = formationSpots('away');
    this.home.forEach((p, i) => p.reset(homeSpots[i].x, homeSpots[i].y));
    this.away.forEach((p, i) => p.reset(awaySpots[i].x, awaySpots[i].y));
    this.ball.reset(PITCH_CX, PITCH_CY);
    const kickers = kickoffTeam === 'home' ? this.home : this.away;
    const fw = kickers.find((p) => p.role === 'FW');
    this.ball.owner = fw;
    this.ball.lastTouch = fw;
    this.controlled = this.home.find((p) => p.role === 'FW');
    this.controlled.controlled = true;
  }

  startMatch() {
    if (this.phase !== 'title') return;
    this.phase = 'play';
    this.sfx.ensure();
    this.sfx.whistle(false);
  }

  restart() {
    this.score = { home: 0, away: 0 };
    this.clock = MATCH_SECONDS;
    this.stats = { shots: { home: 0, away: 0 }, saves: 0, passes: 0 };
    this.lastScorer = null;
    this.resetPositions('home');
    this.phase = 'play';
    this.sfx.whistle(false);
  }

  onGoal(scoringTeamKey) {
    if (this.phase !== 'play') return;
    this.score[scoringTeamKey]++;
    this.lastScorer = this.ball.lastTouch;
    this.lastGoalAt = this.time;
    this.phase = 'goal';
    this.goalTimer = GOAL_BANNER_MS / 1000;
    this.excitement = 1;
    this.spawnConfetti();
    this.sfx.cheer();
    this.sfx.whistle(true);
  }

  onShot(shooter) {
    this.lastShotAt = this.time;
    this.stats.shots[shooter.team.key]++;
    this.sfx.kick(1);
  }

  onPass(passer, receiver) {
    this.lastPassAt = this.time;
    this.stats.passes++;
    // The receiver holds the ball and dribbles before deciding again.
    if (receiver) receiver._nextDecision = this.time + 1.0;
    this.sfx.kick(0.5);
  }

  onTackle(tackler, carrier) {
    this.sfx.kick(0.4);
  }

  onSave(keeper) {
    this.lastSaveAt = this.time;
    this.stats.saves++;
    this.excitement = Math.max(this.excitement, 0.6);
    this.sfx.kick(0.8);
  }

  onGoalkeeperDive(keeper) {
    this.lastDiveAt = this.time;
  }

  onBounce() {
    this.sfx.bounce();
  }

  spawnConfetti() {
    const colors = ['#ffd23e', '#e8402f', '#1899b8', '#7be382', '#ffffff'];
    for (let i = 0; i < 140; i++) {
      this.confetti.push({
        x: PITCH_CX + (this.random() - 0.5) * 700,
        y: 120 + this.random() * 120,
        vx: (this.random() - 0.5) * 1.6,
        vy: 1 + this.random() * 2.4,
        color: colors[i % colors.length],
        size: 4 + this.random() * 5,
        rot: this.random() * Math.PI,
      });
    }
  }

  updateConfetti(dt) {
    const k = dt * 60;
    for (const c of this.confetti) {
      c.x += c.vx * k;
      c.y += c.vy * k;
      c.rot += 0.03 * k;
    }
    this.confetti = this.confetti.filter((c) => c.y < 720);
  }

  switchControlled() {
    const outfield = this.home.filter((p) => p.role !== 'GK');
    let best = outfield[0];
    let bestD = Infinity;
    for (const p of outfield) {
      const d = dist(p.x, p.y, this.ball.x, this.ball.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (best !== this.controlled) {
      if (this.controlled) this.controlled.controlled = false;
      this.controlled = best;
      this.controlled.controlled = true;
    }
  }

  humanKick(owner, targetX, targetY) {
    const attackX = attackGoalX(owner.team.key);
    const dGoal = dist(owner.x, owner.y, attackX, PITCH_CY);
    const angle = Math.atan2(targetY - owner.y, targetX - owner.x);
    const towardGoal = Math.cos(angle) * owner.team.attackDir;
    if (dGoal < 300 && towardGoal > 0.55) {
      this.ball.kick(angle, SHOT_SPEED, 2.4, owner);
      this.onShot(owner);
    } else {
      this.ball.kick(angle, PASS_SPEED, 1.1, owner);
      this.onPass(owner, null);
    }
  }

  humanPassOrShoot(owner) {
    const attackX = attackGoalX(owner.team.key);
    const dGoal = dist(owner.x, owner.y, attackX, PITCH_CY);
    if (dGoal < 300) {
      const gy = PITCH_CY + (this.random() - 0.5) * 130;
      const angle = Math.atan2(gy - owner.y, attackX - owner.x);
      this.ball.kick(angle, SHOT_SPEED, 2.4, owner);
      this.onShot(owner);
    } else {
      const mate = bestPassReceiver(owner, this.home, this.random);
      if (mate) {
        const angle = Math.atan2(mate.y + mate.vy * 12 - owner.y, mate.x + mate.vx * 12 - owner.x);
        this.ball.kick(angle, PASS_SPEED, 1.1, owner);
        this.onPass(owner, mate);
      }
    }
  }

  update(dt, input) {
    this.time += dt;
    this.excitement = Math.max(0, this.excitement - dt * 0.25);
    this.updateConfetti(dt);
    if (this.phase === 'title') {
      if (this.demo) {
        this.startMatch();
      } else if (input && (input.consumeEnter() || input.consumeClick())) {
        this.startMatch();
      }
      this.idleDrift(dt);
      return;
    }
    if (this.phase === 'fulltime') {
      if (input && input.consumeRestart()) this.restart();
      this.idleDrift(dt);
      return;
    }
    if (this.phase === 'goal') {
      this.goalTimer -= dt;
      this.ball.update(dt);
      if (this.goalTimer <= 0) {
        const conceded = this.lastScorer && this.lastScorer.team.key === 'home' ? 'away' : 'home';
        this.resetPositions(conceded);
        this.phase = 'play';
      }
      return;
    }
    // Play phase.
    this.clock -= dt;
    if (this.clock <= 0) {
      this.clock = 0;
      this.phase = 'fulltime';
      this.sfx.whistle(true);
      return;
    }
    const owner = this.ball.owner;
    const homeHasBall = owner && owner.team.key === 'home';
    const awayHasBall = owner && owner.team.key === 'away';

    // Human control of the home side (skipped in demo mode).
    if (!this.demo) {
      this.switchControlled();
      const c = this.controlled;
      const mv = input.moveVector();
      if (mv.x !== 0 || mv.y !== 0) {
        c.setTarget(c.x + mv.x * 60, c.y + mv.y * 60, input.sprinting);
      } else {
        c.setTarget(c.x, c.y, false);
      }
      if (this.ball.owner === c) {
        if (input.consumeSpace()) this.humanPassOrShoot(c);
        const click = input.consumeClick();
        if (click) {
          const pt = input.canvasPointToPitch(click.x, click.y);
          this.humanKick(c, pt.x, pt.y);
        }
      } else {
        input.consumeSpace();
        input.consumeClick();
      }
      if (input.consumeMute()) {
        this.sfx.ensure();
        this.sfx.toggleMute();
      }
    }

    updateTeamAI(this, this.home, this.away, !!homeHasBall);
    updateTeamAI(this, this.away, this.home, !!awayHasBall);

    // The controlled home player is steered by the human, not the AI.
    if (!this.demo && this.controlled) {
      // AI already set a target for the controlled player; the human
      // target above wins because it runs after the AI each frame.
      const c = this.controlled;
      const mv = input.moveVector();
      if (mv.x !== 0 || mv.y !== 0) c.setTarget(c.x + mv.x * 60, c.y + mv.y * 60, input.sprinting);
    }

    for (const p of this.home) p.update(dt, this.ball.owner === p);
    for (const p of this.away) p.update(dt, this.ball.owner === p);
    this.ball.update(dt);
    stepPhysics(this, dt);
  }

  idleDrift(dt) {
    // Gentle sway on the title screen so it never looks frozen.
    for (const p of [...this.home, ...this.away]) {
      p.x = clamp(p.homeX + Math.sin(this.time * 0.5 + p.number) * 4, PITCH.x + 10, PITCH.x + PITCH.w - 10);
    }
    this.ball.x = PITCH_CX;
    this.ball.y = PITCH_CY;
  }

  snapshotForShots() {
    return {
      phase: this.phase,
      ballX: Math.round(this.ball.x),
      ballY: Math.round(this.ball.y),
      ballSpeed: Math.round(this.ball.speed * 10) / 10,
      ballZ: Math.round(this.ball.z),
      clock: Math.round(this.clock),
      scoreHome: this.score.home,
      scoreAway: this.score.away,
      passAge: Math.round((this.time - this.lastPassAt) * 1000),
      shotAge: Math.round((this.time - this.lastShotAt) * 1000),
      goalAge: Math.round((this.time - this.lastGoalAt) * 1000),
      diveAge: Math.round((this.time - this.lastDiveAt) * 1000),
      controlled: this.controlled ? this.controlled.name : null,
    };
  }
}
