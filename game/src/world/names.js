/**
 * Original celestial nomenclature generator for worlds, moons, anomalies,
 * relic specimens, and slipstream corridors.
 */

const PLANET_ROOTS = [
  'Vespera', 'Aurelia', 'Selenor', 'Calyx', 'Thalassa', 'Kestrel',
  'Ochre', 'Marineris', 'Lyraea', 'Halcyon', 'Solis', 'Boreal',
  'Zephira', 'Cinder', 'Alabaster', 'Veridian', 'Corvus', 'Helia',
];

const PLANET_SUFFIXES = [
  'Prime', 'Minor', 'V', 'IX', 'Drift', 'Reach', 'Crown', 'Basin', 'Haven', 'Vault',
];

const RELIC_ADJECTIVES = [
  'Gilded', 'Resonant', 'Sunken', 'Prismatic', 'Astrolabic', 'Cryo-Etched',
  'Solar-Forged', 'Cantilevered', 'Harmonic', 'Chronal',
];

const RELIC_NOUNS = [
  'Pendulum Core', 'Meridian Lens', 'Astrolabe Shard', 'Sextant Spire',
  'Magnetar Dial', 'Orrery Gear', 'Spectral Prism', 'Tide Chronometer',
];

const ANOMALY_CODES = [
  'Harmonic Beacon', 'Corona Eddy', 'Slipstream Anchor', 'Fractured Obelisk',
  'Gas Plume Vault', 'Crystalline Archive',
];

export function generatePlanetName(rng, usedSet) {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const name = `${rng.pick(PLANET_ROOTS)} ${rng.pick(PLANET_SUFFIXES)}`;
    if (!usedSet.has(name)) {
      usedSet.add(name);
      return name;
    }
  }
  const fallback = `${rng.pick(PLANET_ROOTS)}-${rng.intRange(11, 89)}`;
  usedSet.add(fallback);
  return fallback;
}

export function generateSpecimenName(rng) {
  return `${rng.pick(RELIC_ADJECTIVES)} ${rng.pick(RELIC_NOUNS)}`;
}

export function generateAnomalyLabel(rng) {
  return `${rng.pick(ANOMALY_CODES)} #${rng.intRange(12, 94)}`;
}
