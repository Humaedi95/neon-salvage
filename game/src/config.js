// NEON SALVAGE — shared tuning constants.
// One clear job: every number the rest of the game balances against lives here,
// so difficulty, speed and scoring can be tuned without touching game logic.

export const VIEW = { width: 1280, height: 800 };

export const PLAYER = {
  radius: 16,
  accel: 1500,
  maxSpeed: 340,
  drag: 0.92,
  fireCooldown: 0.16,
  bulletSpeed: 640,
  bulletRadius: 5,
  invulnerableSeconds: 2.0,
  startLives: 3,
};

export const CORE = {
  radius: 12,
  baseScore: 100,
  // A pickup inside this many seconds of the previous one raises the combo.
  comboWindowSeconds: 3.0,
  maxCombo: 8,
  // Cores per wave: 5 on wave 1, +2 each wave, capped.
  perWave: (wave) => Math.min(5 + (wave - 1) * 2, 15),
};

export const MINE = {
  radius: 18,
  // Mines per wave: 3 on wave 1, +2 each wave, capped.
  perWave: (wave) => Math.min(3 + (wave - 1) * 2, 14),
  driftSpeed: 26,
  spinSpeed: 1.4,
};

export const DRONE = {
  radius: 15,
  // Drones per wave: 0 on wave 1, +1 each wave, capped.
  perWave: (wave) => Math.min(Math.max(0, wave - 1), 8),
  chaseSpeed: 95,
  chaseAccel: 140,
  score: 150,
};

export const WAVE = {
  // Seconds of calm (with a banner) before a new wave's hazards wake up.
  bannerSeconds: 2.2,
  // Extra speed added to every drifter per wave, so later waves feel faster.
  speedBonusPerWave: 6,
};

export const COLORS = {
  background: '#070a1a',
  star: '#cfe8ff',
  player: '#37f6ff',
  playerGlow: '#0e7490',
  bullet: '#ffe45e',
  core: '#ff5df2',
  coreGlow: '#a21caf',
  mine: '#ff4d4d',
  mineGlow: '#7f1d1d',
  drone: '#ff9f1c',
  droneGlow: '#92400e',
  text: '#eaf6ff',
  dimText: '#8fb3d9',
  danger: '#ff5d5d',
  panel: 'rgba(10, 16, 38, 0.82)',
};

export const KEYS = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  fire: ['Space'],
  pause: ['KeyP', 'Escape'],
  restart: ['KeyR', 'Enter'],
};
