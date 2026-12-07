/**
 * Rich procedural planetary biomes with surface terrain chemistry,
 * atmosphere rim tones, crater/ridge roughness, and signature landmarks.
 */

export const BIOME_PROFILES = {
  basalt_craters: {
    id: 'basalt_craters',
    label: 'Ochre Basalt Craters',
    primaryColor: '#c97845',
    secondaryColor: '#8d4827',
    highlightColor: '#f3b67a',
    rimColor: '#f7c873',
    skyTop: '#241b35',
    skyHorizon: '#9b5835',
    groundTop: '#b76a3e',
    groundDeep: '#542a1b',
    landmark: 'Solar Tripod Relay',
    hasRings: false,
    craterDensity: 0.85,
    bandCount: 0,
  },
  cryo_glacier: {
    id: 'cryo_glacier',
    label: 'Fractured Cryo-Glacier',
    primaryColor: '#72c5d8',
    secondaryColor: '#367591',
    highlightColor: '#dcf7ff',
    rimColor: '#98f0ff',
    skyTop: '#1d3a63',
    skyHorizon: '#5ca9c7',
    groundTop: '#a6ebfa',
    groundDeep: '#3d799c',
    landmark: 'Glacial Resonance Arch',
    hasRings: false,
    craterDensity: 0.35,
    bandCount: 2,
  },
  amber_gas_giant: {
    id: 'amber_gas_giant',
    label: 'Banded Amber Giant',
    primaryColor: '#d99a4a',
    secondaryColor: '#8c4f28',
    highlightColor: '#fce19d',
    rimColor: '#ffe08a',
    skyTop: '#291c34',
    skyHorizon: '#b9783e',
    groundTop: '#c48342',
    groundDeep: '#6a381d',
    landmark: 'Cloud-Skimmer Aerostat',
    hasRings: true,
    craterDensity: 0.1,
    bandCount: 6,
  },
  verdigris_mesa: {
    id: 'verdigris_mesa',
    label: 'Verdigris Salt Mesa',
    primaryColor: '#48b39e',
    secondaryColor: '#256b65',
    highlightColor: '#a7f0da',
    rimColor: '#66f2d0',
    skyTop: '#122938',
    skyHorizon: '#368a7d',
    groundTop: '#56bba6',
    groundDeep: '#1d4d49',
    landmark: 'Bronze Salt Obelisk',
    hasRings: false,
    craterDensity: 0.45,
    bandCount: 3,
  },
  cobalt_storm: {
    id: 'cobalt_storm',
    label: 'Cobalt Storm Expanse',
    primaryColor: '#4a85d4',
    secondaryColor: '#244785',
    highlightColor: '#a4d3ff',
    rimColor: '#7ac6ff',
    skyTop: '#101d3b',
    skyHorizon: '#3665ab',
    groundTop: '#4e84cc',
    groundDeep: '#1c3563',
    landmark: 'Magnetar Spire Array',
    hasRings: true,
    craterDensity: 0.15,
    bandCount: 5,
  },
  aether_ruins: {
    id: 'aether_ruins',
    label: 'Auroral Spire Sanctuary',
    primaryColor: '#a470cc',
    secondaryColor: '#56317a',
    highlightColor: '#f0ccff',
    rimColor: '#f2a8ff',
    skyTop: '#191433',
    skyHorizon: '#6c428f',
    groundTop: '#9c6bc4',
    groundDeep: '#3d2259',
    landmark: 'Heliolabe Grand Sanctuary',
    hasRings: true,
    craterDensity: 0.3,
    bandCount: 3,
  },
};

export function pickBiomeForRing(ringIndex, rng) {
  if (ringIndex === 1) return rng.chance(0.55) ? BIOME_PROFILES.basalt_craters : BIOME_PROFILES.verdigris_mesa;
  if (ringIndex === 2) {
    const roll = rng.nextFloat();
    if (roll < 0.38) return BIOME_PROFILES.amber_gas_giant;
    if (roll < 0.72) return BIOME_PROFILES.cryo_glacier;
    return BIOME_PROFILES.verdigris_mesa;
  }
  if (ringIndex === 3) return rng.chance(0.55) ? BIOME_PROFILES.cobalt_storm : BIOME_PROFILES.cryo_glacier;
  return rng.chance(0.65) ? BIOME_PROFILES.aether_ruins : BIOME_PROFILES.cobalt_storm;
}
