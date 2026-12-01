// NEON SALVAGE — keyboard and mouse input.
// One clear job: turn raw DOM events into one tidy state object the game loop
// reads each frame (held keys, mouse position, mouse button, edge-triggered taps).

import { KEYS } from './config.js';

export function createInput(canvas) {
  const held = new Set();
  const tapped = new Set();
  const mouse = { x: 0, y: 0, down: false, clicked: false };

  function toLocal(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    held.add(event.code);
    tapped.add(event.code);
    // Space scrolls the page; the game owns it while it has focus.
    if (event.code === 'Space') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  window.addEventListener('blur', () => {
    held.clear();
  });

  canvas.addEventListener('mousemove', (event) => {
    const point = toLocal(event);
    mouse.x = point.x;
    mouse.y = point.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    mouse.down = true;
    mouse.clicked = true;
    const point = toLocal(event);
    mouse.x = point.x;
    mouse.y = point.y;
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) mouse.down = false;
  });
  // Touch: one finger steers the skiff toward the touch point and fires.
  canvas.addEventListener('touchstart', (event) => {
    event.preventDefault();
    const touch = event.touches[0];
    const point = toLocal(touch);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.down = true;
    mouse.clicked = true;
  }, { passive: false });
  canvas.addEventListener('touchmove', (event) => {
    event.preventDefault();
    const touch = event.touches[0];
    const point = toLocal(touch);
    mouse.x = point.x;
    mouse.y = point.y;
  }, { passive: false });
  canvas.addEventListener('touchend', (event) => {
    event.preventDefault();
    mouse.down = false;
  }, { passive: false });

  const has = (codes) => codes.some((code) => held.has(code));
  const wasTapped = (codes) => codes.some((code) => tapped.has(code));

  return {
    /** -1 / 0 / +1 steering on each axis, from keys or from a touch point. */
    steer() {
      let x = 0;
      let y = 0;
      if (has(KEYS.left)) x -= 1;
      if (has(KEYS.right)) x += 1;
      if (has(KEYS.up)) y -= 1;
      if (has(KEYS.down)) y += 1;
      return { x, y };
    },
    /** Aim point in canvas coordinates (mouse position). */
    aim() {
      return { x: mouse.x, y: mouse.y };
    },
    firing() {
      return mouse.down || has(KEYS.fire);
    },
    pausedPressed() {
      return wasTapped(KEYS.pause);
    },
    restartPressed() {
      return wasTapped(KEYS.restart);
    },
    anyKeyPressed() {
      return tapped.size > 0;
    },
    clicked() {
      return mouse.clicked;
    },
    /** Call at the end of each frame: edge triggers live for exactly one frame. */
    endFrame() {
      tapped.clear();
      mouse.clicked = false;
    },
  };
}
