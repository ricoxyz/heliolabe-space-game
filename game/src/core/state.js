/**
 * Central state factory and lifecycle helpers for HELIOLABE: The Brass Orrery.
 */

import { MODE_ORBIT, SHIP_SPECS } from './config.js';
import { generateSector } from '../world/sectorGen.js';

export function createGameState(rng, seed) {
  const sector = generateSector(rng);
  const startPlanet = sector.planets.find((p) => p.ringIndex === 2) || sector.planets[0];
  const startAngle = startPlanet ? startPlanet.orbitAngle - 0.28 : -0.8;
  const startRadius = startPlanet ? startPlanet.orbitRadius - 110 : 620;

  const shipX = Math.cos(startAngle) * startRadius;
  const shipY = Math.sin(startAngle) * startRadius;
  const tangentAngle = startAngle + Math.PI / 2;

  return {
    seed,
    mode: MODE_ORBIT,
    time: 0,
    ship: {
      x: shipX,
      y: shipY,
      vx: Math.cos(tangentAngle) * 76,
      vy: Math.sin(tangentAngle) * 76,
      heading: tangentAngle - 0.18,
      thrusting: false,
      retro: false,
      turnInput: 0,
      sailCharge: 1,
      driftTrail: [],
      particles: [],
      trajectoryPreview: [],
    },
    resources: {
      fuel: SHIP_SPECS.baseFuel,
      maxFuel: SHIP_SPECS.maxFuel,
      days: 0,
      maxDays: SHIP_SPECS.maxDays,
      hull: SHIP_SPECS.baseHull,
      maxHull: SHIP_SPECS.maxHull,
      data: 120,
      relics: 0,
      totalRelics: sector.planets.length,
    },
    unlockedRings: [1, 2],
    modules: [],
    sector,
    camera: {
      x: shipX,
      y: shipY,
      zoom: 1.08,
      shake: 0,
    },
    selectedTargetId: startPlanet ? startPlanet.id : null,
    routeStrategy: 'slingshot',
    autopilotActive: false,
    scanWaves: [],
    scanReadout: null,
    discoveryCard: null,
    rover: null,
    logEntries: [
      {
        day: 0,
        ring: 2,
        category: 'NAV',
        text: 'Heliolabe IV entered Ring II Verdigris Belt. Solar sails trimmed.',
      },
      {
        day: 0,
        ring: 1,
        category: 'SCAN',
        text: 'Ring I survey baseline logged (+120 Data). Outer Ring III sealed.',
      },
    ],
    score: 120,
    voyageEnded: false,
    endReason: '',
    hoveredButton: null,
  };
}

export function getShipModuleBonuses(state) {
  const bonuses = {
    fuelEfficiency: 1,
    scanRangeBonus: 0,
    hullMitigation: 0,
    drillSpeedBonus: 0,
    slipstreamBonus: 0,
  };
  for (let i = 0; i < state.modules.length; i += 1) {
    const mod = state.modules[i];
    if (mod.id === 'ion_sail') bonuses.fuelEfficiency *= 0.78;
    if (mod.id === 'spectrometer_mk2') bonuses.scanRangeBonus += 120;
    if (mod.id === 'aegis_brass') bonuses.hullMitigation += 0.4;
    if (mod.id === 'bore_drill') bonuses.drillSpeedBonus += 0.45;
    if (mod.id === 'astrolabe_core') bonuses.slipstreamBonus += 0.25;
  }
  return bonuses;
}
