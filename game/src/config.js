// Starfall Frontier — tuning constants for the whole game.
// One place for every number a designer would tweak: ship handling, world
// scale, economy, win conditions and the colours of the survey interface.
export const VIEW = { width: 1280, height: 800 };

export const WORLD = {
  size: 6400,
  starRadius: 170,
  starDanger: 420,
  gravity: 26000,
};

export const SHIP = {
  radius: 14,
  thrust: 340,
  turnRate: 4.6,
  brake: 0.86,
  maxSpeed: 420,
  fuelMax: 100,
  fuelBurn: 2.2,
  hullMax: 100,
  scanRange: 210,
  mineRange: 150,
  dockRange: 170,
};

export const ECONOMY = {
  orePerRock: 12,
  orePrice: 6,
  fuelPrice: 1,
  fuelUnit: 25,
  startCredits: 40,
  startFuel: 100,
};

export const GOAL = {
  planetsToScan: 5,
  anomaliesToFind: 3,
  creditsTarget: 250,
};

export const STEP = 1 / 60;

export const COLORS = {
  space: '#05070f',
  star: '#ffb347',
  starCore: '#fff3c4',
  hudPanel: 'rgba(8, 18, 34, 0.82)',
  hudBorder: '#2e5d8a',
  hudText: '#cfe8ff',
  hudDim: '#7fa8c9',
  hudGood: '#7dffb0',
  hudWarn: '#ffd166',
  hudBad: '#ff6b6b',
  accent: '#57c8ff',
};
