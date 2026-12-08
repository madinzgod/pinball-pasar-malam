// The rules of Pinball Pasar Malam: score, rollovers, targets, ramps, lock /
// multiball, kickback, ball save, plunger and the ball lifecycle. This file
// owns the game state; physics.js only moves the ball. No DOM in here, so a
// headless Node test can play whole games through this module alone.

import {
  BALL, BALLS_PER_GAME, BALL_SAVE_SECONDS, BUMPER, DROP_TARGET,
  MULTIBALL_JACKPOT, PLUNGER, RAMP, ROLLOVER, SKILL_SHOT,
  SLINGSHOT, SPINNER, STANDUP,
} from './config.js';
import {
  BUMPERS, DRAIN_Y, DROP_TARGETS, FLIPPERS, KICKBACK, PLUNGER as PLUNGER_GEOM,
  RAMPS, ROLLOVERS, SLINGSHOTS, SPINNER as SPINNER_GEOM, STANDUPS, WALLS,
} from './layout.js';
import { createBall, stepPhysics } from './physics.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_OVER = 2;

/** Distance along a ramp path, and the point at that distance. */
function pathLength(path) {
  let total = 0;
  for (let i = 1; i < path.length; i += 1) {
    total += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  }
  return total;
}

function pointAtDistance(path, dist) {
  let remaining = dist;
  for (let i = 1; i < path.length; i += 1) {
    const segLen = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
    if (remaining <= segLen || i === path.length - 1) {
      const t = segLen === 0 ? 0 : remaining / segLen;
      return { x: path[i - 1][0] + (path[i][0] - path[i - 1][0]) * t, y: path[i - 1][1] + (path[i][1] - path[i - 1][1]) * t };
    }
    remaining -= segLen;
  }
  const last = path[path.length - 1];
  return { x: last[0], y: last[1] };
}

function makeFlipper(def) {
  return { ...def, angle: def.rest, angularVel: 0, pressed: false, wasPressed: false };
}

export function createGame(random) {
  const state = {
    screen: SCREEN_TITLE,
    score: 0,
    multiplier: 1,
    ballNumber: 1,
    best: 0,
    phase: 'title', // title | plunger | play | over
    plungerBall: null,
    plungerPower: 0,
    plungerCharging: false,
    ballSaveTimer: 0,
    saveUsed: false,
    kickbackLit: true,
    lockLit: false,
    multiball: false,
    multiballBalls: 0,
    autoLaunchTimer: 0,
    rollovers: [false, false, false, false, false],
    skillTarget: 0,
    skillCycle: 0,
    skillActive: false,
    dropTargets: [true, true, true],
    dropResetTimer: 0,
    standupFlash: [0, 0, 0],
    standupCooldown: [0, 0, 0],
    spinnerVel: 0,
    spinnerAngle: 0,
    spinnerCooldown: 0,
    bumperFlash: [0, 0, 0],
    slingFlash: [0, 0],
    rampCombo: { lastRamp: -1, count: 0, timer: 0 },
    rampFlash: [0, 0],
    nudgeCooldown: 0,
    messages: [],
    sounds: [],
    attractTimer: 0,
    elapsed: 0,
    stats: { bumpers: 0, ramps: 0, rollovers: 0, drains: 0, launches: 0 },
  };
  const world = {
    walls: WALLS,
    bumpers: BUMPERS,
    slingshots: SLINGSHOTS,
    flippers: FLIPPERS.map(makeFlipper),
    balls: [],
  };
  return { state, world, random: random || Math.random };
}

function addMessage(state, text, x, y) {
  state.messages.push({ text, x, y, t: 0, ttl: 1.6 });
  if (state.messages.length > 5) state.messages.shift();
}

function addScore(state, base, x, y, label) {
  const gained = base * state.multiplier;
  state.score += gained;
  if (label) addMessage(state, `${label} +${gained.toLocaleString('en-US')}`, x, y);
  return gained;
}

function serveBall(game) {
  const { state, world } = game;
  const ball = createBall(PLUNGER_GEOM.restX, PLUNGER_GEOM.restY);
  if (world.balls.some((b) => b.active)) world.balls.push(ball);
  else world.balls = [ball];
  state.plungerBall = ball;
  state.phase = 'plunger';
  state.plungerPower = 0;
  state.plungerCharging = false;
  state.kickbackLit = true;
  state.ballSaveTimer = 0;
  state.saveUsed = false;
  state.skillActive = false;
  state.multiballBalls = world.balls.length;
}

export function startGame(game) {
  const { state } = game;
  state.score = 0;
  state.multiplier = 1;
  state.ballNumber = 1;
  state.screen = SCREEN_PLAY;
  state.lockLit = false;
  state.multiball = false;
  state.rollovers = [false, false, false, false, false];
  state.dropTargets = [true, true, true];
  state.rampCombo = { lastRamp: -1, count: 0, timer: 0 };
  state.messages = [];
  serveBall(game);
}

function launchBall(game, power) {
  const { state } = game;
  const ball = state.plungerBall;
  if (!ball || !ball.active) return;
  ball.vy = -(PLUNGER.minLaunch + power * (PLUNGER.maxLaunch - PLUNGER.minLaunch));
  ball.vx = 0;
  state.phase = 'play';
  state.ballSaveTimer = BALL_SAVE_SECONDS;
  state.skillActive = true;
  state.skillTarget = Math.floor(game.random() * 5);
  state.skillCycle = 0;
  state.sounds.push('launch');
  state.stats.launches += 1;
}

function startMultiball(game) {
  const { state, world } = game;
  state.multiball = true;
  state.lockLit = false;
  state.sounds.push('multiball');
  addMessage(state, 'MULTIBALL!', 640, 420);
  // A second ball is served from the plunger and auto-launched.
  const ball = createBall(PLUNGER_GEOM.restX, PLUNGER_GEOM.restY);
  world.balls.push(ball);
  state.plungerBall = ball;
  state.phase = 'plunger';
  state.autoLaunchTimer = 0.9;
  state.multiballBalls = 2;
}

function drainBall(game, ball) {
  const { state, world } = game;
  state.stats.drains += 1;
  state.sounds.push('drain');
  ball.active = false;
  world.balls = world.balls.filter((b) => b.active);
  // Ball save only rescues the last ball: during multiball a drain just
  // ends that ball's part in the multiball.
  if (world.balls.length === 0 && state.ballSaveTimer > 0 && !state.saveUsed) {
    addMessage(state, 'BALL SAVE', 640, 420);
    serveBall(game);
    // serveBall resets the per-ball flag for a fresh ball; a saved ball has
    // already used its one save, so set it after serving.
    state.saveUsed = true;
    return;
  }
  if (state.multiball) {
    state.multiballBalls = world.balls.length;
    if (world.balls.length > 0) {
      state.multiball = false;
      addMessage(state, 'MULTIBALL OVER', 640, 420);
      return;
    }
  }
  if (world.balls.length > 0) return;
  if (state.ballNumber < BALLS_PER_GAME) {
    state.ballNumber += 1;
    serveBall(game);
    return;
  }
  state.screen = SCREEN_OVER;
  state.phase = 'over';
  state.sounds.push('gameOver');
}

function checkRollovers(game, ball) {
  const { state } = game;
  for (let i = 0; i < ROLLOVERS.length; i += 1) {
    const lane = ROLLOVERS[i];
    if (state.rollovers[i]) continue;
    const d = Math.hypot(ball.x - lane.x, ball.y - lane.y);
    if (d < lane.r + ball.r + 2) {
      state.rollovers[i] = true;
      state.stats.rollovers += 1;
      addScore(state, ROLLOVER.points, lane.x, lane.y - 20, lane.letter);
      state.sounds.push('rollover');
      if (state.skillActive) {
        if (i === state.skillTarget) {
          state.score += SKILL_SHOT;
          addMessage(state, `SKILL SHOT +${SKILL_SHOT.toLocaleString('en-US')}`, 640, 300);
          state.sounds.push('skillShot');
        }
        state.skillActive = false;
      }
      if (state.rollovers.every(Boolean)) {
        state.rollovers = [false, false, false, false, false];
        state.multiplier = Math.min(5, state.multiplier + 1);
        state.score += ROLLOVER.completeBonus;
        addMessage(state, `PASAR! MULTIPLIER x${state.multiplier}`, 640, 260);
        state.sounds.push('skillShot');
      }
    }
  }
}

function circleHitsRect(ball, rect) {
  const cx = Math.max(rect.x, Math.min(ball.x, rect.x + rect.w));
  const cy = Math.max(rect.y, Math.min(ball.y, rect.y + rect.h));
  const dx = ball.x - cx;
  const dy = ball.y - cy;
  return Math.hypot(dx, dy) < ball.r;
}

function checkTargets(game, ball) {
  const { state } = game;
  for (let i = 0; i < DROP_TARGETS.length; i += 1) {
    if (!state.dropTargets[i]) continue;
    const target = DROP_TARGETS[i];
    if (circleHitsRect(ball, target)) {
      state.dropTargets[i] = false;
      addScore(state, DROP_TARGET.points, target.x + 13, target.y - 8, 'TARGET');
      state.sounds.push('target');
      ball.vx = Math.abs(ball.vx) + 120;
      if (state.dropTargets.every((up) => !up)) {
        state.score += DROP_TARGET.allDownBonus;
        state.lockLit = true;
        state.dropResetTimer = 1.5;
        addMessage(state, `ALL TARGETS +${DROP_TARGET.allDownBonus.toLocaleString('en-US')} — LOCK LIT!`, 640, 340);
        state.sounds.push('skillShot');
      }
    }
  }
  for (let i = 0; i < STANDUPS.length; i += 1) {
    if (state.standupCooldown[i] > 0) continue;
    const target = STANDUPS[i];
    const d = Math.hypot(ball.x - target.x, ball.y - target.y);
    if (d < target.r + ball.r) {
      state.standupFlash[i] = 0.3;
      state.standupCooldown[i] = 0.25;
      addScore(state, STANDUP.points, target.x - 10, target.y - 18, null);
      state.sounds.push('target');
      const nx = (ball.x - target.x) / (d || 1);
      const ny = (ball.y - target.y) / (d || 1);
      ball.vx += nx * 260;
      ball.vy += ny * 260;
    }
  }
}

function checkSpinner(game, ball) {
  const { state } = game;
  if (state.spinnerCooldown > 0) return;
  if (Math.abs(ball.x - SPINNER_GEOM.x) < SPINNER_GEOM.halfWidth + ball.r &&
      Math.abs(ball.y - SPINNER_GEOM.y) < 16) {
    const speed = Math.abs(ball.vy) + Math.abs(ball.vx) * 0.4;
    if (speed > 160) {
      state.spinnerVel = Math.max(state.spinnerVel, Math.min(1500, speed));
      state.spinnerCooldown = 0.15;
      addScore(state, SPINNER.points, SPINNER_GEOM.x, SPINNER_GEOM.y - 26, null);
      state.sounds.push('spinner');
    }
  }
}

function checkRamps(game, ball) {
  const { state } = game;
  if (ball.onRamp !== null) return;
  for (const ramp of RAMPS) {
    const d = Math.hypot(ball.x - ramp.entrance.x, ball.y - ramp.entrance.y);
    const speed = Math.hypot(ball.vx, ball.vy);
    if (d < ramp.entrance.r && speed > RAMP.minEntrySpeed && ball.vy < 0) {
      ball.onRamp = ramp.id;
      ball.rampT = 0;
      ball.rampSpeed = Math.max(speed, 700);
      ball.vx = 0;
      ball.vy = 0;
      state.rampFlash[ramp.id] = 0.5;
      state.stats.ramps += 1;
      state.sounds.push('ramp');
      if (state.multiball) {
        state.score += MULTIBALL_JACKPOT;
        addMessage(state, `JACKPOT +${MULTIBALL_JACKPOT.toLocaleString('en-US')}`, 640, 300);
      } else if (state.lockLit && ramp.id === 0) {
        startMultiball(game);
      } else {
        let gained = RAMP.points;
        if (state.rampCombo.lastRamp === ramp.id && state.rampCombo.timer > 0) {
          // Combo grows to x5 at most: an uncapped combo is a scoring exploit.
          state.rampCombo.count = Math.min(4, state.rampCombo.count + 1);
          gained += RAMP.comboBonus * state.rampCombo.count;
          addMessage(state, `RAMP COMBO x${state.rampCombo.count + 1} +${gained.toLocaleString('en-US')}`, 640, 300);
        } else {
          state.rampCombo.count = 0;
          addMessage(state, `RAMP +${gained.toLocaleString('en-US')}`, 640, 300);
        }
        state.rampCombo.lastRamp = ramp.id;
        state.rampCombo.timer = RAMP.comboWindow;
        state.score += gained * state.multiplier;
      }
      return;
    }
  }
}

function stepRampRide(game, ball, dt) {
  const { state } = game;
  const ramp = RAMPS[ball.onRamp];
  const length = pathLength(ramp.path);
  ball.rampT += (ball.rampSpeed * dt) / length;
  ball.rampSpeed = Math.max(620, ball.rampSpeed - 60 * dt);
  const pos = pointAtDistance(ramp.path, Math.min(1, ball.rampT) * length);
  ball.x = pos.x;
  ball.y = pos.y;
  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 10) ball.trail.shift();
  if (ball.rampT >= 1) {
    ball.onRamp = null;
    ball.vx = ramp.exitVelocity.x;
    ball.vy = ramp.exitVelocity.y;
  }
}

function checkKickback(game, ball) {
  const { state } = game;
  if (!state.kickbackLit) return;
  if (ball.vy > 0 && ball.x > KICKBACK.x0 && ball.x < KICKBACK.x1 &&
      ball.y > KICKBACK.y0 && ball.y < KICKBACK.y1) {
    state.kickbackLit = false;
    ball.vx = -60;
    ball.vy = -1350;
    addMessage(state, 'KICKBACK!', 400, 600);
    state.sounds.push('kickback');
  }
}

function handlePhysicsEvents(game, events) {
  const { state } = game;
  for (const event of events) {
    if (event.type === 'bumper') {
      state.bumperFlash[event.id] = BUMPER.flashTime;
      state.stats.bumpers += 1;
      addScore(state, BUMPER.points, BUMPERS[event.id].x, BUMPERS[event.id].y - 34, null);
      state.sounds.push('bumper');
    } else if (event.type === 'sling') {
      state.slingFlash[event.id] = SLINGSHOT.flashTime;
      addScore(state, SLINGSHOT.points, SLINGSHOTS[event.id].face.x1, SLINGSHOTS[event.id].face.y1 - 14, null);
      state.sounds.push('sling');
    }
  }
}

function decayTimers(state, dt) {
  for (let i = 0; i < 3; i += 1) {
    state.bumperFlash[i] = Math.max(0, state.bumperFlash[i] - dt);
    state.standupFlash[i] = Math.max(0, state.standupFlash[i] - dt);
    state.standupCooldown[i] = Math.max(0, state.standupCooldown[i] - dt);
  }
  for (let i = 0; i < 2; i += 1) {
    state.slingFlash[i] = Math.max(0, state.slingFlash[i] - dt);
    state.rampFlash[i] = Math.max(0, state.rampFlash[i] - dt);
  }
  state.spinnerCooldown = Math.max(0, state.spinnerCooldown - dt);
  state.nudgeCooldown = Math.max(0, state.nudgeCooldown - dt);
  state.rampCombo.timer = Math.max(0, state.rampCombo.timer - dt);
  if (state.rampCombo.timer === 0) state.rampCombo.count = 0;
  state.ballSaveTimer = Math.max(0, state.ballSaveTimer - dt);
  state.spinnerVel = Math.max(0, state.spinnerVel - 900 * dt);
  state.spinnerAngle += state.spinnerVel * dt * 0.02;
  if (state.dropResetTimer > 0) {
    state.dropResetTimer -= dt;
    if (state.dropResetTimer <= 0) state.dropTargets = [true, true, true];
  }
  for (const message of state.messages) message.t += dt;
  state.messages = state.messages.filter((m) => m.t < m.ttl);
}

/**
 * One fixed step of the game. `input` = { left, right, plungerHeld, actions }
 * (bit flags from input.js). Sounds the step triggered are appended to
 * state.sounds for main.js to play.
 */
export function stepGame(game, input, dt) {
  const { state, world } = game;
  state.elapsed += dt;

  if (state.screen === SCREEN_TITLE) {
    state.attractTimer += dt;
    // Attract lights: the PASAR letters chase across the top.
    const chase = Math.floor(state.attractTimer / 0.35) % 5;
    state.rollovers = state.rollovers.map((_, i) => i === chase);
    world.flippers[0].pressed = Math.sin(state.attractTimer * 2) > 0.6;
    world.flippers[1].pressed = Math.sin(state.attractTimer * 2 + 1.2) > 0.6;
    stepPhysics(world, dt);
    decayTimers(state, dt);
    return;
  }

  if (state.screen === SCREEN_OVER) {
    decayTimers(state, dt);
    return;
  }

  // Flippers follow the held keys; a fresh press clicks.
  const left = world.flippers[0];
  const right = world.flippers[1];
  left.pressed = input.left;
  right.pressed = input.right;
  if (input.left && !left.wasPressed) state.sounds.push('flipper');
  if (input.right && !right.wasPressed) state.sounds.push('flipper');
  left.wasPressed = input.left;
  right.wasPressed = input.right;

  // Nudge on arrow keys, small and rate-limited (no tilt in V1).
  if (state.nudgeCooldown <= 0) {
    let nx = 0;
    let ny = 0;
    if (input.actions & 8) nx -= 1;
    if (input.actions & 16) nx += 1;
    if (input.actions & 32) ny -= 1;
    if (nx !== 0 || ny !== 0) {
      for (const ball of world.balls) {
        if (!ball.active) continue;
        ball.vx += nx * 230;
        ball.vy += ny * 170;
      }
      state.nudgeCooldown = 0.35;
    }
  }

  // Plunger: hold to charge, release to launch; the multiball ball launches itself.
  if (state.phase === 'plunger') {
    if (state.autoLaunchTimer > 0) {
      state.autoLaunchTimer -= dt;
      if (state.autoLaunchTimer <= 0) {
        state.plungerPower = 0.75;
        launchBall(game, 0.75);
      }
    } else if (input.plungerHeld) {
      if (!state.plungerCharging) {
        state.plungerCharging = true;
        state.plungerPower = 0;
      }
      state.plungerPower = Math.min(1, state.plungerPower + PLUNGER.chargeRate * dt);
    } else if (state.plungerCharging) {
      state.plungerCharging = false;
      launchBall(game, state.plungerPower);
      state.plungerPower = 0;
    }
  }

  // Skill-shot target cycles while the ball is fresh from the plunger.
  if (state.skillActive) {
    state.skillCycle += dt;
    if (state.skillCycle > 0.45) {
      state.skillCycle = 0;
      state.skillTarget = (state.skillTarget + 1) % 5;
    }
    if (state.elapsed > 0 && state.ballSaveTimer === 0) state.skillActive = false;
  }

  // Ramp rides are scripted (the ball follows the raised lane), the rest is physics.
  for (const ball of world.balls) {
    if (ball.active && ball.onRamp !== null) stepRampRide(game, ball, dt);
  }
  const events = stepPhysics(world, dt);
  handlePhysicsEvents(game, events);

  for (const ball of world.balls) {
    if (!ball.active) continue;
    if (ball.onRamp === null) {
      checkRollovers(game, ball);
      checkTargets(game, ball);
      checkSpinner(game, ball);
      checkRamps(game, ball);
      checkKickback(game, ball);
    }
    // Ball trail for the motion-blur look.
    ball.trail.push({ x: ball.x, y: ball.y });
    if (ball.trail.length > 12) ball.trail.shift();
    if (ball.y > DRAIN_Y) drainBall(game, ball);
  }

  // A ball that falls back into the plunger lane (weak launch, or one that
  // dropped in from the playfield) rests on the plunger: re-arm it so the
  // player can launch again instead of the ball sitting there forever.
  if (state.phase === 'play') {
    for (const ball of world.balls) {
      if (
        ball.active && ball.onRamp === null && ball.x > 860 && ball.x < 908 &&
        ball.y > 700 && Math.hypot(ball.vx, ball.vy) < 60
      ) {
        state.phase = 'plunger';
        state.plungerBall = ball;
        state.plungerPower = 0;
        state.plungerCharging = false;
        break;
      }
    }
  }

  decayTimers(state, dt);
}

/** Sounds queued since the last call, drained by main.js. */
export function takeSounds(game) {
  const sounds = game.state.sounds;
  game.state.sounds = [];
  return sounds;
}
