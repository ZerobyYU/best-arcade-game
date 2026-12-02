// The screenshot scenes behind ?shot=start|play|storm|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot
// (look ahead each way the drone could move, keep clear of rocks, chase the lowest shard
// when that is safe, fire at a rock dead ahead), so the frame is what a short game really
// looks like and the same seed always gives the same frame.
import { DRONE, FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 22;
const STORM_SECONDS = 9;
const END_LIMIT_SECONDS = 600;
/**
 * How far ahead, in seconds, the autopilot checks each way it could move: the play scene's
 * pilot looks well ahead and keeps all its lives; the end scene's looks only a moment
 * ahead, so it is caught out once the rocks speed up, as a hurried player is.
 */
const HORIZON_PLAY = 0.7;
const HORIZON_END = 0.15;
const SAMPLE = 1 / 30;
const MARGIN = 12;

/** Seconds until moving with `steer` runs the drone into a rock; Infinity when it never does. */
function timeToHit(state, steer, horizon) {
  const drone = state.drone;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - 34, Math.max(34, drone.x + steer.x * DRONE.speed * t));
    const y = Math.min(648, Math.max(520, drone.y + steer.y * DRONE.speed * 0.7 * t));
    for (let index = 0; index < state.items.length; index += 1) {
      const item = state.items[index];
      if (!item.active || item.kind !== 1) continue;
      const iy = item.y + item.vy * t;
      const ix = item.x + item.vx * t;
      const half = item.size / 2 + MARGIN;
      if (iy + half > y - 17 && iy - half < y + 17 && ix + half > x - 29 && ix - half < x + 29) return t;
    }
  }
  return Infinity;
}

/** The lowest shard worth chasing, or null when the sky is empty of them. */
function lowestShard(state) {
  let shard = null;
  for (let index = 0; index < state.items.length; index += 1) {
    const item = state.items[index];
    if (item.active && item.kind === 0 && (shard === null || item.y > shard.y)) shard = item;
  }
  return shard;
}

/** A rock straight above the drone, close enough that a bolt can reach it. */
function rockAhead(state) {
  const drone = state.drone;
  for (let index = 0; index < state.items.length; index += 1) {
    const item = state.items[index];
    if (!item.active || item.kind !== 1) continue;
    if (Math.abs(item.x - drone.x) < 46 && item.y < drone.y && drone.y - item.y < 320) return true;
  }
  return false;
}

/**
 * Of the safe ways to move, the one toward the lowest shard (or the centre); else the one
 * that is hit last. Returns the steering vector and whether to fire this step.
 */
function autopilot(state, horizon) {
  const drone = state.drone;
  const shard = lowestShard(state);
  const targetX = shard === null ? FIELD.width / 2 : shard.x;
  const targetY = shard === null ? 600 : Math.min(620, shard.y + 120);
  const wanted = {
    x: targetX > drone.x + 10 ? 1 : targetX < drone.x - 10 ? -1 : 0,
    y: targetY > drone.y + 10 ? 1 : targetY < drone.y - 10 ? -1 : 0,
  };
  let best = wanted;
  let bestTime = timeToHit(state, wanted, horizon);
  const options = [
    { x: 0, y: 0 },
    { x: -1, y: 0 },
    { x: 1, y: 0 },
    { x: 0, y: -1 },
    { x: 0, y: 1 },
    { x: -1, y: -1 },
    { x: 1, y: -1 },
    { x: -1, y: 1 },
    { x: 1, y: 1 },
  ];
  for (let index = 0; index < options.length && bestTime !== Infinity; index += 1) {
    const time = timeToHit(state, options[index], horizon);
    if (time > bestTime) {
      bestTime = time;
      best = options[index];
    }
  }
  return { steer: best, fire: rockAhead(state) };
}

/**
 * Set `world` to the named scene (start, play, storm or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'storm' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, { x: 0, y: 0 }, false, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'storm') {
    // Jump straight into a wave-4 meteor storm that lasts the whole scene, so the frame
    // is at its busiest, banner and all.
    world.state.wave = 4;
    world.state.stormUntil = world.state.time + STORM_SECONDS + 0.5;
    for (let index = 0; index < STORM_SECONDS / STEP; index += 1) {
      const move = autopilot(world.state, HORIZON_PLAY);
      if (world.step(STEP, move.steer, move.fire, false) & EVENT_OVER) break;
    }
    return { screen: world.state.lives === 0 ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  for (let index = 0; index < limit / STEP; index += 1) {
    // The end-scene pilot is hurried: it reacts late and never fires, so the shower
    // catches it once the waves speed up.
    const move = autopilot(world.state, horizon);
    const fire = name === 'end' ? false : move.fire;
    if (world.step(STEP, move.steer, fire, false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
