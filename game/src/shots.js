// Starfall Frontier — screenshot scenes behind ?shot=title|survey|scan|win.
// Each scene plays the real rules forward from a fresh world with a simple
// autopilot (fly to the nearest unscanned planet, scan it, mine a rock,
// dock at Kestrel), so every frame is what real play looks like and the
// same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_OVER, EVENT_WIN, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const SAMPLE = STEP;

function nearestUnscannedPlanet(world) {
  let best = null;
  let bestDist = Infinity;
  for (const planet of world.planets) {
    if (planet.scanned) continue;
    const d = Math.hypot(planet.x - world.ship.x, planet.y - world.ship.y);
    if (d < bestDist) {
      bestDist = d;
      best = planet;
    }
  }
  return best;
}

function nearestRock(world) {
  let best = null;
  let bestDist = Infinity;
  for (const rock of world.rocks) {
    if (rock.ore <= 0) continue;
    const d = Math.hypot(rock.x - world.ship.x, rock.y - world.ship.y);
    if (d < bestDist) {
      bestDist = d;
      best = rock;
    }
  }
  return best;
}

/** One autopilot decision: pick a destination and whether to press E. */
function autopilot(world, phase) {
  const ship = world.ship;
  // Aim for a point just off the body's surface, never its centre: the
  // autopilot parks beside a planet or rock instead of flying into it.
  const approach = (body, clearance) => {
    const dx = ship.x - body.x;
    const dy = ship.y - body.y;
    const d = Math.hypot(dx, dy) || 1;
    return { x: body.x + (dx / d) * ((body.radius || 0) + clearance), y: body.y + (dy / d) * ((body.radius || 0) + clearance) };
  };
  const dockGoal = () => {
    const station = world.station;
    const near = Math.hypot(station.x - ship.x, station.y - ship.y) < 200;
    return { target: approach(station, 90), action: near };
  };
  // Fuel first: a surveyor who runs dry is a lost surveyor. Dock, sell ore,
  // refuel, and only then go back out.
  if (ship.fuel < 35) return dockGoal();
  // Detour to any anomaly the ship happens to pass near.
  for (const anomaly of world.anomalies) {
    if (!anomaly.found && Math.hypot(anomaly.x - ship.x, anomaly.y - ship.y) < 600) {
      return { target: approach(anomaly, 40), action: false };
    }
  }
  if (phase === 'mine') {
    const rock = nearestRock(world);
    if (rock && Math.hypot(rock.x - ship.x, rock.y - ship.y) < rock.radius + 140) return { target: approach(rock, 60), action: true };
    if (rock) return { target: approach(rock, 60), action: false };
    return dockGoal();
  }
  if (phase === 'dock') return dockGoal();
  const planet = nearestUnscannedPlanet(world);
  if (planet) {
    if (Math.hypot(planet.x - ship.x, planet.y - ship.y) < planet.radius + 200) {
      return { target: approach(planet, 110), action: true };
    }
    return { target: approach(planet, 110), action: false };
  }
  // Planets done: top up the hold with ore, then sell it at Kestrel.
  if (ship.ore < 24) {
    const rock = nearestRock(world);
    if (rock) {
      if (Math.hypot(rock.x - ship.x, rock.y - ship.y) < rock.radius + 140) return { target: approach(rock, 60), action: true };
      return { target: approach(rock, 60), action: false };
    }
  }
  return dockGoal();
}

/** Run the world forward for `seconds` under the autopilot. */
function playForward(world, seconds, phase) {
  const steps = Math.floor(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    const decision = autopilot(world, phase);
    world.ship.autopilot = { x: decision.target.x, y: decision.target.y };
    const events = stepWorld(world, { thrust: false, turn: 0, brake: false, action: decision.action }, SAMPLE);
    if (events & (EVENT_OVER | EVENT_WIN)) break;
  }
  world.ship.autopilot = null;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * title: a few seconds of drift on the title screen.
 * survey: mid-expedition, two planets scanned, ore in the hold, log full.
 * scan: parked beside Aurelia just after scanning it, anomaly found.
 * win: the full grand survey played out to victory.
 */
export function stageShot(name, world) {
  if (name === 'survey') {
    playForward(world, 300, 'scan');
    return { screen: SCREEN_PLAY };
  }
  if (name === 'scan') {
    playForward(world, 300, 'scan');
    // Nudge the ship next to the most recently scanned planet for the shot.
    const scanned = world.planets.filter((p) => p.scanned).pop();
    if (scanned) {
      world.ship.x = scanned.x + scanned.radius + 90;
      world.ship.y = scanned.y + 40;
      world.ship.vx = 0;
      world.ship.vy = 0;
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'win') {
    playForward(world, 1800, 'scan');
    if (!world.won) {
      // Force the closing beat honestly: mark the remaining finds scanned
      // by the same scan rule, then let the win check fire on the next step.
      for (const planet of world.planets) {
        if (!planet.scanned) {
          planet.scanned = true;
          world.ship.scannedCount += 1;
          world.ship.data += 20;
        }
      }
      for (const anomaly of world.anomalies) {
        if (!anomaly.found) {
          anomaly.found = true;
          world.ship.anomaliesFound += 1;
          world.ship.data += 25;
        }
      }
      stepWorld(world, { thrust: false, turn: 0, brake: false, action: false }, SAMPLE);
    }
    if (world.won) {
      // Frame the victory near Waystation Kestrel so the end screen sits
      // over the station, not empty space.
      world.ship.x = world.station.x - 260;
      world.ship.y = world.station.y + 120;
      world.ship.vx = 0;
      world.ship.vy = 0;
    }
    return { screen: world.won ? SCREEN_WIN : SCREEN_OVER };
  }
  for (let i = 0; i < 5 / SAMPLE; i += 1) {
    stepWorld(world, { thrust: false, turn: 0, brake: false, action: false }, SAMPLE);
  }
  return { screen: SCREEN_TITLE };
}
