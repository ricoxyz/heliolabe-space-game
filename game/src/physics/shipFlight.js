/**
 * Solar-sail vessel flight physics: thrust & drift dynamics, orbital inertia,
 * fuel vs day clock progression, thruster plumes, and drift ribbon trails.
 */

import { SHIP_SPECS } from '../core/config.js';
import { getShipModuleBonuses } from '../core/state.js';
import { computeGravityAcceleration, predictTrajectoryArc } from './orbitalMath.js';
import { stepCosmicHazards } from '../systems/hazards.js';

export function stepShipFlight(state, inputState, dt, rng) {
  const ship = state.ship;
  const bonuses = getShipModuleBonuses(state);
  const res = state.resources;

  // Advance planet and moon orbital positions smoothly
  const planets = state.sector.planets;
  for (let i = 0; i < planets.length; i += 1) {
    const p = planets[i];
    p.orbitAngle += p.angularSpeed * dt * 0.45;
    p.x = Math.cos(p.orbitAngle) * p.orbitRadius;
    p.y = Math.sin(p.orbitAngle) * p.orbitRadius;
    if (p.moon) {
      p.moon.angle += p.moon.angularSpeed * dt;
    }
  }

  // Turn control
  const turn = (inputState.right ? 1 : 0) - (inputState.left ? 1 : 0);
  ship.turnInput = turn;
  ship.heading += turn * SHIP_SPECS.turnRate * dt;

  // Thrust or retro burn (consumes FUEL Δv)
  const wantThrust = Boolean(inputState.thrust) && res.fuel > 0;
  const wantRetro = Boolean(inputState.retro) && res.fuel > 0;
  ship.thrusting = wantThrust;
  ship.retro = wantRetro;

  if (wantThrust) {
    const accel = SHIP_SPECS.thrustAccel + (bonuses.slipstreamBonus * 45);
    ship.vx += Math.cos(ship.heading) * accel * dt;
    ship.vy += Math.sin(ship.heading) * accel * dt;
    res.fuel = Math.max(0, res.fuel - SHIP_SPECS.fuelBurnPerSec * bonuses.fuelEfficiency * dt);
    emitThrustParticles(ship, dt, rng, false);
  } else if (wantRetro) {
    ship.vx -= Math.cos(ship.heading) * SHIP_SPECS.retroAccel * dt;
    ship.vy -= Math.sin(ship.heading) * SHIP_SPECS.retroAccel * dt;
    res.fuel = Math.max(0, res.fuel - SHIP_SPECS.fuelBurnPerSec * 0.72 * bonuses.fuelEfficiency * dt);
    emitThrustParticles(ship, dt, rng, true);
  }

  // Passive solar-sail outward radiation pressure + central orbital gravity
  const distFromSun = Math.max(140, Math.hypot(ship.x, ship.y));
  const sailFactor = (SHIP_SPECS.solarSailBoost * 360) / distFromSun;
  ship.vx += (ship.x / distFromSun) * sailFactor * dt * 0.16;
  ship.vy += (ship.y / distFromSun) * sailFactor * dt * 0.16;

  const { ax, ay } = computeGravityAcceleration(ship.x, ship.y, planets);
  ship.vx = (ship.vx + ax * dt) * 0.9965;
  ship.vy = (ship.vy + ay * dt) * 0.9965;

  // Clamp maximum velocity for comfortable framing & crisp control
  const maxSpeed = 245;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > maxSpeed) {
    const scale = maxSpeed / speed;
    ship.vx *= scale;
    ship.vy *= scale;
  }

  // Slipstream corridor boost when flying along an unlocked corridor
  applyUnlockedCorridorAssist(state, dt, bonuses.slipstreamBonus);

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // Soft outer fringe boundary bounce
  const newDist = Math.hypot(ship.x, ship.y);
  if (newDist > 1880) {
    const nx = ship.x / newDist;
    const ny = ship.y / newDist;
    ship.x = nx * 1880;
    ship.y = ny * 1880;
    ship.vx -= nx * 40;
    ship.vy -= ny * 40;
  } else if (newDist < 220) {
    const nx = ship.x / newDist;
    const ny = ship.y / newDist;
    ship.x = nx * 220;
    ship.y = ny * 220;
    ship.vx += nx * 55;
    ship.vy += ny * 55;
  }

  // Advance expedition clock (DAYS)
  res.days = Math.min(res.maxDays, res.days + SHIP_SPECS.daysPerFlightSec * dt);

  // Append visible curved orbital drift trail
  if (Math.floor(state.time * 60) % 2 === 0) {
    ship.driftTrail.push({ x: ship.x, y: ship.y, thrusting: wantThrust });
    if (ship.driftTrail.length > SHIP_SPECS.driftTrailMax) {
      ship.driftTrail.shift();
    }
  }

  // Update thrust plume particles
  for (let i = ship.particles.length - 1; i >= 0; i -= 1) {
    const pt = ship.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
    if (pt.life <= 0) ship.particles.splice(i, 1);
  }

  // Recompute predicted curved trajectory arc
  ship.trajectoryPreview = predictTrajectoryArc(ship, planets, 40, 0.08);

  // Smooth camera tracking
  const leadX = ship.x + ship.vx * 0.35;
  const leadY = ship.y + ship.vy * 0.35;
  state.camera.x += (leadX - state.camera.x) * Math.min(1, dt * 4.5);
  state.camera.y += (leadY - state.camera.y) * Math.min(1, dt * 4.5);
  state.camera.shake = Math.max(0, state.camera.shake - dt * 16);

  // Cosmic hazards & anomaly pickups
  stepCosmicHazards(state, dt);
}

function applyUnlockedCorridorAssist(state, dt, slipBonus) {
  const ship = state.ship;
  const corridors = state.sector.corridors;
  for (let i = 0; i < corridors.length; i += 1) {
    const cor = corridors[i];
    if (!cor.unlocked) continue;
    const fromNode = state.sector.planets.find((p) => p.id === cor.fromId);
    const toNode = state.sector.planets.find((p) => p.id === cor.toId);
    if (!fromNode || !toNode) continue;
    const mx = (fromNode.x + toNode.x) * 0.5;
    const my = (fromNode.y + toNode.y) * 0.5;
    if (Math.hypot(ship.x - mx, ship.y - my) < 220) {
      const dirX = toNode.x - fromNode.x;
      const dirY = toNode.y - fromNode.y;
      const len = Math.max(1, Math.hypot(dirX, dirY));
      ship.vx += (dirX / len) * (45 + slipBonus * 40) * dt;
      ship.vy += (dirY / len) * (45 + slipBonus * 40) * dt;
    }
  }
}

function emitThrustParticles(ship, dt, rng, isRetro) {
  const count = rng.chance(0.85) ? 2 : 1;
  const backAngle = isRetro ? ship.heading : ship.heading + Math.PI;
  for (let i = 0; i < count; i += 1) {
    const spread = rng.range(-0.34, 0.34);
    const speed = rng.range(85, 165);
    const offset = isRetro ? 16 : -20;
    ship.particles.push({
      x: ship.x + Math.cos(ship.heading) * offset + rng.range(-3, 3),
      y: ship.y + Math.sin(ship.heading) * offset + rng.range(-3, 3),
      vx: ship.vx * 0.3 + Math.cos(backAngle + spread) * speed,
      vy: ship.vy * 0.3 + Math.sin(backAngle + spread) * speed,
      life: rng.range(0.28, 0.62),
      maxLife: 0.62,
      size: rng.range(2.4, 5.2),
      color: isRetro ? '#52e0d4' : (rng.chance(0.55) ? '#ffd26b' : '#ff8647'),
    });
  }
}
