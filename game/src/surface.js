// Down on the ground: the rover on the shelf ice, the primary hanging over the ridge, the sites
// ahead with the walk to each, and the tracks it came in on.
import { PALETTE, MONO_STACK, FONT_STACK } from './config.js';
import { text, hairline, starfield, panel, roundRect, hexAlpha, measure, siteMark, beam, rover, lighten, darken } from './art.js';
import { siteDefinition } from './galaxy.js';
import { makeRng } from './rng.js';

export const HORIZON = 342;

export function drawSurface(ctx, mission, state, view = {}) {
  const { time = 0 } = view;
  const { planet: world, site, sites = [] } = state;
  const rng = makeRng(world.id.length * 7919 + Math.round(world.radius * 31) + Math.round(world.orbit));

  drawSky(ctx, world, rng);
  drawPrimary(ctx, world, time);
  drawRidges(ctx, world, rng);
  drawGround(ctx, world, rng);
  drawLander(ctx, world);
  drawTracks(ctx, world);
  drawSites(ctx, sites, time, world);
  drawRover(ctx, time);

  // Where we stand.
  text(ctx, site ? site.name : `${world.id} SURFACE`, 62, 112, { size: 9, color: PALETTE.dim, font: MONO_STACK, spacing: 2.6 });
  text(ctx, `${world.id} · ${world.kindLabel.toUpperCase()}`, 62, 140, {
    size: 25, color: PALETTE.ink, font: FONT_STACK, weight: 600, spacing: 0.4,
  });
  const gravity = (0.28 + ((world.radius * 7) % 9) / 14).toFixed(2);
  text(ctx, `GRAVITY ${gravity} g · SUNLIGHT ${(0.18 + (world.orbit % 9) / 26).toFixed(2)} EARTH`, 62, 159, {
    size: 8.6, color: PALETTE.faint, font: MONO_STACK, spacing: 1.4,
  });
  hairline(ctx, 62, 168, 330, 168, 'rgba(120, 150, 190, 0.2)');

  // Horizon measurement, the way a survey camera stamps a frame.
  hairline(ctx, 40, HORIZON + 1, 896, HORIZON + 1, hexAlpha(lighten(world.hue, 0.45), 0.22), 1);
  text(ctx, 'HORIZON 0°', 62, HORIZON + 18, { size: 7.6, color: 'rgba(150, 178, 210, 0.45)', font: MONO_STACK, spacing: 1.4 });
  text(ctx, 'SCALE 120 M', 780, HORIZON + 18, { size: 7.6, align: 'right', color: 'rgba(150, 178, 210, 0.45)', font: MONO_STACK, spacing: 1.4 });
  hairline(ctx, 700, HORIZON + 13, 780, HORIZON + 13, 'rgba(150, 178, 210, 0.35)', 1);
}

function drawSky(ctx, world, rng) {
  const sky = ctx.createLinearGradient(0, 84, 0, HORIZON);
  sky.addColorStop(0, '#04060c');
  sky.addColorStop(0.45, '#070d18');
  sky.addColorStop(0.78, hexAlpha(darken(world.hue, 0.62), 0.55));
  sky.addColorStop(1, hexAlpha(world.hue, 0.34));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 84, 1280, HORIZON - 84);
  ctx.save();
  ctx.globalAlpha = 0.9;
  starfield(ctx, 1280, 400, 5150, { count: 240, brightest: 2 });
  ctx.restore();
  // Airglow right at the limb.
  const glow = ctx.createLinearGradient(0, HORIZON - 70, 0, HORIZON);
  glow.addColorStop(0, hexAlpha(lighten(world.hue, 0.2), 0));
  glow.addColorStop(1, hexAlpha(lighten(world.hue, 0.25), 0.3));
  ctx.fillStyle = glow;
  ctx.fillRect(0, HORIZON - 70, 1280, 70);
}

/** The world overhead: bands, a terminator, a ring cast on the globe, and a small moon beside it. */
function drawPrimary(ctx, world) {
  const cx = 712;
  const cy = 196;
  const r = 118;
  const gas = world.kind === 'gas' || world.kind === 'ocean';
  const ground = world.kind === 'ice' ? '#bcd8e4' : world.hue;

  ctx.save();
  const halo = ctx.createRadialGradient(cx, cy, r * 0.92, cx, cy, r * 1.5);
  halo.addColorStop(0, hexAlpha(ground, 0.22));
  halo.addColorStop(1, hexAlpha(ground, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.5, 0, Math.PI * 2);
  ctx.fill();

  drawRingSystem(ctx, cx, cy, r, ground, true);
  drawGlobe(ctx, cx, cy, r, ground, gas);
  drawRingSystem(ctx, cx, cy, r, ground, false);

  // Ring shadow across the globe.
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 0.5, 0, Math.PI * 2);
  ctx.clip();
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = darken(ground, 0.6);
  ctx.lineWidth = r * 0.07;
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.16, r * 1.28, r * 0.36, -0.4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // A moon, small and further off.
  const moonX = 452;
  const moonY = 146;
  const moonR = 13;
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
  const moon = ctx.createRadialGradient(moonX + 7, moonY - 6, 2, moonX, moonY, moonR);
  moon.addColorStop(0, '#dfe6ee');
  moon.addColorStop(0.6, '#9aa5b2');
  moon.addColorStop(1, '#3d4653');
  ctx.fillStyle = moon;
  ctx.fill();
  ctx.restore();
}

function drawGlobe(ctx, cx, cy, r, hue, gas) {
  const light = { x: cx + r * 0.55, y: cy - r * 0.45 };
  const body = ctx.createRadialGradient(light.x, light.y, r * 0.05, cx, cy, r * 1.05);
  body.addColorStop(0, lighten(hue, 0.4));
  body.addColorStop(0.35, hue);
  body.addColorStop(0.72, darken(hue, 0.4));
  body.addColorStop(1, darken(hue, 0.72));
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  if (gas) {
    for (let i = -5; i <= 5; i += 1) {
      const bandY = cy + (i / 5.6) * r;
      ctx.globalAlpha = i % 2 === 0 ? 0.22 : 0.13;
      ctx.fillStyle = i % 2 === 0 ? lighten(hue, 0.22) : darken(hue, 0.3);
      ctx.beginPath();
      ctx.ellipse(cx, bandY, r * 1.1, r * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = darken(hue, 0.42);
    ctx.beginPath();
    ctx.ellipse(cx + r * 0.28, cy + r * 0.34, r * 0.22, r * 0.1, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.globalAlpha = 0.3;
    ctx.strokeStyle = darken(hue, 0.45);
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2 + 0.6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * 0.2, cy + Math.sin(a) * r * 1.4);
      ctx.quadraticCurveTo(cx + Math.cos(a + 0.7) * r * 0.62, cy + Math.sin(a + 0.7) * r * 0.3, cx + Math.cos(a) * r * 1.2, cy + Math.sin(a) * r * 1.5);
      ctx.stroke();
    }
  }
  const night = ctx.createRadialGradient(light.x, light.y, r * 0.2, cx + r * 0.1, cy + r * 0.1, r * 1.35);
  night.addColorStop(0, 'rgba(2, 5, 10, 0)');
  night.addColorStop(0.55, 'rgba(2, 5, 10, 0.35)');
  night.addColorStop(1, 'rgba(1, 3, 7, 0.92)');
  ctx.globalAlpha = 1;
  ctx.fillStyle = night;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx, cy, r - 0.6, -1.5, 0.35);
  ctx.strokeStyle = hexAlpha(lighten(hue, 0.7), 0.5);
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function drawRingSystem(ctx, cx, cy, r, hue, back) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.4);
  const bands = [
    { r: r * 1.32, w: r * 0.09, a: 0.36 },
    { r: r * 1.5, w: r * 0.05, a: 0.26 },
    { r: r * 1.66, w: r * 0.026, a: 0.16 },
  ];
  for (const band of bands) {
    ctx.beginPath();
    ctx.strokeStyle = hexAlpha(lighten(hue, 0.55), band.a);
    ctx.lineWidth = band.w;
    if (back) ctx.ellipse(0, 0, band.r, band.r * 0.2, 0, Math.PI, Math.PI * 2);
    else ctx.ellipse(0, 0, band.r, band.r * 0.2, 0, 0, Math.PI);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRidges(ctx, world, rng) {
  const layers = [
    { y: HORIZON - 46, amp: 26, alpha: 0.55, step: 46, shade: 0.36 },
    { y: HORIZON - 20, amp: 16, alpha: 0.7, step: 30, shade: 0.5 },
    { y: HORIZON - 2, amp: 9, alpha: 0.86, step: 18, shade: 0.62 },
  ];
  layers.forEach((layer, index) => {
    const phase = rng.between(0, 6);
    const points = [];
    for (let x = 0; x <= 1280; x += layer.step) {
      const n = Math.sin(x * 0.0062 + phase) * layer.amp
        + Math.sin(x * 0.019 + phase * 2.3) * layer.amp * 0.4
        + Math.sin(x * 0.047 + phase) * layer.amp * 0.14;
      points.push({ x, y: layer.y + n });
    }
    ctx.beginPath();
    ctx.moveTo(0, HORIZON + 40);
    for (const p of points) ctx.lineTo(p.x, p.y);
    ctx.lineTo(1280, HORIZON + 40);
    ctx.closePath();
    const fill = ctx.createLinearGradient(0, layer.y - 30, 0, HORIZON + 30);
    fill.addColorStop(0, hexAlpha(darken(world.hue, layer.shade - 0.12), layer.alpha));
    fill.addColorStop(1, darken(world.hue, layer.shade + 0.16));
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.beginPath();
    points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = hexAlpha(lighten(world.hue, 0.35), 0.16 + index * 0.04);
    ctx.lineWidth = 1;
    ctx.stroke();
  });
}

function drawGround(ctx, world, rng) {
  const top = HORIZON + 1;
  const ground = ctx.createLinearGradient(0, top, 0, 720);
  ground.addColorStop(0, darken(world.hue, 0.3));
  ground.addColorStop(0.28, darken(world.hue, 0.44));
  ground.addColorStop(0.5, darken(world.hue, 0.52));
  ground.addColorStop(1, darken(world.hue, 0.66));
  ctx.fillStyle = ground;
  ctx.beginPath();
  ctx.moveTo(0, top);
  for (let x = 0; x <= 1280; x += 20) {
    ctx.lineTo(x, top + Math.sin(x * 0.014 + 1.2) * 3.2 + Math.sin(x * 0.033) * 1.6);
  }
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();

  // The primary's light across the plain, brighter under it.
  const wash = ctx.createRadialGradient(690, 360, 20, 620, 400, 520);
  wash.addColorStop(0, hexAlpha(lighten(world.hue, 0.25), 0.16));
  wash.addColorStop(0.55, hexAlpha(lighten(world.hue, 0.1), 0.05));
  wash.addColorStop(1, hexAlpha(lighten(world.hue, 0.1), 0));
  ctx.fillStyle = wash;
  ctx.fillRect(0, top, 1280, 720 - top);

  ctx.save();
  for (let i = 0; i < 700; i += 1) {
    const x = rng.between(0, 1280);
    const t = rng.next();
    const y = top + 4 + t * t * 168;
    ctx.globalAlpha = 0.05 + rng.next() * 0.07;
    ctx.fillStyle = rng.next() > 0.5 ? lighten(world.hue, 0.3) : darken(world.hue, 0.6);
    ctx.fillRect(x, y, 1 + t * 2.4, 0.8 + t * 1.6);
  }
  ctx.restore();

  for (let i = 0; i < 12; i += 1) {
    const cx = rng.between(20, 1260);
    const t = rng.next();
    const cy = top + 24 + t * t * 140;
    const cr = 8 + t * 26;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, cr, cr * 0.26, 0, 0, Math.PI * 2);
    ctx.fillStyle = darken(world.hue, 0.5);
    ctx.globalAlpha = 0.35;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, cy, cr, cr * 0.28, 0, Math.PI, Math.PI * 2);
    ctx.strokeStyle = hexAlpha(lighten(world.hue, 0.32), 0.22);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
}

function drawTracks(ctx, world) {
  ctx.save();
  for (const side of [-1, 1]) {
    const y0 = 540 + side * 9;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(96, y0 - 12, 186, y0 + 8, 240, 524 + side * 8);
    ctx.strokeStyle = hexAlpha(darken(world.hue, 0.74), 0.45);
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = hexAlpha(lighten(world.hue, 0.22), 0.14);
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  // Pressure ridges pressed into the ice between the furrows.
  for (let i = 1; i < 12; i += 1) {
    const t = i / 12;
    const x = t * 238;
    const y = 532 - Math.sin(t * 3.1) * 8;
    hairline(ctx, x - 4, y, x + 4, y - 2, hexAlpha(darken(world.hue, 0.7), 0.3), 1.2);
  }
  ctx.restore();
}

function drawSites(ctx, sites, time, world) {
  const spots = [
    { x: 556, y: 502, scale: 1.42 },
    { x: 686, y: 478, scale: 1.2 },
    { x: 798, y: 460, scale: 1.02 },
  ];
  sites.slice(0, 3).forEach((entry, index) => {
    const spot = spots[index];
    const height = drawStructure(ctx, spot.x, spot.y, spot.scale, entry, time);
    const def = siteDefinition(entry.site.kind);
    const color = entry.done ? 'rgba(150, 170, 190, 0.7)' : def.color;
    const top = spot.y - height;
    // Labels sit on one annotation rail above the ridge, each on a leader down to its site.
    const railY = 292 + index * 24;
    const labelX = spot.x + 11;
    const align = 'left';
    hairline(ctx, spot.x, railY + 12, spot.x, top - 6, hexAlpha(color, 0.35), 1, [3, 4]);
    siteMark(ctx, spot.x, railY + 4, entry.site.kind, { size: 4.6, color });
    text(ctx, entry.site.name, labelX, railY + 8, {
      size: 8.8, align, color: entry.done ? PALETTE.faint : PALETTE.ink, font: MONO_STACK, spacing: 0.8,
    });
    text(ctx, entry.done ? 'SURVEYED' : `${entry.distance} M · +${entry.site.amount} ${entry.site.res.toUpperCase()}`, labelX, railY + 20, {
      size: 8, align, color: entry.done ? PALETTE.faint : color, font: MONO_STACK, spacing: 0.8,
    });
  });
}

function drawStructure(ctx, x, y, scale, entry, time) {
  const def = siteDefinition(entry.site.kind);
  const color = entry.done ? '#5c6b80' : def.color;
  const HEIGHT = { monolith: 92, shard: 92, wreck: 44, vent: 56, glacier: 40, spore: 34, relay: 92 };
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Light from the primary, over the right shoulder.
  const wash = ctx.createLinearGradient(-30, -92, 30, 2);
  wash.addColorStop(0, hexAlpha(lighten(color, 0.32), 0.34));
  wash.addColorStop(1, hexAlpha(darken(color, 0.25), 0.06));

  // A soft pool of its own colour, so the structure is not lost in the ground.
  const pool = ctx.createRadialGradient(0, -10, 2, 0, -10, 46);
  pool.addColorStop(0, hexAlpha(color, 0.16));
  pool.addColorStop(1, hexAlpha(color, 0));
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.arc(0, -10, 46, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 5, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(3, 6, 12, 0.45)';
  ctx.fill();

  if (entry.site.kind === 'monolith' || entry.site.kind === 'shard') {
    ctx.beginPath();
    ctx.moveTo(-8, 0); ctx.lineTo(-6, -58); ctx.lineTo(2, -64); ctx.lineTo(8, -46); ctx.lineTo(9, 0);
    ctx.closePath();
    ctx.fillStyle = wash;
    ctx.fill();
    ctx.strokeStyle = hexAlpha(color, 0.65);
    ctx.lineWidth = 1;
    ctx.stroke();
    hairline(ctx, 0, -58, 0, -14, hexAlpha(color, 0.35), 1);
  } else if (entry.site.kind === 'wreck') {
    ctx.beginPath();
    ctx.moveTo(-30, 0); ctx.lineTo(-14, -26); ctx.lineTo(14, -30); ctx.lineTo(30, -10); ctx.lineTo(16, 0);
    ctx.closePath();
    ctx.fillStyle = wash;
    ctx.fill();
    ctx.strokeStyle = hexAlpha(color, 0.7);
    ctx.stroke();
    hairline(ctx, -12, -24, 12, -8, hexAlpha(color, 0.45), 1.2);
    hairline(ctx, 4, -30, 8, -44, hexAlpha(color, 0.4), 1);
  } else if (entry.site.kind === 'relay') {
    hairline(ctx, 0, 0, 0, -56, '#1d2531', 3);
    ctx.beginPath();
    ctx.arc(0, -62, 11, 0.2, Math.PI - 0.2, true);
    ctx.strokeStyle = hexAlpha(color, 0.7);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    const pulse = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.1));
    ctx.beginPath();
    ctx.arc(0, -62, 20 + pulse * 12, 0, Math.PI * 2);
    ctx.strokeStyle = hexAlpha(color, 0.16 * (1 - pulse));
    ctx.lineWidth = 1;
    ctx.stroke();
  } else if (entry.site.kind === 'vent') {
    ctx.beginPath();
    ctx.moveTo(-20, 0); ctx.lineTo(-10, -30); ctx.lineTo(-2, -22); ctx.lineTo(8, -38); ctx.lineTo(20, 0);
    ctx.closePath();
    ctx.fillStyle = wash;
    ctx.fill();
    ctx.strokeStyle = hexAlpha(color, 0.7);
    ctx.stroke();
    const plume = ctx.createLinearGradient(0, -38, 0, -104);
    plume.addColorStop(0, hexAlpha(color, 0.4));
    plume.addColorStop(1, hexAlpha(color, 0));
    ctx.fillStyle = plume;
    ctx.beginPath();
    ctx.ellipse(2, -70, 12, 36, 0.08, 0, Math.PI * 2);
    ctx.fill();
  } else if (entry.site.kind === 'glacier') {
    // A shelf of ice standing on edge, its face cracked.
    ctx.beginPath();
    ctx.moveTo(-30, 0); ctx.lineTo(-26, -34); ctx.lineTo(-8, -40); ctx.lineTo(6, -30); ctx.lineTo(24, -36); ctx.lineTo(30, 0);
    ctx.closePath();
    ctx.fillStyle = wash;
    ctx.fill();
    ctx.strokeStyle = hexAlpha(color, 0.6);
    ctx.stroke();
    hairline(ctx, -18, 0, -14, -30, hexAlpha(color, 0.32), 1);
    hairline(ctx, 10, 0, 8, -30, hexAlpha(color, 0.24), 1);
  } else {
    ctx.beginPath();
    ctx.ellipse(0, -3, 22, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#212b3a';
    ctx.fill();
    for (let i = 0; i < 6; i += 1) {
      hairline(ctx, -14 + i * 5.4, -5, -18 + i * 6.4, -18 - (i % 2) * 7, hexAlpha(color, 0.6), 1.2);
    }
  }
  ctx.restore();
  return HEIGHT[entry.site.kind] * scale;
}

/** The descent stage the rover came down on: a mast, three legs, a lamp still burning. */
function drawLander(ctx, world) {
  const x = 104;
  const y = 470;
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.ellipse(0, 0, 40, 7, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(3, 6, 12, 0.45)';
  ctx.fill();
  for (const side of [-1, 1]) {
    hairline(ctx, side * 22, 0, side * 10, -26, '#586577', 2);
  }
  roundRect(ctx, -24, -46, 48, 22, 3);
  const body = ctx.createLinearGradient(0, -46, 0, -24);
  body.addColorStop(0, '#c9d5e3');
  body.addColorStop(1, '#6d7c8e');
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = 'rgba(8, 14, 24, 0.6)';
  ctx.lineWidth = 1;
  ctx.stroke();
  hairline(ctx, -6, -46, -6, -62, '#96a4b6', 1.6);
  ctx.beginPath();
  ctx.arc(-6, -66, 6, 0.2, Math.PI - 0.2, true);
  ctx.strokeStyle = '#c7d6e6';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  const lamp = ctx.createRadialGradient(16, -38, 0, 16, -38, 22);
  lamp.addColorStop(0, 'rgba(255, 214, 150, 0.5)');
  lamp.addColorStop(1, 'rgba(255, 214, 150, 0)');
  ctx.fillStyle = lamp;
  ctx.beginPath();
  ctx.arc(16, -38, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  text(ctx, 'DESCENT STAGE', x - 46, y + 22, { size: 7.4, color: PALETTE.faint, font: MONO_STACK, spacing: 1.4 });
}

function drawRover(ctx, time) {
  const x = 268;
  const y = 512;
  const sweep = 0.5 + 0.5 * Math.sin(time * 0.7);
  beam(ctx, x + 34, y - 12, -0.42 + sweep * 0.16, 300, 0.13, '#9ff0f6');
  beam(ctx, x + 34, y - 12, -0.05, 120, 0.1, '#9ff0f6');
  ctx.save();
  ctx.globalAlpha = 0.16;
  const dust = ctx.createRadialGradient(x - 40, y + 12, 2, x - 40, y + 12, 46);
  dust.addColorStop(0, '#cfd9e6');
  dust.addColorStop(1, 'rgba(200, 215, 230, 0)');
  ctx.fillStyle = dust;
  ctx.beginPath();
  ctx.arc(x - 40, y + 12, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  rover(ctx, x, y, 2.25, { heading: -0.04 });
  text(ctx, 'ROVER 1', x - 34, y + 52, { size: 8.4, color: PALETTE.cyan, font: MONO_STACK, spacing: 2 });
  text(ctx, 'KESTREL LANDER', x - 34, y + 64, { size: 7.6, color: PALETTE.faint, font: MONO_STACK, spacing: 1.4 });
}

export function surfaceCard(ctx, mission, state, x, y, w, h) {
  const { planet: world, site } = state;
  panel(ctx, x, y, w, h, { fill: 'rgba(7, 12, 21, 0.92)' });
  text(ctx, 'LANDER TELEMETRY', x + 14, y + 20, { size: 9, spacing: 2.2, color: PALETTE.faint, font: MONO_STACK });
  hairline(ctx, x + 14, y + 27, x + w - 14, y + 27, 'rgba(80, 106, 142, 0.4)');

  const rows = [
    ['SITE', site ? site.name : '—'],
    ['WORLD', `${world.id}`],
    ['CLASS', world.kindLabel.toUpperCase()],
    ['SUNLIGHT', `${(0.18 + (world.orbit % 9) / 26).toFixed(2)} EARTH`],
    ['WALK BACK', `${state.walkBack ?? 620} M`],
  ];
  rows.forEach(([label, value], index) => {
    const ry = y + 46 + index * 22;
    text(ctx, label, x + 14, ry, { size: 8.2, color: PALETTE.faint, font: MONO_STACK, spacing: 1.4 });
    text(ctx, value, x + w - 14, ry, { size: 9.6, align: 'right', color: PALETTE.ink, font: MONO_STACK });
  });
}
