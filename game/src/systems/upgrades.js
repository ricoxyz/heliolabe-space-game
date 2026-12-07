/**
 * Ship and Rover upgrade catalog. Each discovery installs a tangible module
 * that alters flight efficiency, scan reach, hull armor, or drilling speed.
 */

export const MODULE_CATALOG = {
  spectrometer_mk2: {
    id: 'spectrometer_mk2',
    name: 'Resonance Spectrometer Mk.II',
    shortTag: 'SPEC+40%',
    effectSummary: '+120u Spectral Scan Range & Hidden Vein Reveal',
    accent: '#38c7b8',
  },
  ion_sail: {
    id: 'ion_sail',
    name: 'Gilded Ion-Sail Capacitor',
    shortTag: 'SAIL -22% Δv',
    effectSummary: '-22% Thruster Fuel Consumption & +15 Max Δv',
    accent: '#f1c665',
  },
  aegis_brass: {
    id: 'aegis_brass',
    name: 'Aegis Brass Corona Shield',
    shortTag: 'SHIELD 40%',
    effectSummary: '-40% Solar Flare & Meteoroid Hull Damage',
    accent: '#eb8d55',
  },
  bore_drill: {
    id: 'bore_drill',
    name: 'Harmonic Bore-Core Drill',
    shortTag: 'DRILL +45%',
    effectSummary: '+45% Rover Core Extraction & Bonus Relic Yield',
    accent: '#6bb4f2',
  },
  astrolabe_core: {
    id: 'astrolabe_core',
    name: 'Slipstream Astrolabe Gyro',
    shortTag: 'GYRO +25%',
    effectSummary: '+25% Gravity Slingshot Boost & Corridor Speed',
    accent: '#e996e8',
  },
};

export function installUpgradeModule(state, moduleId) {
  const spec = MODULE_CATALOG[moduleId];
  if (!spec) return null;
  if (state.modules.some((m) => m.id === moduleId)) return null;

  state.modules.push(spec);
  if (moduleId === 'ion_sail') {
    state.resources.maxFuel += 15;
    state.resources.fuel = Math.min(state.resources.maxFuel, state.resources.fuel + 12);
  } else if (moduleId === 'aegis_brass') {
    state.resources.hull = Math.min(state.resources.maxHull, state.resources.hull + 15);
  }
  return spec;
}
