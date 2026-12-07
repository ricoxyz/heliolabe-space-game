/**
 * Discovery resolution engine: translates planetary & relic findings into
 * tangible next-move transformations (corridor unlocks, ring expansion, upgrades).
 */

import { appendLogEntry } from './expeditionLog.js';
import { installUpgradeModule } from './upgrades.js';

export function resolveSiteDiscovery(state, planet, audio = null) {
  const alreadySurveyed = planet.surveyed;
  planet.surveyed = true;
  planet.scanned = true;
  planet.relicFound = true;

  let nextMoveText = `Sector telemetry enriched (+${planet.dataReward} Data).`;
  let unlockedCorridorLabel = null;

  if (!alreadySurveyed) {
    state.resources.relics += 1;
    state.resources.data += planet.dataReward;
    state.score += planet.dataReward + 120;

    // Unlock outer orbital ring & slipstream corridor when key world is discovered
    if (planet.unlocksRing && !state.unlockedRings.includes(planet.unlocksRing)) {
      state.unlockedRings.push(planet.unlocksRing);
      state.unlockedRings.sort((a, b) => a - b);
      const cor = state.sector.corridors.find((c) => c.targetRing === planet.unlocksRing);
      if (cor) {
        cor.unlocked = true;
        unlockedCorridorLabel = cor.label;
      }
      nextMoveText = `UNLOCKED: Ring ${planet.unlocksRing} & Golden Slipstream Corridor (-45% Δv)`;
      appendLogEntry(
        state,
        'ROUTE',
        `Ring ${planet.unlocksRing} Slipstream Corridor opened via ${planet.name}!`,
        planet.unlocksRing,
      );
    }

    // Install upgrade module
    const installed = installUpgradeModule(state, planet.upgradeGrant);
    if (installed) {
      if (!unlockedCorridorLabel) {
        nextMoveText = `MODULE INSTALLED: ${installed.name} (${installed.shortTag})`;
      } else {
        nextMoveText += ` + ${installed.shortTag}`;
      }
      appendLogEntry(
        state,
        'UPGRADE',
        `Fitted ${installed.name}: ${installed.effectSummary}`,
        planet.ringIndex,
      );
    }

    // Refuel solar condenser slightly on successful surface survey
    const fuelTopUp = 10;
    state.resources.fuel = Math.min(state.resources.maxFuel, state.resources.fuel + fuelTopUp);

    appendLogEntry(
      state,
      'RELIC',
      `Recovered ${planet.specimenName} on ${planet.name} (+${planet.dataReward} Data).`,
      planet.ringIndex,
    );
  }

  state.discoveryCard = {
    planetName: planet.name,
    biomeLabel: planet.biome.label,
    specimenName: planet.specimenName,
    ringIndex: planet.ringIndex,
    dataGain: alreadySurveyed ? 0 : planet.dataReward,
    nextMoveEffect: nextMoveText,
    corridorUnlocked: unlockedCorridorLabel,
    accentColor: planet.biome.rimColor,
    timer: 8.5,
  };

  if (audio) audio.playDiscoveryFanfare();
  return state.discoveryCard;
}
