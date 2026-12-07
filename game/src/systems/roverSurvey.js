/**
 * Surface Rover Survey mode: terrain elevation sampler, 6-wheel rover drive &
 * jump-jet kinematics, cryo-geyser hazards, and harmonic core-drill extraction.
 */

import { MODE_ORBIT, MODE_ROVER, ROVER_SPECS } from '../core/config.js';
import { createSeededRng } from '../core/prng.js';
import { getShipModuleBonuses } from '../core/state.js';
import { resolveSiteDiscovery } from './discoveryEngine.js';
import { appendLogEntry } from './expeditionLog.js';

export function surfaceHeightAt(planet, x) {
  const s = (planet.seed % 997) * 0.013;
  const h1 = Math.sin(x * 0.011 + s) * 26;
  const h2 = Math.cos(x * 0.027 - s * 1.7) * 14;
  const crater = Math.exp(-Math.pow((x - 110) / 72, 2)) * 22;
  return 565 + h1 + h2 + crater;
}

export function enterRoverSurvey(state, planet, audio = null) {
  const rng = createSeededRng(planet.seed);
  const relicX = rng.range(135, 250);
  const geysers = [
    { x: -30, phase: rng.range(0, 6.28), active: false },
    { x: 310, phase: rng.range(0, 6.28), active: false },
  ];
  const crystals = [
    { x: -120, collected: false, value: 45 },
    { x: 55, collected: false, value: 55 },
  ];

  state.mode = MODE_ROVER;
  state.rover = {
    planetId: planet.id,
    x: -240,
    y: surfaceHeightAt(planet, -240),
    vy: 0,
    vx: 0,
    facing: 1,
    grounded: true,
    drilling: false,
    drillProgress: planet.relicFound ? 1 : 0,
    relicX,
    relicExtracted: planet.relicFound,
    geysers,
    crystals,
    dust: [],
    landerX: -340,
  };

  appendLogEntry(state, 'NAV', `Deployed Surface Rover onto ${planet.name}.`, planet.ringIndex);
  if (audio) audio.playLandTouchdown();
}

export function stepRoverSurvey(state, inputState, dt, rng, audio = null) {
  const rv = state.rover;
  if (!rv) return;
  const planet = state.sector.planets.find((p) => p.id === rv.planetId);
  if (!planet) return;
  const bonuses = getShipModuleBonuses(state);

  const moveDir = (inputState.right ? 1 : 0) - (inputState.left ? 1 : 0);
  rv.vx = moveDir * ROVER_SPECS.moveSpeed;
  if (moveDir !== 0) rv.facing = moveDir;

  if (inputState.thrust && rv.grounded) {
    rv.vy = -ROVER_SPECS.jumpImpulse;
    rv.grounded = false;
    if (audio) audio.playUiTick();
  }

  rv.vy += ROVER_SPECS.gravity * dt;
  rv.x = Math.max(-ROVER_SPECS.surfaceHalfWidth, Math.min(ROVER_SPECS.surfaceHalfWidth, rv.x + rv.vx * dt));
  rv.y += rv.vy * dt;

  const groundY = surfaceHeightAt(planet, rv.x);
  if (rv.y >= groundY) {
    rv.y = groundY;
    rv.vy = 0;
    rv.grounded = true;
  }

  // Emit wheel dust when driving
  if (rv.grounded && Math.abs(rv.vx) > 20 && rng.chance(0.45)) {
    rv.dust.push({
      x: rv.x - rv.facing * 20,
      y: rv.y - 3,
      vx: -rv.facing * rng.range(18, 45),
      vy: -rng.range(10, 28),
      life: 0.45,
      size: rng.range(2.5, 5),
    });
  }

  for (let i = rv.dust.length - 1; i >= 0; i -= 1) {
    const d = rv.dust[i];
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.life -= dt;
    if (d.life <= 0) rv.dust.splice(i, 1);
  }

  // Collect secondary surface mineral crystals
  for (let i = 0; i < rv.crystals.length; i += 1) {
    const c = rv.crystals[i];
    if (!c.collected && Math.abs(rv.x - c.x) < 34) {
      c.collected = true;
      state.resources.data += c.value;
      state.score += c.value;
      if (audio) audio.playScanPulse();
    }
  }

  // Update surface thermal/cryo geyser hazards
  for (let i = 0; i < rv.geysers.length; i += 1) {
    const g = rv.geysers[i];
    g.phase += dt * 1.8;
    g.active = Math.sin(g.phase) > 0.65;
    if (g.active && Math.abs(rv.x - g.x) < 24 && Math.abs(rv.y - surfaceHeightAt(planet, g.x)) < 36) {
      const dmg = ROVER_SPECS.hazardDamage * (1 - bonuses.hullMitigation) * dt;
      state.resources.hull = Math.max(0, state.resources.hull - dmg);
    }
  }

  // Harmonic Core-Drill on the main planetary relic site
  const nearRelic = Math.abs(rv.x - rv.relicX) < 58;
  rv.drilling = Boolean(inputState.scan || inputState.interact) && nearRelic && !rv.relicExtracted;
  if (rv.drilling) {
    const speed = (1 + bonuses.drillSpeedBonus) / ROVER_SPECS.drillDuration;
    rv.drillProgress = Math.min(1, rv.drillProgress + speed * dt);
    if (rv.drillProgress >= 1) {
      rv.relicExtracted = true;
      rv.drilling = false;
      resolveSiteDiscovery(state, planet, audio);
    }
  }

  // Slowly tick expedition days while surveying
  state.resources.days = Math.min(state.resources.maxDays, state.resources.days + 0.08 * dt);
}

export function returnToOrbitalShip(state, audio = null) {
  state.mode = MODE_ORBIT;
  state.rover = null;
  if (audio) audio.playUiTick();
}
