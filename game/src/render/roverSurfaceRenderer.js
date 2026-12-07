/**
 * Surface Rover Survey diorama renderer:
 * stratified biome sky, distant ringed planet horizon, ancient obelisk ruins,
 * 6-wheeled brass rover with laser core-drill, and high-contrast discovery card.
 */

import { surfaceHeightAt } from '../systems/roverSurvey.js';

export function renderRoverSurface(ctx, state, width, height) {
  const rv = state.rover;
  if (!rv) return;
  const planet = state.sector.planets.find((p) => p.id === rv.planetId);
  if (!planet) return;
  const biome = planet.biome;

  // Stratified sunlit biome sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, biome.skyTop);
  sky.addColorStop(0.54, biome.skyHorizon);
  sky.addColorStop(1, biome.groundDeep);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Sunlit horizon corona wash behind distant mountains
  const sunHorizon = ctx.createRadialGradient(width * 0.56, height * 0.56, 20, width * 0.56, height * 0.56, 460);
  sunHorizon.addColorStop(0, 'rgba(255, 240, 196, 0.42)');
  sunHorizon.addColorStop(0.45, 'rgba(241, 198, 101, 0.18)');
  sunHorizon.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = sunHorizon;
  ctx.fillRect(0, 0, width, height);

  // Subtle stars & sweeping sunlit auroral sky curtains
  ctx.fillStyle = 'rgba(251, 244, 228, 0.65)';
  for (let i = 0; i < 48; i += 1) {
    const sx = ((i * 193 + planet.seed) % 980) + 40;
    const sy = ((i * 89 + planet.seed) % 250) + 28;
    ctx.fillRect(sx, sy, 2, 2);
  }

  ctx.save();
  const aurora = ctx.createLinearGradient(0, 90, width, 340);
  aurora.addColorStop(0, 'rgba(56, 199, 184, 0)');
  aurora.addColorStop(0.35, 'rgba(56, 199, 184, 0.18)');
  aurora.addColorStop(0.65, 'rgba(241, 198, 101, 0.16)');
  aurora.addColorStop(1, 'rgba(233, 150, 232, 0.12)');
  ctx.fillStyle = aurora;
  ctx.beginPath();
  ctx.moveTo(0, 260);
  ctx.bezierCurveTo(width * 0.25, 130, width * 0.58, 320, width, 160);
  ctx.lineTo(width, 280);
  ctx.bezierCurveTo(width * 0.62, 410, width * 0.28, 220, 0, 350);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Distant ringed celestial companion in sky
  ctx.save();
  ctx.translate(width * 0.25, height * 0.27);
  const discGrad = ctx.createRadialGradient(-16, -16, 8, 0, 0, 62);
  discGrad.addColorStop(0, biome.highlightColor);
  discGrad.addColorStop(1, biome.secondaryColor);
  ctx.fillStyle = discGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(241, 198, 101, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 105, 22, -0.25, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Camera horizontal pan centered gently around rover (leave right side clear for Log/Card)
  const centerX = width * 0.42;
  const camOffsetX = centerX - rv.x * 0.55;

  // Far parallax ridge silhouettes with sunlit rim crest
  ctx.fillStyle = 'rgba(22, 32, 58, 0.56)';
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let x = 0; x <= width; x += 24) {
    const wy = 435 + Math.sin((x - camOffsetX * 0.35) * 0.008) * 48 + Math.cos(x * 0.022) * 20;
    ctx.lineTo(x, wy);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(241, 198, 101, 0.28)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.save();
  ctx.translate(camOffsetX, 0);

  // Foreground stratified planetary terrain (full edge-to-edge span)
  ctx.beginPath();
  ctx.moveTo(-1400, height);
  for (let wx = -1400; wx <= 1600; wx += 14) {
    ctx.lineTo(wx, surfaceHeightAt(planet, wx));
  }
  ctx.lineTo(1600, height);
  ctx.closePath();
  const groundGrad = ctx.createLinearGradient(0, 500, 0, height);
  groundGrad.addColorStop(0, biome.groundTop);
  groundGrad.addColorStop(0.45, biome.secondaryColor);
  groundGrad.addColorStop(1, biome.groundDeep);
  ctx.fillStyle = groundGrad;
  ctx.fill();

  // Sub-surface geological strata lines & glowing mineral seams
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 240, 205, 0.14)';
  ctx.lineWidth = 2;
  for (let band = 1; band <= 3; band += 1) {
    ctx.beginPath();
    for (let wx = -1400; wx <= 1600; wx += 20) {
      const sy = surfaceHeightAt(planet, wx) + band * 34 + Math.sin(wx * 0.018 + band) * 6;
      if (wx === -1400) ctx.moveTo(wx, sy);
      else ctx.lineTo(wx, sy);
    }
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = biome.highlightColor;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let wx = -1400; wx <= 1600; wx += 14) {
    const gy = surfaceHeightAt(planet, wx);
    if (wx === -1400) ctx.moveTo(wx, gy);
    else ctx.lineTo(wx, gy);
  }
  ctx.stroke();

  // Parked Orbital Lander Pod on the left
  drawLanderPod(ctx, rv.landerX, surfaceHeightAt(planet, rv.landerX));

  // Secondary mineral crystal outcrops
  for (let i = 0; i < rv.crystals.length; i += 1) {
    const c = rv.crystals[i];
    if (c.collected) continue;
    drawMineralCrystal(ctx, c.x, surfaceHeightAt(planet, c.x), state.time);
  }

  // Surface cryo/thermal geysers
  for (let i = 0; i < rv.geysers.length; i += 1) {
    const g = rv.geysers[i];
    drawSurfaceGeyser(ctx, g, surfaceHeightAt(planet, g.x), biome.rimColor);
  }

  // Ancient Astronomical Relic Spire & Crystal Node
  drawRelicSiteObelisk(ctx, rv.relicX, surfaceHeightAt(planet, rv.relicX), rv, state.time, biome);

  // Wheel dust particles
  for (let i = 0; i < rv.dust.length; i += 1) {
    const d = rv.dust[i];
    ctx.fillStyle = `rgba(246, 224, 178, ${d.life * 1.4})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
    ctx.fill();
  }

  // 6-Wheeled Brass Survey Rover
  drawBrassRover(ctx, rv, planet, state.time);

  ctx.restore();

  // Top-left Surface Telemetry Pill
  ctx.save();
  ctx.fillStyle = 'rgba(13, 20, 38, 0.88)';
  ctx.fillRect(18, 72, 360, 56);
  ctx.strokeStyle = '#f1c665';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(18, 72, 360, 56);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#38c7b8';
  ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
  ctx.fillText(`SURFACE ROVER SURVEY · ${planet.name.toUpperCase()}`, 30, 93);
  ctx.fillStyle = '#f6ebd2';
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillText(`${biome.label} · ${biome.landmark}`, 30, 114);
  ctx.restore();

  // Prominent Discovery Card when site relic has landed
  if (state.discoveryCard) {
    drawDiscoveryCardOverlay(ctx, state.discoveryCard, width);
  }
}

function drawLanderPod(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#c89238';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-16, -24);
  ctx.lineTo(-28, 0);
  ctx.moveTo(16, -24);
  ctx.lineTo(28, 0);
  ctx.stroke();

  ctx.fillStyle = '#f6ebd2';
  ctx.strokeStyle = '#78511b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-22, -22);
  ctx.lineTo(-14, -56);
  ctx.lineTo(14, -56);
  ctx.lineTo(22, -22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#38c7b8';
  ctx.fillRect(-10, -44, 20, 8);
  ctx.restore();
}

function drawMineralCrystal(ctx, x, y, time) {
  ctx.save();
  ctx.translate(x, y);
  const glow = 0.65 + 0.35 * Math.sin(time * 4);
  ctx.fillStyle = `rgba(56, 224, 206, ${0.25 * glow})`;
  ctx.beginPath();
  ctx.arc(0, -14, 24, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#38c7b8';
  ctx.strokeStyle = '#e0fff9';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-8, 0);
  ctx.lineTo(-4, -22);
  ctx.lineTo(2, -28);
  ctx.lineTo(9, -15);
  ctx.lineTo(7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSurfaceGeyser(ctx, geyser, y, rimColor) {
  ctx.save();
  ctx.translate(geyser.x, y);
  ctx.fillStyle = '#251a24';
  ctx.beginPath();
  ctx.ellipse(0, 2, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (geyser.active) {
    const plume = ctx.createLinearGradient(0, 0, 0, -95);
    plume.addColorStop(0, rimColor);
    plume.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = plume;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-22, -95);
    ctx.lineTo(22, -95);
    ctx.lineTo(10, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawRelicSiteObelisk(ctx, x, y, rv, time, biome) {
  ctx.save();
  ctx.translate(x, y);

  // Glowing golden aura
  const aura = ctx.createRadialGradient(0, -55, 8, 0, -55, 85);
  aura.addColorStop(0, rv.relicExtracted ? 'rgba(88, 212, 140, 0.45)' : 'rgba(241, 198, 101, 0.55)');
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, -55, 85, 0, Math.PI * 2);
  ctx.fill();

  // Ancient stepped brass-stone obelisk
  ctx.fillStyle = '#2d3752';
  ctx.strokeStyle = '#f1c665';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-24, 2);
  ctx.lineTo(-14, -108);
  ctx.lineTo(0, -132);
  ctx.lineTo(14, -108);
  ctx.lineTo(24, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Floating astrolabe ring atop obelisk
  ctx.save();
  ctx.translate(0, -148 + Math.sin(time * 2.5) * 4);
  ctx.strokeStyle = rv.relicExtracted ? '#58d48c' : biome.rimColor;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Extraction progress ring when drilling
  if (!rv.relicExtracted && rv.drillProgress > 0) {
    ctx.strokeStyle = '#38c7b8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -68, 36, -Math.PI / 2, -Math.PI / 2 + rv.drillProgress * Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawBrassRover(ctx, rv, planet, time) {
  ctx.save();
  ctx.translate(rv.x, rv.y);

  // Harmonic core-drill laser beam if drilling or freshly extracted burst
  if (rv.drilling || (rv.relicExtracted && Math.abs(rv.x - rv.relicX) < 62)) {
    const beamTargetX = rv.relicX - rv.x;
    const beamTargetY = surfaceHeightAt(planet, rv.relicX) - rv.y - 60;
    ctx.strokeStyle = rv.relicExtracted ? '#58d48c' : '#38c7b8';
    ctx.lineWidth = 6 + Math.sin(time * 36) * 1.5;
    ctx.beginPath();
    ctx.moveTo(rv.facing * 28, -32);
    ctx.lineTo(beamTargetX, beamTargetY);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.scale(rv.facing * 1.24, 1.24);

  // 3 visible articulated wheels
  const wheelXs = [-20, 0, 20];
  for (let i = 0; i < wheelXs.length; i += 1) {
    const wx = wheelXs[i];
    ctx.fillStyle = '#182136';
    ctx.strokeStyle = '#c89238';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(wx, -7, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f1c665';
    ctx.beginPath();
    ctx.arc(wx, -7, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ceramic & Brass Rover Chassis
  ctx.fillStyle = '#f6ebd2';
  ctx.strokeStyle = '#9c6c24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-26, -14);
  ctx.lineTo(-22, -32);
  ctx.lineTo(14, -34);
  ctx.lineTo(28, -22);
  ctx.lineTo(26, -14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Enamel-teal panoramic sensor dome
  ctx.fillStyle = '#38c7b8';
  ctx.beginPath();
  ctx.arc(12, -31, 9, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#dffcf7';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Brass spectrometer dish & drill arm
  ctx.strokeStyle = '#f1c665';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-10, -32);
  ctx.lineTo(-14, -48);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-14, -50, 7, 0.3, Math.PI - 0.3);
  ctx.stroke();

  ctx.restore();
}

function drawDiscoveryCardOverlay(ctx, card, width) {
  ctx.save();
  const cardW = 540;
  const cardH = 148;
  const cx = Math.max(24, width * 0.5 - cardW * 0.5 - 105);
  const cy = 144;

  ctx.fillStyle = 'rgba(13, 20, 38, 0.94)';
  ctx.fillRect(cx, cy, cardW, cardH);
  ctx.strokeStyle = '#f1c665';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(cx, cy, cardW, cardH);

  // Brass corner flourishes
  ctx.fillStyle = '#f1c665';
  ctx.fillRect(cx, cy, 8, 8);
  ctx.fillRect(cx + cardW - 8, cy, 8, 8);
  ctx.fillRect(cx, cy + cardH - 8, 8, 8);
  ctx.fillRect(cx + cardW - 8, cy + cardH - 8, 8, 8);

  // Relic Emblem Circle on Left
  ctx.save();
  ctx.translate(cx + 52, cy + 72);
  ctx.fillStyle = 'rgba(241, 198, 101, 0.16)';
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = card.accentColor || '#f1c665';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = '#f1c665';
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(14, 0);
  ctx.lineTo(0, 18);
  ctx.lineTo(-14, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#58d48c';
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.fillText(`✦ DISCOVERY LANDED · RING ${card.ringIndex} · +${card.dataGain} DATA`, cx + 102, cy + 28);

  ctx.fillStyle = '#fbf4e4';
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.fillText(card.specimenName, cx + 102, cy + 56);

  ctx.fillStyle = '#c9bc9c';
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.fillText(`Recovered on ${card.planetName} (${card.biomeLabel})`, cx + 102, cy + 78);

  // Explicit Next-Move Impact Banner
  ctx.fillStyle = 'rgba(241, 198, 101, 0.16)';
  ctx.fillRect(cx + 102, cy + 92, cardW - 118, 38);
  ctx.strokeStyle = '#f1c665';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(cx + 102, cy + 92, cardW - 118, 38);

  ctx.fillStyle = '#ffe599';
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.fillText(card.nextMoveEffect, cx + 112, cy + 115);

  ctx.restore();
}
