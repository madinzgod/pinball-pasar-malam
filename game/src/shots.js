// The screenshot scenes behind ?shot=cover|bumpers|ramp|gameover. Each one
// builds a real game state through the same createGame/startGame the player
// uses, then sets the fields a real game would have at that moment, so the
// frame is what the game really looks like and the same seed always gives
// the same frame. No physics is faked: the renderer draws the live state.

import { SCREEN_OVER, SCREEN_PLAY, startGame } from './features.js';

/**
 * Set `game` to the named scene and return the screen to draw and the best
 * score to show. Any other name is the cover.
 */
export function stageShot(name, game) {
  const { state, world } = game;
  startGame(game);
  state.screen = SCREEN_PLAY;
  state.phase = 'plunger';
  state.best = 0;

  if (name === 'bumpers') {
    state.score = 42500;
    state.multiplier = 2;
    state.ballNumber = 2;
    state.phase = 'play';
    state.rollovers = [true, true, false, false, false];
    state.dropTargets = [false, true, true];
    state.bumperFlash = [0.18, 0.18, 0];
    const ball = world.balls[0];
    ball.x = 606;
    ball.y = 296;
    ball.vx = 140;
    ball.vy = -90;
    ball.trail = [
      { x: 560, y: 340 }, { x: 572, y: 330 }, { x: 584, y: 320 },
      { x: 594, y: 310 }, { x: 600, y: 302 },
    ];
    return { screen: SCREEN_PLAY, best: 38000 };
  }

  if (name === 'ramp') {
    state.score = 87500;
    state.multiplier = 3;
    state.ballNumber = 2;
    state.phase = 'play';
    state.rollovers = [true, true, true, false, false];
    state.rampFlash = [0.5, 0];
    state.messages = [{ text: 'RAMP COMBO x2 +15,000', x: 640, y: 300, t: 0.3, ttl: 1.6 }];
    const ball = world.balls[0];
    ball.onRamp = 0;
    ball.rampT = 0.55;
    ball.x = 600;
    ball.y = 168;
    ball.trail = [
      { x: 430, y: 300 }, { x: 470, y: 230 }, { x: 520, y: 190 }, { x: 560, y: 176 },
    ];
    return { screen: SCREEN_PLAY, best: 87500 };
  }

  if (name === 'gameover') {
    state.score = 128400;
    state.ballNumber = 3;
    state.multiplier = 2;
    state.screen = SCREEN_OVER;
    state.phase = 'over';
    state.rollovers = [true, true, true, true, false];
    const ball = world.balls[0];
    ball.x = 570;
    ball.y = 690;
    ball.vx = 0;
    ball.vy = 0;
    return { screen: SCREEN_OVER, best: 128400 };
  }

  // Cover: whole table, ball at the plunger ready to launch, everything readable.
  state.score = 0;
  state.multiplier = 1;
  state.ballNumber = 1;
  state.plungerPower = 0.55;
  state.plungerCharging = true;
  return { screen: SCREEN_PLAY, best: 0 };
}
