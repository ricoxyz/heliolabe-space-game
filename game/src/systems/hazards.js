/**
 * Cosmic hazards and free-floating anomaly collection during orbital flight.
 */

import { getShipModuleBonuses } from '../core/state.js';
import { appendLogEntry } from './expeditionLog.js';

export function stepCosmicHazards(state, dt) {
  const ship = state.ship;
  const bonuses = getShipModuleBonuses(state);
  const hazards = state.sector.hazards;

  for (let i = 0; i < hazards.length; i += 1) {
    const hz = hazards[i];
    hz.phase += dt * 1.9;
    const dx = ship.x - hz.x;
    const dy = ship.y - hz.y;
    const dist = Math.hypot(dx, dy);
    if (dist < hz.radius + 14) {
      const pushX = dx / Math.max(1, dist);
      const pushY = dy / Math.max(1, dist);
      ship.vx += pushX * 95 * dt;
      ship.vy += pushY * 95 * dt;
      const dmg = hz.damage * (1 - bonuses.hullMitigation) * dt * 0.75;
      state.resources.hull = Math.max(0, state.resources.hull - dmg);
      state.camera.shake = Math.min(8, state.camera.shake + 3.5 * dt * 12);
    }
  }

  // Collect nearby scanned anomalies automatically on flyby
  const anomalies = state.sector.anomalies;
  for (let i = 0; i < anomalies.length; i += 1) {
    const an = anomalies[i];
    if (an.collected) continue;
    const dist = Math.hypot(ship.x - an.x, ship.y - an.y);
    if (dist < an.radius + 24) {
      an.collected = true;
      an.scanned = true;
      state.resources.fuel = Math.min(state.resources.maxFuel, state.resources.fuel + an.fuelGain);
      state.resources.data += an.dataGain;
      state.score += an.dataGain;
      appendLogEntry(
        state,
        'SCAN',
        `Captured ${an.label}: +${an.fuelGain} Δv Fuel, +${an.dataGain} Data.`,
        an.ringIndex,
      );
    }
  }

  // Check end-of-expedition failure or day limit
  if (!state.voyageEnded) {
    if (state.resources.hull <= 0) {
      state.voyageEnded = true;
      state.endReason = 'Hull integrity breached in deep corona shear.';
    } else if (state.resources.days >= state.resources.maxDays) {
      state.voyageEnded = true;
      state.endReason = '48-Day Expedition Window Completed — Returning Orrery Telemetry.';
    }
  }
}
