/**
 * Deterministic screenshot scene staging (?shot=cover|rover|chart|ledger&seed=N).
 * Runs authentic simulation steps, scans, route maneuvers, and surface surveys
 * so every screenshot captures genuine live game code.
 */

import { MODE_CHART, MODE_LEDGER, MODE_ORBIT, SIM_STEP } from '../core/config.js';
import { stepShipFlight } from '../physics/shipFlight.js';
import { triggerSpectrometerScan, stepSpectrometerWaves } from '../systems/spectrometer.js';
import { enterRoverSurvey, stepRoverSurvey } from '../systems/roverSurvey.js';
import { resolveSiteDiscovery } from '../systems/discoveryEngine.js';
import { executePlannedRoute } from '../systems/routePlanner.js';
import { appendLogEntry } from '../systems/expeditionLog.js';

export function stageShotScene(shotName, state, rng) {
  const idle = { thrust: false, retro: false, left: false, right: false, scan: false, interact: false };
  const thrustRight = { thrust: true, retro: false, left: false, right: true, scan: false, interact: false };

  const ring1Planet = state.sector.planets.find((p) => p.ringIndex === 1) || state.sector.planets[0];
  const ring2Planet = state.sector.planets.find((p) => p.ringIndex === 2) || state.sector.planets[1];
  const ring3Planet = state.sector.planets.find((p) => p.ringIndex === 3) || state.sector.planets[2];

  // Position Ring II hero planet with rich multi-tier rings & place Ring III target in slipstream range
  if (ring2Planet) {
    ring2Planet.biome = {
      ...ring2Planet.biome,
      hasRings: true,
      bandCount: Math.max(4, ring2Planet.biome.bandCount),
    };
    ring2Planet.radius = 54;
    ring2Planet.unlocksRing = 3;
  }
  if (ring3Planet && ring2Planet) {
    ring3Planet.orbitAngle = ring2Planet.orbitAngle + 0.24;
    ring3Planet.orbitRadius = 1040;
    ring3Planet.x = Math.cos(ring3Planet.orbitAngle) * ring3Planet.orbitRadius;
    ring3Planet.y = Math.sin(ring3Planet.orbitAngle) * ring3Planet.orbitRadius;
  }

  // Establish early Ring I discovery so the Expedition Log & modules reflect real progress
  if (ring1Planet) {
    resolveSiteDiscovery(state, ring1Planet, null);
    state.discoveryCard = null;
    state.resources.days = 9;
    state.resources.fuel = 86;
  }

  if (shotName === 'cover') {
    if (ring2Planet) {
      ring2Planet.scanned = true;
      const cor23 = state.sector.corridors.find((c) => c.targetRing === 3);
      if (cor23) cor23.unlocked = true;
      if (!state.unlockedRings.includes(3)) state.unlockedRings.push(3);
    }
    state.mode = MODE_ORBIT;
    // Frame Heliolabe IV sweeping on a clean offset arc clear of the planet disc
    if (ring2Planet) {
      state.ship.x = ring2Planet.x - 195;
      state.ship.y = ring2Planet.y + 115;
      state.ship.heading = -0.78;
      state.ship.vx = Math.cos(state.ship.heading) * 92;
      state.ship.vy = Math.sin(state.ship.heading) * 92;
      state.selectedTargetId = ring2Planet.id;
    }

    // Run 62 real physics ticks with gentle arc thrust so plume & curved drift stay clear of planet
    const arcThrust = { thrust: true, retro: false, left: false, right: true, scan: false, interact: false };
    for (let i = 0; i < 62; i += 1) {
      state.time += SIM_STEP;
      stepShipFlight(state, i > 14 ? arcThrust : idle, SIM_STEP, rng);
      stepSpectrometerWaves(state, SIM_STEP);
      if (i === 36) {
        triggerSpectrometerScan(state, null);
      }
    }

    // Center camera gently between ship, ringed hero planet, and golden slipstream corridor
    if (ring2Planet) {
      state.camera.x = (state.ship.x + ring2Planet.x) * 0.5 + 32;
      state.camera.y = (state.ship.y + ring2Planet.y) * 0.5 - 18;
      state.camera.zoom = 1.22;
    }
    state.resources.fuel = 68;
    state.resources.days = 14;
    state.resources.hull = 94;
    return;
  }

  if (shotName === 'rover') {
    const target = ring2Planet || state.sector.planets[0];
    enterRoverSurvey(state, target, null);
    state.resources.days = 18;
    state.resources.fuel = 64;

    // Drive rover to ~48px left of obelisk so the harmonic drill laser arcs clearly across frame
    const driveRight = { thrust: false, retro: false, left: false, right: true, scan: false, interact: false };
    const drillHold = { thrust: false, retro: false, left: false, right: false, scan: true, interact: true };
    for (let i = 0; i < 260; i += 1) {
      state.time += SIM_STEP;
      const dist = state.rover.relicX - state.rover.x;
      const act = dist > 48 ? driveRight : drillHold;
      stepRoverSurvey(state, act, SIM_STEP, rng, null);
      if (state.rover.relicExtracted) break;
    }
    // Keep laser pulse visually active in discovery frame if already extracted
    if (!state.discoveryCard) {
      resolveSiteDiscovery(state, target, null);
    }
    return;
  }

  if (shotName === 'chart') {
    if (ring2Planet) resolveSiteDiscovery(state, ring2Planet, null);
    state.discoveryCard = null;
    state.mode = MODE_CHART;
    // Choose a Ring III world across the solar system so Slingshot vs Helio-Burn arcs span cleanly
    const farRing3 = state.sector.planets.filter((p) => p.ringIndex === 3)[1] || ring3Planet;
    state.selectedTargetId = farRing3 ? farRing3.id : state.sector.planets[0].id;
    state.routeStrategy = 'slingshot';
    state.resources.days = 22;
    state.resources.fuel = 61;
    appendLogEntry(state, 'ROUTE', 'Evaluating Slingshot vs Direct Burn into Ring III Cobalt Expanse.', 3);
    return;
  }

  if (shotName === 'ledger') {
    if (ring2Planet) resolveSiteDiscovery(state, ring2Planet, null);
    if (ring3Planet) {
      executePlannedRoute(state, ring3Planet, 'slingshot');
      resolveSiteDiscovery(state, ring3Planet, null);
    }
    const ring4Planet = state.sector.planets.find((p) => p.ringIndex === 4);
    if (ring4Planet) {
      if (!state.unlockedRings.includes(4)) state.unlockedRings.push(4);
      resolveSiteDiscovery(state, ring4Planet, null);
    }
    state.discoveryCard = null;
    state.voyageEnded = true;
    state.endReason = '4-Ring Solar Survey Complete — Grand Orrery Chart Certified';
    state.mode = MODE_LEDGER;
  }
}
