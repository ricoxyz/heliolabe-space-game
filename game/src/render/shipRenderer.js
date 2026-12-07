/**
 * Original ship silhouette renderer for HELIOLABE IV:
 * a brass-and-ceramic solar-sail survey vessel with swept golden sails,
 * rotating astrolabe gyroscope ring, and glowing thrust plumes.
 */

export function renderSurveyShip(ctx, state) {
  const ship = state.ship;

  // Render exhaust & RCS particles behind the vessel
  for (let i = 0; i < ship.particles.length; i += 1) {
    const pt = ship.particles[i];
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = alpha * 0.9;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.heading);
  ctx.scale(1.22, 1.22);

  // Active main engine thrust plume cone
  if (ship.thrusting) {
    const flicker = 1 + 0.18 * Math.sin(state.time * 42);
    const plumeGrad = ctx.createLinearGradient(-16, 0, -68 * flicker, 0);
    plumeGrad.addColorStop(0, 'rgba(255, 250, 220, 0.98)');
    plumeGrad.addColorStop(0.45, 'rgba(246, 178, 68, 0.92)');
    plumeGrad.addColorStop(1, 'rgba(229, 105, 55, 0)');
    ctx.fillStyle = plumeGrad;
    ctx.beginPath();
    ctx.moveTo(-16, -7.5);
    ctx.lineTo(-68 * flicker, 0);
    ctx.lineTo(-16, 7.5);
    ctx.closePath();
    ctx.fill();
  } else if (ship.retro) {
    ctx.fillStyle = 'rgba(56, 199, 184, 0.85)';
    ctx.beginPath();
    ctx.moveTo(18, -4);
    ctx.lineTo(36, -8);
    ctx.lineTo(24, 0);
    ctx.lineTo(36, 8);
    ctx.lineTo(18, 4);
    ctx.closePath();
    ctx.fill();
  }

  // Swept Golden-Brass Solar Sail Wings (unmistakable silhouette)
  const sailGrad = ctx.createLinearGradient(-12, -28, 10, 28);
  sailGrad.addColorStop(0, '#f7d87c');
  sailGrad.addColorStop(0.5, '#d29335');
  sailGrad.addColorStop(1, '#f7d87c');

  ctx.fillStyle = sailGrad;
  ctx.strokeStyle = '#fff0c2';
  ctx.lineWidth = 1.4;

  // Port sail wing
  ctx.beginPath();
  ctx.moveTo(4, -5);
  ctx.quadraticCurveTo(-8, -26, -22, -30);
  ctx.lineTo(-15, -7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Starboard sail wing
  ctx.beginPath();
  ctx.moveTo(4, 5);
  ctx.quadraticCurveTo(-8, 26, -22, 30);
  ctx.lineTo(-15, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sail rigging struts
  ctx.strokeStyle = '#78511b';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(2, -5);
  ctx.lineTo(-19, -27);
  ctx.moveTo(2, 5);
  ctx.lineTo(-19, 27);
  ctx.stroke();

  // Rotating brass astrolabe gyroscope ring mid-hull
  ctx.save();
  ctx.rotate(state.time * 1.4);
  ctx.strokeStyle = 'rgba(241, 198, 101, 0.86)';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.ellipse(0, 0, 12, 8.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Ceramic-ivory elongated hull spine
  ctx.fillStyle = '#f6ebd2';
  ctx.strokeStyle = '#9c6c24';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(24, 0);
  ctx.lineTo(6, -6.5);
  ctx.lineTo(-16, -5);
  ctx.lineTo(-19, 0);
  ctx.lineTo(-16, 5);
  ctx.lineTo(6, 6.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Enamel-teal survey bridge canopy
  ctx.fillStyle = '#38c7b8';
  ctx.beginPath();
  ctx.ellipse(8, 0, 6.5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#dffcf7';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // Forward brass spectrometer needle
  ctx.strokeStyle = '#f1c665';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(23, 0);
  ctx.lineTo(31, 0);
  ctx.stroke();

  ctx.restore();
}
