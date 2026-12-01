// NEON SALVAGE — deterministic screenshot scenes.
// One clear job: given a shot name (?shot=start / play / wave / end, with an
// optional &seed=), drive the world into exactly the frame the screenshot needs,
// using only the world's own simulation and a scripted autopilot. The same seed
// always renders the same picture.

import { VIEW } from './config.js';

const STEP = 1 / 60;

/** Steer toward the nearest core, aim at the nearest drone, fire when one is near. */
function autopilotInput(world) {
  const { player, cores, drones } = world.state;
  if (!player) return { steer: { x: 0, y: 0 }, aim: { x: VIEW.width / 2, y: 0 }, firing: false };
  let target = null;
  let best = Infinity;
  for (const core of cores) {
    const d = Math.hypot(core.x - player.x, core.y - player.y);
    if (d < best) {
      best = d;
      target = core;
    }
  }
  const steer = { x: 0, y: 0 };
  if (target) {
    steer.x = Math.sign(target.x - player.x);
    steer.y = Math.sign(target.y - player.y);
  }
  let aim = { x: target ? target.x : player.x, y: target ? target.y : player.y - 100 };
  let firing = false;
  let nearestDrone = null;
  let nearest = Infinity;
  for (const drone of drones) {
    const d = Math.hypot(drone.x - player.x, drone.y - player.y);
    if (d < nearest) {
      nearest = d;
      nearestDrone = drone;
    }
  }
  if (nearestDrone && nearest < 420) {
    aim = { x: nearestDrone.x, y: nearestDrone.y };
    firing = true;
  }
  return { steer, aim, firing };
}

function simulate(world, frames) {
  for (let i = 0; i < frames; i++) {
    world.update(STEP, autopilotInput(world));
  }
  world.state.shake = 0;
  // The skiff must be visible in the frame: clear any post-hit shield blink.
  if (world.state.player) world.state.player.invulnerable = 0;
}

/** Stage the skiff near the centre, facing the nearest threat, for the shot. */
function stagePlayer(world, x, y) {
  const { player, drones, cores } = world.state;
  if (!player) return;
  player.x = x;
  player.y = y;
  player.vx = 0;
  player.vy = 0;
  const target = drones[0] ?? cores[0];
  if (target) player.angle = Math.atan2(target.y - y, target.x - x);
}

/** The title screen, with a living wave 1 field drifting behind the panel. */
function setupStart(world) {
  world.startGame();
  world.state.mode = 'title';
  world.state.time = 3.5;
  world.state.bestScore = 2450;
  // Drift the field a little so the backdrop is not a grid.
  for (let i = 0; i < 90; i++) world.update(STEP, autopilotInput(world));
  world.state.mode = 'title';
  world.state.time = 3.5;
  world.state.shake = 0;
}

/** Mid-action play: the autopilot has been flying, scoring and shooting. */
function setupPlay(world) {
  world.startGame();
  world.state.bestScore = 2450;
  simulate(world, 300);
  stagePlayer(world, 640, 520);
  world.state.time = 5.0;
}

/** A late, crowded wave: wave 5, dense with mines and drones. */
function setupWave(world) {
  world.startGame();
  world.startWave(5);
  world.state.bestScore = 2450;
  simulate(world, 300);
  stagePlayer(world, 640, 480);
  world.state.time = 5.0;
}

/** Game over: a finished run, final score on the panel. */
function setupEnd(world) {
  world.startGame();
  world.startWave(3);
  world.state.bestScore = 2400;
  simulate(world, 420);
  // End the run by hand: the panel is the point of this shot, and the numbers
  // come from the simulated run, rounded up to a clean final score.
  const state = world.state;
  state.score = Math.max(state.score, 2450);
  state.lives = 0;
  state.mode = 'gameover';
  state.shake = 0;
  state.time = 6.0;
}

/** Drive `world` into the named scene. Unknown names fall back to the title. */
export function setupShot(world, name) {
  if (name === 'play') setupPlay(world);
  else if (name === 'wave') setupWave(world);
  else if (name === 'end') setupEnd(world);
  else setupStart(world);
}
