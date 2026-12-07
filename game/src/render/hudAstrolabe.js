/**
 * Diegetic Brass-and-Enamel edge HUD (<= 20% screen perimeter).
 * Keeps 80%+ center starfield clear while rendering unmistakable resource figures,
 * active upgrade modules, contextual dock prompts, and the live Expedition Log.
 */

import { MODE_CHART, MODE_LEDGER, MODE_ORBIT, MODE_ROVER, SHIP_SPECS } from '../core/config.js';
import { getRingForRadius } from '../world/rings.js';

export function renderHudAstrolabe(ctx, state, width, height) {
  ctx.save();

  // Top-left Compact Title Cartouche
  const ring = getRingForRadius(Math.hypot(state.ship.x, state.ship.y));
  ctx.fillStyle = 'rgba(13, 20, 38, 0.88)';
  ctx.fillRect(16, 14, 232, 46);
  ctx.strokeStyle = '#c89238';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(16, 14, 232, 46);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#f1c665';
  ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
  ctx.fillText('HELIOLABE IV', 28, 34);
  ctx.fillStyle = '#38c7b8';
  ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
  ctx.fillText(`${ring.code} · ×${ring.yieldMultiplier.toFixed(1)} REWARD`, 28, 51);

  // Top-center Crisp Resource Strip (FUEL Δv, DAY CLOCK, HULL, RELICS, DATA)
  const stripX = 264;
  const stripW = 708;
  ctx.fillStyle = 'rgba(13, 20, 38, 0.88)';
  ctx.fillRect(stripX, 14, stripW, 46);
  ctx.strokeStyle = '#c89238';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(stripX, 14, stripW, 46);

  const res = state.resources;
  const items = [
    { label: 'FUEL Δv', val: `${Math.round(res.fuel)} / ${res.maxFuel}`, color: res.fuel < 22 ? '#eb6555' : '#f1c665' },
    { label: 'DAY CLOCK', val: `${Math.round(res.days)} / ${res.maxDays}`, color: '#6bb4f2' },
    { label: 'HULL', val: `${Math.round(res.hull)}%`, color: res.hull < 35 ? '#eb6555' : '#58d48c' },
    { label: 'RELICS', val: `${res.relics} / ${res.totalRelics}`, color: '#e996e8' },
    { label: 'DATA', val: `${res.data}`, color: '#fbf4e4' },
  ];

  const colW = stripW / items.length;
  for (let i = 0; i < items.length; i += 1) {
    const it = items[i];
    const cx = stripX + colW * i + colW * 0.5;
    if (i > 0) {
      ctx.strokeStyle = 'rgba(200, 146, 56, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(stripX + colW * i, 22);
      ctx.lineTo(stripX + colW * i, 52);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#c9bc9c';
    ctx.font = 'bold 10px "Trebuchet MS", sans-serif';
    ctx.fillText(it.label, cx, 29);
    ctx.fillStyle = it.color;
    ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
    ctx.fillText(it.val, cx, 50);
  }

  // Right-side Expedition Log Panel (present in Orbit, Rover, and Chart)
  if (state.mode !== MODE_LEDGER) {
    renderExpeditionLogPanel(ctx, state, width);
  }

  // Bottom-left Active Modules & Controls Bar
  if (state.mode !== MODE_LEDGER) {
    renderBottomControlsStrip(ctx, state, width, height);
  }

  ctx.restore();
}

function renderExpeditionLogPanel(ctx, state, width) {
  const panelW = 266;
  const px = width - panelW - 16;
  const py = 14;
  const entries = state.logEntries.slice(0, 6);
  const panelH = 44 + entries.length * 46;

  ctx.fillStyle = 'rgba(13, 20, 38, 0.90)';
  ctx.fillRect(px, py, panelW, panelH);
  ctx.strokeStyle = '#c89238';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(px, py, panelW, panelH);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#f1c665';
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.fillText('EXPEDITION LOG', px + 12, py + 23);

  ctx.fillStyle = '#38c7b8';
  ctx.font = 'bold 10px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${state.modules.length} MODS`, px + panelW - 12, py + 23);

  ctx.textAlign = 'left';
  for (let i = 0; i < entries.length; i += 1) {
    const e = entries[i];
    const ey = py + 38 + i * 46;
    ctx.strokeStyle = 'rgba(200, 146, 56, 0.2)';
    ctx.beginPath();
    ctx.moveTo(px + 10, ey);
    ctx.lineTo(px + panelW - 10, ey);
    ctx.stroke();

    const catColor = e.category === 'RELIC' ? '#58d48c'
      : e.category === 'ROUTE' ? '#f1c665'
      : e.category === 'UPGRADE' ? '#e996e8'
      : '#38c7b8';

    ctx.fillStyle = catColor;
    ctx.font = 'bold 10px "Trebuchet MS", sans-serif';
    ctx.fillText(`[D${String(e.day).padStart(2, '0')} · R${e.ring} · ${e.category}]`, px + 12, ey + 14);

    ctx.fillStyle = '#fbf4e4';
    ctx.font = '11px "Trebuchet MS", sans-serif';
    drawWrappedLine(ctx, e.text, px + 12, ey + 29, panelW - 24, 13);
  }
}

function renderBottomControlsStrip(ctx, state, width, height) {
  const y = height - 48;
  const nearbyPlanet = findDockablePlanet(state);

  // Contextual Action Badge above bottom strip when dockable in Orbit
  if (state.mode === MODE_ORBIT && nearbyPlanet) {
    const promptText = `[E] DEPLOY SURFACE ROVER ON ${nearbyPlanet.name.toUpperCase()}`;
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    const pw = ctx.measureText(promptText).width + 28;
    const bx = 18;
    const by = y - 42;
    ctx.fillStyle = 'rgba(22, 46, 48, 0.94)';
    ctx.fillRect(bx, by, pw, 32);
    ctx.strokeStyle = '#58d48c';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(bx, by, pw, 32);
    ctx.fillStyle = '#98f5be';
    ctx.textAlign = 'left';
    ctx.fillText(promptText, bx + 14, by + 20);
  } else if (state.mode === MODE_ROVER && state.rover) {
    const rv = state.rover;
    const nearRelic = Math.abs(rv.x - rv.relicX) < 58 && !rv.relicExtracted;
    const msg = nearRelic
      ? '[HOLD SPACE / E] CORE-DRILL RELIC OBELISK'
      : (rv.relicExtracted ? '[Q / ESC] LAUNCH BACK TO ORBITAL SHIP' : '[A/D] DRIVE ROVER   [W] JUMP-JET TO OBELISK');
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    const pw = ctx.measureText(msg).width + 28;
    ctx.fillStyle = 'rgba(13, 20, 38, 0.92)';
    ctx.fillRect(18, y - 42, pw, 32);
    ctx.strokeStyle = nearRelic ? '#38c7b8' : '#f1c665';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(18, y - 42, pw, 32);
    ctx.fillStyle = '#fbf4e4';
    ctx.textAlign = 'left';
    ctx.fillText(msg, 32, y - 22);
  }

  // Bottom bar background
  ctx.fillStyle = 'rgba(13, 20, 38, 0.88)';
  ctx.fillRect(16, y, width - 32, 34);
  ctx.strokeStyle = 'rgba(200, 146, 56, 0.65)';
  ctx.lineWidth = 1.3;
  ctx.strokeRect(16, y, width - 32, 34);

  const controlsText = state.mode === MODE_ROVER
    ? 'A/D Drive · W Jump-Jet · SPACE Drill Relic · Q Orbit · M Chart · L Ledger'
    : (state.mode === MODE_CHART
      ? 'Click Planet · 1 Slingshot / 2 Burn · ENTER Execute Route · M Close Chart'
      : 'W/↑ Thrust · A/D Turn · SPACE Spectrometer Scan · E Land Rover · M Sector Chart · L Ledger');

  ctx.textAlign = 'left';
  ctx.fillStyle = '#c9bc9c';
  ctx.font = '12px "Trebuchet MS", sans-serif';
  ctx.fillText(controlsText, 28, y + 21);

  // Active installed modules pills on bottom-right
  let pillX = width - 28;
  ctx.textAlign = 'right';
  for (let i = state.modules.length - 1; i >= 0; i -= 1) {
    const mod = state.modules[i];
    ctx.font = 'bold 10px "Trebuchet MS", sans-serif';
    const tw = ctx.measureText(mod.shortTag).width + 14;
    pillX -= tw;
    ctx.fillStyle = 'rgba(22, 32, 58, 0.95)';
    ctx.fillRect(pillX, y + 7, tw, 20);
    ctx.strokeStyle = mod.accent;
    ctx.lineWidth = 1.1;
    ctx.strokeRect(pillX, y + 7, tw, 20);
    ctx.fillStyle = mod.accent;
    ctx.textAlign = 'center';
    ctx.fillText(mod.shortTag, pillX + tw * 0.5, y + 20);
    pillX -= 8;
  }
}

export function findDockablePlanet(state) {
  const planets = state.sector.planets;
  for (let i = 0; i < planets.length; i += 1) {
    const p = planets[i];
    if (!state.unlockedRings.includes(p.ringIndex)) continue;
    const dist = Math.hypot(p.x - state.ship.x, p.y - state.ship.y);
    if (dist <= p.radius + SHIP_SPECS.dockDistance + 24) return p;
  }
  return null;
}

function drawWrappedLine(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let row = 0;
  for (let i = 0; i < words.length; i += 1) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y + row * lineH);
      line = words[i];
      row += 1;
      if (row >= 1) {
        // Clamp cleanly on 2nd line with ellipsis if needed
        let rem = words.slice(i).join(' ');
        while (ctx.measureText(rem).width > maxW && rem.length > 4) {
          rem = `${rem.slice(0, -4)}...`;
        }
        ctx.fillText(rem, x, y + row * lineH);
        return;
      }
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, y + row * lineH);
}
