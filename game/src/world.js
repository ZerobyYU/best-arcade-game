// The whole game state and its rules. One fixed step moves the drone, falls the shower,
// resolves catches, shots and hits, and raises the wave. Everything random comes from the
// seeded generator passed in, so the same seed plays the same shower.
//
// Events are a bitmask the loop reads: what happened this step, so it can play a sound or
// announce it without the world knowing about either.

import { BAND, BOLT, CELL, COMBO, DRONE, FIELD, LIVES, PARTICLE_POOL, POOL_SIZE, ROCK, SHARD, WAVE } from './config.js';

export const KIND_SHARD = 0;
export const KIND_ROCK = 1;
export const KIND_CELL = 2;

export const EVENT_CATCH = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_WAVE = 8;
export const EVENT_SHATTER = 16;
export const EVENT_SHIELD = 32;
export const EVENT_FIRE = 64;

function makeItem() {
  return { active: false, kind: KIND_SHARD, x: 0, y: 0, size: 0, vy: 0, vx: 0, spin: 0, angle: 0, points: 0 };
}

function makeParticle() {
  return { active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 2, color: '#fff' };
}

export function createWorld(random) {
  const state = {
    drone: { x: FIELD.width / 2, y: 600, vx: 0, vy: 0, tilt: 0, invuln: 0, shield: false },
    items: Array.from({ length: POOL_SIZE }, makeItem),
    bolts: [],
    particles: Array.from({ length: PARTICLE_POOL }, makeParticle),
    stars: [],
    nebulae: [],
    score: 0,
    combo: 0,
    mult: 1,
    lives: LIVES,
    wave: 1,
    waveTime: 0,
    stormUntil: 0,
    time: 0,
    shardsCaught: 0,
    rocksShattered: 0,
    shake: 0,
    fireTimer: 0,
    shardTimer: 0.5,
    rockTimer: 0.8,
    cellTimer: 14,
  };

  function burst(x, y, color, count, speed) {
    let made = 0;
    for (let i = 0; i < state.particles.length && made < count; i += 1) {
      const p = state.particles[i];
      if (p.active) continue;
      const angle = random() * Math.PI * 2;
      const v = speed * (0.4 + random() * 0.8);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * v;
      p.vy = Math.sin(angle) * v - speed * 0.3;
      p.max = 0.45 + random() * 0.35;
      p.life = p.max;
      p.size = 2 + random() * 3;
      p.color = color;
      made += 1;
    }
  }

  function spawn(kind) {
    for (let i = 0; i < state.items.length; i += 1) {
      const item = state.items[i];
      if (item.active) continue;
      const waveScale = 1 + (state.wave - 1) * 0.09;
      item.active = true;
      item.kind = kind;
      item.x = 30 + random() * (FIELD.width - 60);
      item.y = -40;
      item.angle = random() * Math.PI * 2;
      item.spin = (random() - 0.5) * 3;
      if (kind === KIND_SHARD) {
        item.size = SHARD.size;
        item.vy = (SHARD.speed + state.wave * SHARD.speedPerWave) * (1 + (random() - 0.5) * 0.3);
        item.vx = (random() - 0.5) * 30;
        item.points = SHARD.points;
      } else if (kind === KIND_ROCK) {
        item.size = ROCK.minSize + random() * (ROCK.maxSize - ROCK.minSize);
        item.vy = (ROCK.speed + state.wave * ROCK.speedPerWave) * (1 + (random() - 0.5) * 0.35);
        item.vx = (random() - 0.5) * 50;
        item.points = 0;
      } else {
        item.size = CELL.size;
        item.vy = CELL.speed;
        item.vx = (random() - 0.5) * 20;
        item.points = 0;
      }
      return;
    }
  }

  function spawnShardsFromRock(rock) {
    // A shattered rock throws off two small shards that can still be caught.
    for (let n = 0; n < 2; n += 1) spawnMiniShard(rock.x, rock.y);
  }

  function spawnMiniShard(x, y) {
    for (let i = 0; i < state.items.length; i += 1) {
      const item = state.items[i];
      if (item.active) continue;
      item.active = true;
      item.kind = KIND_SHARD;
      item.x = x + (random() - 0.5) * 24;
      item.y = y;
      item.size = SHARD.size * 0.62;
      item.vy = SHARD.speed * 0.7;
      item.vx = (random() - 0.5) * 60;
      item.angle = random() * Math.PI * 2;
      item.spin = (random() - 0.5) * 4;
      item.points = 5;
      return;
    }
  }

  function reset() {
    state.drone.x = FIELD.width / 2;
    state.drone.y = 600;
    state.drone.vx = 0;
    state.drone.vy = 0;
    state.drone.tilt = 0;
    state.drone.invuln = 0;
    state.drone.shield = false;
    for (const item of state.items) item.active = false;
    for (const p of state.particles) p.active = false;
    state.bolts.length = 0;
    state.score = 0;
    state.combo = 0;
    state.mult = 1;
    state.lives = LIVES;
    state.wave = 1;
    state.waveTime = 0;
    state.stormUntil = 0;
    state.time = 0;
    state.shardsCaught = 0;
    state.rocksShattered = 0;
    state.shake = 0;
    state.fireTimer = 0;
    state.shardTimer = 0.5;
    state.rockTimer = 0.8;
    state.cellTimer = 14;
    // A fixed backdrop: stars and nebulae drawn once per run, from the same seed.
    state.stars = [];
    for (let i = 0; i < 110; i += 1) {
      state.stars.push({
        x: random() * FIELD.width,
        y: random() * FIELD.height,
        r: 0.6 + random() * 1.6,
        phase: random() * Math.PI * 2,
      });
    }
    state.nebulae = [];
    const hues = ['#1b2a52', '#3a1f4d', '#123a3a', '#2a1b4d'];
    for (let i = 0; i < 5; i += 1) {
      state.nebulae.push({
        x: random() * FIELD.width,
        y: random() * FIELD.height * 0.7,
        r: 180 + random() * 220,
        color: hues[i % hues.length],
      });
    }
  }

  function overlapsDrone(item) {
    const d = state.drone;
    const half = item.size / 2;
    return (
      item.x + half > d.x - DRONE.width / 2 - 6 &&
      item.x - half < d.x + DRONE.width / 2 + 6 &&
      item.y + half > d.y - DRONE.height / 2 - 4 &&
      item.y - half < d.y + DRONE.height / 2 + 8
    );
  }

  function step(dt, steer, firing, ambient) {
    let events = 0;
    state.time += dt;
    const d = state.drone;

    // The drone glides: velocity chases the steering input, with a little lag for weight.
    const targetVx = steer.x * DRONE.speed;
    const targetVy = steer.y * DRONE.speed * 0.7;
    d.vx += (targetVx - d.vx) * Math.min(1, dt * 12);
    d.vy += (targetVy - d.vy) * Math.min(1, dt * 12);
    d.x = Math.min(FIELD.width - 34, Math.max(34, d.x + d.vx * dt));
    d.y = Math.min(BAND.bottom, Math.max(BAND.top, d.y + d.vy * dt));
    d.tilt = Math.max(-0.28, Math.min(0.28, d.vx * 0.00045));
    if (d.invuln > 0) d.invuln -= dt;
    if (state.shake > 0) state.shake -= dt;
    if (state.fireTimer > 0) state.fireTimer -= dt;

    // Firing: a bolt every cooldown while the trigger is held.
    if (firing && state.fireTimer <= 0 && !ambient) {
      state.fireTimer = BOLT.cooldown;
      state.bolts.push({ x: d.x, y: d.y - DRONE.height / 2 - 6, vy: -BOLT.speed });
      events |= EVENT_FIRE;
    }
    for (let i = state.bolts.length - 1; i >= 0; i -= 1) {
      const bolt = state.bolts[i];
      bolt.y += bolt.vy * dt;
      if (bolt.y < -30) state.bolts.splice(i, 1);
    }

    // Waves rise on a clock; every fourth wave opens with a meteor storm.
    if (!ambient) {
      state.waveTime += dt;
      if (state.waveTime >= WAVE.seconds && state.wave < WAVE.max) {
        state.wave += 1;
        state.waveTime = 0;
        state.score += 25 * state.wave;
        events |= EVENT_WAVE;
        if (state.wave % WAVE.stormEvery === 0) state.stormUntil = state.time + WAVE.stormSeconds;
      }
    }

    // Spawn the shower: denser and faster as waves rise, tripled in a storm.
    const storm = state.time < state.stormUntil ? 3 : 1;
    const shardGap = Math.max(SHARD.minInterval, SHARD.interval * Math.pow(SHARD.intervalScale, state.wave - 1)) / storm;
    const rockGap = Math.max(ROCK.minInterval, ROCK.interval * Math.pow(ROCK.intervalScale, state.wave - 1)) / storm;
    state.shardTimer -= dt;
    state.rockTimer -= dt;
    state.cellTimer -= dt;
    if (state.shardTimer <= 0) {
      state.shardTimer = shardGap * (0.7 + random() * 0.6);
      spawn(KIND_SHARD);
    }
    if (state.rockTimer <= 0) {
      state.rockTimer = rockGap * (0.7 + random() * 0.6);
      spawn(KIND_ROCK);
    }
    if (state.cellTimer <= 0) {
      state.cellTimer = CELL.interval * (0.8 + random() * 0.5);
      spawn(KIND_CELL);
    }

    // Bolts shatter rocks: points at once, plus two small shards to catch.
    for (let b = state.bolts.length - 1; b >= 0; b -= 1) {
      const bolt = state.bolts[b];
      let spent = false;
      for (let i = 0; i < state.items.length && !spent; i += 1) {
        const item = state.items[i];
        if (!item.active || item.kind !== KIND_ROCK) continue;
        const half = item.size / 2;
        if (bolt.x > item.x - half && bolt.x < item.x + half && bolt.y > item.y - half && bolt.y < item.y + half) {
          item.active = false;
          state.bolts.splice(b, 1);
          spent = true;
          state.score += ROCK.shatterPoints;
          state.rocksShattered += 1;
          burst(item.x, item.y, '#ff9a5e', 14, 260);
          spawnShardsFromRock(item);
          events |= EVENT_SHATTER;
        }
      }
    }

    // Falling things move, spin, and meet the drone or the void below.
    for (let i = 0; i < state.items.length; i += 1) {
      const item = state.items[i];
      if (!item.active) continue;
      item.y += item.vy * dt;
      item.x += item.vx * dt;
      item.angle += item.spin * dt;
      if (item.x < 16 || item.x > FIELD.width - 16) item.vx = -item.vx;
      if (item.y - item.size > FIELD.height + 20) {
        item.active = false;
        if (!ambient && item.kind === KIND_SHARD) {
          // A shard that hits the void breaks the combo: the only penalty for a miss.
          state.combo = 0;
          state.mult = 1;
        }
        continue;
      }
      if (ambient || !overlapsDrone(item)) continue;
      if (item.kind === KIND_SHARD) {
        item.active = false;
        state.combo += 1;
        state.mult = Math.min(COMBO.maxMult, 1 + Math.floor(state.combo / COMBO.perStep));
        state.score += item.points * state.mult;
        state.shardsCaught += 1;
        burst(item.x, item.y, '#ffd75e', 10, 200);
        events |= EVENT_CATCH;
      } else if (item.kind === KIND_CELL) {
        item.active = false;
        d.shield = true;
        burst(item.x, item.y, '#5cf2c8', 12, 220);
        events |= EVENT_SHIELD;
      } else if (d.invuln <= 0) {
        item.active = false;
        if (d.shield) {
          // The shield eats the rock and breaks: a clear reason to have caught the cell.
          d.shield = false;
          burst(item.x, item.y, '#5cf2c8', 16, 280);
          events |= EVENT_SHIELD;
        } else {
          state.lives -= 1;
          d.invuln = DRONE.invulnerable;
          state.shake = 0.35;
          state.combo = 0;
          state.mult = 1;
          burst(d.x, d.y, '#ff6b5e', 22, 320);
          events |= EVENT_HIT;
          if (state.lives <= 0) events |= EVENT_OVER;
        }
      }
    }

    // Particles drift and fade.
    for (let i = 0; i < state.particles.length; i += 1) {
      const p = state.particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 140 * dt;
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
