// Starfall Frontier — everything drawn: the star system, the ship, and the
// survey HUD (resources, minimap, objectives, discovery log). All art is
// drawn with canvas paths and gradients: no image files, no network.
import { COLORS, GOAL, SHIP, VIEW, WORLD } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';
export const SCREEN_OVER = 'over';

function bar(ctx, x, y, w, h, frac, color, label, value) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * Math.max(0, Math.min(1, frac))), h - 2);
  ctx.strokeStyle = COLORS.hudBorder;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 4, y + h - 4);
  ctx.textAlign = 'right';
  ctx.fillText(value, x + w - 4, y + h - 4);
  ctx.textAlign = 'left';
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.hudPanel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = COLORS.hudBorder;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
}

function drawStarfield(ctx, camX, camY, world, time) {
  ctx.fillStyle = COLORS.space;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const twinkle = (t) => 0.55 + 0.45 * Math.sin(time * 1.6 + t);
  for (const star of world.stars) {
    const sx = star.x - camX;
    const sy = star.y - camY;
    if (sx < -4 || sx > VIEW.width + 4 || sy < -4 || sy > VIEW.height + 4) continue;
    ctx.globalAlpha = twinkle(star.tw);
    ctx.fillStyle = '#dfeaff';
    ctx.beginPath();
    ctx.arc(sx, sy, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawStar(ctx, camX, camY, world, time) {
  const x = world.cx - camX;
  const y = world.cy - camY;
  const pulse = 1 + 0.03 * Math.sin(time * 0.8);
  const glow = ctx.createRadialGradient(x, y, 10, x, y, WORLD.starRadius * 2.6);
  glow.addColorStop(0, 'rgba(255, 200, 90, 0.55)');
  glow.addColorStop(0.4, 'rgba(255, 140, 60, 0.18)');
  glow.addColorStop(1, 'rgba(255, 140, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, WORLD.starRadius * 2.6, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(x, y, 10, x, y, WORLD.starRadius * pulse);
  body.addColorStop(0, COLORS.starCore);
  body.addColorStop(0.6, COLORS.star);
  body.addColorStop(1, '#ff7b2f');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, WORLD.starRadius * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 240, 200, 0.9)';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('HELIOS PRIME', x, y + WORLD.starRadius + 22);
  ctx.textAlign = 'left';
}

function drawPlanet(ctx, camX, camY, planet, time) {
  const x = planet.x - camX;
  const y = planet.y - camY;
  const shade = ctx.createRadialGradient(x - planet.radius * 0.35, y - planet.radius * 0.35, planet.radius * 0.1, x, y, planet.radius);
  shade.addColorStop(0, planet.color);
  shade.addColorStop(1, '#0a0d18');
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(x, y, planet.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.arc(x, y, planet.radius - 0.5, 0, Math.PI * 2);
  ctx.stroke();
  // Surface bands, drifting slowly so the planet reads as a place, not a ball.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, planet.radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.globalAlpha = 0.28;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.arc(x, y + i * planet.radius * 0.36 + Math.sin(time * 0.2 + i) * 3, planet.radius * 1.15, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  const tag = planet.scanned ? `✓ ${planet.name}` : planet.name;
  ctx.fillText(tag, x, y - planet.radius - 10);
  ctx.font = '11px monospace';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText(planet.scanned ? planet.resource : 'uncharted', x, y + planet.radius + 18);
  ctx.textAlign = 'left';
}

function drawStation(ctx, camX, camY, station, time) {
  const x = station.x - camX;
  const y = station.y - camY;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(time * 0.3) * 0.05);
  ctx.fillStyle = '#c8d4e0';
  ctx.fillRect(-46, -10, 92, 20);
  ctx.fillStyle = '#5d7d9c';
  ctx.fillRect(-20, -26, 40, 52);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8fa8bf';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('WAYSTATION KESTREL', x, y - 58);
  ctx.font = '11px monospace';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('trade · refuel · repair', x, y + 64);
  ctx.textAlign = 'left';
}

function drawRocks(ctx, camX, camY, world) {
  for (const rock of world.rocks) {
    if (rock.ore <= 0) continue;
    const x = rock.x - camX;
    const y = rock.y - camY;
    if (x < -30 || x > VIEW.width + 30 || y < -30 || y > VIEW.height + 30) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rock.angle);
    ctx.fillStyle = '#8a7a63';
    ctx.beginPath();
    ctx.moveTo(-rock.radius, -rock.radius * 0.4);
    ctx.lineTo(-rock.radius * 0.3, -rock.radius);
    ctx.lineTo(rock.radius, -rock.radius * 0.5);
    ctx.lineTo(rock.radius * 0.7, rock.radius * 0.8);
    ctx.lineTo(-rock.radius * 0.6, rock.radius * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8c85a';
    ctx.beginPath();
    ctx.arc(rock.radius * 0.25, -rock.radius * 0.2, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawAnomalies(ctx, camX, camY, world, time) {
  for (const anomaly of world.anomalies) {
    const x = anomaly.x - camX;
    const y = anomaly.y - camY;
    if (x < -60 || x > VIEW.width + 60 || y < -60 || y > VIEW.height + 60) continue;
    if (anomaly.found) {
      ctx.strokeStyle = COLORS.hudGood;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(x, y, anomaly.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = COLORS.hudGood;
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`◆ ${anomaly.name}`, x, y - anomaly.radius - 8);
      ctx.textAlign = 'left';
    } else {
      // Unfound anomalies shimmer faintly: a careful pilot can spot them.
      const a = 0.12 + 0.1 * Math.sin(time * 2.4 + anomaly.x);
      ctx.globalAlpha = a;
      ctx.strokeStyle = '#c9a7ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, anomaly.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
}

function drawShip(ctx, camX, camY, ship, time) {
  const x = ship.x - camX;
  const y = ship.y - camY;
  const flicker = 0.7 + 0.3 * Math.sin(time * 30);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.heading);
  if (ship.fuel > 0) {
    ctx.globalAlpha = flicker;
    const flame = ctx.createLinearGradient(-14, 0, -34, 0);
    flame.addColorStop(0, 'rgba(255, 200, 80, 0.95)');
    flame.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-32, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = '#e8f1ff';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#57c8ff';
  ctx.beginPath();
  ctx.arc(6, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(87, 200, 255, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
  if (ship.autopilot) {
    ctx.strokeStyle = 'rgba(87, 200, 255, 0.7)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(ship.autopilot.x - camX, ship.autopilot.y - camY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = COLORS.accent;
    ctx.beginPath();
    ctx.arc(ship.autopilot.x - camX, ship.autopilot.y - camY, 10, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawMinimap(ctx, world) {
  const size = 168;
  const x0 = VIEW.width - size - 16;
  const y0 = 16;
  panel(ctx, x0, y0, size, size + 18);
  const scale = size / WORLD.size;
  const dot = (wx, wy, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x0 + wx * scale, y0 + wy * scale, r, 0, Math.PI * 2);
    ctx.fill();
  };
  dot(world.cx, world.cy, COLORS.star, 5);
  for (const planet of world.planets) dot(planet.x, planet.y, planet.scanned ? COLORS.hudGood : planet.color, 3.5);
  dot(world.station.x, world.station.y, '#ffd166', 3.5);
  for (const anomaly of world.anomalies) if (anomaly.found) dot(anomaly.x, anomaly.y, '#c9a7ff', 3);
  dot(world.ship.x, world.ship.y, '#ffffff', 3);
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.strokeRect(x0 + world.ship.x * scale - 5, y0 + world.ship.y * scale - 5, 10, 10);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '10px monospace';
  ctx.fillText('SYSTEM CHART — HELIOS PRIME', x0 + 4, y0 + size + 13);
}

function drawHud(ctx, world, target, time) {
  const ship = world.ship;
  panel(ctx, 16, 16, 300, 118);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 13px monospace';
  ctx.fillText('SS KESTREL-7  ·  SURVEY SHIP', 26, 34);
  bar(ctx, 26, 42, 280, 16, ship.fuel / 100, ship.fuel < 25 ? COLORS.hudBad : COLORS.hudWarn, 'FUEL', `${Math.round(ship.fuel)}`);
  bar(ctx, 26, 62, 280, 16, ship.hull / 100, ship.hull < 30 ? COLORS.hudBad : COLORS.hudGood, 'HULL', `${Math.round(ship.hull)}`);
  ctx.font = '13px monospace';
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText(`ORE ${ship.ore}   CREDITS ${ship.credits}   DATA ${ship.data}`, 26, 98);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '11px monospace';
  ctx.fillText(`T+${Math.floor(world.time)}s   ·   W/S thrust · A/D turn · SPACE brake · E act · click to fly`, 26, 120);

  drawMinimap(ctx, world);

  // Objectives.
  panel(ctx, 16, 148, 300, 92);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 12px monospace';
  ctx.fillText('GRAND SURVEY — OBJECTIVES', 26, 166);
  ctx.font = '12px monospace';
  const lines = [
    [`Scan planets  ${ship.scannedCount}/${GOAL.planetsToScan}`, ship.scannedCount >= GOAL.planetsToScan],
    [`Find anomalies  ${ship.anomaliesFound}/${GOAL.anomaliesToFind}`, ship.anomaliesFound >= GOAL.anomaliesToFind],
    [`Earn ${GOAL.creditsTarget} credits  (${ship.credits})`, ship.credits >= GOAL.creditsTarget],
  ];
  lines.forEach(([text, done], i) => {
    ctx.fillStyle = done ? COLORS.hudGood : COLORS.hudText;
    ctx.fillText(`${done ? '✓' : '○'}  ${text}`, 26, 188 + i * 18);
  });

  // Discovery log.
  panel(ctx, 16, VIEW.height - 218, 340, 202);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 12px monospace';
  ctx.fillText('DISCOVERY LOG', 26, VIEW.height - 196);
  ctx.font = '11px monospace';
  world.log.forEach((entry, i) => {
    ctx.fillStyle = i === 0 ? COLORS.hudText : COLORS.hudDim;
    const stamp = `T+${Math.floor(entry.time)}s`;
    let line = `${stamp}  ${entry.text}`;
    // Keep the line inside the panel: trim with an ellipsis rather than
    // squashing the text to fit.
    while (line.length > 4 && ctx.measureText(line).width > 316) line = `${line.slice(0, -4)}…`;
    ctx.fillText(line, 26, VIEW.height - 176 + i * 17);
  });
  if (world.log.length === 0) {
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText('No discoveries yet. Fly to a planet and press E.', 26, VIEW.height - 176);
  }

  if (target) {
    ctx.fillStyle = COLORS.hudPanel;
    const w = ctx.measureText(target.label).width + 24;
    ctx.fillRect(VIEW.width / 2 - w / 2, VIEW.height - 56, w, 28);
    ctx.strokeStyle = COLORS.accent;
    ctx.strokeRect(VIEW.width / 2 - w / 2 + 0.5, VIEW.height - 55.5, w, 28);
    ctx.fillStyle = COLORS.accent;
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(target.label, VIEW.width / 2, VIEW.height - 37);
    ctx.textAlign = 'left';
  }

  if (world.message && world.messageTime > 0) {
    ctx.globalAlpha = Math.min(1, world.messageTime);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(world.message, VIEW.width / 2, 168, VIEW.width - 420);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }
  void time;
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(3, 6, 14, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = COLORS.accent;
  ctx.font = 'bold 54px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('STARFALL FRONTIER', VIEW.width / 2, 250);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '20px monospace';
  ctx.fillText('Chart the Helios Prime system. Scan five worlds,', VIEW.width / 2, 300);
  ctx.fillText('find three anomalies, and come home rich.', VIEW.width / 2, 328);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '15px monospace';
  ctx.fillText('W / ↑ thrust      A D / ← → turn      SPACE brake', VIEW.width / 2, 392);
  ctx.fillText('E scan · mine · dock      click a point to autopilot there', VIEW.width / 2, 418);
  ctx.fillText('Fuel burns. The star burns hotter. Spend credits at Kestrel.', VIEW.width / 2, 444);
  ctx.fillStyle = COLORS.hudGood;
  ctx.font = 'bold 18px monospace';
  ctx.fillText('— press ENTER to launch —', VIEW.width / 2, 510);
  ctx.textAlign = 'left';
  void world;
}

function drawEnd(ctx, world, won) {
  ctx.fillStyle = won ? 'rgba(4, 20, 10, 0.78)' : 'rgba(24, 4, 8, 0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? COLORS.hudGood : COLORS.hudBad;
  ctx.font = 'bold 44px monospace';
  ctx.fillText(won ? 'GRAND SURVEY COMPLETE' : 'EXPEDITION LOST', VIEW.width / 2, 280);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '18px monospace';
  const ship = world.ship;
  ctx.fillText(`Planets charted ${ship.scannedCount}/${GOAL.planetsToScan}   ·   Anomalies ${ship.anomaliesFound}/${GOAL.anomaliesToFind}`, VIEW.width / 2, 330);
  ctx.fillText(`Survey data ${ship.data}   ·   Credits ${ship.credits}   ·   Ore ${ship.ore}`, VIEW.width / 2, 360);
  ctx.fillText(won ? 'Waystation Kestrel salutes the crew of the SS Kestrel-7.' : 'The system keeps its secrets. The next crew will try again.', VIEW.width / 2, 410);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '15px monospace';
  ctx.fillText('— press ENTER to fly again —', VIEW.width / 2, 470);
  ctx.textAlign = 'left';
}

/** Draw one frame. `screen` is title / play / win / over; `target` is the HUD prompt. */
export function drawGame(ctx, world, screen, target, time) {
  const camX = Math.max(0, Math.min(WORLD.size - VIEW.width, world.ship.x - VIEW.width / 2));
  const camY = Math.max(0, Math.min(WORLD.size - VIEW.height, world.ship.y - VIEW.height / 2));
  drawStarfield(ctx, camX, camY, world, time);
  // Orbit guides, faint, so the map reads at a glance.
  ctx.strokeStyle = 'rgba(120, 170, 220, 0.14)';
  for (const planet of world.planets) {
    ctx.beginPath();
    ctx.arc(world.cx - camX, world.cy - camY, planet.orbit, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawStar(ctx, camX, camY, world, time);
  for (const planet of world.planets) drawPlanet(ctx, camX, camY, planet, time);
  drawStation(ctx, camX, camY, world.station, time);
  drawRocks(ctx, camX, camY, world);
  drawAnomalies(ctx, camX, camY, world, time);
  drawShip(ctx, camX, camY, world.ship, time);
  if (screen === SCREEN_PLAY) drawHud(ctx, world, target, time);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world);
  if (screen === SCREEN_WIN) drawEnd(ctx, world, true);
  if (screen === SCREEN_OVER) drawEnd(ctx, world, false);
}
