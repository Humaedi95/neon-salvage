// NEON SALVAGE — the world: entities, waves, collisions and scoring.
// One clear job: the whole simulation. It knows nothing about drawing or sound;
// it reports what happened this frame as events, and main.js turns them into
// pictures and noises.

import { CORE, DRONE, MINE, PLAYER, VIEW, WAVE } from './config.js';
import { makeRng } from './random.js';

const TAU = Math.PI * 2;

function distance(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

function randomEdgePoint(rng) {
  // A point just inside the playfield, away from the centre where the skiff spawns.
  const margin = 70;
  const side = rng.int(0, 3);
  if (side === 0) return { x: rng.range(margin, VIEW.width - margin), y: margin };
  if (side === 1) return { x: rng.range(margin, VIEW.width - margin), y: VIEW.height - margin };
  if (side === 2) return { x: margin, y: rng.range(margin, VIEW.height - margin) };
  return { x: VIEW.width - margin, y: rng.range(margin, VIEW.height - margin) };
}

export function createWorld(seed) {
  const rng = makeRng(seed);
  const state = {
    mode: 'title', // title | playing | paused | waveclear | gameover
    score: 0,
    lives: PLAYER.startLives,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    bestCombo: 0,
    coresCollected: 0,
    dronesDestroyed: 0,
    waveTimer: 0,
    shake: 0,
    time: 0,
    player: null,
    bullets: [],
    cores: [],
    mines: [],
    drones: [],
    particles: [],
    floaters: [], // floating "+100" score popups
    stars: [],
  };

  for (let i = 0; i < 110; i++) {
    state.stars.push({
      x: rng.range(0, VIEW.width),
      y: rng.range(0, VIEW.height),
      size: rng.range(0.6, 2.2),
      twinkle: rng.range(0, TAU),
      speed: rng.range(0.2, 1.0),
    });
  }

  function resetPlayer() {
    state.player = {
      x: VIEW.width / 2,
      y: VIEW.height / 2,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      fireTimer: 0,
      invulnerable: 0,
      thrust: 0,
    };
  }

  function spawnCore() {
    const point = randomEdgePoint(rng);
    state.cores.push({
      x: point.x,
      y: point.y,
      vx: rng.range(-14, 14),
      vy: rng.range(-14, 14),
      phase: rng.angle(),
      pulse: rng.range(0.8, 1.2),
    });
  }

  function spawnMine() {
    const point = randomEdgePoint(rng);
    const speed = MINE.driftSpeed + (state.wave - 1) * WAVE.speedBonusPerWave;
    const angle = rng.angle();
    state.mines.push({
      x: point.x,
      y: point.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      angle: rng.angle(),
      spin: rng.range(-MINE.spinSpeed, MINE.spinSpeed),
    });
  }

  function spawnDrone() {
    const point = randomEdgePoint(rng);
    state.drones.push({
      x: point.x,
      y: point.y,
      vx: 0,
      vy: 0,
      angle: rng.angle(),
      wobble: rng.angle(),
    });
  }

  /** Lay out one wave: cores to collect, mines to dodge, drones to shoot. */
  function startWave(wave) {
    state.wave = wave;
    state.cores = [];
    state.mines = [];
    state.drones = [];
    state.bullets = [];
    for (let i = 0; i < CORE.perWave(wave); i++) spawnCore();
    for (let i = 0; i < MINE.perWave(wave); i++) spawnMine();
    for (let i = 0; i < DRONE.perWave(wave); i++) spawnDrone();
    state.waveTimer = WAVE.bannerSeconds;
  }

  function startGame() {
    state.score = 0;
    state.lives = PLAYER.startLives;
    state.combo = 0;
    state.comboTimer = 0;
    state.bestCombo = 0;
    state.coresCollected = 0;
    state.dronesDestroyed = 0;
    state.particles = [];
    state.floaters = [];
    resetPlayer();
    startWave(1);
    state.mode = 'playing';
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const angle = rng.angle();
      const velocity = rng.range(speed * 0.3, speed);
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        life: rng.range(0.35, 0.8),
        maxLife: 0.8,
        size: rng.range(2, 5),
        color,
      });
    }
  }

  function addFloater(x, y, text, color) {
    state.floaters.push({ x, y, text, color, life: 1.0 });
  }

  function loseLife(events) {
    state.lives -= 1;
    state.combo = 0;
    state.comboTimer = 0;
    state.shake = 14;
    burst(state.player.x, state.player.y, '#ff5d5d', 26, 260);
    events.push({ type: 'hit' });
    if (state.lives <= 0) {
      state.mode = 'gameover';
      events.push({ type: 'gameover' });
    } else {
      state.player.invulnerable = PLAYER.invulnerableSeconds;
      state.player.x = VIEW.width / 2;
      state.player.y = VIEW.height / 2;
      state.player.vx = 0;
      state.player.vy = 0;
    }
  }

  function collectCore(core, events) {
    state.combo = Math.min(state.combo + 1, CORE.maxCombo);
    state.comboTimer = CORE.comboWindowSeconds;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    const gained = CORE.baseScore * state.combo;
    state.score += gained;
    state.coresCollected += 1;
    burst(core.x, core.y, '#ff5df2', 14, 170);
    addFloater(core.x, core.y - 18, `+${gained}`, '#ff8df7');
    events.push({ type: 'pickup', combo: state.combo });
    // Every core is flagged taken before the list is filtered below, so the
    // wave is clear when no core is left untaken — not when the list is
    // already empty (it never is at this point).
    if (state.cores.every((c) => c.taken)) {
      state.mode = 'waveclear';
      state.waveTimer = WAVE.bannerSeconds;
      events.push({ type: 'waveclear' });
    }
  }

  /** One simulation step. `input` is {steer, aim, firing}; returns frame events. */
  function update(dt, input) {
    const events = [];
    state.time += dt;
    state.shake = Math.max(0, state.shake - dt * 30);
    for (const star of state.stars) star.twinkle += dt * star.speed;

    // Particles and floaters always animate, even on the title screen.
    for (const particle of state.particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= 0.96;
      particle.vy *= 0.96;
      particle.life -= dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    for (const floater of state.floaters) {
      floater.y -= 34 * dt;
      floater.life -= dt * 0.9;
    }
    state.floaters = state.floaters.filter((f) => f.life > 0);

    if (state.mode === 'waveclear') {
      state.waveTimer -= dt;
      if (state.waveTimer <= 0) {
        startWave(state.wave + 1);
        state.mode = 'playing';
        events.push({ type: 'wave', wave: state.wave });
      }
      return events;
    }
    if (state.mode !== 'playing') return events;

    const player = state.player;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }
    if (player.invulnerable > 0) player.invulnerable -= dt;
    if (state.waveTimer > 0) state.waveTimer -= dt;

    // --- steering: thrust toward the held direction, capped, with drag ---
    const steer = input.steer;
    const steerLength = Math.hypot(steer.x, steer.y);
    if (steerLength > 0) {
      player.vx += (steer.x / steerLength) * PLAYER.accel * dt;
      player.vy += (steer.y / steerLength) * PLAYER.accel * dt;
      player.thrust = 1;
    } else {
      player.thrust = 0;
    }
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > PLAYER.maxSpeed) {
      player.vx = (player.vx / speed) * PLAYER.maxSpeed;
      player.vy = (player.vy / speed) * PLAYER.maxSpeed;
    }
    player.vx *= Math.pow(PLAYER.drag, dt * 60);
    player.vy *= Math.pow(PLAYER.drag, dt * 60);
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    player.x = Math.max(PLAYER.radius, Math.min(VIEW.width - PLAYER.radius, player.x));
    player.y = Math.max(PLAYER.radius, Math.min(VIEW.height - PLAYER.radius, player.y));
    player.angle = Math.atan2(input.aim.y - player.y, input.aim.x - player.x);

    // --- firing ---
    player.fireTimer -= dt;
    if (input.firing && player.fireTimer <= 0) {
      player.fireTimer = PLAYER.fireCooldown;
      state.bullets.push({
        x: player.x + Math.cos(player.angle) * (PLAYER.radius + 6),
        y: player.y + Math.sin(player.angle) * (PLAYER.radius + 6),
        vx: Math.cos(player.angle) * PLAYER.bulletSpeed + player.vx * 0.4,
        vy: Math.sin(player.angle) * PLAYER.bulletSpeed + player.vy * 0.4,
        life: 0.9,
      });
      events.push({ type: 'shoot' });
    }

    for (const bullet of state.bullets) {
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      bullet.life -= dt;
    }
    state.bullets = state.bullets.filter(
      (b) => b.life > 0 && b.x > -20 && b.x < VIEW.width + 20 && b.y > -20 && b.y < VIEW.height + 20,
    );

    // --- cores drift and pulse ---
    for (const core of state.cores) {
      core.phase += dt * 2.4;
      core.x += core.vx * dt;
      core.y += core.vy * dt;
      if (core.x < 30 || core.x > VIEW.width - 30) core.vx *= -1;
      if (core.y < 30 || core.y > VIEW.height - 30) core.vy *= -1;
    }

    // --- mines drift, spin and bounce off the walls ---
    for (const mine of state.mines) {
      mine.x += mine.vx * dt;
      mine.y += mine.vy * dt;
      mine.angle += mine.spin * dt;
      if (mine.x < MINE.radius || mine.x > VIEW.width - MINE.radius) mine.vx *= -1;
      if (mine.y < MINE.radius || mine.y > VIEW.height - MINE.radius) mine.vy *= -1;
    }

    // --- drones wobble toward the skiff ---
    for (const drone of state.drones) {
      drone.wobble += dt * 3;
      const dx = player.x - drone.x;
      const dy = player.y - drone.y;
      const dist = Math.hypot(dx, dy) || 1;
      const chase = DRONE.chaseAccel + (state.wave - 1) * 8;
      drone.vx += (dx / dist) * chase * dt + Math.cos(drone.wobble) * 22 * dt;
      drone.vy += (dy / dist) * chase * dt + Math.sin(drone.wobble) * 22 * dt;
      const droneSpeed = Math.hypot(drone.vx, drone.vy);
      const cap = DRONE.chaseSpeed + (state.wave - 1) * WAVE.speedBonusPerWave;
      if (droneSpeed > cap) {
        drone.vx = (drone.vx / droneSpeed) * cap;
        drone.vy = (drone.vy / droneSpeed) * cap;
      }
      drone.x += drone.vx * dt;
      drone.y += drone.vy * dt;
      drone.angle = Math.atan2(drone.vy, drone.vx);
    }

    // --- bullets vs drones and mines ---
    for (const bullet of state.bullets) {
      for (const drone of state.drones) {
        if (drone.dead) continue;
        if (distance(bullet, drone) < DRONE.radius + PLAYER.bulletRadius) {
          drone.dead = true;
          bullet.life = 0;
          state.score += DRONE.score;
          state.dronesDestroyed += 1;
          burst(drone.x, drone.y, '#ff9f1c', 18, 220);
          addFloater(drone.x, drone.y - 16, `+${DRONE.score}`, '#ffc46b');
          events.push({ type: 'explosion' });
        }
      }
      for (const mine of state.mines) {
        if (mine.dead) continue;
        if (distance(bullet, mine) < MINE.radius + PLAYER.bulletRadius) {
          // Mines are armoured: a bolt only knocks one spinning away.
          mine.dead = true;
          bullet.life = 0;
          burst(mine.x, mine.y, '#ff4d4d', 12, 180);
          events.push({ type: 'explosion' });
        }
      }
    }
    state.drones = state.drones.filter((d) => !d.dead);
    state.mines = state.mines.filter((m) => !m.dead);

    // --- skiff vs cores ---
    for (const core of state.cores) {
      if (distance(player, core) < PLAYER.radius + CORE.radius) {
        core.taken = true;
        collectCore(core, events);
      }
    }
    state.cores = state.cores.filter((c) => !c.taken);

    // --- skiff vs hazards (only while vulnerable) ---
    if (player.invulnerable <= 0) {
      for (const mine of state.mines) {
        if (distance(player, mine) < PLAYER.radius + MINE.radius - 4) {
          mine.dead = true;
          loseLife(events);
          break;
        }
      }
      if (state.mode === 'playing') {
        for (const drone of state.drones) {
          if (distance(player, drone) < PLAYER.radius + DRONE.radius - 4) {
            drone.dead = true;
            loseLife(events);
            break;
          }
        }
      }
      state.mines = state.mines.filter((m) => !m.dead);
      state.drones = state.drones.filter((d) => !d.dead);
    }

    return events;
  }

  return {
    state,
    startGame,
    startWave,
    update,
    resetPlayer,
  };
}
