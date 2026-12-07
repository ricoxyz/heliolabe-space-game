/**
 * Procedural 4-ring sector generator.
 * Builds planets, moons, anomaly buoys, slipstream corridors, and cosmic hazards
 * with rich spatial distribution so Ring I->IV progression feels legible and rewarding.
 */

import { RING_TIERS } from './rings.js';
import { pickBiomeForRing } from './biomes.js';
import { generateAnomalyLabel, generatePlanetName, generateSpecimenName } from './names.js';

const UPGRADE_POOL = ['spectrometer_mk2', 'ion_sail', 'aegis_brass', 'bore_drill', 'astrolabe_core'];

export function generateSector(rng) {
  const usedNames = new Set();
  const planets = [];
  const anomalies = [];
  const corridors = [];
  const hazards = [];

  const countsPerRing = [3, 4, 4, 3];
  let planetId = 1;

  for (let rIdx = 0; rIdx < RING_TIERS.length; rIdx += 1) {
    const tier = RING_TIERS[rIdx];
    const count = countsPerRing[rIdx];
    const baseAngle = rng.range(0, Math.PI * 2);

    for (let i = 0; i < count; i += 1) {
      const angle = baseAngle + (i / count) * Math.PI * 2 + rng.range(-0.24, 0.24);
      const orbitR = rng.range(tier.innerRadius + 30, tier.outerRadius - 25);
      const x = Math.cos(angle) * orbitR;
      const y = Math.sin(angle) * orbitR;
      const biome = pickBiomeForRing(tier.index, rng);
      const radius = biome.hasRings ? rng.range(42, 54) : rng.range(30, 42);
      const name = generatePlanetName(rng, usedNames);
      const dataReward = Math.round(140 * tier.yieldMultiplier + rng.intRange(15, 55));

      const unlocksRing = tier.index === 2 && i === 0 ? 3 : (tier.index === 3 && i === 0 ? 4 : null);
      const upgradeGrant = UPGRADE_POOL[(planetId - 1) % UPGRADE_POOL.length];

      const moonAngle = rng.range(0, Math.PI * 2);
      const hasMoon = biome.hasRings || rng.chance(0.55);
      const moon = hasMoon
        ? {
            name: `${name.split(' ')[0]}-m`,
            orbitDist: radius * (biome.hasRings ? 2.15 : 1.75),
            angle: moonAngle,
            angularSpeed: rng.range(0.18, 0.34),
            radius: rng.range(9, 13),
            color: biome.highlightColor,
          }
        : null;

      planets.push({
        id: `planet-${planetId}`,
        name,
        ringIndex: tier.index,
        orbitRadius: orbitR,
        orbitAngle: angle,
        angularSpeed: (0.012 / Math.sqrt(tier.index)) * (i % 2 === 0 ? 1 : 0.82),
        x,
        y,
        radius,
        biome,
        moon,
        seed: rng.intRange(1, 999999),
        scanned: false,
        surveyed: false,
        relicFound: false,
        specimenName: generateSpecimenName(rng),
        dataReward,
        unlocksRing,
        upgradeGrant,
        beaconCount: tier.index >= 3 ? 3 : 2,
      });

      planetId += 1;
    }
  }

  // Place Ring II starter planet near ship starting sector so gameplay immediately frames a dramatic vista
  const heroPlanet = planets.find((p) => p.ringIndex === 2);
  if (heroPlanet) {
    heroPlanet.orbitAngle = -0.52;
    heroPlanet.orbitRadius = 720;
    heroPlanet.x = Math.cos(heroPlanet.orbitAngle) * heroPlanet.orbitRadius;
    heroPlanet.y = Math.sin(heroPlanet.orbitAngle) * heroPlanet.orbitRadius;
    heroPlanet.radius = 52;
    heroPlanet.unlocksRing = 3;
  }

  // Generate outer Slipstream Corridors linking Ring II -> Ring III and Ring III -> Ring IV
  const r2Nodes = planets.filter((p) => p.ringIndex === 2);
  const r3Nodes = planets.filter((p) => p.ringIndex === 3);
  const r4Nodes = planets.filter((p) => p.ringIndex === 4);

  if (r2Nodes.length > 0 && r3Nodes.length > 0) {
    corridors.push({
      id: 'corridor-2-3',
      fromId: r2Nodes[0].id,
      toId: r3Nodes[0].id,
      targetRing: 3,
      unlocked: false,
      label: 'Ring III Slipstream Corridor',
      fuelDiscount: 0.45,
      dayBoost: 0.6,
    });
  }
  if (r3Nodes.length > 0 && r4Nodes.length > 0) {
    corridors.push({
      id: 'corridor-3-4',
      fromId: r3Nodes[0].id,
      toId: r4Nodes[0].id,
      targetRing: 4,
      unlocked: false,
      label: 'Aether Fringe Corridor',
      fuelDiscount: 0.5,
      dayBoost: 0.55,
    });
  }

  // Deep space anomalies (scan targets & fuel/data caches)
  for (let i = 0; i < 8; i += 1) {
    const tier = RING_TIERS[i % RING_TIERS.length];
    const angle = rng.range(0, Math.PI * 2);
    const orbitR = rng.range(tier.innerRadius + 20, tier.outerRadius - 20);
    anomalies.push({
      id: `anom-${i + 1}`,
      label: generateAnomalyLabel(rng),
      ringIndex: tier.index,
      x: Math.cos(angle) * orbitR,
      y: Math.sin(angle) * orbitR,
      orbitRadius: orbitR,
      orbitAngle: angle,
      radius: 16,
      scanned: false,
      collected: false,
      fuelGain: rng.intRange(10, 18),
      dataGain: Math.round(75 * tier.yieldMultiplier),
      kind: i % 3 === 0 ? 'solar_eddy' : (i % 3 === 1 ? 'relic_pod' : 'slingshot_buoy'),
    });
  }

  // Cosmic hazards (solar flare pockets & meteoroid eddies)
  for (let i = 0; i < 9; i += 1) {
    const tier = RING_TIERS[Math.min(3, Math.floor(i / 2))];
    const angle = rng.range(0, Math.PI * 2);
    const orbitR = rng.range(tier.innerRadius, tier.outerRadius);
    hazards.push({
      id: `haz-${i + 1}`,
      x: Math.cos(angle) * orbitR,
      y: Math.sin(angle) * orbitR,
      radius: rng.range(26, 40),
      kind: i % 2 === 0 ? 'corona_shear' : 'meteor_cluster',
      damage: 8 + tier.index * 2,
      phase: rng.range(0, Math.PI * 2),
    });
  }

  return { planets, anomalies, corridors, hazards };
}
