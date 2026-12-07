/**
 * Core configuration, simulation constants, resource bounds, and the
 * Sunlit Brass-and-Enamel Celestial Cartography palette.
 */

export const SIM_STEP = 1 / 60;
export const LOGICAL_WIDTH = 1280;
export const LOGICAL_HEIGHT = 800;

export const MODE_ORBIT = 'orbit';
export const MODE_ROVER = 'rover';
export const MODE_CHART = 'chart';
export const MODE_LEDGER = 'ledger';

export const SHIP_SPECS = {
  baseFuel: 100,
  maxFuel: 120,
  baseHull: 100,
  maxHull: 100,
  maxDays: 48,
  thrustAccel: 215,
  retroAccel: 140,
  turnRate: 2.95,
  solarSailBoost: 24,
  fuelBurnPerSec: 3.8,
  daysPerFlightSec: 0.34,
  scanRange: 300,
  scanFuelCost: 2,
  dockDistance: 46,
  driftTrailMax: 150,
};

export const ROVER_SPECS = {
  moveSpeed: 155,
  jumpImpulse: 220,
  gravity: 480,
  drillDuration: 1.35,
  scanRange: 210,
  surfaceHalfWidth: 560,
  hazardDamage: 10,
};

export const PALETTE = {
  voidDeep: '#10172b',
  indigoWash: '#1a2544',
  slateNebula: '#26365c',
  amberNebula: '#7a4f2d',
  tealNebula: '#1e505e',
  creamParchment: '#f6ebd2',
  ivoryText: '#fbf4e4',
  mutedParchment: '#c9bc9c',
  brassBright: '#f1c665',
  brassMid: '#c89238',
  brassDark: '#78511b',
  copperGlow: '#e57b42',
  enamelTeal: '#38c7b8',
  enamelAzure: '#5ca9e6',
  coralAlert: '#eb6555',
  emeraldSafe: '#58d48c',
  glassPanel: 'rgba(13, 20, 38, 0.88)',
  glassCard: 'rgba(17, 26, 48, 0.94)',
};
