// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The band the salvage drone may fly in, near the bottom of the field. */
export const BAND = { top: 520, bottom: 648 };

export const DRONE = {
  width: 58,
  height: 34,
  speed: 540,
  invulnerable: 1.6,
};

export const LIVES = 3;

/** A wave lasts this long; each new wave raises speeds and spawn rates. */
export const WAVE = { seconds: 20, max: 99, stormEvery: 4, stormSeconds: 4 };

export const SHARD = {
  size: 26,
  speed: 200,
  speedPerWave: 16,
  speedJitter: 60,
  interval: 0.85,
  intervalScale: 0.94,
  minInterval: 0.3,
  points: 10,
};

export const ROCK = {
  minSize: 30,
  maxSize: 62,
  speed: 230,
  speedPerWave: 20,
  speedJitter: 80,
  interval: 1.05,
  intervalScale: 0.92,
  minInterval: 0.32,
  shatterPoints: 15,
};

export const CELL = {
  size: 30,
  speed: 170,
  /** Seconds between shield-cell drops, on average. */
  interval: 26,
};

export const BOLT = {
  width: 6,
  height: 18,
  speed: 940,
  cooldown: 0.22,
};

/** Catching shards in a row builds the combo; every 5 in a row raises the multiplier. */
export const COMBO = { perStep: 5, maxMult: 8 };

/** How many falling things and particles can exist at once; pools are allocated at boot. */
export const POOL_SIZE = 96;
export const PARTICLE_POOL = 240;

export const PALETTE = {
  backdrop: '#070b16',
  nebulaA: '#1b2a52',
  nebulaB: '#3a1f4d',
  star: '#dfe8ff',
  drone: '#59d8ff',
  droneDark: '#1e7fa8',
  shard: '#ffd75e',
  shardCore: '#fff3c4',
  rock: '#b0603f',
  rockDark: '#6e3a26',
  cell: '#5cf2c8',
  bolt: '#aef3ff',
  panel: '#141a2b',
  text: '#eef1f5',
  muted: '#8b93a3',
  danger: '#ff6b5e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'star-shard-salvage.best';
