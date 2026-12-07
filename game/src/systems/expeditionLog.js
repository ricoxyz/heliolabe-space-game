/**
 * Structured Expedition Log keeping the player and screenshots informed of real
 * navigation events, spectral reads, discoveries, unlocked routes, and upgrades.
 */

const MAX_LOG_ENTRIES = 18;

export function appendLogEntry(state, category, text, ringIndex = null) {
  const dayRounded = Math.max(0, Math.round(state.resources.days));
  const ring = ringIndex ?? estimateRingFromShip(state);
  state.logEntries.unshift({
    day: dayRounded,
    ring,
    category,
    text,
  });
  if (state.logEntries.length > MAX_LOG_ENTRIES) {
    state.logEntries.length = MAX_LOG_ENTRIES;
  }
}

function estimateRingFromShip(state) {
  const r = Math.hypot(state.ship.x, state.ship.y);
  if (r < 540) return 1;
  if (r < 940) return 2;
  if (r < 1400) return 3;
  return 4;
}
