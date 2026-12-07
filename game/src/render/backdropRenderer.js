/**
 * Sunlit Brass-and-Enamel Celestial Cartography backdrop:
 * warm twilight indigo-slate skies, sunlit amber/teal nebula washes,
 * parallax starfield, astrolabe meridians, and Helios-Prime's solar corona.
 */

import { hashCoords } from '../core/prng.js';
import { RING_TIERS } from '../world/rings.js';

const STAR_LAYERS = [
  { count: 140, parallax: 0.14, minR: 0.7, maxR: 1.5, alpha: 0.45 },
  { count: 95, parallax: 0.28, minR: 1.1, maxR: 2.3, alpha: 0.72 },
  { count: 40, parallax: 0.48, minR: 1.6, maxR: 3.1, alpha: 0.92 },
];

export function renderCartographyBackdrop(ctx, state, width, height) {
  const cam = state.camera;

  // Base sunlit twilight celestial gradient (never pure flat black)
  const bg = ctx.createRadialGradient(
    width * 0.28,
    height * 0.36,
    40,
    width * 0.55,
    height * 0.55,
    Math.max(width, height) * 0.95,
  );
  bg.addColorStop(0, '#2a2a4a');
  bg.addColorStop(0.45, '#192442');
  bg.addColorStop(1, '#0e1528');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Warm painted nebula washes (amber dust & enamel teal clouds)
  drawNebulaWash(ctx, width * 0.22 - cam.x * 0.06, height * 0.28 - cam.y * 0.06, 460, 'rgba(218, 136, 62, 0.16)');
  drawNebulaWash(ctx, width * 0.68 - cam.x * 0.08, height * 0.64 - cam.y * 0.08, 520, 'rgba(56, 185, 178, 0.14)');
  drawNebulaWash(ctx, width * 0.48 - cam.x * 0.04, height * 0.18 - cam.y * 0.04, 380, 'rgba(138, 102, 194, 0.12)');

  // Parallax starfield with warm ivory & gold tints
  for (let l = 0; l < STAR_LAYERS.length; l += 1) {
    const layer = STAR_LAYERS[l];
    for (let i = 0; i < layer.count; i += 1) {
      const h1 = hashCoords(i, l, 401);
      const h2 = hashCoords(i, l, 919);
      const h3 = hashCoords(i, l, 1597);
      const sx = ((h1 * 2400 - cam.x * layer.parallax) % width + width) % width;
      const sy = ((h2 * 1800 - cam.y * layer.parallax) % height + height) % height;
      const r = layer.minR + h3 * (layer.maxR - layer.minR);
      const twinkle = 0.78 + 0.22 * Math.sin(state.time * (1.2 + h3 * 2.5) + i);

      ctx.fillStyle = h3 > 0.75
        ? `rgba(248, 212, 134, ${layer.alpha * twinkle})`
        : (h3 < 0.25 ? `rgba(148, 232, 224, ${layer.alpha * twinkle})` : `rgba(246, 237, 218, ${layer.alpha * twinkle})`);
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();

      // Occasional 4-point brass star sparkle
      if (l === 2 && h3 > 0.86) {
        ctx.strokeStyle = `rgba(248, 224, 158, ${0.45 * twinkle})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx - 5, sy);
        ctx.lineTo(sx + 5, sy);
        ctx.moveTo(sx, sy - 5);
        ctx.lineTo(sx, sy + 5);
        ctx.stroke();
      }
    }
  }

  // Transform into world camera coordinates for Orrery Rings & Helios-Prime
  ctx.save();
  const shakeX = cam.shake > 0 ? Math.sin(state.time * 47) * cam.shake : 0;
  const shakeY = cam.shake > 0 ? Math.cos(state.time * 53) * cam.shake : 0;
  ctx.translate(width * 0.5 + shakeX, height * 0.5 + shakeY);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);

  drawOrreryGridAndSun(ctx, state);

  ctx.restore();
}

function drawNebulaWash(ctx, cx, cy, radius, color) {
  const grad = ctx.createRadialGradient(cx, cy, radius * 0.1, cx, cy, radius);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(16, 23, 43, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawOrreryGridAndSun(ctx, state) {
  // Concentric brass astrolabe rings & degree ticks
  for (let i = 0; i < RING_TIERS.length; i += 1) {
    const tier = RING_TIERS[i];
    const unlocked = state.unlockedRings.includes(tier.index);

    ctx.save();
    ctx.strokeStyle = unlocked ? 'rgba(232, 186, 98, 0.32)' : 'rgba(148, 168, 206, 0.18)';
    ctx.lineWidth = unlocked ? 1.8 : 1.2;
    if (!unlocked) ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, tier.midRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Outer border hairline
    ctx.strokeStyle = unlocked ? tier.washColor : 'rgba(120, 140, 180, 0.08)';
    ctx.lineWidth = 1;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(0, 0, tier.outerRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Degree tick marks every 15 degrees on Ring II and III
    ctx.strokeStyle = 'rgba(236, 198, 118, 0.22)';
    ctx.lineWidth = 1;
    for (let deg = 0; deg < 360; deg += 15) {
      const rad = (deg * Math.PI) / 180;
      const tickLen = deg % 45 === 0 ? 11 : 5;
      const r0 = tier.midRadius - tickLen * 0.5;
      const r1 = tier.midRadius + tickLen * 0.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(rad) * r0, Math.sin(rad) * r0);
      ctx.lineTo(Math.cos(rad) * r1, Math.sin(rad) * r1);
      ctx.stroke();
    }
  }

  // Radial brass compass meridians
  ctx.strokeStyle = 'rgba(220, 178, 96, 0.14)';
  ctx.lineWidth = 1;
  for (let a = 0; a < 12; a += 1) {
    const ang = (a / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * 190, Math.sin(ang) * 190);
    ctx.lineTo(Math.cos(ang) * 1860, Math.sin(ang) * 1860);
    ctx.stroke();
  }

  // Helios-Prime central star + rotating brass orrery gimbal
  const corona = ctx.createRadialGradient(0, 0, 28, 0, 0, 250);
  corona.addColorStop(0, 'rgba(255, 244, 198, 1)');
  corona.addColorStop(0.28, 'rgba(250, 194, 86, 0.85)');
  corona.addColorStop(0.65, 'rgba(226, 112, 54, 0.28)');
  corona.addColorStop(1, 'rgba(226, 112, 54, 0)');
  ctx.fillStyle = corona;
  ctx.beginPath();
  ctx.arc(0, 0, 250, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fff5cf';
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.fill();

  // Brass astrolabe gimbal rings hugging Helios-Prime
  ctx.save();
  ctx.rotate(state.time * 0.14);
  ctx.strokeStyle = 'rgba(241, 198, 101, 0.72)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, 108, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, 134, 48, 0.4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
