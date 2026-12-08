// Ball motion and collisions for Pinball Pasar Malam: gravity, circle-vs-wall,
// circle-vs-bumper and circle-vs-moving-flipper. No DOM in here, so the same
// code runs in the browser and in a headless Node smoke test.
//
// A collision reflects the velocity component along the contact normal and
// damps the tangential component a touch (rolling friction), which is what
// lets a held flipper trap the ball in its cradle instead of jittering.

import { BALL, BUMPER, FLIPPER, SLINGSHOT, SUBSTEP } from './config.js';

export function createBall(x, y) {
  return {
    x, y, vx: 0, vy: 0, r: BALL.radius,
    active: true, onRamp: null, rampT: 0, trail: [],
  };
}

function clampSpeed(ball) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > BALL.maxSpeed) {
    ball.vx = (ball.vx / speed) * BALL.maxSpeed;
    ball.vy = (ball.vy / speed) * BALL.maxSpeed;
  }
}

/**
 * Collide a ball with one segment. `surfaceVx/Vy` is the velocity of the
 * contact point (non-zero for a moving flipper). Returns true on a hit.
 */
function collideSegment(ball, x1, y1, x2, y2, restitution, surfaceVx, surfaceVy, events, kind) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  let t = lenSq === 0 ? 0 : ((ball.x - x1) * dx + (ball.y - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = x1 + dx * t;
  const cy = y1 + dy * t;
  let nx = ball.x - cx;
  let ny = ball.y - cy;
  let dist = Math.hypot(nx, ny);
  if (dist >= ball.r) return false;
  if (dist < 0.0001) {
    // Dead centre on the segment: push along the segment normal.
    nx = -dy;
    ny = dx;
    dist = Math.hypot(nx, ny);
    if (dist < 0.0001) return false;
    nx /= dist;
    ny /= dist;
  } else {
    nx /= dist;
    ny /= dist;
  }
  // Push the ball out of the surface.
  ball.x += nx * (ball.r - dist);
  ball.y += ny * (ball.r - dist);
  // Relative velocity along the normal; reflect it if approaching.
  const rvx = ball.vx - surfaceVx;
  const rvy = ball.vy - surfaceVy;
  const vn = rvx * nx + rvy * ny;
  if (vn < 0) {
    const j = -(1 + restitution) * vn;
    ball.vx += j * nx;
    ball.vy += j * ny;
    // Rolling friction on the tangential component while in contact.
    const tx = -ny;
    const ty = nx;
    const vt = ball.vx * tx + ball.vy * ty;
    ball.vx -= vt * tx * 0.02;
    ball.vy -= vt * ty * 0.02;
    if (events && kind) events.push({ type: kind, strength: -vn });
  }
  return true;
}

/** Collide a ball with a bumper circle; kicks the ball away hard. */
function collideBumper(ball, bumper, events) {
  const dx = ball.x - bumper.x;
  const dy = ball.y - bumper.y;
  const minDist = ball.r + bumper.r;
  const dist = Math.hypot(dx, dy);
  if (dist >= minDist || dist < 0.0001) return false;
  const nx = dx / dist;
  const ny = dy / dist;
  ball.x = bumper.x + nx * minDist;
  ball.y = bumper.y + ny * minDist;
  // Reflect, then add the bumper's kick along the normal.
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + BALL.restitution) * vn * nx;
    ball.vy -= (1 + BALL.restitution) * vn * ny;
  }
  ball.vx += nx * BUMPER.kick;
  ball.vy += ny * BUMPER.kick;
  clampSpeed(ball);
  if (events) events.push({ type: 'bumper', id: bumper.id, strength: Math.abs(vn) + BUMPER.kick });
  return true;
}

/** Advance one flipper toward its target angle; returns its angular velocity. */
export function stepFlipper(flipper, dt) {
  const target = flipper.pressed ? flipper.up : flipper.rest;
  const speed = flipper.pressed ? FLIPPER.snapSpeed : FLIPPER.returnSpeed;
  const diff = target - flipper.angle;
  const step = Math.max(-speed * dt, Math.min(speed * dt, diff));
  flipper.angle += step;
  flipper.angularVel = step / dt;
  return flipper.angularVel;
}

/** Tip position of a flipper at its current angle. */
export function flipperTip(flipper) {
  return {
    x: flipper.px + flipper.length * Math.cos(flipper.angle),
    y: flipper.py + flipper.length * Math.sin(flipper.angle),
  };
}

/**
 * One physics substep for a single ball. `world` carries the layout pieces
 * the ball can touch: walls, bumpers, slingshots, flippers (with angle and
 * angularVel already advanced). Events are pushed into `events`.
 */
export function stepBall(ball, dt, world, events) {
  if (!ball.active || ball.onRamp !== null) return;
  ball.vy += BALL.gravity * dt;
  const drag = 1 - BALL.airDrag * dt;
  ball.vx *= drag;
  ball.vy *= drag;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  clampSpeed(ball);

  for (const wall of world.walls) {
    collideSegment(ball, wall.x1, wall.y1, wall.x2, wall.y2, BALL.wallRestitution, 0, 0, events, 'wall');
  }
  for (const bumper of world.bumpers) collideBumper(ball, bumper, events);
  for (const sling of world.slingshots) {
    const f = sling.face;
    const hit = collideSegment(
      ball, f.x1, f.y1, f.x2, f.y2, BALL.restitution,
      sling.normal.x * SLINGSHOT.kick * 0, sling.normal.y * SLINGSHOT.kick * 0,
      events, null,
    );
    if (hit) {
      // A slingshot fires the ball away from its face, harder than a wall.
      ball.vx += sling.normal.x * SLINGSHOT.kick;
      ball.vy += sling.normal.y * SLINGSHOT.kick;
      clampSpeed(ball);
      events.push({ type: 'sling', id: sling.id, strength: SLINGSHOT.kick });
    }
  }
  for (const flipper of world.flippers) {
    const tip = flipperTip(flipper);
    // Contact-point velocity from the flipper's rotation: v = w x r.
    const rx = tip.x - flipper.px;
    const ry = tip.y - flipper.py;
    // The contact point is somewhere along the flipper; use the tip's
    // angular velocity scaled by where the ball touches (approximated by
    // using the closest point's radius below).
    const dx = tip.x - flipper.px;
    const dy = tip.y - flipper.py;
    const lenSq = dx * dx + dy * dy;
    let t = lenSq === 0 ? 0 : ((ball.x - flipper.px) * dx + (ball.y - flipper.py) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const contactR = t * flipper.length;
    const w = flipper.angularVel;
    // Velocity of the contact point: perpendicular to the flipper arm.
    const armX = Math.cos(flipper.angle);
    const armY = Math.sin(flipper.angle);
    const surfaceVx = -w * armY * contactR;
    const surfaceVy = w * armX * contactR;
    void rx;
    void ry;
    collideSegment(
      ball, flipper.px, flipper.py, tip.x, tip.y,
      BALL.restitution, surfaceVx, surfaceVy, events, 'flipper',
    );
  }
}

/**
 * Advance the whole physics world by dt seconds (substepped at 240 Hz).
 * `world` = { walls, bumpers, slingshots, flippers, balls }.
 * Returns the events that happened this step.
 */
export function stepPhysics(world, dt) {
  const events = [];
  let remaining = dt;
  while (remaining > 0) {
    const h = Math.min(SUBSTEP, remaining);
    for (const flipper of world.flippers) stepFlipper(flipper, h);
    for (const ball of world.balls) stepBall(ball, h, world, events);
    remaining -= h;
  }
  return events;
}
