// NEON SALVAGE — all canvas drawing.
// One clear job: turn a world state into a picture. It never changes the world,
// so the same state always renders the same frame (screenshots depend on that).

import { COLORS, CORE, DRONE, MINE, PLAYER, VIEW } from './config.js';

const TAU = Math.PI * 2;

function glowCircle(ctx, x, y, radius, color, alpha) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawStarfield(ctx, stars, time) {
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (const star of stars) {
    const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(star.twinkle + time * 0.6));
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = COLORS.star;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
  // A faint nebula wash so the black never looks flat.
  const nebula = ctx.createRadialGradient(980, 180, 40, 980, 180, 520);
  nebula.addColorStop(0, 'rgba(88, 28, 135, 0.20)');
  nebula.addColorStop(1, 'rgba(88, 28, 135, 0)');
  ctx.fillStyle = nebula;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const nebula2 = ctx.createRadialGradient(220, 640, 30, 220, 640, 460);
  nebula2.addColorStop(0, 'rgba(8, 145, 178, 0.16)');
  nebula2.addColorStop(1, 'rgba(8, 145, 178, 0)');
  ctx.fillStyle = nebula2;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function drawPlayer(ctx, player, time) {
  if (player.invulnerable > 0 && Math.floor(time * 12) % 2 === 0) return; // blink while shielded
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle);
  // Engine flame when thrusting.
  if (player.thrust > 0) {
    const flame = 14 + Math.sin(time * 40) * 5;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-14, 6);
    ctx.lineTo(-14 - flame, 0);
    ctx.lineTo(-14, -6);
    ctx.closePath();
    ctx.fill();
  }
  // The skiff: a dart hull with a cyan canopy.
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, 12);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, -12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e0feff';
  ctx.beginPath();
  ctx.arc(5, 0, 4.5, 0, TAU);
  ctx.fill();
  ctx.restore();
  glowCircle(ctx, player.x, player.y, 42, COLORS.playerGlow, 0.35);
}

function drawCore(ctx, core) {
  const pulse = 1 + Math.sin(core.phase) * 0.18;
  const radius = CORE.radius * pulse * core.pulse;
  glowCircle(ctx, core.x, core.y, radius * 2.6, COLORS.coreGlow, 0.5);
  ctx.save();
  ctx.translate(core.x, core.y);
  ctx.rotate(core.phase * 0.6);
  ctx.fillStyle = COLORS.core;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * TAU;
    const next = ((i + 1) / 4) * TAU;
    ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    ctx.lineTo(Math.cos((angle + next) / 2) * radius * 0.45, Math.sin((angle + next) / 2) * radius * 0.45);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.28, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawMine(ctx, mine) {
  glowCircle(ctx, mine.x, mine.y, MINE.radius * 2.2, COLORS.mineGlow, 0.45);
  ctx.save();
  ctx.translate(mine.x, mine.y);
  ctx.rotate(mine.angle);
  ctx.fillStyle = '#2b0a0a';
  ctx.strokeStyle = COLORS.mine;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, MINE.radius, 0, TAU);
  ctx.fill();
  ctx.stroke();
  // Eight spikes.
  ctx.strokeStyle = COLORS.mine;
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * TAU;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * MINE.radius * 0.8, Math.sin(angle) * MINE.radius * 0.8);
    ctx.lineTo(Math.cos(angle) * (MINE.radius + 8), Math.sin(angle) * (MINE.radius + 8));
    ctx.stroke();
  }
  ctx.fillStyle = COLORS.mine;
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawDrone(ctx, drone) {
  glowCircle(ctx, drone.x, drone.y, DRONE.radius * 2.4, COLORS.droneGlow, 0.45);
  ctx.save();
  ctx.translate(drone.x, drone.y);
  ctx.rotate(drone.angle);
  ctx.fillStyle = '#3a1c00';
  ctx.strokeStyle = COLORS.drone;
  ctx.lineWidth = 2.5;
  // A jagged ember: a diamond with a hot eye.
  ctx.beginPath();
  ctx.moveTo(DRONE.radius + 4, 0);
  ctx.lineTo(0, DRONE.radius * 0.7);
  ctx.lineTo(-DRONE.radius, 0);
  ctx.lineTo(0, -DRONE.radius * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(3, 0, 4, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawBullets(ctx, bullets) {
  for (const bullet of bullets) {
    glowCircle(ctx, bullet.x, bullet.y, 14, '#fef08a', 0.7);
    ctx.fillStyle = COLORS.bullet;
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, PLAYER.bulletRadius, 0, TAU);
    ctx.fill();
  }
}

function drawParticles(ctx, particles) {
  for (const particle of particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, floaters) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
  for (const floater of floaters) {
    ctx.globalAlpha = Math.max(0, floater.life);
    ctx.fillStyle = floater.color;
    ctx.fillText(floater.text, floater.x, floater.y);
  }
  ctx.globalAlpha = 1;
}

function drawShipIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-9, 9);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-9, -9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** The arcade HUD: score on top, lives in a corner, wave number beside them. */
function drawHud(ctx, state) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.fillText(`SCORE ${state.score.toLocaleString('en-US')}`, VIEW.width / 2, 44);
  if (state.combo > 1) {
    ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#ff8df7';
    ctx.fillText(`COMBO x${state.combo}`, VIEW.width / 2, 70);
  }

  // Lives, top-left, as little skiffs.
  ctx.textAlign = 'left';
  ctx.font = 'bold 17px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText('LIVES', 24, 40);
  for (let i = 0; i < state.lives; i++) {
    drawShipIcon(ctx, 108 + i * 30, 34, 0.9);
  }

  // Wave, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText(`WAVE ${state.wave}`, VIEW.width - 24, 40);
  // Cores left this wave, under the wave number.
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.core;
  ctx.fillText(`◆ ${state.cores.length} CORES LEFT`, VIEW.width - 24, 66);
}

function centrePanel(ctx, width, height) {
  const x = (VIEW.width - width) / 2;
  const y = (VIEW.height - height) / 2;
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = 'rgba(55, 246, 255, 0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, width, height);
  return { x, y };
}

function drawTitle(ctx, state) {
  centrePanel(ctx, 640, 420);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.player;
  ctx.font = 'bold 64px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('NEON SALVAGE', VIEW.width / 2, 300);
  ctx.fillStyle = COLORS.core;
  ctx.font = 'bold 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('— a salvage-skiff arcade game —', VIEW.width / 2, 338);
  ctx.fillStyle = COLORS.text;
  ctx.font = '19px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Collect every Lumen Core. Dodge the mines. Blast the ember drones.', VIEW.width / 2, 392);
  ctx.fillText('Clear the wave to dive deeper — each wave is faster and meaner.', VIEW.width / 2, 420);
  ctx.fillStyle = COLORS.dimText;
  ctx.font = '17px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('WASD / arrows — steer      Mouse — aim      Click / Space — fire', VIEW.width / 2, 470);
  ctx.fillText('P — pause      R — restart      M — mute', VIEW.width / 2, 496);
  ctx.fillStyle = COLORS.bullet;
  ctx.font = 'bold 22px "Segoe UI", system-ui, sans-serif';
  const blink = 0.6 + 0.4 * Math.sin(state.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', VIEW.width / 2, 552);
  ctx.globalAlpha = 1;
  if (state.bestScore > 0) {
    ctx.fillStyle = COLORS.dimText;
    ctx.font = '16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`BEST SCORE ${state.bestScore.toLocaleString('en-US')}`, VIEW.width / 2, 592);
  }
}

function drawPaused(ctx) {
  centrePanel(ctx, 420, 180);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 40px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, 392);
  ctx.fillStyle = COLORS.dimText;
  ctx.font = '18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Press P or click to resume', VIEW.width / 2, 428);
}

function drawWaveBanner(ctx, state) {
  const progress = state.mode === 'waveclear'
    ? 1 - state.waveTimer / 2.2
    : 1;
  ctx.textAlign = 'center';
  ctx.globalAlpha = Math.min(1, progress * 3);
  ctx.fillStyle = COLORS.player;
  ctx.font = 'bold 52px "Segoe UI", system-ui, sans-serif';
  if (state.mode === 'waveclear') {
    ctx.fillText('WAVE CLEARED!', VIEW.width / 2, 330);
    ctx.fillStyle = COLORS.text;
    ctx.font = '22px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`Wave ${state.wave + 1} incoming — hold on tight`, VIEW.width / 2, 372);
  } else {
    ctx.fillText(`WAVE ${state.wave}`, VIEW.width / 2, 330);
    ctx.fillStyle = COLORS.text;
    ctx.font = '22px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`Collect all ${state.cores.length} cores`, VIEW.width / 2, 372);
  }
  ctx.globalAlpha = 1;
}

function drawGameOver(ctx, state) {
  centrePanel(ctx, 620, 400);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.danger;
  ctx.font = 'bold 56px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('GAME OVER', VIEW.width / 2, 300);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`FINAL SCORE  ${state.score.toLocaleString('en-US')}`, VIEW.width / 2, 360);
  ctx.font = '20px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText(`Reached WAVE ${state.wave}  •  Cores salvaged ${state.coresCollected}  •  Drones blasted ${state.dronesDestroyed}`, VIEW.width / 2, 402);
  ctx.fillText(`Best combo x${state.bestCombo}`, VIEW.width / 2, 432);
  if (state.score > 0 && state.score >= state.bestScore) {
    ctx.fillStyle = COLORS.bullet;
    ctx.font = 'bold 22px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('★ NEW BEST SCORE ★', VIEW.width / 2, 472);
  } else if (state.bestScore > 0) {
    ctx.fillStyle = COLORS.dimText;
    ctx.font = '18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`Best score ${state.bestScore.toLocaleString('en-US')}`, VIEW.width / 2, 472);
  }
  ctx.fillStyle = COLORS.bullet;
  ctx.font = 'bold 21px "Segoe UI", system-ui, sans-serif';
  const blink = 0.6 + 0.4 * Math.sin(state.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', VIEW.width / 2, 528);
  ctx.globalAlpha = 1;
}

export function render(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawStarfield(ctx, state.stars, state.time);
  for (const core of state.cores) drawCore(ctx, core);
  for (const mine of state.mines) drawMine(ctx, mine);
  for (const drone of state.drones) drawDrone(ctx, drone);
  drawBullets(ctx, state.bullets);
  if (state.player && state.mode !== 'title') drawPlayer(ctx, state.player, state.time);
  drawParticles(ctx, state.particles);
  drawFloaters(ctx, state.floaters);

  if (state.mode === 'title') {
    drawTitle(ctx, state);
  } else {
    drawHud(ctx, state);
    if (state.mode === 'paused') drawPaused(ctx);
    else if (state.mode === 'waveclear') drawWaveBanner(ctx, state);
    else if (state.mode === 'gameover') drawGameOver(ctx, state);
    else if (state.waveTimer > 0) drawWaveBanner(ctx, state);
  }
  ctx.restore();
}
