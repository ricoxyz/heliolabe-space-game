/**
 * Procedural celestial body renderer: sunlit directional shading, craters,
 * glacial fissures, storm bands, multi-tier rings, moons, spires, and hazards.
 */

import { hashCoords } from '../core/prng.js';

export function renderSectorBodies(ctx, state) {
  const { planets, anomalies, hazards } = state.sector;

  // Render cosmic hazards first (solar corona eddies & meteoroid pockets)
  for (let i = 0; i < hazards.length; i += 1) {
    drawCosmicHazard(ctx, hazards[i], state.time);
  }

  // Render deep-space anomaly beacons
  for (let i = 0; i < anomalies.length; i += 1) {
    const an = anomalies[i];
    if (!an.collected) {
      drawAnomalyBeacon(ctx, an, state.time);
    }
  }

  // Render all planets & moons
  for (let i = 0; i < planets.length; i += 1) {
    const planet = planets[i];
    const isSelected = state.selectedTargetId === planet.id;
    const isUnlocked = state.unlockedRings.includes(planet.ringIndex);
    drawPlanetBody(ctx, planet, state.time, isSelected, isUnlocked);
  }
}

function drawPlanetBody(ctx, planet, time, isSelected, isUnlocked) {
  const { x, y, radius, biome } = planet;
  const sunAngle = Math.atan2(-y, -x);

  ctx.save();
  ctx.translate(x, y);

  // Back half of planetary ring system
  if (biome.hasRings) {
    drawPlanetaryRings(ctx, radius, biome, true);
  }

  // Atmospheric rim halo
  const halo = ctx.createRadialGradient(0, 0, radius * 0.75, 0, 0, radius * 1.48);
  halo.addColorStop(0, `${biome.rimColor}44`);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.48, 0, Math.PI * 2);
  ctx.fill();

  // Clip sphere for rich interior biome painting
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.clip();

  const litX = Math.cos(sunAngle) * radius * 0.42;
  const litY = Math.sin(sunAngle) * radius * 0.42;
  const bodyGrad = ctx.createRadialGradient(litX, litY, radius * 0.12, 0, 0, radius * 1.12);
  bodyGrad.addColorStop(0, biome.highlightColor);
  bodyGrad.addColorStop(0.55, biome.primaryColor);
  bodyGrad.addColorStop(1, biome.secondaryColor);
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);

  // Atmospheric storm bands for giants & cryo worlds
  if (biome.bandCount > 0) {
    ctx.save();
    ctx.rotate(-0.26);
    for (let b = 0; b < biome.bandCount; b += 1) {
      const by = -radius + ((b + 0.5) / biome.bandCount) * radius * 2;
      ctx.fillStyle = b % 2 === 0 ? 'rgba(255, 244, 216, 0.16)' : 'rgba(18, 28, 52, 0.20)';
      ctx.beginPath();
      ctx.ellipse(0, by, radius * 1.15, radius * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Craters or glacial fractures
  if (biome.craterDensity > 0.2) {
    const count = Math.round(5 + biome.craterDensity * 7);
    for (let c = 0; c < count; c += 1) {
      const h1 = hashCoords(planet.seed, c, 11);
      const h2 = hashCoords(planet.seed, c, 29);
      const h3 = hashCoords(planet.seed, c, 47);
      const cx = (h1 * 1.4 - 0.7) * radius;
      const cy = (h2 * 1.4 - 0.7) * radius;
      const cr = radius * (0.1 + h3 * 0.14);

      ctx.fillStyle = 'rgba(18, 20, 36, 0.25)';
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 236, 200, 0.34)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(cx - 1.5, cy - 1.5, cr * 0.9, -0.8, 1.4);
      ctx.stroke();
    }
  }

  // Subtle nightside shadow crescent opposite Helios-Prime
  const shadowGrad = ctx.createLinearGradient(
    Math.cos(sunAngle) * radius,
    Math.sin(sunAngle) * radius,
    -Math.cos(sunAngle) * radius,
    -Math.sin(sunAngle) * radius,
  );
  shadowGrad.addColorStop(0, 'rgba(255, 240, 200, 0.08)');
  shadowGrad.addColorStop(0.55, 'rgba(12, 16, 34, 0.06)');
  shadowGrad.addColorStop(1, 'rgba(8, 12, 26, 0.62)');
  ctx.fillStyle = shadowGrad;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);

  ctx.restore();

  // Crisp sunlit brass-enamel perimeter edge
  ctx.strokeStyle = isSelected ? '#f1c665' : `${biome.rimColor}aa`;
  ctx.lineWidth = isSelected ? 2.4 : 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Ancient surface relic spire silhouette on unsurveyed or surveyed site
  drawSurfaceSpireMarker(ctx, radius, sunAngle, planet.surveyed);

  // Front half of planetary ring system
  if (biome.hasRings) {
    drawPlanetaryRings(ctx, radius, biome, false);
  }

  // Orbiting Moon
  if (planet.moon) {
    const m = planet.moon;
    const mx = Math.cos(m.angle) * m.orbitDist;
    const my = Math.sin(m.angle) * m.orbitDist;
    ctx.strokeStyle = 'rgba(246, 235, 210, 0.14)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(0, 0, m.orbitDist, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = m.color;
    ctx.beginPath();
    ctx.arc(mx, my, m.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(16, 23, 43, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Selection Astrolabe Bracket & Crisp Label
  if (isSelected) {
    const pulse = 1 + 0.05 * Math.sin(time * 4.2);
    const br = (radius + 16) * pulse;
    ctx.strokeStyle = '#f1c665';
    ctx.lineWidth = 2;
    for (let q = 0; q < 4; q += 1) {
      const a0 = q * (Math.PI / 2) + 0.2;
      const a1 = q * (Math.PI / 2) + 0.65;
      ctx.beginPath();
      ctx.arc(0, 0, br, a0, a1);
      ctx.stroke();
    }
  }

  // Compact planet nameplate
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  const badgeY = radius + (biome.hasRings ? 24 : 18);
  const statusIcon = planet.surveyed ? '✓ ' : (!isUnlocked ? '🔒 ' : '');
  const label = `${statusIcon}${planet.name}`;
  const tw = ctx.measureText(label).width + 14;
  ctx.fillStyle = 'rgba(13, 20, 38, 0.82)';
  ctx.fillRect(-tw * 0.5, badgeY - 11, tw, 18);
  ctx.strokeStyle = planet.surveyed ? '#58d48c' : (isSelected ? '#f1c665' : 'rgba(200, 146, 56, 0.45)');
  ctx.lineWidth = 1;
  ctx.strokeRect(-tw * 0.5, badgeY - 11, tw, 18);
  ctx.fillStyle = planet.surveyed ? '#98f5be' : '#f6ebd2';
  ctx.fillText(label, 0, badgeY + 2);

  ctx.restore();
}

function drawPlanetaryRings(ctx, radius, biome, backHalf) {
  ctx.save();
  ctx.rotate(-0.32);
  const startA = backHalf ? Math.PI : 0;
  const endA = backHalf ? Math.PI * 2 : Math.PI;

  const bands = [
    { rx: radius * 1.95, ry: radius * 0.48, width: 6, color: `${biome.highlightColor}55` },
    { rx: radius * 1.66, ry: radius * 0.41, width: 4, color: `${biome.rimColor}77` },
    { rx: radius * 1.42, ry: radius * 0.35, width: 2.5, color: 'rgba(241, 198, 101, 0.52)' },
  ];

  for (let i = 0; i < bands.length; i += 1) {
    const b = bands[i];
    ctx.strokeStyle = b.color;
    ctx.lineWidth = b.width;
    ctx.beginPath();
    ctx.ellipse(0, 0, b.rx, b.ry, 0, startA, endA);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSurfaceSpireMarker(ctx, radius, angle, surveyed) {
  ctx.save();
  ctx.rotate(angle - 0.55);
  ctx.translate(radius - 1, 0);
  ctx.fillStyle = surveyed ? '#58d48c' : '#f1c665';
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(10, 0);
  ctx.lineTo(0, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawAnomalyBeacon(ctx, anom, time) {
  ctx.save();
  ctx.translate(anom.x, anom.y);
  ctx.rotate(time * 0.9);

  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
  glow.addColorStop(0, anom.kind === 'solar_eddy' ? 'rgba(241, 198, 101, 0.72)' : 'rgba(56, 199, 184, 0.72)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = anom.scanned ? '#f1c665' : '#38c7b8';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(9, 0);
  ctx.lineTo(0, 11);
  ctx.lineTo(-9, 0);
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = '#fbf4e4';
  ctx.beginPath();
  ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCosmicHazard(ctx, hazard, time) {
  ctx.save();
  ctx.translate(hazard.x, hazard.y);
  const pulse = 1 + 0.1 * Math.sin(hazard.phase);
  const r = hazard.radius * pulse;

  const grad = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
  if (hazard.kind === 'corona_shear') {
    grad.addColorStop(0, 'rgba(235, 101, 85, 0.45)');
    grad.addColorStop(1, 'rgba(235, 101, 85, 0)');
  } else {
    grad.addColorStop(0, 'rgba(206, 146, 98, 0.35)');
    grad.addColorStop(1, 'rgba(206, 146, 98, 0)');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(time * 0.55);
  ctx.strokeStyle = hazard.kind === 'corona_shear' ? 'rgba(235, 101, 85, 0.58)' : 'rgba(230, 184, 128, 0.48)';
  ctx.lineWidth = 1.3;
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
