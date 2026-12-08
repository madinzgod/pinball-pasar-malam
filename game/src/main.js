// Boot and the one loop for Pinball Pasar Malam: input is read every frame,
// the game advances in fixed 1/60 s steps, and the renderer paints what is
// there. The game moves between three screens: title, play and game over.
// Sound effects play from the queue the rules engine fills each step.
//
// ?seed=N fixes the random pattern. ?shot=cover|bumpers|ramp|gameover (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, createGame, startGame, stepGame,
  takeSounds,
} from './features.js';
import {
  ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, createInput,
} from './input.js';
import { ensureAudio, sfx } from './audio.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = createGame(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function playSounds(names) {
  for (const name of names) {
    const fn = sfx[name];
    if (fn) fn();
  }
}

function runShot(name) {
  const scene = stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game, scene.best, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let paused = false;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function begin() {
    ensureAudio();
    startGame(game);
    screen = SCREEN_PLAY;
    paused = false;
    announce('Playing. 3 balls. Good luck!');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (game.state.score > best) {
      best = game.state.score;
      saveBest(best);
    }
    announce(`Game over. Score ${game.state.score}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      ensureAudio();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) begin();
    }
    if (actions & ACTION_RESTART && screen !== SCREEN_TITLE) begin();
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      paused = !paused;
      announce(paused ? 'Paused.' : 'Playing.');
    }
    return actions;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = handleActions();
    if (screen === SCREEN_TITLE || (screen === SCREEN_PLAY && !paused)) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || (screen === SCREEN_PLAY && !paused))) {
        stepGame(game, {
          left: input.leftFlipper(),
          right: input.rightFlipper(),
          plungerHeld: input.plungerHeld(),
          actions,
        }, STEP);
        playSounds(takeSounds(game));
        if (game.state.screen === SCREEN_OVER && screen === SCREEN_PLAY) endGame();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(game, best, paused);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      paused = true;
      announce('Paused.');
    }
  });

  announce('Pinball Pasar Malam. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
