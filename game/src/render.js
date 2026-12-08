// Every pixel of Pinball Pasar Malam: the night-market side panels, the
// backglass score display, the table with all its features, and the title /
// game-over overlays. Drawing only — no rules, no input.

import { FONT, FONT_DISPLAY, PALETTE } from './config.js';
import {
  BACKGLASS, BUMPERS, DRAIN_Y, DROP_TARGETS, FLIPPERS, KICKBACK, PANELS,
  PLUNGER, RAMPS, ROLLOVERS, SLINGSHOTS, SPINNER, STANDUPS, TABLE, TOP_ARC,
  WALLS,
} from './layout.js';
import { flipperTip } from './physics.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './features.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 'bold', font = FONT) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function glowText(ctx, str, x, y, size, color, glow, align = 'center') {
  ctx.save();
  ctx.shadowColor = glow;
  ctx.shadowBlur = 14;
  text(ctx, str, x, y, size, color, align);
  ctx.restore();
}

/** A string of warm bulbs sagging between two points. */
function stringLights(ctx, x1, y1, x2, y2, sag, count, seed) {
  ctx.strokeStyle = 'rgba(201,168,106,0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  const mx = (x1 + x2) / 2;
  const my = Math.max(y1, y2) + sag;
  ctx.quadraticCurveTo(mx, my + sag * 0.4, x2, y2);
  ctx.stroke();
  for (let i = 1; i < count; i += 1) {
    const t = i / count;
    const qx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2;
    const qy = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (my + sag * 0.4) + t * t * y2;
    const colors = [PALETTE.neonYellow, PALETTE.neonPink, PALETTE.neonCyan, PALETTE.neonOrange];
    const c = colors[(i + seed) % colors.length];
    ctx.save();
    ctx.shadowColor = c;
    ctx.shadowBlur = 10;
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(qx, qy + 4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** A food stall: striped awning, counter, sign, hanging lantern. */
function stall(ctx, x, y, w, sign, signColor, awningA, awningB) {
  // Posts and counter.
  ctx.fillStyle = PALETTE.stallWood;
  ctx.fillRect(x - w / 2, y + 58, 8, 62);
  ctx.fillRect(x + w / 2 - 8, y + 58, 8, 62);
  ctx.fillStyle = '#5d3413';
  ctx.fillRect(x - w / 2 - 6, y + 58, w + 12, 54);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(x - w / 2 - 6, y + 58, w + 12, 8);
  // Striped awning.
  const stripes = 6;
  const sw = w / stripes;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? awningA : awningB;
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + i * sw, y);
    ctx.lineTo(x - w / 2 + (i + 1) * sw, y);
    ctx.lineTo(x - w / 2 + (i + 1) * sw + 6, y + 26);
    ctx.lineTo(x - w / 2 + i * sw + 6, y + 26);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#3a1c0c';
  ctx.fillRect(x - w / 2 - 4, y + 24, w + 8, 5);
  // Sign board.
  ctx.save();
  ctx.shadowColor = signColor;
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#160a20';
  roundRect(ctx, x - w / 2 + 8, y - 34, w - 16, 28, 6);
  ctx.fill();
  ctx.restore();
  text(ctx, sign, x, y - 19, 17, signColor);
  // Hanging lantern.
  ctx.save();
  ctx.shadowColor = PALETTE.lantern;
  ctx.shadowBlur = 12;
  ctx.fillStyle = PALETTE.lantern;
  ctx.beginPath();
  ctx.ellipse(x + w / 2 - 14, y + 44, 7, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + w / 2 - 14, y + 28);
  ctx.lineTo(x + w / 2 - 14, y + 34);
  ctx.stroke();
}

function drawLeftPanel(ctx, t) {
  const p = PANELS.left;
  const grad = ctx.createLinearGradient(0, 0, 0, p.h);
  grad.addColorStop(0, '#1c0f2a');
  grad.addColorStop(1, '#12081c');
  ctx.fillStyle = grad;
  ctx.fillRect(p.x, p.y, p.w, p.h);
  // Stars.
  ctx.fillStyle = 'rgba(255,243,214,0.5)';
  const stars = [[40, 90], [120, 50], [200, 120], [300, 70], [80, 190], [260, 170], [160, 230], [40, 300]];
  for (const [sx, sy] of stars) {
    ctx.globalAlpha = 0.25 + 0.25 * Math.sin(t * 1.5 + sx);
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  stringLights(ctx, 10, 30, 340, 44, 26, 9, 0);
  stringLights(ctx, 20, 250, 330, 236, 22, 8, 3);
  glowText(ctx, 'PASAR', 176, 130, 44, PALETTE.neonPink, PALETTE.neonPink);
  glowText(ctx, 'MALAM', 176, 176, 44, PALETTE.neonCyan, PALETTE.neonCyan);
  text(ctx, '★ ★ ★', 176, 214, 18, PALETTE.neonYellow);
  stall(ctx, 176, 330, 230, 'SATE AYAM', PALETTE.neonYellow, PALETTE.awningRed, PALETTE.awningCream);
  stall(ctx, 176, 520, 230, 'ES TEH • BAKSO', PALETTE.neonCyan, '#2b6cb0', PALETTE.awningCream);
  // Crowd silhouettes along the bottom.
  ctx.fillStyle = '#0d0512';
  const heads = [30, 90, 150, 215, 275, 330];
  heads.forEach((hx, i) => {
    ctx.beginPath();
    ctx.arc(hx, 742 - (i % 2) * 8, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(hx - 20, 752 - (i % 2) * 8, 40, 48);
  });
}

function drawRightPanel(ctx, t) {
  const p = PANELS.right;
  const grad = ctx.createLinearGradient(0, 0, 0, p.h);
  grad.addColorStop(0, '#1c0f2a');
  grad.addColorStop(1, '#12081c');
  ctx.fillStyle = grad;
  ctx.fillRect(p.x, p.y, p.w, p.h);
  // Ferris wheel.
  const cx = p.x + 176;
  const cy = 210;
  const r = 118;
  ctx.strokeStyle = '#3a2a55';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx - 26, 800);
  ctx.lineTo(cx, cy + 40);
  ctx.lineTo(cx + 26, 800);
  ctx.stroke();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(t * 0.12);
  ctx.strokeStyle = '#5a3a7a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.stroke();
    const colors = [PALETTE.neonPink, PALETTE.neonYellow, PALETTE.neonCyan, PALETTE.neonOrange];
    ctx.save();
    ctx.shadowColor = colors[i % 4];
    ctx.shadowBlur = 12;
    ctx.fillStyle = colors[i % 4];
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  ctx.save();
  ctx.shadowColor = PALETTE.neonYellow;
  ctx.shadowBlur = 14;
  ctx.fillStyle = PALETTE.neonYellow;
  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  stringLights(ctx, p.x + 14, 400, p.x + 338, 388, 24, 9, 1);
  stall(ctx, p.x + 176, 470, 230, 'GORENGAN', PALETTE.neonOrange, '#b03a2e', PALETTE.awningCream);
  stall(ctx, p.x + 176, 640, 230, 'KEMBANG GULA', PALETTE.neonPink, '#7b4dff', PALETTE.awningCream);
  text(ctx, 'PINBALL', p.x + 176, 772, 15, PALETTE.dim);
}

function drawBackglass(ctx, game, best) {
  const s = game.state;
  ctx.fillStyle = PALETTE.backglass;
  roundRect(ctx, BACKGLASS.x, BACKGLASS.y, BACKGLASS.width, BACKGLASS.height, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.backglassEdge;
  ctx.lineWidth = 3;
  roundRect(ctx, BACKGLASS.x, BACKGLASS.y, BACKGLASS.width, BACKGLASS.height, 10);
  ctx.stroke();
  // Score.
  text(ctx, 'SCORE', 420, 30, 13, PALETTE.muted, 'left');
  glowText(ctx, s.score.toLocaleString('en-US'), 420, 60, 30, PALETTE.score, PALETTE.scoreGlow, 'left');
  // Title.
  glowText(ctx, 'PASAR MALAM', 640, 34, 22, PALETTE.neonPink, PALETTE.neonPink);
  text(ctx, 'PINBALL', 640, 62, 13, PALETTE.muted);
  // Multiplier / ball / best.
  text(ctx, 'MULT', 800, 30, 13, PALETTE.muted, 'right');
  glowText(ctx, `x${s.multiplier}`, 800, 60, 26, s.multiplier > 1 ? PALETTE.neonYellow : PALETTE.text, PALETTE.neonYellow, 'right');
  text(ctx, `BALL ${s.ballNumber}/3`, 800, 78, 11, PALETTE.muted, 'right');
  text(ctx, `BEST ${Math.max(best, s.score).toLocaleString('en-US')}`, 420, 78, 11, PALETTE.muted, 'left');
  if (s.ballSaveTimer > 0 && s.screen === SCREEN_PLAY) {
    glowText(ctx, 'BALL SAVE', 640, 82, 12, PALETTE.kickback, PALETTE.kickback);
  }
  if (s.lockLit) {
    glowText(ctx, 'LOCK LIT — LEFT RAMP', 640, 82, 12, PALETTE.neonCyan, PALETTE.neonCyan);
  }
}

function drawTableBase(ctx) {
  const grad = ctx.createLinearGradient(TABLE.x, TABLE.y, TABLE.x, TABLE.y + TABLE.height);
  grad.addColorStop(0, '#3a1a52');
  grad.addColorStop(0.5, '#2b1140');
  grad.addColorStop(1, '#1e0b2e');
  ctx.fillStyle = grad;
  roundRect(ctx, TABLE.x, TABLE.y, TABLE.width, TABLE.height, 26);
  ctx.fill();
  ctx.strokeStyle = PALETTE.tableEdge;
  ctx.lineWidth = 4;
  roundRect(ctx, TABLE.x, TABLE.y, TABLE.width, TABLE.height, 26);
  ctx.stroke();
  // Faint playfield dots.
  ctx.fillStyle = 'rgba(255,243,214,0.05)';
  for (let y = 140; y < 760; y += 44) {
    for (let x = 400; x < 900; x += 44) {
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Gold wall strokes.
  ctx.strokeStyle = PALETTE.wall;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const w of WALLS) {
    ctx.moveTo(w.x1, w.y1);
    ctx.lineTo(w.x2, w.y2);
  }
  ctx.stroke();
  // Drain slot.
  ctx.fillStyle = PALETTE.drain;
  roundRect(ctx, 560, DRAIN_Y - 14, 160, 26, 8);
  ctx.fill();
  ctx.strokeStyle = '#3a2a55';
  ctx.lineWidth = 2;
  roundRect(ctx, 560, DRAIN_Y - 14, 160, 26, 8);
  ctx.stroke();
  text(ctx, 'DRAIN', 640, DRAIN_Y - 1, 11, PALETTE.dim);
}

function drawRamps(ctx, game) {
  for (const ramp of RAMPS) {
    const lit = game.state.rampFlash[ramp.id] > 0;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // An elevated lane: a faint tinted band with bright edges, so the table
    // underneath stays readable instead of being swallowed by a solid band.
    ctx.strokeStyle = lit ? 'rgba(123,77,255,0.5)' : 'rgba(123,77,255,0.22)';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ramp.path.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
    ctx.strokeStyle = lit ? PALETTE.rampEdge : 'rgba(201,166,255,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ramp.path.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
    // Support posts.
    ctx.fillStyle = '#5a3a7a';
    for (let i = 2; i < ramp.path.length - 1; i += 3) {
      ctx.fillRect(ramp.path[i][0] - 2, ramp.path[i][1] - 2, 4, 4);
    }
    // Entrance arrow.
    const e = ramp.entrance;
    ctx.save();
    ctx.globalAlpha = lit ? 1 : 0.75;
    ctx.fillStyle = lit ? '#ffffff' : PALETTE.rampEdge;
    ctx.beginPath();
    ctx.moveTo(e.x, e.y - 18);
    ctx.lineTo(e.x - 8, e.y + 2);
    ctx.lineTo(e.x + 8, e.y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }
}

function drawBumpers(ctx, game) {
  for (const bumper of BUMPERS) {
    const lit = game.state.bumperFlash[bumper.id] > 0;
    ctx.save();
    if (lit) {
      ctx.shadowColor = PALETTE.bumperLit;
      ctx.shadowBlur = 26;
    }
    ctx.fillStyle = '#3a1c0c';
    ctx.beginPath();
    ctx.arc(bumper.x, bumper.y, bumper.r + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = lit ? PALETTE.bumperLit : PALETTE.bumperCap;
    ctx.beginPath();
    ctx.arc(bumper.x, bumper.y, bumper.r - 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.bumperRing;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bumper.x, bumper.y, bumper.r + 1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(bumper.x - 7, bumper.y - 8, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawRollovers(ctx, game) {
  for (const lane of ROLLOVERS) {
    const lit = game.state.rollovers[lane.id];
    const isSkill = game.state.skillActive && game.state.skillTarget === lane.id;
    ctx.save();
    if (lit || isSkill) {
      ctx.shadowColor = isSkill ? PALETTE.neonCyan : PALETTE.rolloverLit;
      ctx.shadowBlur = isSkill ? 20 : 16;
    }
    ctx.fillStyle = lit ? PALETTE.rolloverLit : isSkill ? PALETTE.neonCyan : '#4a2c14';
    ctx.beginPath();
    ctx.arc(lane.x, lane.y, lane.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.rollover;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(lane.x, lane.y, lane.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    text(ctx, lane.letter, lane.x, lane.y - 26, 17, lit ? PALETTE.rolloverLit : PALETTE.muted);
  }
}

function drawSlingshots(ctx, game) {
  for (const sling of SLINGSHOTS) {
    const lit = game.state.slingFlash[sling.id] > 0;
    ctx.save();
    if (lit) {
      ctx.shadowColor = PALETTE.slingLit;
      ctx.shadowBlur = 18;
    }
    ctx.fillStyle = lit ? PALETTE.slingLit : PALETTE.sling;
    ctx.beginPath();
    sling.body.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0d0512';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

function drawTargets(ctx, game) {
  for (const target of DROP_TARGETS) {
    const up = game.state.dropTargets[target.id];
    ctx.fillStyle = up ? PALETTE.target : PALETTE.targetDown;
    ctx.strokeStyle = '#0d0512';
    ctx.lineWidth = 2;
    const y = up ? target.y : target.y + 8;
    const h = up ? target.h : target.h - 8;
    roundRect(ctx, target.x, y, target.w, h, 4);
    ctx.fill();
    ctx.stroke();
    if (up) text(ctx, '▼', target.x + target.w / 2, y + h / 2, 12, '#ffd9d9');
  }
  for (const target of STANDUPS) {
    const lit = game.state.standupFlash[target.id] > 0;
    ctx.save();
    if (lit) {
      ctx.shadowColor = PALETTE.standup;
      ctx.shadowBlur = 16;
    }
    ctx.fillStyle = lit ? '#d8fbff' : PALETTE.standup;
    ctx.beginPath();
    ctx.arc(target.x, target.y, target.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0d0512';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

function drawSpinner(ctx, game) {
  const s = SPINNER;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(game.state.spinnerAngle);
  ctx.fillStyle = PALETTE.spinner;
  roundRect(ctx, -s.halfWidth, -s.halfHeight, s.halfWidth * 2, s.halfHeight * 2, 3);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#0d0512';
  ctx.beginPath();
  ctx.arc(s.x, s.y, 4, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'SPIN', s.x, s.y - 30, 11, PALETTE.muted);
}

function drawKickback(ctx, game) {
  if (!game.state.kickbackLit) return;
  const pulse = 0.6 + 0.4 * Math.sin(game.state.elapsed * 6);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.shadowColor = PALETTE.kickback;
  ctx.shadowBlur = 14;
  ctx.fillStyle = PALETTE.kickback;
  const cx = (KICKBACK.x0 + KICKBACK.x1) / 2;
  ctx.beginPath();
  ctx.moveTo(cx, 632);
  ctx.lineTo(cx - 10, 658);
  ctx.lineTo(cx + 10, 658);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  text(ctx, 'SAVE', cx, 676, 11, PALETTE.kickback);
}

function drawPlunger(ctx, game) {
  const s = game.state;
  // Plunger spring + handle in the lane.
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let y = 748; y < 772; y += 6) {
    ctx.moveTo(878, y);
    ctx.lineTo(890, y + 3);
  }
  ctx.stroke();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath();
  ctx.arc(884, 756, 7, 0, Math.PI * 2);
  ctx.fill();
  if (s.phase === 'plunger' && s.screen === SCREEN_PLAY) {
    // Charge meter in the right panel, clear of the table and the lane.
    const h = 120 * s.plungerPower;
    ctx.fillStyle = '#3a2a55';
    ctx.fillRect(938, 640, 10, 120);
    const grad = ctx.createLinearGradient(0, 760, 0, 640);
    grad.addColorStop(0, PALETTE.neonYellow);
    grad.addColorStop(1, PALETTE.neonPink);
    ctx.fillStyle = grad;
    ctx.fillRect(938, 760 - h, 10, h);
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 1;
    ctx.strokeRect(938, 640, 10, 120);
    text(ctx, 'POWER', 952, 626, 10, PALETTE.muted);
    // The launch hint sits in the clear strip above the flippers.
    glowText(ctx, 'HOLD ↓ TO LAUNCH', 640, 688, 15, PALETTE.text, PALETTE.neonYellow);
  }
}

function drawFlippers(ctx, game) {
  for (const flipper of game.world.flippers) {
    const tip = flipperTip(flipper);
    ctx.save();
    ctx.strokeStyle = PALETTE.flipperEdge;
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(flipper.px, flipper.py);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.flipper;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(flipper.px, flipper.py);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(flipper.px, flipper.py, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawBalls(ctx, game) {
  for (const ball of game.world.balls) {
    if (!ball.active) continue;
    // Motion trail.
    for (let i = 0; i < ball.trail.length; i += 1) {
      const p = ball.trail[i];
      const a = (i / ball.trail.length) * 0.25;
      ctx.fillStyle = `rgba(245,240,230,${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, ball.r * (0.4 + 0.6 * (i / ball.trail.length)), 0, Math.PI * 2);
      ctx.fill();
    }
    const r = ball.onRamp !== null ? ball.r * 0.82 : ball.r;
    const grad = ctx.createRadialGradient(ball.x - 3, ball.y - 4, 1, ball.x, ball.y, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.6, PALETTE.ball);
    grad.addColorStop(1, PALETTE.ballShade);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(13,5,18,0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();
    if (ball.onRamp !== null) {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(ball.x + 5, ball.y + 8, r * 0.8, r * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawMessages(ctx, game) {
  for (const message of game.state.messages) {
    const a = Math.max(0, 1 - message.t / message.ttl);
    ctx.save();
    ctx.globalAlpha = a;
    glowText(ctx, message.text, message.x, message.y - message.t * 22, 20, PALETTE.text, PALETTE.neonYellow);
    ctx.restore();
  }
}

function drawControlsHint(ctx) {
  text(ctx, 'Z = FLIPPER KIRI    / = FLIPPER KANAN    ↓ TAHAN = PLUNGER    R = ULANG    ←→↑ = NUDGE', 640, 794, 12, PALETTE.dim);
}

function drawTitleOverlay(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(13,5,18,0.55)';
  roundRect(ctx, TABLE.x + 8, 300, TABLE.width - 16, 260, 16);
  ctx.fill();
  ctx.restore();
  glowText(ctx, 'PINBALL', 640, 350, 52, PALETTE.neonPink, PALETTE.neonPink);
  glowText(ctx, 'PASAR MALAM', 640, 402, 40, PALETTE.neonCyan, PALETTE.neonCyan);
  text(ctx, 'Meja pinball pasar malam — lampu, sate, dan bola yang tak mau diam.', 640, 446, 15, PALETTE.text);
  text(ctx, 'Selesaikan P-A-S-A-R untuk pengali, jatuhkan target untuk LOCK,', 640, 472, 14, PALETTE.muted);
  text(ctx, 'naiki ramp untuk MULTIBALL. 3 bola per permainan.', 640, 494, 14, PALETTE.muted);
  glowText(ctx, 'TEKAN SPACE / KLIK UNTUK MAIN', 640, 532, 18, PALETTE.neonYellow, PALETTE.neonYellow);
}

function drawOverOverlay(ctx, game, best) {
  const s = game.state;
  ctx.save();
  ctx.fillStyle = 'rgba(13,5,18,0.6)';
  roundRect(ctx, TABLE.x + 8, 300, TABLE.width - 16, 240, 16);
  ctx.fill();
  ctx.restore();
  glowText(ctx, 'GAME OVER', 640, 350, 44, PALETTE.neonPink, PALETTE.neonPink);
  text(ctx, 'SKOR AKHIR', 640, 402, 14, PALETTE.muted);
  glowText(ctx, s.score.toLocaleString('en-US'), 640, 442, 40, PALETTE.score, PALETTE.scoreGlow);
  const isBest = s.score >= best && s.score > 0;
  text(ctx, isBest ? '★ SKOR TERBAIK BARU! ★' : `TERBAIK: ${best.toLocaleString('en-US')}`, 640, 484, 16, isBest ? PALETTE.neonYellow : PALETTE.muted);
  glowText(ctx, 'TEKAN R / KLIK UNTUK MAIN LAGI', 640, 520, 16, PALETTE.neonYellow, PALETTE.neonYellow);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function draw(game, best, paused) {
    const s = game.state;
    ctx.clearRect(0, 0, 1280, 800);
    ctx.fillStyle = PALETTE.frame;
    ctx.fillRect(0, 0, 1280, 800);
    drawLeftPanel(ctx, s.elapsed);
    drawRightPanel(ctx, s.elapsed);
    drawBackglass(ctx, game, best);
    drawTableBase(ctx);
    drawRamps(ctx, game);
    drawBumpers(ctx, game);
    drawRollovers(ctx, game);
    drawSlingshots(ctx, game);
    drawTargets(ctx, game);
    drawSpinner(ctx, game);
    drawKickback(ctx, game);
    drawPlunger(ctx, game);
    drawFlippers(ctx, game);
    drawBalls(ctx, game);
    drawMessages(ctx, game);
    drawControlsHint(ctx);
    if (s.screen === SCREEN_TITLE) drawTitleOverlay(ctx, game);
    else if (s.screen === SCREEN_OVER) drawOverOverlay(ctx, game, best);
    if (paused) {
      ctx.save();
      ctx.fillStyle = 'rgba(13,5,18,0.6)';
      ctx.fillRect(0, 0, 1280, 800);
      glowText(ctx, 'PAUSED — TEKAN P UNTUK LANJUT', 640, 400, 26, PALETTE.text, PALETTE.neonYellow);
      ctx.restore();
    }
  }
  return { draw };
}
