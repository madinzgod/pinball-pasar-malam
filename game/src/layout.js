// Table geometry for Pinball Pasar Malam: every wall, lane, bumper, ramp and
// target, as plain data. physics.js collides against this; render.js draws it.
// Coordinates are in the 1280x800 logical frame. y grows downward.

import { FRAME } from './config.js';

export const TABLE = { x: 352, y: 96, width: 576, height: 688 };
export const BACKGLASS = { x: 352, y: 10, width: 576, height: 82 };
export const DRAIN_Y = 772;
export const BALL_SAVE_LINE_Y = 700;

/** Arc the ball orbits over the top: centre, radius, start/end angles. */
export const TOP_ARC = { cx: 640, cy: 380, r: 272, a0: Math.PI, a1: 2 * Math.PI };

/** Plunger lane: the right-hand channel, separated by one divider wall. */
export const PLUNGER = {
  // The divider ends at y=280: high enough that a playfield ball cannot
  // drop into the lane from the side, low enough that the launched ball —
  // pushed left by the top arc as it rises — clears the divider's top end
  // (the arc meets the divider line at y~215, where the lane pinches shut,
  // so the divider must end well below that pinch).
  dividerX: 856,
  dividerTopY: 280,
  laneLeft: 856,
  laneRight: 912,
  floorY: 745,
  restX: 884,
  restY: 734,
};

/** Build every static wall segment {x1,y1,x2,y2} the ball can bounce off. */
function buildWalls() {
  const walls = [];
  const seg = (x1, y1, x2, y2) => walls.push({ x1, y1, x2, y2 });

  // Top arc, approximated with segments.
  const steps = 24;
  for (let i = 0; i < steps; i += 1) {
    const a0 = TOP_ARC.a0 + ((TOP_ARC.a1 - TOP_ARC.a0) * i) / steps;
    const a1 = TOP_ARC.a0 + ((TOP_ARC.a1 - TOP_ARC.a0) * (i + 1)) / steps;
    seg(
      TOP_ARC.cx + TOP_ARC.r * Math.cos(a0), TOP_ARC.cy + TOP_ARC.r * Math.sin(a0),
      TOP_ARC.cx + TOP_ARC.r * Math.cos(a1), TOP_ARC.cy + TOP_ARC.r * Math.sin(a1),
    );
  }
  // Left outer wall.
  seg(368, 380, 368, 700);
  // Right outer wall (outside the plunger lane).
  seg(912, 380, 912, 700);
  // Plunger divider: from up under the arc down to the outlane diagonal.
  seg(PLUNGER.dividerX, PLUNGER.dividerTopY, PLUNGER.dividerX, 648);
  // Plunger lane floor.
  seg(PLUNGER.laneLeft, PLUNGER.floorY, PLUNGER.laneRight, PLUNGER.floorY);

  // Left outlane divider + inlane guide down onto the left flipper pivot.
  seg(424, 560, 424, 648);
  seg(424, 648, 530, 700);
  // Right outlane divider + inlane guide down onto the right flipper pivot.
  seg(856, 560, 856, 648);
  seg(856, 648, 750, 700);

  // Left slingshot face (ball-facing side), back and bottom edge: the body
  // sits high enough that the inlane channel below it stays roomy, so the
  // ball can never wedge between the sling and the inlane guide.
  seg(452, 570, 536, 622);
  seg(452, 570, 468, 626);
  seg(468, 626, 536, 622);
  // Right slingshot face, back and bottom edge.
  seg(828, 570, 744, 622);
  seg(828, 570, 812, 626);
  seg(812, 626, 744, 622);

  // Small guide stubs under the top rollovers, so the orbit reads as lanes.
  seg(512, 208, 512, 246);
  seg(597, 208, 597, 246);
  seg(682, 208, 682, 246);
  seg(767, 208, 767, 246);

  return walls;
}

export const WALLS = buildWalls();

/** Pop bumpers: centre, radius. */
export const BUMPERS = [
  { x: 540, y: 330, r: 26, id: 0 },
  { x: 740, y: 330, r: 26, id: 1 },
  { x: 640, y: 235, r: 26, id: 2 },
];

/** Slingshots: face segment (the kicking side) and body triangle for drawing. */
export const SLINGSHOTS = [
  {
    id: 0, side: 'left',
    face: { x1: 452, y1: 570, x2: 536, y2: 622 },
    body: [[452, 570], [536, 622], [468, 626]],
    // Unit normal pointing away from the face, back up into the playfield.
    normal: { x: 0.53, y: -0.85 },
  },
  {
    id: 1, side: 'right',
    face: { x1: 828, y1: 570, x2: 744, y2: 622 },
    body: [[828, 570], [744, 622], [812, 626]],
    normal: { x: -0.53, y: -0.85 },
  },
];

/** Flippers: pivot, length, rest and up angles (radians from +x, y down). */
export const FLIPPERS = [
  { id: 0, side: 'left', px: 536, py: 700, length: 82, rest: 0.52, up: -0.55 },
  { id: 1, side: 'right', px: 744, py: 700, length: 82, rest: Math.PI - 0.52, up: Math.PI + 0.55 },
];

/** Rollover lanes spelling P-A-S-A-R across the top. */
export const ROLLOVERS = ['P', 'A', 'S', 'A', 'R'].map((letter, i) => ({
  letter,
  id: i,
  x: 470 + i * 85,
  y: 185,
  r: 13,
}));

/** Spinner gate at the centre of the table. */
export const SPINNER = { x: 640, y: 470, halfWidth: 26, halfHeight: 4 };

/** Drop-target bank on the left wall: three rectangles that drop when hit. */
export const DROP_TARGETS = [0, 1, 2].map((i) => ({
  id: i, x: 380, y: 360 + i * 40, w: 26, h: 30,
}));

/** Standup targets on the right, above the right slingshot. */
export const STANDUPS = [0, 1, 2].map((i) => ({
  id: i, x: 838, y: 478 + i * 36, r: 11,
}));

/**
 * Ramps: an entrance circle and a polyline path the ball rides while it is
 * on the ramp. Exit gives the ball a velocity toward the opposite inlane.
 */
export const RAMPS = [
  {
    id: 0, name: 'left', entrance: { x: 400, y: 505, r: 28 },
    path: [
      [400, 505], [396, 380], [420, 270], [490, 200], [600, 168],
      [720, 175], [800, 230], [828, 330], [830, 460], [822, 560], [820, 640],
    ],
    exitVelocity: { x: -60, y: 640 },
  },
  {
    id: 1, name: 'right', entrance: { x: 800, y: 430, r: 30 },
    path: [
      [800, 430], [812, 330], [790, 250], [720, 195], [610, 172],
      [510, 195], [462, 260], [452, 360], [458, 470], [462, 560], [460, 640],
    ],
    exitVelocity: { x: 60, y: 640 },
  },
];

/** Kickback ball-save: the left outlane. Ball entering it while lit is fired up. */
export const KICKBACK = { x0: 368, x1: 424, y0: 620, y1: 700 };

/** Side-panel art zones (drawn by render.js, no physics). */
export const PANELS = {
  left: { x: 0, y: 0, w: 352, h: FRAME.height },
  right: { x: 928, y: 0, w: 352, h: FRAME.height },
};
