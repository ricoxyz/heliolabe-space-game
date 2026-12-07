/**
 * Entry point and fixed-timestep 60Hz loop for HELIOLABE: The Brass Orrery.
 * Manages responsive canvas scaling, orbital/rover/chart/ledger render pipeline,
 * accessibility status announcements, and deterministic ?shot= capture hooks.
 */

import {
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  MODE_CHART,
  MODE_LEDGER,
  MODE_ORBIT,
  MODE_ROVER,
  SIM_STEP,
} from './core/config.js';
import { createSeededRng } from './core/prng.js';
import { createGameState } from './core/state.js';
import { stepShipFlight } from './physics/shipFlight.js';
import { stepSpectrometerWaves } from './systems/spectrometer.js';
import { stepRoverSurvey } from './systems/roverSurvey.js';
import { renderCartographyBackdrop } from './render/backdropRenderer.js';
import { renderSectorBodies } from './render/planetRenderer.js';
import { renderTrajectoriesAndScans } from './render/trajectoryRenderer.js';
import { renderSurveyShip } from './render/shipRenderer.js';
import { renderRoverSurface } from './render/roverSurfaceRenderer.js';
import { renderSectorChartOverlay } from './render/chartOverlayRenderer.js';
import { renderVoyageLedger } from './render/ledgerOverlayRenderer.js';
import { renderHudAstrolabe } from './render/hudAstrolabe.js';
import { createSynthAudio } from './audio/synthAudio.js';
import { createInputController } from './input/controller.js';
import { stageShotScene } from './shots/shotStage.js';

const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const initialSeed = Number.isInteger(seedParam) ? seedParam : 7;

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

let rng = createSeededRng(initialSeed);
let state = createGameState(rng, initialSeed);
const audio = createSynthAudio();

function syncCanvasResolution() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = LOGICAL_WIDTH * dpr;
  canvas.height = LOGICAL_HEIGHT * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function renderFrame() {
  if (state.mode === MODE_ROVER) {
    renderRoverSurface(ctx, state, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  } else {
    renderCartographyBackdrop(ctx, state, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    ctx.save();
    const cam = state.camera;
    const shakeX = cam.shake > 0 ? Math.sin(state.time * 47) * cam.shake : 0;
    const shakeY = cam.shake > 0 ? Math.cos(state.time * 53) * cam.shake : 0;
    ctx.translate(LOGICAL_WIDTH * 0.5 + shakeX, LOGICAL_HEIGHT * 0.5 + shakeY);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);

    renderTrajectoriesAndScans(ctx, state);
    renderSectorBodies(ctx, state);
    renderSurveyShip(ctx, state);
    ctx.restore();

    if (state.mode === MODE_CHART) {
      renderSectorChartOverlay(ctx, state, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    } else if (state.mode === MODE_LEDGER) {
      renderVoyageLedger(ctx, state, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }
  }

  renderHudAstrolabe(ctx, state, LOGICAL_WIDTH, LOGICAL_HEIGHT);
}

function resetExpedition() {
  const nextSeed = state.seed + 1;
  rng = createSeededRng(nextSeed);
  state = createGameState(rng, nextSeed);
  statusEl.textContent = 'New Heliolabe expedition launched.';
}

syncCanvasResolution();
window.addEventListener('resize', syncCanvasResolution);

if (shotParam) {
  stageShotScene(shotParam, state, rng);
  let frames = 0;
  function paintShot() {
    renderFrame();
    frames += 1;
    if (frames < 2) requestAnimationFrame(paintShot);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paintShot);
} else {
  const input = createInputController(canvas, () => state, resetExpedition, audio);
  let lastTime = performance.now();
  let accumulator = 0;

  function stepSimulation(dt) {
    state.time += dt;
    if (state.discoveryCard) {
      state.discoveryCard.timer -= dt;
      if (state.discoveryCard.timer <= 0) state.discoveryCard = null;
    }
    if (state.mode === MODE_ORBIT) {
      stepShipFlight(state, input.snapshot(), dt, rng);
      stepSpectrometerWaves(state, dt);
      if (state.voyageEnded) {
        state.mode = MODE_LEDGER;
      }
    } else if (state.mode === MODE_ROVER) {
      stepRoverSurvey(state, input.snapshot(), dt, rng, audio);
    }
  }

  function loop(now) {
    requestAnimationFrame(loop);
    const elapsed = Math.min(0.25, (now - lastTime) / 1000);
    lastTime = now;
    accumulator += elapsed;
    while (accumulator >= SIM_STEP) {
      stepSimulation(SIM_STEP);
      accumulator -= SIM_STEP;
    }
    renderFrame();
  }

  statusEl.textContent = 'Heliolabe IV ready in Ring II. Use WASD to fly, Space to scan, M for Sector Chart.';
  requestAnimationFrame(loop);
}
