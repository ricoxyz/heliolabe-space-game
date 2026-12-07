/**
 * Trajectory & Resonance renderer:
 * - Curved orbital drift ribbon behind the ship
 * - Predicted Keplerian trajectory arc ahead of the ship
 * - Unlocked Golden Slipstream Corridors vs sealed outer gates
 * - Spectrometer scan pulse rings & spectral readout callout card
 */

export function renderTrajectoriesAndScans(ctx, state) {
  renderCorridors(ctx, state);
  renderDriftTrail(ctx, state.ship.driftTrail);
  renderTrajectoryPreview(ctx, state.ship.trajectoryPreview);
  renderSpectrometerWaves(ctx, state.scanWaves);
  if (state.scanReadout) {
    renderScanReadoutCard(ctx, state.scanReadout);
  }
}

function renderCorridors(ctx, state) {
  const corridors = state.sector.corridors;
  for (let i = 0; i < corridors.length; i += 1) {
    const cor = corridors[i];
    const fromP = state.sector.planets.find((p) => p.id === cor.fromId);
    const toP = state.sector.planets.find((p) => p.id === cor.toId);
    if (!fromP || !toP) continue;

    const mx = (fromP.x + toP.x) * 0.5 + 70;
    const my = (fromP.y + toP.y) * 0.5 - 55;

    ctx.save();
    if (cor.unlocked) {
      // Glowing golden Slipstream Corridor
      ctx.strokeStyle = 'rgba(241, 198, 101, 0.25)';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(fromP.x, fromP.y);
      ctx.quadraticCurveTo(mx, my, toP.x, toP.y);
      ctx.stroke();

      ctx.strokeStyle = '#f1c665';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([12, 8]);
      ctx.lineDashOffset = -state.time * 38;
      ctx.beginPath();
      ctx.moveTo(fromP.x, fromP.y);
      ctx.quadraticCurveTo(mx, my, toP.x, toP.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Corridor status pill positioned near inner third so it stays clearly framed
      const tPill = 0.34;
      const inv = 1 - tPill;
      const px = inv * inv * fromP.x + 2 * inv * tPill * mx + tPill * tPill * toP.x;
      const py = inv * inv * fromP.y + 2 * inv * tPill * my + tPill * tPill * toP.y;
      const text = `✦ ${cor.label.toUpperCase()} (-45% Δv)`;
      ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
      const tw = ctx.measureText(text).width + 16;
      ctx.fillStyle = 'rgba(28, 22, 12, 0.88)';
      ctx.fillRect(px - tw * 0.5, py - 11, tw, 20);
      ctx.strokeStyle = '#f1c665';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(px - tw * 0.5, py - 11, tw, 20);
      ctx.fillStyle = '#ffe599';
      ctx.textAlign = 'center';
      ctx.fillText(text, px, py + 3);
    } else {
      ctx.strokeStyle = 'rgba(130, 152, 196, 0.26)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(fromP.x, fromP.y);
      ctx.quadraticCurveTo(mx, my, toP.x, toP.y);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function renderDriftTrail(ctx, trail) {
  if (trail.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 1; i < trail.length; i += 1) {
    const p0 = trail[i - 1];
    const p1 = trail[i];
    const ratio = i / trail.length;
    ctx.strokeStyle = p1.thrusting
      ? `rgba(246, 184, 72, ${ratio * 0.85})`
      : `rgba(56, 199, 184, ${ratio * 0.62})`;
    ctx.lineWidth = 1.4 + ratio * 3.2;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
  }
  ctx.restore();
}

function renderTrajectoryPreview(ctx, points) {
  if (!points || points.length < 2) return;
  ctx.save();
  for (let i = 1; i < points.length; i += 1) {
    const ratio = 1 - i / points.length;
    ctx.strokeStyle = `rgba(114, 232, 188, ${ratio * 0.65})`;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(points[i - 1].x, points[i - 1].y);
    ctx.lineTo(points[i].x, points[i].y);
    ctx.stroke();
  }
  const end = points[points.length - 1];
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(114, 232, 188, 0.72)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(end.x, end.y, 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function renderSpectrometerWaves(ctx, waves) {
  for (let i = 0; i < waves.length; i += 1) {
    const w = waves[i];
    ctx.save();
    ctx.strokeStyle = `rgba(56, 224, 206, ${w.life * 0.88})`;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
    ctx.stroke();

    if (w.radius > 28) {
      ctx.strokeStyle = `rgba(241, 198, 101, ${w.life * 0.55})`;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.radius - 16, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function renderScanReadoutCard(ctx, ro) {
  ctx.save();
  const w = 276;
  const h = 92;
  const rx = ro.x - w * 0.5;
  const ry = ro.y - h - 10;

  // Connector stem
  ctx.strokeStyle = '#38c7b8';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(ro.x, ro.y + 12);
  ctx.lineTo(ro.x, ry + h);
  ctx.stroke();

  ctx.fillStyle = 'rgba(13, 20, 38, 0.94)';
  ctx.fillRect(rx, ry, w, h);
  ctx.strokeStyle = '#38c7b8';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(rx, ry, w, h);

  // Mini spectral waveform bars
  const barX = rx + w - 72;
  const barBaseY = ry + 38;
  for (let i = 0; i < ro.peaks.length; i += 1) {
    const bh = ro.peaks[i] * 24;
    ctx.fillStyle = i % 2 === 0 ? '#38c7b8' : '#f1c665';
    ctx.fillRect(barX + i * 8, barBaseY - bh, 5, bh);
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#38c7b8';
  ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
  ctx.fillText('SPECTRAL LOCK', rx + 12, ry + 18);

  ctx.fillStyle = '#fbf4e4';
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.fillText(ro.title, rx + 12, ry + 37);

  ctx.fillStyle = '#c9bc9c';
  ctx.font = '12px "Trebuchet MS", sans-serif';
  ctx.fillText(ro.subtitle, rx + 12, ry + 56);

  ctx.fillStyle = '#f1c665';
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.fillText(ro.effectHint, rx + 12, ry + 76);
  ctx.restore();
}
