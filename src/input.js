export const input = {
  down: new Set(),
  pressed: new Set(),
  mouseX: 0,
  mouseY: 0,
  clicked: false,
  clickX: 0,
  clickY: 0,
};

function norm(key) {
  const k = key.toLowerCase();
  if (k === 'arrowup') return 'up';
  if (k === 'arrowdown') return 'down';
  if (k === 'arrowleft') return 'left';
  if (k === 'arrowright') return 'right';
  if (k === ' ') return 'space';
  if (k === 'escape') return 'esc';
  return k;
}

export function attachInput(canvas, toView) {
  window.addEventListener('keydown', (e) => {
    const k = norm(e.key);
    if (['up', 'down', 'left', 'right', 'space', 'tab'].includes(k)) e.preventDefault();
    if (!input.down.has(k)) input.pressed.add(k);
    input.down.add(k);
  });
  window.addEventListener('keyup', (e) => {
    input.down.delete(norm(e.key));
  });
  window.addEventListener('blur', () => {
    input.down.clear();
  });
  canvas.addEventListener('mousemove', (e) => {
    const p = toView(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toView(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.clicked = true;
    input.clickX = p.x;
    input.clickY = p.y;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

export function wasPressed(...keys) {
  return keys.some((k) => input.pressed.has(k));
}

export function endFrame() {
  input.pressed.clear();
  input.clicked = false;
}
