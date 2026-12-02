// Everything on the canvas: the deep-space backdrop, the drone, the falling shower, the
// particles, the HUD (score at the top, lives in a corner, the wave number), and the four
// screens. All art is drawn shapes, no images; all motion reads state.time, so a staged
// screenshot is the same frame every time.

import { BAND, DRONE, FIELD, FONT, PALETTE } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

/** The rock's jagged outline, as radius multipliers around its centre. */
const ROCK_POINTS = [1, 0.82, 0.95, 0.78, 1, 0.85, 0.92, 0.8];

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    scale = Math.min(width / FIELD.width, height / FIELD.height) * ratio;
    offsetX = (canvas.width - FIELD.width * scale) / 2;
    offsetY = (canvas.height - FIELD.height * scale) / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  function frame(state) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // Screen shake after a hit: a wobble that reads the clock, never a random number.
    const shake = state.shake > 0 ? state.shake * 14 : 0;
    const sx = Math.sin(state.time * 71) * shake;
    const sy = Math.cos(state.time * 59) * shake;
    ctx.setTransform(scale, 0, 0, scale, offsetX + sx * scale, offsetY + sy * scale);
  }

  function drawBackdrop(state) {
    for (const nebula of state.nebulae) {
      const gradient = ctx.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.r);
      gradient.addColorStop(0, nebula.color);
      gradient.addColorStop(1, 'rgba(7, 11, 22, 0)');
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = gradient;
      ctx.fillRect(nebula.x - nebula.r, nebula.y - nebula.r, nebula.r * 2, nebula.r * 2);
    }
    ctx.globalAlpha = 1;
    for (const star of state.stars) {
      ctx.globalAlpha = 0.45 + 0.45 * Math.sin(state.time * 1.6 + star.phase);
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // The salvage bay: a lit strip along the bottom the drone guards.
    const bay = ctx.createLinearGradient(0, FIELD.height - 60, 0, FIELD.height);
    bay.addColorStop(0, 'rgba(28, 52, 84, 0)');
    bay.addColorStop(1, 'rgba(28, 52, 84, 0.55)');
    ctx.fillStyle = bay;
    ctx.fillRect(0, FIELD.height - 60, FIELD.width, 60);
    ctx.fillStyle = '#2a4a6e';
    ctx.fillRect(0, FIELD.height - 4, FIELD.width, 4);
  }

  function drawDrone(state) {
    const d = state.drone;
    if (d.invuln > 0 && Math.floor(state.time * 14) % 2 === 0) return; // hit blink
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(d.tilt);
    // Thruster flame, flickering with the clock.
    const flame = 14 + Math.sin(state.time * 34) * 5;
    ctx.fillStyle = '#ff9a3d';
    ctx.beginPath();
    ctx.moveTo(-8, DRONE.height / 2);
    ctx.lineTo(0, DRONE.height / 2 + flame);
    ctx.lineTo(8, DRONE.height / 2);
    ctx.closePath();
    ctx.fill();
    // Hull: a swept dart with side pods.
    ctx.fillStyle = PALETTE.droneDark;
    ctx.beginPath();
    ctx.moveTo(-DRONE.width / 2, 6);
    ctx.lineTo(-DRONE.width / 2 + 14, -DRONE.height / 2 + 4);
    ctx.lineTo(DRONE.width / 2, 0);
    ctx.lineTo(-DRONE.width / 2 + 14, DRONE.height / 2 - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.drone;
    ctx.beginPath();
    ctx.moveTo(-DRONE.width / 2 + 6, 2);
    ctx.lineTo(-DRONE.width / 2 + 18, -DRONE.height / 2 + 8);
    ctx.lineTo(DRONE.width / 2 - 8, 0);
    ctx.lineTo(-DRONE.width / 2 + 18, DRONE.height / 2 - 8);
    ctx.closePath();
    ctx.fill();
    // Cockpit glass.
    ctx.fillStyle = '#e8fbff';
    ctx.beginPath();
    ctx.ellipse(6, -2, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // The cargo net: an open claw under the hull that catches the shards.
    ctx.strokeStyle = PALETTE.shard;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-20, DRONE.height / 2 - 2);
    ctx.lineTo(-14, DRONE.height / 2 + 12);
    ctx.lineTo(14, DRONE.height / 2 + 12);
    ctx.lineTo(20, DRONE.height / 2 - 2);
    ctx.stroke();
    ctx.restore();
    if (d.shield) {
      ctx.strokeStyle = PALETTE.cell;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.7 + 0.3 * Math.sin(state.time * 6);
      ctx.beginPath();
      ctx.arc(d.x, d.y, 46, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function drawShard(item) {
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(item.angle);
    const half = item.size / 2;
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, half * 2.1);
    glow.addColorStop(0, 'rgba(255, 215, 94, 0.5)');
    glow.addColorStop(1, 'rgba(255, 215, 94, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-half * 2.1, -half * 2.1, half * 4.2, half * 4.2);
    ctx.fillStyle = PALETTE.shard;
    ctx.beginPath();
    ctx.moveTo(0, -half);
    ctx.lineTo(half * 0.72, 0);
    ctx.lineTo(0, half);
    ctx.lineTo(-half * 0.72, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.shardCore;
    ctx.beginPath();
    ctx.moveTo(0, -half * 0.45);
    ctx.lineTo(half * 0.32, 0);
    ctx.lineTo(0, half * 0.45);
    ctx.lineTo(-half * 0.32, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawRock(item) {
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(item.angle);
    const half = item.size / 2;
    ctx.fillStyle = PALETTE.rockDark;
    ctx.beginPath();
    for (let i = 0; i < ROCK_POINTS.length; i += 1) {
      const angle = (i / ROCK_POINTS.length) * Math.PI * 2;
      const r = half * ROCK_POINTS[i];
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath();
    for (let i = 0; i < ROCK_POINTS.length; i += 1) {
      const angle = (i / ROCK_POINTS.length) * Math.PI * 2;
      const r = half * 0.78 * ROCK_POINTS[i];
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.arc(-half * 0.25, -half * 0.2, half * 0.16, 0, Math.PI * 2);
    ctx.arc(half * 0.3, half * 0.25, half * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawCell(item) {
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(Math.sin(state.time * 2 + item.angle) * 0.2);
    const half = item.size / 2;
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, half * 2);
    glow.addColorStop(0, 'rgba(92, 242, 200, 0.45)');
    glow.addColorStop(1, 'rgba(92, 242, 200, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-half * 2, -half * 2, half * 4, half * 4);
    ctx.fillStyle = PALETTE.cell;
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(angle) * half;
      const y = Math.sin(angle) * half;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#06281d';
    ctx.fillRect(-2.5, -half * 0.55, 5, half * 1.1);
    ctx.fillRect(-half * 0.55, -2.5, half * 1.1, 5);
    ctx.restore();
  }

  function drawItems(state) {
    for (const item of state.items) {
      if (!item.active) continue;
      if (item.kind === 0) drawShard(item);
      else if (item.kind === 1) drawRock(item);
      else drawCell(item);
    }
    for (const bolt of state.bolts) {
      ctx.fillStyle = PALETTE.bolt;
      ctx.fillRect(bolt.x - 3, bolt.y - 9, 6, 18);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bolt.x - 1.5, bolt.y - 9, 3, 18);
    }
    for (const p of state.particles) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function text(str, x, y, size, color, align = 'center', weight = 700) {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function drawHud(state, screen) {
    // Score, big, at the top centre; the combo multiplier rides under it.
    text(`SCORE ${String(state.score).padStart(6, '0')}`, FIELD.width / 2, 34, 34, PALETTE.text);
    if (state.mult > 1 && screen === SCREEN_PLAY) {
      text(`COMBO x${state.mult}  ·  ${state.combo} IN A ROW`, FIELD.width / 2, 66, 17, PALETTE.shard);
    }
    // Lives, top left, as little drones.
    text('LIVES', 30, 30, 16, PALETTE.muted, 'left');
    for (let i = 0; i < state.lives; i += 1) {
      const x = 100 + i * 30;
      ctx.fillStyle = PALETTE.drone;
      ctx.beginPath();
      ctx.moveTo(x - 10, 34);
      ctx.lineTo(x + 10, 30);
      ctx.lineTo(x - 10, 26);
      ctx.closePath();
      ctx.fill();
    }
    if (state.drone.shield) text('SHIELD', 30, 56, 15, PALETTE.cell, 'left');
    // Wave, top right, with a storm warning while one rages.
    text(`WAVE ${state.wave}`, FIELD.width - 30, 30, 20, PALETTE.text, 'right');
    if (state.time < state.stormUntil) {
      const flash = Math.floor(state.time * 6) % 2 === 0;
      text('METEOR STORM!', FIELD.width - 30, 56, 17, flash ? PALETTE.danger : PALETTE.shard, 'right');
    }
    text('M mute', FIELD.width - 30, FIELD.height - 20, 13, PALETTE.muted, 'right');
  }

  function panel(width, height) {
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    ctx.fillStyle = 'rgba(7, 11, 22, 0.82)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    ctx.strokeStyle = '#2a4a6e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 16);
    ctx.fill();
    ctx.stroke();
    return { x, y };
  }

  function drawTitle(state, best) {
    text('STAR SHARD', FIELD.width / 2, 190, 84, PALETTE.shard, 'center', 800);
    text('SALVAGE', FIELD.width / 2, 272, 84, PALETTE.text, 'center', 800);
    text('Catch the falling shards. Dodge the rocks — or blast them apart.', FIELD.width / 2, 350, 22, PALETTE.text);
    text('Every shard in a row builds your combo. A missed shard breaks it.', FIELD.width / 2, 382, 18, PALETTE.muted);
    text('ARROWS / WASD fly  ·  SPACE fire  ·  P pause  ·  M mute', FIELD.width / 2, 430, 18, PALETTE.drone);
    if (best > 0) text(`BEST ${best}`, FIELD.width / 2, 478, 20, PALETTE.shard);
    const pulse = 0.65 + 0.35 * Math.sin(state.time * 3);
    ctx.globalAlpha = pulse;
    text('PRESS SPACE OR CLICK TO FLY', FIELD.width / 2, 540, 24, PALETTE.text);
    ctx.globalAlpha = 1;
  }

  function drawPaused() {
    panel(420, 200);
    text('PAUSED', FIELD.width / 2, FIELD.height / 2 - 30, 44, PALETTE.text);
    text('Press P to keep flying', FIELD.width / 2, FIELD.height / 2 + 30, 19, PALETTE.muted);
  }

  function drawOver(state, best) {
    const { y } = panel(520, 340);
    text('GAME OVER', FIELD.width / 2, y + 52, 46, PALETTE.danger);
    text(`FINAL SCORE  ${state.score}`, FIELD.width / 2, y + 118, 30, PALETTE.text);
    if (state.score >= best && state.score > 0) text('NEW BEST!', FIELD.width / 2, y + 158, 20, PALETTE.shard);
    else text(`BEST  ${best}`, FIELD.width / 2, y + 158, 20, PALETTE.muted);
    text(`WAVE ${state.wave}  ·  SHARDS ${state.shardsCaught}  ·  ROCKS SHATTERED ${state.rocksShattered}`, FIELD.width / 2, y + 206, 18, PALETTE.muted);
    const pulse = 0.65 + 0.35 * Math.sin(state.time * 3);
    ctx.globalAlpha = pulse;
    text('PRESS SPACE TO FLY AGAIN', FIELD.width / 2, y + 268, 22, PALETTE.text);
    ctx.globalAlpha = 1;
  }

  return {
    draw(state, screen, best) {
      frame(state);
      drawBackdrop(state);
      drawItems(state);
      if (screen !== SCREEN_OVER) drawDrone(state);
      if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, screen);
      if (screen === SCREEN_TITLE) {
        drawHud(state, screen);
        drawTitle(state, best);
      } else if (screen === SCREEN_PAUSED) drawPaused();
      else if (screen === SCREEN_OVER) drawOver(state, best);
    },
  };
}
