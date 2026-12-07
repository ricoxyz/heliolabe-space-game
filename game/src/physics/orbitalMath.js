/**
 * Orbital mechanics, gravitational pull from Helios-Prime and nearby worlds,
 * slingshot assist computation, and curved trajectory prediction.
 */

import { getRingForRadius } from '../world/rings.js';

export function computeGravityAcceleration(x, y, planets) {
  const r2 = x * x + y * y;
  const r = Math.max(120, Math.sqrt(r2));
  const ring = getRingForRadius(r);
  const solarPull = ring.gravityMu / (r * 0.85);
  let ax = (-x / r) * solarPull * 0.095;
  let ay = (-y / r) * solarPull * 0.095;

  for (let i = 0; i < planets.length; i += 1) {
    const p = planets[i];
    const dx = p.x - x;
    const dy = p.y - y;
    const dist2 = dx * dx + dy * dy;
    if (dist2 > 400 && dist2 < 48000) {
      const dist = Math.sqrt(dist2);
      const pull = (p.radius * 52) / dist2;
      ax += (dx / dist) * pull * 8.5;
      ay += (dy / dist) * pull * 8.5;
    }
  }
  return { ax, ay };
}

export function predictTrajectoryArc(ship, planets, steps = 42, dt = 0.075) {
  const points = [];
  let px = ship.x;
  let py = ship.y;
  let vx = ship.vx;
  let vy = ship.vy;

  for (let i = 0; i < steps; i += 1) {
    const { ax, ay } = computeGravityAcceleration(px, py, planets);
    vx = (vx + ax * dt) * 0.997;
    vy = (vy + ay * dt) * 0.997;
    px += vx * dt;
    py += vy * dt;
    points.push({ x: px, y: py });
  }
  return points;
}

export function computeSlingshotGain(ship, planet, bonusFactor = 0) {
  const dx = ship.x - planet.x;
  const dy = ship.y - planet.y;
  const dist = Math.hypot(dx, dy);
  if (dist > planet.radius * 3.4 || dist < planet.radius * 0.9) return 0;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed < 45) return 0;
  return (1.2 + bonusFactor) * 0.015 * speed;
}
