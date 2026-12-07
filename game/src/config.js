// Snowline Cup: pitch geometry, teams and match constants.
// A 5-a-side snow soccer game. Home (Foxes) attacks right, away (Owls) left.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const PITCH = { x: 48, y: 108, w: 1184, h: 540 };
export const PITCH_CX = PITCH.x + PITCH.w / 2;
export const PITCH_CY = PITCH.y + PITCH.h / 2;
export const GOAL_HALF = 78;
export const GOAL_DEPTH = 30;
export const PLAYER_R = 13;
export const BALL_R = 8;

export const MATCH_SECONDS = 180;
export const GOAL_BANNER_MS = 2800;

export const TEAMS = {
  home: {
    key: 'home',
    name: 'Snowline Foxes',
    short: 'FOX',
    color: '#e8402f',
    dark: '#a81f14',
    trim: '#ffffff',
    attackDir: 1,
  },
  away: {
    key: 'away',
    name: 'Glacier Owls',
    short: 'OWL',
    color: '#1899b8',
    dark: '#0d5f75',
    trim: '#ffe9a8',
    attackDir: -1,
  },
};

// Base outfield speed in px per frame at 60fps; sprint multiplies it.
export const WALK_SPEED = 3.1;
export const SPRINT_SPEED = 4.7;
export const DRIBBLE_FACTOR = 0.86;
export const PASS_SPEED = 8.2;
export const SHOT_SPEED = 11.5;
export const BALL_FRICTION = 0.982;
export const BALL_BOUNCE = 0.62;

export function goalMouth(teamKey) {
  const top = PITCH_CY - GOAL_HALF;
  const bottom = PITCH_CY + GOAL_HALF;
  if (teamKey === 'home') return { x: PITCH.x, top, bottom };
  return { x: PITCH.x + PITCH.w, top, bottom };
}

export function defendedGoalX(teamKey) {
  return teamKey === 'home' ? PITCH.x : PITCH.x + PITCH.w;
}

export function attackGoalX(teamKey) {
  return teamKey === 'home' ? PITCH.x + PITCH.w : PITCH.x;
}
