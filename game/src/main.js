// Starfall Frontier — entry point: wires the canvas, input, world and render
// loop together, and runs the game. Also exposes ?shot=title|survey|scan|win
// so screenshots can be taken of real played states (see shots.js).
import { VIEW } from './config.js';
import { createWorld, nearestTarget, resetWorld, stepWorld, EVENT_ANOMALY, EVENT_DOCK, EVENT_HIT, EVENT_MINE, EVENT_OVER, EVENT_SCAN, EVENT_WIN } from './world.js';
import { drawGame, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { createInput } from './input.js';
import { playAnomaly, playDock, playHit, playMine, playScan, playWin, setMuted, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

canvas.width = VIEW.width;
canvas.height = VIEW.height;

const world = createWorld();
let screen = SCREEN_TITLE;
let target = null;
let lastTime = 0;
let audioUnlocked = false;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  status.textContent = `Starfall Frontier — ${shotName} scene.`;
}

window.addEventListener('error', (event) => {
  document.title = `GAME ERROR: ${event.message}`;
});

function screenToWorld(x, y) {
  const camX = Math.max(0, Math.min(6400 - VIEW.width, world.ship.x - VIEW.width / 2));
  const camY = Math.max(0, Math.min(6400 - VIEW.height, world.ship.y - VIEW.height / 2));
  return { x: x + camX, y: y + camY };
}

const input = createInput(canvas, screenToWorld);

function handleSounds(events) {
  if (events & EVENT_SCAN) playScan();
  if (events & EVENT_MINE) playMine();
  if (events & EVENT_DOCK) playDock();
  if (events & EVENT_HIT) playHit();
  if (events & EVENT_WIN) playWin();
  if (events & EVENT_ANOMALY) playAnomaly();
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
  lastTime = now;
  const click = input.poll();
  setMuted(input.muted);

  if (screen === SCREEN_TITLE) {
    if (input.consumeEnter() || click) {
      screen = SCREEN_PLAY;
      status.textContent = 'Starfall Frontier — surveying the Helios Prime system.';
      if (!audioUnlocked) {
        unlockAudio();
        audioUnlocked = true;
      }
    }
  } else if (screen === SCREEN_PLAY) {
    if (input.cancelAutopilot) {
      world.ship.autopilot = null;
      input.cancelAutopilot = false;
    }
    if (click) {
      const dx = click.world.x - world.ship.x;
      const dy = click.world.y - world.ship.y;
      if (Math.hypot(dx, dy) < 60 && target) {
        input.actionQueued = true;
      } else {
        world.ship.autopilot = { x: click.world.x, y: click.world.y };
      }
    }
    const events = stepWorld(world, { thrust: input.thrust, turn: input.turn, brake: input.brake, action: input.action }, dt);
    handleSounds(events);
    target = nearestTarget(world);
    if (world.won) screen = SCREEN_WIN;
    else if (world.over) screen = SCREEN_OVER;
    if (events & EVENT_OVER) status.textContent = 'Expedition lost.';
    if (events & EVENT_WIN) status.textContent = 'Grand survey complete.';
  } else if (screen === SCREEN_WIN || screen === SCREEN_OVER) {
    if (input.consumeEnter() || click) {
      resetWorld(world);
      screen = SCREEN_TITLE;
      target = null;
      status.textContent = 'Starfall Frontier — press Enter to launch.';
    }
  }

  drawGame(ctx, world, screen, target, now / 1000);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
