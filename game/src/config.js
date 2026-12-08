// Every tuning number and colour for Pinball Pasar Malam, in one place.
// The playfield is a fixed 1280x800 logical frame; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FRAME = { width: 1280, height: 800 };

/** The simulation's fixed step, in seconds. Physics substeps run at 240 Hz. */
export const STEP = 1 / 60;
export const SUBSTEP = 1 / 240;

export const BALL = {
  radius: 11,
  gravity: 1500,
  restitution: 0.42,
  wallRestitution: 0.38,
  airDrag: 0.12,
  rollingFriction: 0.35,
  maxSpeed: 2600,
};

export const FLIPPER = {
  length: 82,
  restAngle: 0.52, // radians below horizontal when at rest (left flipper)
  upAngle: -0.55, // radians above horizontal when fully up
  snapSpeed: 26, // rad/s while rising
  returnSpeed: 9, // rad/s while falling back
  power: 1250, // extra ball speed a snapping flipper imparts
};

export const PLUNGER = {
  chargeRate: 1.6, // power per second while held
  minLaunch: 950,
  maxLaunch: 2350,
};

export const BUMPER = { radius: 26, kick: 780, points: 1000, flashTime: 0.18 };

export const SLINGSHOT = { points: 250, kick: 620, flashTime: 0.15 };

export const ROLLOVER = { radius: 13, points: 2000, completeBonus: 25000 };

export const RAMP = { points: 5000, comboWindow: 4, comboBonus: 5000, minEntrySpeed: 520 };

export const SPINNER = { points: 100 };

export const DROP_TARGET = { points: 1000, allDownBonus: 10000 };

export const STANDUP = { points: 500 };

export const SKILL_SHOT = 15000;

export const MULTIBALL_JACKPOT = 50000;

export const BALLS_PER_GAME = 3;
export const BALL_SAVE_SECONDS = 8;
export const KICKBACK_POINTS = 0;

/** Seconds a lit lane / bumper glow stays bright after a hit. */
export const GLOW = 0.35;

export const PALETTE = {
  frame: '#140a1e',
  frameEdge: '#241031',
  panelLeft: '#1c0f2a',
  panelRight: '#1c0f2a',
  backglass: '#0d0512',
  backglassEdge: '#f2a541',
  table: '#2b1140',
  tableEdge: '#f2a541',
  tableInner: '#33164a',
  wall: '#e8b64c',
  laneDivider: '#c98f2e',
  text: '#fff3d6',
  muted: '#c9a86a',
  dim: '#8a6d9e',
  score: '#ffd94d',
  scoreGlow: '#ff9d00',
  ball: '#f5f0e6',
  ballShade: '#9a8fa8',
  flipper: '#ff5d8f',
  flipperEdge: '#ffd94d',
  bumperCap: '#ff5d8f',
  bumperRing: '#ffd94d',
  bumperLit: '#fff3d6',
  sling: '#3ec6d8',
  slingLit: '#aef3ff',
  ramp: '#7b4dff',
  rampEdge: '#c9a6ff',
  target: '#ff5d5d',
  targetDown: '#5c2a2a',
  standup: '#3ec6d8',
  rollover: '#ffd94d',
  rolloverLit: '#fffbe8',
  spinner: '#ff9d00',
  drain: '#12060f',
  kickback: '#7dff5d',
  neonPink: '#ff5da2',
  neonCyan: '#37e0d8',
  neonYellow: '#ffd94d',
  neonOrange: '#ff9d00',
  awningRed: '#e84545',
  awningCream: '#fff3d6',
  stallWood: '#7a4a21',
  lantern: '#ff6b35',
  crowdDot: '#ffd94d',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_DISPLAY = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'pinball-pasar-malam.best';
