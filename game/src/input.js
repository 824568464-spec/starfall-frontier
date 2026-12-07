// Starfall Frontier — keyboard and mouse input.
// WASD / arrows steer and thrust, Space brakes, E interacts, M mutes,
// Enter starts or restarts, and a mouse click sets an autopilot waypoint
// (or acts on the body under the cursor when close enough).
export function createInput(canvas, toWorld) {
  const keys = new Set();
  const input = {
    thrust: false,
    turn: 0,
    brake: false,
    action: false,
    actionQueued: false,
    click: null,
    pressedEnter: false,
    muted: false,
    cancelAutopilot: false,
  };
  const down = (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    keys.add(event.key.toLowerCase());
    if (event.key === 'Enter') input.pressedEnter = true;
    if (event.key.toLowerCase() === 'e') input.actionQueued = true;
    if (event.key.toLowerCase() === 'm') input.muted = !input.muted;
    if (event.key === 'Escape') input.cancelAutopilot = true;
  };
  const up = (event) => keys.delete(event.key.toLowerCase());
  const blur = () => keys.clear();
  const click = (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    input.click = { x, y, world: toWorld(x, y) };
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', blur);
  canvas.addEventListener('click', click);

  input.poll = () => {
    input.thrust = keys.has('w') || keys.has('arrowup');
    input.brake = keys.has(' ') || keys.has('s') || keys.has('arrowdown');
    const left = keys.has('a') || keys.has('arrowleft');
    const right = keys.has('d') || keys.has('arrowright');
    input.turn = (right ? 1 : 0) - (left ? 1 : 0);
    input.action = input.actionQueued;
    input.actionQueued = false;
    const clickPoint = input.click;
    input.click = null;
    return clickPoint;
  };
  input.consumeEnter = () => {
    const was = input.pressedEnter;
    input.pressedEnter = false;
    return was;
  };
  return input;
}
