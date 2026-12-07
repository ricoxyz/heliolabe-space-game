/**
 * Strategic Fuel Δv vs Days route planner.
 * Evaluates Slingshot Gravity-Assist (low Δv, high Days) against
 * Direct Helio-Burn (high Δv, fast Days) and checks Slipstream Corridor access.
 */

import { getShipModuleBonuses } from '../core/state.js';
import { getRingForRadius, getRingTier } from '../world/rings.js';
import { appendLogEntry } from './expeditionLog.js';

export function evaluateRouteOptions(state, targetPlanet) {
  if (!targetPlanet) return null;
  const ship = state.ship;
  const bonuses = getShipModuleBonuses(state);
  const dist = Math.hypot(targetPlanet.x - ship.x, targetPlanet.y - ship.y);
  const currentRing = getRingForRadius(Math.hypot(ship.x, ship.y)).index;
  const targetRing = targetPlanet.ringIndex;
  const ringUnlocked = state.unlockedRings.includes(targetRing);

  // Check if an unlocked slipstream corridor boosts this jump
  const corridor = state.sector.corridors.find(
    (c) => c.unlocked && (c.toId === targetPlanet.id || c.targetRing === targetRing),
  );
  const corridorFuelMult = corridor ? 1 - corridor.fuelDiscount : 1;
  const corridorDayMult = corridor ? corridor.dayBoost : 1;

  const baseDistUnits = Math.max(120, dist) / 100;
  const ringDelta = Math.max(0, targetRing - currentRing);

  const slingshotFuel = Math.max(
    4,
    Math.round((baseDistUnits * 2.1 + ringDelta * 3.5) * bonuses.fuelEfficiency * corridorFuelMult),
  );
  const slingshotDays = Math.max(
    2,
    Math.round((baseDistUnits * 1.15 + ringDelta * 1.8) * (1 - bonuses.slipstreamBonus * 0.4) * corridorDayMult),
  );

  const directFuel = Math.max(
    9,
    Math.round((baseDistUnits * 4.5 + ringDelta * 7) * bonuses.fuelEfficiency * corridorFuelMult),
  );
  const directDays = Math.max(
    1,
    Math.round((baseDistUnits * 0.48 + ringDelta * 0.7) * corridorDayMult),
  );

  const tier = getRingTier(targetRing);

  return {
    targetId: targetPlanet.id,
    targetName: targetPlanet.name,
    targetRing,
    ringUnlocked,
    corridorActive: Boolean(corridor),
    distance: Math.round(dist),
    yieldMultiplier: tier.yieldMultiplier,
    slingshot: {
      id: 'slingshot',
      label: 'Gravity Slingshot',
      fuelCost: slingshotFuel,
      dayCost: slingshotDays,
      affordable: state.resources.fuel >= slingshotFuel && state.resources.days + slingshotDays <= state.resources.maxDays,
    },
    burn: {
      id: 'burn',
      label: 'Direct Helio-Burn',
      fuelCost: directFuel,
      dayCost: directDays,
      affordable: state.resources.fuel >= directFuel && state.resources.days + directDays <= state.resources.maxDays,
    },
  };
}

export function executePlannedRoute(state, targetPlanet, strategy) {
  const plan = evaluateRouteOptions(state, targetPlanet);
  if (!plan || !plan.ringUnlocked) return false;

  const chosen = strategy === 'burn' ? plan.burn : plan.slingshot;
  if (!chosen.affordable) return false;

  state.resources.fuel = Math.max(0, state.resources.fuel - chosen.fuelCost);
  state.resources.days = Math.min(state.resources.maxDays, state.resources.days + chosen.dayCost);

  // Position ship on an orbital approach arc just outside the planet
  const angleToSun = Math.atan2(targetPlanet.y, targetPlanet.x);
  const approachAngle = angleToSun + (strategy === 'burn' ? -0.35 : 0.42);
  const approachDist = targetPlanet.radius + 58;
  const destX = targetPlanet.x + Math.cos(approachAngle) * approachDist;
  const destY = targetPlanet.y + Math.sin(approachAngle) * approachDist;

  // Record curved intermediate drift trail points so the maneuver looks physical
  const startX = state.ship.x;
  const startY = state.ship.y;
  const ctrlX = (startX + destX) * 0.5 + (strategy === 'slingshot' ? 95 : -20);
  const ctrlY = (startY + destY) * 0.5 + (strategy === 'slingshot' ? -95 : 20);
  for (let s = 1; s <= 16; s += 1) {
    const t = s / 16;
    const inv = 1 - t;
    const px = inv * inv * startX + 2 * inv * t * ctrlX + t * t * destX;
    const py = inv * inv * startY + 2 * inv * t * ctrlY + t * t * destY;
    state.ship.driftTrail.push({ x: px, y: py, thrusting: strategy === 'burn' });
  }
  while (state.ship.driftTrail.length > 150) {
    state.ship.driftTrail.shift();
  }

  state.ship.x = destX;
  state.ship.y = destY;
  const tangent = approachAngle + Math.PI / 2;
  state.ship.vx = Math.cos(tangent) * 62;
  state.ship.vy = Math.sin(tangent) * 62;
  state.ship.heading = tangent;
  state.camera.x = destX;
  state.camera.y = destY;
  state.selectedTargetId = targetPlanet.id;

  appendLogEntry(
    state,
    'ROUTE',
    `${chosen.label} to ${targetPlanet.name} (-${chosen.fuelCost} Δv, +${chosen.dayCost}d).`,
    targetPlanet.ringIndex,
  );
  return true;
}
