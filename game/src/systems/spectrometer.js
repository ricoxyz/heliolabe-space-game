/**
 * Spectrometer resonance scanner: emits expanding wave pulses that lock onto
 * nearby planets and anomalies, returning spectral signature data and readouts.
 */

import { SHIP_SPECS } from '../core/config.js';
import { getShipModuleBonuses } from '../core/state.js';
import { getRingTier } from '../world/rings.js';
import { appendLogEntry } from './expeditionLog.js';

export function triggerSpectrometerScan(state, audio = null) {
  const bonuses = getShipModuleBonuses(state);
  const range = SHIP_SPECS.scanRange + bonuses.scanRangeBonus;
  const cost = Math.max(1, Math.round(SHIP_SPECS.scanFuelCost * bonuses.fuelEfficiency));

  if (state.resources.fuel < cost) return null;
  state.resources.fuel = Math.max(0, state.resources.fuel - cost);

  state.scanWaves.push({
    x: state.ship.x,
    y: state.ship.y,
    radius: 18,
    maxRadius: range,
    life: 1.0,
    hitIds: new Set(),
  });

  if (audio) audio.playScanPulse();

  // Immediately evaluate best target in range so responsive feedback is instant
  const bestTarget = findClosestScanTarget(state, range);
  if (bestTarget) {
    registerScanHit(state, bestTarget);
  }
  return bestTarget;
}

export function stepSpectrometerWaves(state, dt) {
  for (let i = state.scanWaves.length - 1; i >= 0; i -= 1) {
    const wave = state.scanWaves[i];
    wave.radius += 340 * dt;
    wave.life = Math.max(0, 1 - wave.radius / wave.maxRadius);

    const planets = state.sector.planets;
    for (let p = 0; p < planets.length; p += 1) {
      const planet = planets[p];
      if (wave.hitIds.has(planet.id)) continue;
      const dist = Math.hypot(planet.x - wave.x, planet.y - wave.y);
      if (Math.abs(dist - wave.radius) < 28) {
        wave.hitIds.add(planet.id);
        registerScanHit(state, { kind: 'planet', node: planet });
      }
    }

    const anomalies = state.sector.anomalies;
    for (let a = 0; a < anomalies.length; a += 1) {
      const anom = anomalies[a];
      if (anom.collected || wave.hitIds.has(anom.id)) continue;
      const dist = Math.hypot(anom.x - wave.x, anom.y - wave.y);
      if (Math.abs(dist - wave.radius) < 24) {
        wave.hitIds.add(anom.id);
        registerScanHit(state, { kind: 'anomaly', node: anom });
      }
    }

    if (wave.radius >= wave.maxRadius) {
      state.scanWaves.splice(i, 1);
    }
  }

  if (state.scanReadout) {
    state.scanReadout.timer -= dt;
    if (state.scanReadout.timer <= 0) {
      state.scanReadout = null;
    }
  }
}

function findClosestScanTarget(state, range) {
  let best = null;
  let bestDist = range;

  for (let i = 0; i < state.sector.planets.length; i += 1) {
    const p = state.sector.planets[i];
    const d = Math.hypot(p.x - state.ship.x, p.y - state.ship.y) - p.radius;
    if (d <= bestDist) {
      bestDist = d;
      best = { kind: 'planet', node: p };
    }
  }
  for (let i = 0; i < state.sector.anomalies.length; i += 1) {
    const a = state.sector.anomalies[i];
    if (a.collected) continue;
    const d = Math.hypot(a.x - state.ship.x, a.y - state.ship.y);
    if (d <= bestDist) {
      bestDist = d;
      best = { kind: 'anomaly', node: a };
    }
  }
  return best;
}

function registerScanHit(state, target) {
  const node = target.node;
  if (target.kind === 'planet') {
    const firstScan = !node.scanned;
    node.scanned = true;
    state.selectedTargetId = node.id;
    const tier = getRingTier(node.ringIndex);
    if (firstScan) {
      const scanPts = Math.round(45 * tier.yieldMultiplier);
      state.resources.data += scanPts;
      state.score += scanPts;
      appendLogEntry(
        state,
        'SCAN',
        `Spectral lock on ${node.name} (${node.biome.label}): +${scanPts} Data.`,
        node.ringIndex,
      );
    }
    state.scanReadout = {
      targetId: node.id,
      title: node.name,
      subtitle: `${node.biome.label} · ${tier.code} (${tier.yieldMultiplier.toFixed(1)}x)`,
      specimen: `Signature: ${node.specimenName}`,
      effectHint: node.unlocksRing
        ? `Unlocks Ring ${node.unlocksRing} Slipstream Corridor`
        : `Grants ${node.dataReward} Data + Survey Upgrade`,
      x: node.x,
      y: node.y - node.radius - 26,
      peaks: [0.35, 0.82, 0.56, 0.94, 0.44, 0.71, 0.28],
      timer: 6.5,
    };
  } else {
    const firstScan = !node.scanned;
    node.scanned = true;
    if (firstScan) {
      state.resources.data += 30;
      state.score += 30;
      appendLogEntry(
        state,
        'SCAN',
        `Echo from ${node.label}: +${node.fuelGain} Δv Fuel cache located.`,
        node.ringIndex,
      );
    }
    state.scanReadout = {
      targetId: node.id,
      title: node.label,
      subtitle: `Deep-Space Anomaly · Ring ${node.ringIndex}`,
      specimen: `Yield: +${node.fuelGain} Δv Fuel / +${node.dataGain} Data`,
      effectHint: 'Fly through beacon wake to siphon fuel',
      x: node.x,
      y: node.y - 26,
      peaks: [0.65, 0.41, 0.91, 0.78, 0.33, 0.86, 0.52],
      timer: 5.5,
    };
  }
}
