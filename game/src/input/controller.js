/**
 * Keyboard & Mouse input controller for HELIOLABE.
 * Maps flight, spectrometer, rover, sector chart, and voyage ledger actions.
 */

import { LOGICAL_HEIGHT, LOGICAL_WIDTH, MODE_CHART, MODE_LEDGER, MODE_ORBIT, MODE_ROVER } from '../core/config.js';
import { executePlannedRoute } from '../systems/routePlanner.js';
import { triggerSpectrometerScan } from '../systems/spectrometer.js';
import { enterRoverSurvey, returnToOrbitalShip } from '../systems/roverSurvey.js';
import { findDockablePlanet } from '../render/hudAstrolabe.js';

export function createInputController(canvas, getState, onResetExpedition, audio) {
  const held = {
    thrust: false,
    retro: false,
    left: false,
    right: false,
    scan: false,
    interact: false,
  };

  function handleKeyDown(e) {
    audio.unlock();
    const state = getState();
    const key = e.key.toLowerCase();

    if (key === 'w' || key === 'arrowup') held.thrust = true;
    if (key === 's' || key === 'arrowdown') held.retro = true;
    if (key === 'a' || key === 'arrowleft') held.left = true;
    if (key === 'd' || key === 'arrowright') held.right = true;
    if (key === ' ') {
      e.preventDefault();
      if (!held.scan && state.mode === MODE_ORBIT) {
        triggerSpectrometerScan(state, audio);
      }
      held.scan = true;
    }
    if (key === 'e') {
      held.interact = true;
      if (state.mode === MODE_ORBIT) {
        const dockPlanet = findDockablePlanet(state);
        if (dockPlanet) enterRoverSurvey(state, dockPlanet, audio);
      }
    }
    if (key === 'm' || key === 'tab') {
      e.preventDefault();
      state.mode = state.mode === MODE_CHART ? MODE_ORBIT : MODE_CHART;
      audio.playUiTick();
    }
    if (key === 'l') {
      state.mode = state.mode === MODE_LEDGER ? MODE_ORBIT : MODE_LEDGER;
      audio.playUiTick();
    }
    if (key === 'q' || key === 'escape') {
      if (state.mode === MODE_ROVER) returnToOrbitalShip(state, audio);
      else if (state.mode === MODE_CHART || state.mode === MODE_LEDGER) {
        state.mode = MODE_ORBIT;
        audio.playUiTick();
      }
    }
    if (key === '1' && state.mode === MODE_CHART) {
      state.routeStrategy = 'slingshot';
      audio.playUiTick();
    }
    if (key === '2' && state.mode === MODE_CHART) {
      state.routeStrategy = 'burn';
      audio.playUiTick();
    }
    if (key === 'enter') {
      if (state.mode === MODE_CHART) {
        const target = state.sector.planets.find((p) => p.id === state.selectedTargetId);
        if (target && executePlannedRoute(state, target, state.routeStrategy)) {
          state.mode = MODE_ORBIT;
          audio.playUiTick();
        }
      } else if (state.mode === MODE_ORBIT) {
        const dockPlanet = findDockablePlanet(state);
        if (dockPlanet) enterRoverSurvey(state, dockPlanet, audio);
      } else if (state.mode === MODE_LEDGER) {
        onResetExpedition();
      }
    }
    if (key === 'r' && (state.mode === MODE_LEDGER || state.voyageEnded)) {
      onResetExpedition();
    }
  }

  function handleKeyUp(e) {
    const key = e.key.toLowerCase();
    if (key === 'w' || key === 'arrowup') held.thrust = false;
    if (key === 's' || key === 'arrowdown') held.retro = false;
    if (key === 'a' || key === 'arrowleft') held.left = false;
    if (key === 'd' || key === 'arrowright') held.right = false;
    if (key === ' ') held.scan = false;
    if (key === 'e') held.interact = false;
  }

  function handlePointerDown(e) {
    audio.unlock();
    const state = getState();
    const rect = canvas.getBoundingClientRect();
    const lx = ((e.clientX - rect.left) / rect.width) * LOGICAL_WIDTH;
    const ly = ((e.clientY - rect.top) / rect.height) * LOGICAL_HEIGHT;

    if (state.mode === MODE_LEDGER) {
      const btnY = (LOGICAL_HEIGHT - 620) * 0.5 + 10 + 538;
      if (ly >= btnY && ly <= btnY + 46) {
        if (lx >= LOGICAL_WIDTH * 0.5 - 230 && lx <= LOGICAL_WIDTH * 0.5 - 20) {
          onResetExpedition();
          return;
        }
        if (lx >= LOGICAL_WIDTH * 0.5 + 20 && lx <= LOGICAL_WIDTH * 0.5 + 230) {
          state.mode = MODE_ORBIT;
          audio.playUiTick();
          return;
        }
      }
      return;
    }

    if (state.mode === MODE_CHART) {
      handleChartClick(state, lx, ly, audio);
      return;
    }

    if (state.mode === MODE_ORBIT) {
      const worldX = (lx - LOGICAL_WIDTH * 0.5) / state.camera.zoom + state.camera.x;
      const worldY = (ly - LOGICAL_HEIGHT * 0.5) / state.camera.zoom + state.camera.y;
      let picked = null;
      let bestDist = 90;
      for (let i = 0; i < state.sector.planets.length; i += 1) {
        const p = state.sector.planets[i];
        const d = Math.hypot(p.x - worldX, p.y - worldY) - p.radius;
        if (d < bestDist) {
          bestDist = d;
          picked = p;
        }
      }
      if (picked) {
        state.selectedTargetId = picked.id;
        audio.playUiTick();
      } else {
        triggerSpectrometerScan(state, audio);
      }
    }
  }

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  canvas.addEventListener('pointerdown', handlePointerDown);

  return {
    snapshot: () => ({ ...held }),
    destroy() {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      canvas.removeEventListener('pointerdown', handlePointerDown);
    },
  };
}

function handleChartClick(state, lx, ly, audio) {
  const panelW = 328;
  const px = LOGICAL_WIDTH - panelW - 298;
  const py = 92;

  if (lx >= px + 18 && lx <= px + panelW - 18) {
    if (ly >= py + 92 && ly <= py + 184) {
      state.routeStrategy = 'slingshot';
      audio.playUiTick();
      return;
    }
    if (ly >= py + 196 && ly <= py + 288) {
      state.routeStrategy = 'burn';
      audio.playUiTick();
      return;
    }
    if (ly >= py + 306 && ly <= py + 346) {
      const target = state.sector.planets.find((p) => p.id === state.selectedTargetId);
      if (target && executePlannedRoute(state, target, state.routeStrategy)) {
        state.mode = MODE_ORBIT;
        audio.playUiTick();
      }
      return;
    }
  }

  // Planet picking on astrolabe chart
  const cx = LOGICAL_WIDTH * 0.27;
  const cy = LOGICAL_HEIGHT * 0.53;
  const maxR = Math.min(LOGICAL_WIDTH * 0.245, LOGICAL_HEIGHT * 0.375);
  const scale = maxR / 1840;
  for (let i = 0; i < state.sector.planets.length; i += 1) {
    const p = state.sector.planets[i];
    const pxPos = cx + p.x * scale;
    const pyPos = cy + p.y * scale;
    if (Math.hypot(lx - pxPos, ly - pyPos) < 18) {
      state.selectedTargetId = p.id;
      audio.playUiTick();
      return;
    }
  }
}
