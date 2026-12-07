/**
 * Concentric 4-ring architecture around Helios-Prime.
 * Rewards, relic multipliers, gravity pull, and hazard density scale outward.
 */

export const RING_TIERS = [
  {
    index: 1,
    code: 'RING I',
    name: 'Amber Inner Crown',
    innerRadius: 290,
    outerRadius: 470,
    midRadius: 380,
    yieldMultiplier: 1.0,
    gravityMu: 19000,
    flareRisk: 0.25,
    unlockedByDefault: true,
    accentColor: '#f1c665',
    washColor: 'rgba(241, 198, 101, 0.14)',
    subtitle: 'Sunlit Basalt & Solar Relays',
  },
  {
    index: 2,
    code: 'RING II',
    name: 'Verdigris Twilight Belt',
    innerRadius: 620,
    outerRadius: 860,
    midRadius: 740,
    yieldMultiplier: 1.8,
    gravityMu: 15500,
    flareRisk: 0.42,
    unlockedByDefault: true,
    accentColor: '#48d1bc',
    washColor: 'rgba(72, 209, 188, 0.13)',
    subtitle: 'Ringed Giants & Cryo-Moons',
  },
  {
    index: 3,
    code: 'RING III',
    name: 'Cobalt Gas Expanse',
    innerRadius: 1030,
    outerRadius: 1320,
    midRadius: 1175,
    yieldMultiplier: 2.8,
    gravityMu: 12500,
    flareRisk: 0.62,
    unlockedByDefault: false,
    accentColor: '#6bb4f2',
    washColor: 'rgba(107, 180, 242, 0.13)',
    subtitle: 'Storm Worlds & Slipstream Gates',
  },
  {
    index: 4,
    code: 'RING IV',
    name: 'Aether Outer Fringe',
    innerRadius: 1490,
    outerRadius: 1800,
    midRadius: 1645,
    yieldMultiplier: 4.2,
    gravityMu: 9500,
    flareRisk: 0.85,
    unlockedByDefault: false,
    accentColor: '#e996e8',
    washColor: 'rgba(233, 150, 232, 0.12)',
    subtitle: 'Ancient Spires & High-Value Relics',
  },
];

export function getRingForRadius(radius) {
  for (let i = 0; i < RING_TIERS.length; i += 1) {
    const r = RING_TIERS[i];
    if (radius <= r.outerRadius + 95) return r;
  }
  return RING_TIERS[RING_TIERS.length - 1];
}

export function getRingTier(ringIndex) {
  return RING_TIERS[Math.max(0, Math.min(RING_TIERS.length - 1, ringIndex - 1))];
}
