/**
 * Voyage Ledger / Expedition Complete screen:
 * displays mapped worlds gallery, collected relic specimens, installed modules,
 * expedition rank medal, and the New Expedition trigger.
 */

export function renderVoyageLedger(ctx, state, width, height) {
  ctx.save();

  // Warm archival dark-indigo parchment wash
  const bg = ctx.createRadialGradient(width * 0.5, height * 0.35, 30, width * 0.5, height * 0.5, 680);
  bg.addColorStop(0, '#222f52');
  bg.addColorStop(1, '#0d1324');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const cardW = 920;
  const cardH = 620;
  const cx = (width - cardW) * 0.5;
  const cy = (height - cardH) * 0.5 + 10;

  ctx.fillStyle = 'rgba(14, 21, 40, 0.95)';
  ctx.fillRect(cx, cy, cardW, cardH);
  ctx.strokeStyle = '#f1c665';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(cx, cy, cardW, cardH);
  ctx.strokeStyle = 'rgba(200, 146, 56, 0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(cx + 8, cy + 8, cardW - 16, cardH - 16);

  // Header Badge
  ctx.textAlign = 'center';
  ctx.fillStyle = '#38c7b8';
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.fillText('EXPEDITION ARCHIVE · VOYAGE LEDGER', width * 0.5, cy + 38);

  ctx.fillStyle = '#fbf4e4';
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.fillText('HELIOLABE: THE BRASS ORRERY', width * 0.5, cy + 72);

  ctx.fillStyle = '#c9bc9c';
  ctx.font = '14px "Trebuchet MS", sans-serif';
  ctx.fillText(
    state.endReason || 'Survey Charter Active — Cartography Telemetry Sealed',
    width * 0.5,
    cy + 98,
  );

  // Rank Medal & Score Banner
  const { rankLetter, rankTitle } = computeVoyageRank(state);
  drawRankMedallion(ctx, cx + 115, cy + 195, rankLetter, rankTitle, state.score);

  // Resource Summary Metrics Row
  const metrics = [
    { label: 'TOTAL SCORE', val: `${state.score}`, color: '#f1c665' },
    { label: 'WORLDS MAPPED', val: `${state.sector.planets.filter((p) => p.surveyed).length}/${state.sector.planets.length}`, color: '#58d48c' },
    { label: 'FUEL Δv LEFT', val: `${Math.round(state.resources.fuel)} Δv`, color: '#38c7b8' },
    { label: 'DAYS ELAPSED', val: `${Math.round(state.resources.days)}/${state.resources.maxDays}`, color: '#6bb4f2' },
    { label: 'HULL INTEGRITY', val: `${Math.round(state.resources.hull)}%`, color: '#f6ebd2' },
  ];

  const mStartX = cx + 240;
  for (let i = 0; i < metrics.length; i += 1) {
    const m = metrics[i];
    const mx = mStartX + i * 130;
    const my = cy + 132;
    ctx.fillStyle = 'rgba(26, 37, 68, 0.85)';
    ctx.fillRect(mx, my, 120, 74);
    ctx.strokeStyle = 'rgba(200, 146, 56, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(mx, my, 120, 74);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#c9bc9c';
    ctx.font = 'bold 10px "Trebuchet MS", sans-serif';
    ctx.fillText(m.label, mx + 60, my + 24);
    ctx.fillStyle = m.color;
    ctx.font = 'bold 21px "Trebuchet MS", sans-serif';
    ctx.fillText(m.val, mx + 60, my + 54);
  }

  // Mapped Worlds Portrait Strip
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f1c665';
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillText('SURVEYED WORLDS & RELIC SPECIMENS', cx + 240, cy + 236);

  const featured = state.sector.planets
    .slice()
    .sort((a, b) => (b.surveyed ? 1 : 0) - (a.surveyed ? 1 : 0) || b.ringIndex - a.ringIndex)
    .slice(0, 4);

  for (let i = 0; i < featured.length; i += 1) {
    const p = featured[i];
    const wx = cx + 240 + i * 164;
    const wy = cy + 250;
    ctx.fillStyle = 'rgba(20, 30, 56, 0.9)';
    ctx.fillRect(wx, wy, 154, 142);
    ctx.strokeStyle = p.surveyed ? '#58d48c' : 'rgba(140, 158, 196, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(wx, wy, 154, 142);

    // Mini planet portrait
    const pg = ctx.createRadialGradient(wx + 70, wy + 40, 4, wx + 77, wy + 46, 26);
    pg.addColorStop(0, p.biome.highlightColor);
    pg.addColorStop(1, p.biome.secondaryColor);
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(wx + 77, wy + 46, 22, 0, Math.PI * 2);
    ctx.fill();
    if (p.biome.hasRings) {
      ctx.strokeStyle = p.biome.rimColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(wx + 77, wy + 46, 36, 9, -0.25, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbf4e4';
    ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
    ctx.fillText(p.name, wx + 77, wy + 90);

    ctx.fillStyle = p.surveyed ? '#58d48c' : '#c9bc9c';
    ctx.font = '11px "Trebuchet MS", sans-serif';
    ctx.fillText(p.surveyed ? p.specimenName : `Ring ${p.ringIndex} Uncharted`, wx + 77, wy + 110);

    ctx.fillStyle = '#f1c665';
    ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
    ctx.fillText(p.surveyed ? `+${p.dataReward} DATA` : 'PENDING', wx + 77, wy + 128);
  }

  // Installed Modules + Expedition Highlights Row
  ctx.textAlign = 'left';
  ctx.fillStyle = '#38c7b8';
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillText('INSTALLED VESSEL MODULES & LOG HIGHLIGHTS', cx + 44, cy + 422);

  for (let i = 0; i < 4; i += 1) {
    const mod = state.modules[i];
    const mx = cx + 44 + i * 212;
    const my = cy + 436;
    ctx.fillStyle = 'rgba(20, 30, 56, 0.85)';
    ctx.fillRect(mx, my, 200, 68);
    ctx.strokeStyle = mod ? mod.accent : 'rgba(130, 148, 186, 0.25)';
    ctx.lineWidth = 1.3;
    ctx.strokeRect(mx, my, 200, 68);
    ctx.fillStyle = mod ? mod.accent : '#7888a8';
    ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
    ctx.fillText(mod ? mod.name : 'Empty Module Bay', mx + 10, my + 24);
    ctx.fillStyle = '#c9bc9c';
    ctx.font = '10px "Trebuchet MS", sans-serif';
    ctx.fillText(mod ? mod.shortTag : 'Survey more worlds to equip', mx + 10, my + 46);
  }

  // Primary Action Buttons
  const btnY = cy + 538;
  drawLedgerButton(ctx, width * 0.5 - 230, btnY, 210, 46, 'NEW EXPEDITION [R]', '#f1c665', '#10172b');
  drawLedgerButton(ctx, width * 0.5 + 20, btnY, 210, 46, 'RETURN TO ORBIT [L]', '#1a2544', '#fbf4e4', '#38c7b8');

  ctx.restore();
}

function drawRankMedallion(ctx, cx, cy, letter, title, score) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(241, 198, 101, 0.14)';
  ctx.beginPath();
  ctx.arc(0, 0, 68, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f1c665';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.strokeStyle = '#38c7b8';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f1c665';
  ctx.font = 'bold 46px "Trebuchet MS", sans-serif';
  ctx.fillText(letter, 0, 15);

  ctx.fillStyle = '#fbf4e4';
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillText(title, 0, 92);

  ctx.fillStyle = '#38c7b8';
  ctx.font = '11px "Trebuchet MS", sans-serif';
  ctx.fillText(`${score} CHARTER PTS`, 0, 110);
  ctx.restore();
}

function drawLedgerButton(ctx, x, y, w, h, label, bgColor, textColor, borderColor = bgColor) {
  ctx.fillStyle = bgColor;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.8;
  ctx.strokeRect(x, y, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = textColor;
  ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
  ctx.fillText(label, x + w * 0.5, y + 28);
}

function computeVoyageRank(state) {
  const relics = state.resources.relics;
  if (relics >= 4 || state.score >= 1200) return { rankLetter: 'S', rankTitle: 'ARCH-CARTOGRAPHER' };
  if (relics >= 2 || state.score >= 700) return { rankLetter: 'A', rankTitle: 'GRAND NAVIGATOR' };
  if (relics >= 1 || state.score >= 350) return { rankLetter: 'B', rankTitle: 'ORRERY SURVEYOR' };
  return { rankLetter: 'C', rankTitle: 'SOLAR CADET' };
}
