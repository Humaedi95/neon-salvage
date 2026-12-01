// NEON SALVAGE — the entry point: game loop and screen state machine.
// One clear job: own the canvas, the clock and the mode transitions (title,
// playing, paused, wave-clear, game over); the world simulates, the renderer
// draws, the sound bank plays. Nothing else lives here.

import { VIEW } from './config.js';
import { createWorld } from './world.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { createSoundBank } from './audio.js';
import { setupShot } from './shots.js';

const BEST_KEY = 'neon-salvage-best-score';

function loadBestScore() {
  try {
    const saved = Number(window.localStorage.getItem(BEST_KEY));
    return Number.isFinite(saved) && saved > 0 ? Math.floor(saved) : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(score) {
  try {
    window.localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // Private mode or no storage: the game plays on without a saved best.
  }
}

function readShotParams() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed'));
  return {
    shot,
    seed: Number.isFinite(seed) && seed > 0 ? Math.floor(seed) : 1,
  };
}

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const { shot, seed } = readShotParams();
const world = createWorld(seed);
const input = createInput(canvas);
const sounds = createSoundBank();
const state = world.state;
state.bestScore = loadBestScore();

// A tiny read-only handle for automated playtests (and curious players in the
// dev console): the live world state, nothing more. The game never reads it.
window.__neonSalvage = { state, world };

/** Route one frame's events to sounds (and save a new best score). */
function handleEvents(events) {
  for (const event of events) {
    if (event.type === 'shoot') sounds.shoot();
    else if (event.type === 'pickup') sounds.pickup(event.combo);
    else if (event.type === 'explosion') sounds.explosion();
    else if (event.type === 'hit') sounds.hit();
    else if (event.type === 'waveclear') sounds.waveClear();
    else if (event.type === 'gameover') {
      sounds.gameOver();
      if (state.score > state.bestScore) {
        state.bestScore = state.score;
        saveBestScore(state.score);
      }
    }
  }
}

function startFromTitle() {
  sounds.unlock();
  world.startGame();
}

if (shot) {
  // Screenshot mode: one deterministic frame, no loop, no input.
  setupShot(world, shot);
  render(ctx, state);
  document.title = `NEON SALVAGE — ${shot}`;
} else {
  world.startGame();
  state.mode = 'title';
  let lastTime = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (input.pausedPressed() && (state.mode === 'playing' || state.mode === 'paused')) {
      state.mode = state.mode === 'playing' ? 'paused' : 'playing';
    }
    if (input.restartPressed() && (state.mode === 'gameover' || state.mode === 'paused')) {
      world.startGame();
    }
    if (state.mode === 'title' && (input.clicked() || input.anyKeyPressed())) {
      startFromTitle();
    } else if (state.mode === 'gameover' && (input.clicked() || input.restartPressed())) {
      world.startGame();
    }

    const events = world.update(dt, {
      steer: input.steer(),
      aim: input.aim(),
      firing: input.firing(),
    });
    handleEvents(events);
    render(ctx, state);
    input.endFrame();
    requestAnimationFrame(frame);
  }

  // Mute toggle and first-gesture audio unlock, outside the per-frame input.
  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyM') sounds.toggleMute();
    sounds.unlock();
  });
  canvas.addEventListener('mousedown', () => sounds.unlock());
  canvas.addEventListener('touchstart', () => sounds.unlock(), { passive: true });
  // Losing the window mid-run pauses instead of letting the skiff die unseen.
  window.addEventListener('blur', () => {
    if (state.mode === 'playing') state.mode = 'paused';
  });

  requestAnimationFrame(frame);
}
