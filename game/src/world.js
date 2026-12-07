// Starfall Frontier — the world: one star system, its planets, asteroid belt,
// derelict station, hidden anomalies, and the ship that surveys them.
// The simulation is pure state plus a fixed step: no rendering here, so the
// autopilot in shots.js can play the real rules forward for screenshots.
import { ECONOMY, GOAL, SHIP, STEP, WORLD } from './config.js';
import { makeRandom } from './random.js';

export const KIND_PLANET = 'planet';
export const KIND_ROCK = 'rock';
export const KIND_STATION = 'station';
export const KIND_ANOMALY = 'anomaly';

export const EVENT_SCAN = 1;
export const EVENT_MINE = 2;
export const EVENT_DOCK = 4;
export const EVENT_ANOMALY = 8;
export const EVENT_WIN = 16;
export const EVENT_OVER = 32;
export const EVENT_HIT = 64;

const PLANET_DEFS = [
  { name: 'Vermilion', kind: 'desert', color: '#d97b4f', radius: 58, orbit: 760, resource: 'Iron sands', blurb: 'Dune seas of rust-red iron. Old riverbeds, no water left.' },
  { name: 'Thessaly', kind: 'ocean', color: '#3f8fd2', radius: 64, orbit: 1180, resource: 'Kelp forests', blurb: 'A world ocean under thin ice. Something glows in the deep trenches.' },
  { name: 'Karst', kind: 'rocky', color: '#9a8f7a', radius: 48, orbit: 1620, resource: 'Titanium veins', blurb: 'Cracked highlands, rich in titanium. Landing is not advised.' },
  { name: 'Aurelia', kind: 'jungle', color: '#4faf6b', radius: 70, orbit: 2080, resource: 'Spore canopy', blurb: 'A single green canopy covers the whole globe. It breathes.' },
  { name: 'Nyx', kind: 'ice', color: '#bcd6f7', radius: 54, orbit: 2560, resource: 'Frozen methane', blurb: 'Methane glaciers under a violet dusk. Quiet. Too quiet.' },
];

const ANOMALY_NAMES = [
  { name: 'The Whisper Signal', blurb: 'A repeating prime-number pulse from an empty point in space.' },
  { name: 'The Hollow Comet', blurb: 'A comet with a metal heart. It should not exist.' },
  { name: 'The Mirror Wreck', blurb: 'A hull that reflects stars that are not there.' },
];

export function createWorld(seed = 20261204) {
  const rng = makeRandom(seed);
  const cx = WORLD.size / 2;
  const cy = WORLD.size / 2;
  const planets = PLANET_DEFS.map((def, i) => {
    const angle = rng.angle();
    return {
      ...def,
      id: `planet-${i}`,
      kind: KIND_PLANET,
      angle,
      orbitSpeed: (0.02 + rng.range(0, 0.015)) * (i % 2 === 0 ? 1 : -1),
      x: cx + Math.cos(angle) * def.orbit,
      y: cy + Math.sin(angle) * def.orbit,
      scanned: false,
    };
  });
  const rocks = [];
  for (let i = 0; i < 46; i += 1) {
    const angle = rng.angle();
    const orbit = rng.range(2850, 3150);
    rocks.push({
      id: `rock-${i}`,
      kind: KIND_ROCK,
      x: cx + Math.cos(angle) * orbit,
      y: cy + Math.sin(angle) * orbit,
      radius: rng.range(9, 20),
      ore: ECONOMY.orePerRock,
      spin: rng.range(-1, 1),
      angle: rng.angle(),
    });
  }
  const anomalies = ANOMALY_NAMES.map((def, i) => {
    const angle = rng.angle();
    const orbit = rng.range(900, 2400);
    return {
      ...def,
      id: `anomaly-${i}`,
      kind: KIND_ANOMALY,
      x: cx + Math.cos(angle) * orbit,
      y: cy + Math.sin(angle) * orbit,
      radius: 26,
      found: false,
    };
  });
  const station = {
    id: 'station',
    kind: KIND_STATION,
    name: 'Waystation Kestrel',
    x: cx + 980,
    y: cy - 620,
    radius: 46,
  };
  const stars = [];
  for (let i = 0; i < 900; i += 1) {
    stars.push({ x: rng.range(0, WORLD.size), y: rng.range(0, WORLD.size), r: rng.range(0.6, 2.2), tw: rng.range(0, Math.PI * 2) });
  }
  return {
    seed,
    cx,
    cy,
    time: 0,
    planets,
    rocks,
    anomalies,
    station,
    stars,
    ship: freshShip(cx, cy),
    log: [],
    events: 0,
    over: false,
    won: false,
    message: '',
    messageTime: 0,
  };
}

function freshShip(cx, cy) {
  return {
    x: cx + 480,
    y: cy + 480,
    vx: 0,
    vy: 0,
    heading: -Math.PI / 4,
    fuel: ECONOMY.startFuel,
    hull: SHIP.hullMax,
    ore: 0,
    credits: ECONOMY.startCredits,
    data: 0,
    autopilot: null,
    scannedCount: 0,
    anomaliesFound: 0,
  };
}

export function resetWorld(world) {
  const fresh = createWorld(world.seed);
  Object.keys(fresh).forEach((key) => { world[key] = fresh[key]; });
}

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function log(world, text) {
  world.log.unshift({ time: world.time, text });
  if (world.log.length > 8) world.log.length = 8;
}

function announce(world, text) {
  world.message = text;
  world.messageTime = 3.5;
  log(world, text);
}

/** Move the ship, planets and hazards one fixed step. `input` is {thrust, turn, brake, action}. */
export function stepWorld(world, input, dt = STEP) {
  if (world.over || world.won) return 0;
  const ship = world.ship;
  let events = 0;
  world.time += dt;
  if (world.messageTime > 0) world.messageTime -= dt;

  for (const planet of world.planets) {
    planet.angle += planet.orbitSpeed * dt;
    planet.x = world.cx + Math.cos(planet.angle) * planet.orbit;
    planet.y = world.cy + Math.sin(planet.angle) * planet.orbit;
  }
  for (const rock of world.rocks) rock.angle += rock.spin * dt;

  // Autopilot: steer toward the waypoint, thrusting gently, braking on arrival.
  // It coasts once it is fast enough (fuel is precious), and it flees the star
  // whenever it drifts inside the danger zone instead of flying through it.
  if (ship.autopilot) {
    let tx = ship.autopilot.x;
    let ty = ship.autopilot.y;
    const awayX = ship.x - world.cx;
    const awayY = ship.y - world.cy;
    const starDist = Math.hypot(awayX, awayY);
    if (starDist < 750) {
      tx = ship.x + awayX;
      ty = ship.y + awayY;
    }
    const dx = tx - ship.x;
    const dy = ty - ship.y;
    const dist = Math.hypot(dx, dy);
    const target = Math.atan2(dy, dx);
    let diff = target - ship.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ship.heading += Math.max(-1, Math.min(1, diff * 4)) * 2.4 * dt;
    const speedNow = Math.hypot(ship.vx, ship.vy);
    const fleeing = starDist < 750;
    if (fleeing) {
      // Fleeing the star: thrust away even at full speed, because the inward
      // velocity itself is the danger — coasting through the burn zone kills.
      if (Math.abs(diff) < 0.9 && ship.fuel > 0) {
        ship.vx += Math.cos(ship.heading) * SHIP.thrust * 0.7 * dt;
        ship.vy += Math.sin(ship.heading) * SHIP.thrust * 0.7 * dt;
        ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * 0.7 * dt);
      }
    } else if (dist < 200 && speedNow > 120) {
      // Coming in hot: brake first, thrust later, so the ship parks beside
      // its target instead of smashing through the asteroid belt at 280.
      ship.vx *= 0.94;
      ship.vy *= 0.94;
    } else if (dist > 60 && Math.abs(diff) < 0.9 && ship.fuel > 0 && speedNow < 280) {
      ship.vx += Math.cos(ship.heading) * SHIP.thrust * 0.7 * dt;
      ship.vy += Math.sin(ship.heading) * SHIP.thrust * 0.7 * dt;
      ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * 0.7 * dt);
    } else if (dist < 60) {
      ship.vx *= 0.92;
      ship.vy *= 0.92;
      ship.autopilot = null;
    }
  }

  if (input.thrust && ship.fuel > 0) {
    ship.vx += Math.cos(ship.heading) * SHIP.thrust * dt;
    ship.vy += Math.sin(ship.heading) * SHIP.thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * dt);
  }
  if (input.turn !== 0) ship.heading += input.turn * 2.4 * dt;
  if (input.brake) {
    ship.vx *= SHIP.brake;
    ship.vy *= SHIP.brake;
  }

  // The star pulls weakly and burns anything that comes too close.
  const starDist = distance(ship.x, ship.y, world.cx, world.cy);
  if (starDist > WORLD.starRadius && starDist < WORLD.starDanger * 2.4) {
    const pull = WORLD.gravity / (starDist * starDist);
    ship.vx += ((world.cx - ship.x) / starDist) * pull * dt * 60;
    ship.vy += ((world.cy - ship.y) / starDist) * pull * dt * 60;
  }
  if (starDist < WORLD.starDanger) {
    ship.hull -= 8 * dt;
    if (Math.random() < dt * 2) events |= EVENT_HIT;
  }

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(60, Math.min(WORLD.size - 60, ship.x));
  ship.y = Math.max(60, Math.min(WORLD.size - 60, ship.y));
  // A whisper of drag, so a ship out of fuel eventually comes to rest
  // instead of drifting forever: stranded is a real ending, not a soft-lock.
  ship.vx *= 0.9995;
  ship.vy *= 0.9995;

  // Planets are solid: the ship slides around them, never through them.
  for (const planet of world.planets) {
    const d = distance(ship.x, ship.y, planet.x, planet.y);
    const min = planet.radius + SHIP.radius;
    if (d < min) {
      const nx = (ship.x - planet.x) / (d || 1);
      const ny = (ship.y - planet.y) / (d || 1);
      ship.x = planet.x + nx * min;
      ship.y = planet.y + ny * min;
      const into = ship.vx * nx + ship.vy * ny;
      if (into < 0) {
        ship.vx -= into * nx * 1.4;
        ship.vy -= into * ny * 1.4;
      }
    }
  }

  // Asteroid bumps: a hard knock costs hull and ore stays where it is.
  for (const rock of world.rocks) {
    if (rock.ore <= 0) continue;
    const d = distance(ship.x, ship.y, rock.x, rock.y);
    if (d < SHIP.radius + rock.radius) {
      const push = (SHIP.radius + rock.radius - d) || 1;
      const nx = (ship.x - rock.x) / (d || 1);
      const ny = (ship.y - rock.y) / (d || 1);
      ship.x += nx * push;
      ship.y += ny * push;
      if (speed > 120) {
        ship.hull -= 4;
        ship.vx = -ship.vx * 0.4;
        ship.vy = -ship.vy * 0.4;
        events |= EVENT_HIT;
        announce(world, 'Hull scrape on an asteroid — 4 damage.');
      }
    }
  }

  // Anomalies reveal themselves when the ship drifts close.
  for (const anomaly of world.anomalies) {
    if (!anomaly.found && distance(ship.x, ship.y, anomaly.x, anomaly.y) < 130) {
      anomaly.found = true;
      ship.anomaliesFound += 1;
      ship.data += 25;
      events |= EVENT_ANOMALY;
      announce(world, `Anomaly found: ${anomaly.name} — ${anomaly.blurb}`);
    }
  }

  if (input.action) {
    events |= doAction(world);
  }

  if (ship.hull <= 0) {
    ship.hull = 0;
    world.over = true;
    events |= EVENT_OVER;
    announce(world, 'Hull breached. The Kestrel loses another surveyor.');
  } else if (ship.fuel <= 0 && speed < 5 && !ship.autopilot) {
    world.over = true;
    events |= EVENT_OVER;
    announce(world, 'Out of fuel, adrift between the stars.');
  }

  if (ship.scannedCount >= GOAL.planetsToScan && ship.anomaliesFound >= GOAL.anomaliesToFind) {
    world.won = true;
    events |= EVENT_WIN;
    announce(world, 'GRAND SURVEY COMPLETE — the system is charted. Waystation Kestrel salutes you.');
  }
  world.events = events;
  return events;
}

/** The E key (or click action): scan, mine or dock, whichever target is nearest. */
export function doAction(world) {
  const ship = world.ship;
  let events = 0;
  let best = null;
  let bestDist = Infinity;
  const consider = (target, range, run) => {
    const d = distance(ship.x, ship.y, target.x, target.y) - (target.radius || 0);
    if (d < range && d < bestDist) {
      bestDist = d;
      best = run;
    }
  };
  for (const planet of world.planets) {
    consider(planet, SHIP.scanRange, () => {
      if (planet.scanned) {
        announce(world, `${planet.name} already charted — ${planet.resource} logged.`);
        return 0;
      }
      planet.scanned = true;
      ship.scannedCount += 1;
      ship.data += 20;
      announce(world, `Scanned ${planet.name}: ${planet.blurb} (+20 survey data)`);
      return EVENT_SCAN;
    });
  }
  for (const rock of world.rocks) {
    if (rock.ore <= 0) continue;
    consider(rock, SHIP.mineRange, () => {
      const taken = Math.min(rock.ore, 6);
      rock.ore -= taken;
      ship.ore += taken;
      announce(world, `Mined ${taken} ore from an asteroid (${ship.ore} in hold).`);
      return EVENT_MINE;
    });
  }
  consider(world.station, SHIP.dockRange, () => {
    let text = 'Docked at Waystation Kestrel.';
    if (ship.ore > 0) {
      const earned = ship.ore * ECONOMY.orePrice;
      ship.credits += earned;
      text += ` Sold ${ship.ore} ore for ${earned} credits.`;
      ship.ore = 0;
    }
    const affordable = Math.min(SHIP.fuelMax - ship.fuel, Math.floor(ship.credits / ECONOMY.fuelPrice) * 5);
    if (affordable > 0) {
      const cost = Math.ceil((affordable / 5)) * ECONOMY.fuelPrice;
      ship.credits -= cost;
      ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + affordable);
      text += ` Refuelled ${affordable} units for ${cost} credits.`;
    }
    if (ship.hull < SHIP.hullMax) {
      const repairCost = Math.min(ship.credits, Math.ceil((SHIP.hullMax - ship.hull) / 10) * 4);
      if (repairCost > 0) {
        ship.hull = Math.min(SHIP.hullMax, ship.hull + (repairCost / 4) * 10);
        ship.credits -= repairCost;
        text += ` Hull patched for ${repairCost} credits.`;
      }
    }
    announce(world, text);
    return EVENT_DOCK;
  });
  if (best) events |= best();
  else if (world.time - (world.lastNothingTime || -10) > 2) {
    world.lastNothingTime = world.time;
    announce(world, 'Nothing in range — fly closer to a planet, a rock or the station.');
  }
  return events;
}

/** Nearest interactable target, for the HUD prompt. */
export function nearestTarget(world) {
  const ship = world.ship;
  let best = null;
  let bestDist = Infinity;
  const consider = (target, range, label) => {
    const d = distance(ship.x, ship.y, target.x, target.y) - (target.radius || 0);
    if (d < range && d < bestDist) {
      bestDist = d;
      best = { label, target };
    }
  };
  for (const planet of world.planets) consider(planet, SHIP.scanRange, planet.scanned ? `Charted: ${planet.name}` : `Scan ${planet.name} [E]`);
  for (const rock of world.rocks) if (rock.ore > 0) consider(rock, SHIP.mineRange, `Mine asteroid [E] (${rock.ore} ore)`);
  consider(world.station, SHIP.dockRange, 'Dock at Waystation Kestrel [E]');
  return best;
}
