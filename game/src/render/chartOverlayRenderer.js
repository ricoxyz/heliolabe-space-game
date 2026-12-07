/**
 * Sector Astrolabe Chart (4 Concentric Rings):
 * visualizes the full solar system, ring yield multipliers (1.0x -> 4.2x),
 * Fuel Δv vs Days comparison routes (Gravity Slingshot vs Direct Helio-Burn),
 * and interactive route execution.
 */

import { RING_TIERS } from '../world/rings.js';
import { evaluateRouteOptions } from '../systems/routePlanner.js';

export function renderSectorChartOverlay(ctx, state, width, height) {
  ctx.save();

  // Translucent indigo cartography backing
  const bg = ctx.createRadialGradient(width * 0.38, height * 0.5, 20, width * 0.38, height * 0.5, 560);
  bg.addColorStop(0, 'rgba(30, 44, 78, 0.96)');
  bg.addColorStop(1, 'rgba(11, 17, 32, 0.98)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const cx = width * 0.27;
  const cy = height * 0.53;
  const maxR = Math.min(width * 0.245, height * 0.375);
  const scale = maxR / 1840;

  // Draw 4 Concentric Ring Bands first
  const ringBadges = [];
  for (let i = RING_TIERS.length - 1; i >= 0; i -= 1) {
    const tier = RING_TIERS[i];
    const unlocked = state.unlockedRings.includes(tier.index);
    const rPx = tier.midRadius * scale;
    const outerPx = tier.outerRadius * scale;

    ctx.fillStyle = unlocked ? tier.washColor : 'rgba(18, 24, 42, 0.45)';
    ctx.beginPath();
    ctx.arc(cx, cy, outerPx, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = unlocked ? tier.accentColor : 'rgba(140, 158, 196, 0.32)';
    ctx.lineWidth = unlocked ? 2.2 : 1.4;
    if (!unlocked) ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    const badgeAngle = tier.index === 1 ? Math.PI * 0.5 : Math.PI * 0.72;
    ringBadges.push({
      x: cx + Math.cos(badgeAngle) * rPx,
      y: cy + Math.sin(badgeAngle) * rPx,
      tag: `${tier.code} · ×${tier.yieldMultiplier.toFixed(1)}${unlocked ? '' : ' 🔒'}`,
      unlocked,
      accentColor: tier.accentColor,
    });
  }

  // Helios-Prime Sun at chart center
  ctx.fillStyle = '#fff1be';
  ctx.beginPath();
  ctx.arc(cx, cy, 16, 0, Math.PI * 2);
  ctx.fill();

  // Slipstream Corridors on chart
  for (let i = 0; i < state.sector.corridors.length; i += 1) {
    const cor = state.sector.corridors[i];
    const fromP = state.sector.planets.find((p) => p.id === cor.fromId);
    const toP = state.sector.planets.find((p) => p.id === cor.toId);
    if (!fromP || !toP) continue;
    ctx.strokeStyle = cor.unlocked ? '#f1c665' : 'rgba(140, 160, 200, 0.25)';
    ctx.lineWidth = cor.unlocked ? 3 : 1.5;
    if (!cor.unlocked) ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(cx + fromP.x * scale, cy + fromP.y * scale);
    ctx.lineTo(cx + toP.x * scale, cy + toP.y * scale);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Target selection & Route Comparison Arcs (Slingshot vs Direct Burn)
  const target = state.sector.planets.find((p) => p.id === state.selectedTargetId) || state.sector.planets[0];
  const sx = cx + state.ship.x * scale;
  const sy = cy + state.ship.y * scale;
  const deferredLabels = [];
  if (target) {
    const tx = cx + target.x * scale;
    const ty = cy + target.y * scale;

    // Route A: Curved Gravity Slingshot (Teal)
    const ctrlX = (sx + tx) * 0.5 + (sy - ty) * 0.38;
    const ctrlY = (sy + ty) * 0.5 + (tx - sx) * 0.38;
    ctx.strokeStyle = '#38c7b8';
    ctx.lineWidth = state.routeStrategy === 'slingshot' ? 4 : 2.2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(ctrlX, ctrlY, tx, ty);
    ctx.stroke();

    // Route B: Direct Helio-Burn (Amber Gold)
    ctx.strokeStyle = '#f1c665';
    ctx.lineWidth = state.routeStrategy === 'burn' ? 4 : 2.2;
    ctx.setLineDash([8, 5]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);

    // Queue route labels to render ABOVE planets and ship diamond
    const slingX = 0.25 * sx + 0.5 * ctrlX + 0.25 * tx - 10;
    const slingY = 0.25 * sy + 0.5 * ctrlY + 0.25 * ty - 28;
    const chordDx = tx - sx;
    const chordDy = ty - sy;
    const chordLen = Math.max(1, Math.hypot(chordDx, chordDy));
    const perpX = -chordDy / chordLen;
    const perpY = chordDx / chordLen;
    const burnSign = perpY >= 0 ? 1 : -1;
    const burnX = (sx + tx) * 0.5 + perpX * burnSign * 26;
    const burnY = (sy + ty) * 0.5 + perpY * burnSign * 26;
    deferredLabels.push({ x: slingX, y: slingY, text: 'SLINGSHOT: LOW Δv', color: '#38c7b8' });
    deferredLabels.push({ x: burnX, y: burnY, text: 'HELIO-BURN: FAST DAYS', color: '#f1c665' });
  }

  // Plot planets on chart
  let selectedBadge = null;
  for (let i = 0; i < state.sector.planets.length; i += 1) {
    const p = state.sector.planets[i];
    const px = cx + p.x * scale;
    const py = cy + p.y * scale;
    const isSel = target && target.id === p.id;

    ctx.fillStyle = p.biome.primaryColor;
    ctx.beginPath();
    ctx.arc(px, py, isSel ? 9 : 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.surveyed ? '#58d48c' : (isSel ? '#ffffff' : p.biome.rimColor);
    ctx.lineWidth = isSel ? 2.5 : 1.4;
    ctx.stroke();

    if (isSel) {
      selectedBadge = { x: px, y: py + 22, name: p.name };
    }
  }

  // Plot Heliolabe IV ship diamond
  ctx.fillStyle = '#f6ebd2';
  ctx.strokeStyle = '#f1c665';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx, sy - 8);
  ctx.lineTo(sx + 7, sy);
  ctx.lineTo(sx, sy + 8);
  ctx.lineTo(sx - 7, sy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Draw Ring Yield Multiplier Badges, Route Labels, and Selected Planet Pill above planets & ship
  for (let i = 0; i < ringBadges.length; i += 1) {
    const b = ringBadges[i];
    ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
    const tw = ctx.measureText(b.tag).width + 14;
    ctx.fillStyle = 'rgba(13, 20, 38, 0.94)';
    ctx.fillRect(b.x - tw * 0.5, b.y - 10, tw, 18);
    ctx.strokeStyle = b.unlocked ? b.accentColor : '#6c7c9e';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(b.x - tw * 0.5, b.y - 10, tw, 18);
    ctx.fillStyle = b.unlocked ? b.accentColor : '#a3b3d1';
    ctx.textAlign = 'center';
    ctx.fillText(b.tag, b.x, b.y + 3);
  }

  ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  for (let i = 0; i < deferredLabels.length; i += 1) {
    const lbl = deferredLabels[i];
    drawChartCurvePill(ctx, lbl.x, lbl.y, lbl.text, lbl.color);
  }
  if (selectedBadge) {
    drawChartCurvePill(ctx, selectedBadge.x, selectedBadge.y, selectedBadge.name, '#ffffff');
  }

  // Right-side Strategic Route Comparison Panel (does not collide with top HUD or right log)
  drawRouteComparisonPanel(ctx, state, target, width);

  ctx.restore();
}

function drawChartCurvePill(ctx, x, y, text, borderColor) {
  const tw = ctx.measureText(text).width + 12;
  ctx.fillStyle = 'rgba(12, 18, 34, 0.9)';
  ctx.fillRect(x - tw * 0.5, y - 9, tw, 17);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x - tw * 0.5, y - 9, tw, 17);
  ctx.fillStyle = borderColor;
  ctx.fillText(text, x, y + 3);
}

function drawRouteComparisonPanel(ctx, state, target, width) {
  const panelW = 328;
  const panelH = 385;
  const px = width - panelW - 298;
  const py = 92;

  ctx.fillStyle = 'rgba(13, 20, 38, 0.94)';
  ctx.fillRect(px, py, panelW, panelH);
  ctx.strokeStyle = '#c89238';
  ctx.lineWidth = 2;
  ctx.strokeRect(px, py, panelW, panelH);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#f1c665';
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.fillText('ASTROLABE ROUTE PLANNER', px + 18, py + 26);

  if (!target) return;
  const plan = evaluateRouteOptions(state, target);

  ctx.fillStyle = '#fbf4e4';
  ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
  ctx.fillText(plan.targetName, px + 18, py + 52);

  ctx.fillStyle = '#c9bc9c';
  ctx.font = '12px "Trebuchet MS", sans-serif';
  ctx.fillText(
    `Ring ${plan.targetRing} · Reward Scale ${plan.yieldMultiplier.toFixed(1)}x · ${plan.ringUnlocked ? 'ACCESS OPEN' : 'LOCKED'}`,
    px + 18,
    py + 72,
  );

  // Slingshot Option Box
  drawOptionCard(
    ctx,
    px + 18,
    py + 92,
    panelW - 36,
    92,
    plan.slingshot,
    'Saves Δv Fuel via orbital gravity assist (+Days)',
    '#38c7b8',
    state.routeStrategy === 'slingshot',
    plan.ringUnlocked,
  );

  // Direct Burn Option Box
  drawOptionCard(
    ctx,
    px + 18,
    py + 196,
    panelW - 36,
    92,
    plan.burn,
    'High Δv burn cuts transit time (-Days)',
    '#f1c665',
    state.routeStrategy === 'burn',
    plan.ringUnlocked,
  );

  // Action hint / button
  const canLaunch = plan.ringUnlocked && (state.routeStrategy === 'burn' ? plan.burn.affordable : plan.slingshot.affordable);
  ctx.fillStyle = canLaunch ? '#f1c665' : 'rgba(110, 122, 150, 0.4)';
  ctx.fillRect(px + 18, py + 306, panelW - 36, 40);
  ctx.fillStyle = canLaunch ? '#10172b' : '#c9bc9c';
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    plan.ringUnlocked ? '[ENTER] EXECUTE SELECTED ROUTE' : 'SURVEY RING II WORLD TO UNLOCK',
    px + panelW * 0.5,
    py + 331,
  );

  ctx.fillStyle = '#c9bc9c';
  ctx.font = '11px "Trebuchet MS", sans-serif';
  ctx.fillText('Click any planet or press [1]/[2] to compare Fuel vs Days', px + panelW * 0.5, py + 368);
}

function drawOptionCard(ctx, x, y, w, h, opt, desc, accent, selected, ringUnlocked) {
  ctx.fillStyle = selected ? 'rgba(56, 199, 184, 0.14)' : 'rgba(22, 32, 58, 0.85)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = selected ? accent : 'rgba(200, 146, 56, 0.4)';
  ctx.lineWidth = selected ? 2.2 : 1.2;
  ctx.strokeRect(x, y, w, h);

  ctx.textAlign = 'left';
  ctx.fillStyle = accent;
  ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
  ctx.fillText(opt.label.toUpperCase(), x + 12, y + 24);

  ctx.fillStyle = '#fbf4e4';
  ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
  ctx.fillText(`-${opt.fuelCost} Δv FUEL   |   +${opt.dayCost} DAYS`, x + 12, y + 50);

  ctx.fillStyle = ringUnlocked ? '#c9bc9c' : '#eb6555';
  ctx.font = '11px "Trebuchet MS", sans-serif';
  ctx.fillText(ringUnlocked ? desc : 'Requires outer slipstream corridor unlock', x + 12, y + 74);
}
