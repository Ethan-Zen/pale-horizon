// Inside one system: a sun off the port bow, its worlds on their arcs, and the one world the
// next landing is on, called out with everything a sweep pinned to it.
import { PALETTE, MONO_STACK, FONT_STACK } from './config.js';
import { text, hairline, starfield, nebula, planet, ship, panel, bracket, roundRect, hexAlpha, measure, siteMark, beam } from './art.js';
import { allSites, siteDefinition } from './galaxy.js';

const STAR = { x: 150, y: 318 };
const BEARINGS = [-0.86, -0.34, 0.16, 0.66];

export function drawSystemView(ctx, mission, view) {
  const { time = 0, focus = null } = view;
  const system = mission.system;

  const bg = ctx.createLinearGradient(40, 84, 40, 540);
  bg.addColorStop(0, '#060a12');
  bg.addColorStop(1, '#04070d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 84, 1280, 456);
  starfield(ctx, 1280, 720, system.id * 977 + 3, { count: 420, brightest: 2.6 });
  nebula(ctx, 700, 210, 320, '#3f6294', 0.1);
  nebula(ctx, 420, 480, 260, '#6b4a7a', 0.07);

  // The chart's reading of the system, small and out of the way.
  text(ctx, `${system.name} · ${system.star} CLASS · ${system.starBlurb.toUpperCase()}`, 60, 108, {
    size: 8.6, color: 'rgba(140, 170, 205, 0.5)', font: MONO_STACK, spacing: 2.2,
  });
  hairline(ctx, 60, 116, 420, 116, 'rgba(120, 150, 190, 0.18)');

  drawStar(ctx, system, time);

  const placed = system.planets.map((world, index) => {
    const bearing = BEARINGS[index % BEARINGS.length];
    const rx = 292 + index * 168;
    return {
      planet: world,
      rx,
      ry: rx * 0.4,
      bearing,
      x: STAR.x + Math.cos(bearing) * rx,
      y: STAR.y + Math.sin(bearing) * rx * 0.4,
    };
  });

  // Orbits behind the worlds.
  placed.forEach((entry, index) => {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(STAR.x, STAR.y, entry.rx, entry.ry, 0, -1.15, 1.15);
    ctx.strokeStyle = `rgba(96, 130, 172, ${0.3 - index * 0.045})`;
    ctx.lineWidth = 1;
    if (index === placed.length - 1) ctx.setLineDash([3, 7]);
    ctx.stroke();
    if (index < 4) {
      const a = 1.02;
      text(ctx, `${(0.4 + index * 0.6).toFixed(1)} AU`, STAR.x + Math.cos(a) * entry.rx, STAR.y + Math.sin(a) * entry.ry + 12, {
        size: 7.2, align: 'center', color: 'rgba(130, 160, 195, 0.42)', font: MONO_STACK, spacing: 1.2,
      });
    }
    ctx.restore();
  });

  const focusEntry = placed.find((entry) => entry.planet.id === focus) || placed[0] || null;
  for (const entry of placed) {
    drawWorld(ctx, mission, system, entry, { time, focused: focusEntry && entry.planet.id === focusEntry.planet.id });
  }
  if (focusEntry) drawCallout(ctx, mission, system, focusEntry, time);

  drawDossier(ctx, mission, system);

  // Bottom-left instrument note.
  const known = allSites(system);
  const worked = known.filter(({ site }) => system.surveyed.has(site.name)).length;
  panel(ctx, 48, 452, 356, 74, { fill: 'rgba(7, 12, 21, 0.86)' });
  text(ctx, 'IN-SYSTEM PLOT', 64, 472, { size: 8.5, color: PALETTE.faint, font: MONO_STACK, spacing: 2.2 });
  text(ctx, `${system.planets.length} WORLDS · ${known.length} SITES · ${worked} WORKED`, 64, 494, {
    size: 11, color: PALETTE.ink, font: MONO_STACK, spacing: 0.8,
  });
  text(ctx, 'range rings 0.5 AU · ecliptic flattened 2.4×', 64, 512, { size: 8.5, color: PALETTE.faint, font: MONO_STACK });
}

const STAR_TEMP = { A: '8,200 K', G: '5,780 K', K: '4,600 K', M: '3,200 K', WD: '12,400 K', B: '7,400 K' };
const HAZARDS = ['NONE LOGGED', 'DEBRIS FIELD', 'FLARE CYCLE', 'GRAVEL BELT', 'ION WEATHER'];

/** A short read on the sun itself, top right of the plot where the sheet was empty. */
function drawDossier(ctx, mission, system) {
  const known = allSites(system);
  const worked = known.filter(({ site }) => system.surveyed.has(site.name)).length;
  const rows = [
    ['SURFACE TEMP', STAR_TEMP[system.star] || '—'],
    ['WORLDS', `${system.planets.length}`],
    ['SITES', `${known.length}`],
    ['WORKED', `${worked}`],
    ['HAZARD', HAZARDS[system.id % HAZARDS.length]],
  ];
  const x = 700;
  const y = 132;
  const w = 194;
  const h = 30 + rows.length * 17;
  panel(ctx, x, y, w, h, { fill: 'rgba(7, 12, 21, 0.82)', edge: 'rgba(120, 160, 205, 0.22)' });
  text(ctx, 'SUN DOSSIER', x + 12, y + 19, { size: 8.2, color: PALETTE.faint, font: MONO_STACK, spacing: 2 });
  rows.forEach(([label, value], index) => {
    const ry = y + 36 + index * 17;
    text(ctx, label, x + 12, ry, { size: 7.8, color: PALETTE.faint, font: MONO_STACK, spacing: 1.1 });
    text(ctx, value, x + w - 12, ry, { size: 8.6, align: 'right', color: PALETTE.dim, font: MONO_STACK, spacing: 0.6 });
  });
}

function drawStar(ctx, system, time) {
  const { x, y } = STAR;
  // Diffraction spikes first, so the disc sits on top of them.
  ctx.save();
  for (let i = 0; i < 4; i += 1) {
    const angle = (i / 4) * Math.PI * 2 + 0.2;
    const len = 120 + (i % 2) * 46;
    const grad = ctx.createLinearGradient(x, y, x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    grad.addColorStop(0, hexAlpha(system.starColor, 0.35));
    grad.addColorStop(1, hexAlpha(system.starColor, 0));
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.stroke();
  }
  const flare = ctx.createLinearGradient(x - 300, y, x + 340, y);
  flare.addColorStop(0, hexAlpha(system.starColor, 0));
  flare.addColorStop(0.45, hexAlpha(system.starColor, 0.16));
  flare.addColorStop(1, hexAlpha(system.starColor, 0));
  ctx.fillStyle = flare;
  ctx.fillRect(x - 300, y - 0.9, 640, 1.8);
  ctx.restore();

  const corona = ctx.createRadialGradient(x, y, 4, x, y, 74);
  corona.addColorStop(0, hexAlpha(system.starColor, 0.55));
  corona.addColorStop(0.45, hexAlpha(system.starColor, 0.12));
  corona.addColorStop(1, hexAlpha(system.starColor, 0));
  ctx.fillStyle = corona;
  ctx.beginPath();
  ctx.arc(x, y, 74, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(x, y, 19, 0, Math.PI * 2);
  ctx.fillStyle = '#fffdf7';
  ctx.fill();
  const pulse = 0.5 + 0.5 * Math.sin(time * 0.8);
  ctx.beginPath();
  ctx.arc(x, y, 19 + 3 + pulse * 2, 0, Math.PI * 2);
  ctx.strokeStyle = hexAlpha(system.starColor, 0.3);
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawWorld(ctx, mission, system, entry, options) {
  const { planet: world, x, y } = entry;
  const { focused } = options;
  const r = Math.max(15, world.radius * (world.kind === 'gas' ? 1.32 : 1.16));
  planet(ctx, x, y, r, {
    hue: world.hue,
    kind: world.kind,
    ring: world.ring,
    sun: { x: STAR.x, y: STAR.y },
    spin: entry.bearing,
  });

  if (world.moon) {
    const a = entry.bearing * 3.4 + 1.2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * (r + 16), y + Math.sin(a) * (r + 16) * 0.52, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#aeb9c8';
    ctx.fill();
  }

  // Name under the world, class under that: the label never sits on the planet.
  text(ctx, world.id, x, y + r + 20, {
    size: 10, align: 'center', color: focused ? PALETTE.ink : PALETTE.dim, font: MONO_STACK, spacing: 1.4, weight: focused ? 600 : 400,
  });
  text(ctx, `${world.kindLabel.toUpperCase()} · ${world.sites.length} SITE${world.sites.length === 1 ? '' : 'S'}`, x, y + r + 32, {
    size: 7.6, align: 'center', color: PALETTE.faint, font: MONO_STACK, spacing: 1.1,
  });

  if (focused) bracket(ctx, x - r - 11, y - r - 11, (r + 11) * 2, (r + 11) * 2, PALETTE.amber, 7, 1.2);
}

/** Everything pinned to the world the next landing is on, in one block clear of the other worlds. */
function drawCallout(ctx, mission, system, entry, time) {
  const { x, y } = entry;
  const r = Math.max(15, entry.planet.radius * (entry.planet.kind === 'gas' ? 1.32 : 1.16));
  const sites = entry.planet.sites;
  if (sites.length === 0) return;

  const boxW = 268;
  const boxH = 34 + sites.length * 34;
  const onLeft = x > 470;
  const boxX = onLeft ? x - r - 34 - boxW : Math.min(x + r + 34, 894 - boxW);
  const boxY = y - boxH / 2 - 6;
  const anchorX = onLeft ? x - r - 3 : x + r + 3;
  const boxEdge = onLeft ? boxX + boxW : boxX;

  hairline(ctx, anchorX, y, boxEdge, y, hexAlpha(PALETTE.amber, 0.45), 1, [4, 4]);
  ctx.beginPath();
  ctx.arc(anchorX, y, 2, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.amber;
  ctx.fill();

  panel(ctx, boxX, boxY, boxW, boxH, { fill: 'rgba(7, 12, 21, 0.92)', edge: hexAlpha(PALETTE.amber, 0.32) });
  text(ctx, 'LANDING CANDIDATES', boxX + 14, boxY + 20, { size: 8.4, color: PALETTE.faint, font: MONO_STACK, spacing: 2 });
  text(ctx, entry.planet.id, boxX + boxW - 14, boxY + 20, { size: 8.4, align: 'right', color: PALETTE.amber, font: MONO_STACK, spacing: 1.4 });

  sites.forEach((site, index) => {
    const def = siteDefinition(site.kind);
    const done = system.surveyed.has(site.name);
    const ry = boxY + 34 + index * 34;
    siteMark(ctx, boxX + 20, ry + 8, site.kind, { size: 5.4, color: def.color, alpha: done ? 0.5 : 1 });
    text(ctx, site.name, boxX + 34, ry + 11, {
      size: 9.4, color: done ? PALETTE.faint : PALETTE.ink, font: MONO_STACK, spacing: 0.4,
    });
    text(ctx, done ? 'WORKED' : `${def.label} · +${site.amount} ${site.res.toUpperCase()}`, boxX + 34, ry + 23, {
      size: 7.8, color: done ? PALETTE.faint : def.color, font: MONO_STACK, spacing: 1,
    });
  });

  // The cutter on station, its dish training on the chosen world.
  const sx = x + r + 44;
  const sy = y + r + 92 + Math.sin(time * 1.3) * 2;
  beam(ctx, sx - 16, sy - 4, Math.PI * 0.92, 120, 0.2, '#8fe3ea');
  ship(ctx, sx, sy, 0.56, { angle: -0.18, thrust: 0.35 });
  text(ctx, 'KESTREL', sx, sy + 20, { size: 7.6, align: 'center', color: PALETTE.cyan, font: MONO_STACK, spacing: 1.8 });
}

export function systemSiteList(ctx, mission, x, y, w, h) {
  const system = mission.system;
  const known = allSites(system);
  panel(ctx, x, y, w, h, { fill: 'rgba(7, 12, 21, 0.92)' });
  text(ctx, `${system.name} · SITES`, x + 14, y + 20, { size: 9, spacing: 2.2, color: PALETTE.faint, font: MONO_STACK });
  hairline(ctx, x + 14, y + 27, x + w - 14, y + 27, 'rgba(80, 106, 142, 0.4)');

  if (!system.scanned) {
    text(ctx, 'NO SWEEP ON RECORD', x + 14, y + 50, { size: 10, color: PALETTE.dim, font: MONO_STACK, spacing: 1.2 });
    return;
  }

  let ry = y + 40;
  for (const { planet: world, site } of known) {
    const def = siteDefinition(site.kind);
    const done = system.surveyed.has(site.name);
    if (ry + 44 > y + h) break;
    siteMark(ctx, x + 20, ry + 9, site.kind, { size: 5.6, color: def.color, alpha: done ? 0.5 : 1 });
    text(ctx, site.name, x + 34, ry + 12, {
      size: 10.2, color: done ? PALETTE.faint : PALETTE.ink, font: MONO_STACK, spacing: 0.4,
    });
    text(ctx, `${world.id} · ${def.label}`, x + 34, ry + 24, { size: 8.2, color: PALETTE.faint, font: MONO_STACK, spacing: 1 });
    if (done) {
      text(ctx, 'WORKED', x + w - 14, ry + 12, { size: 8, align: 'right', color: PALETTE.green, font: MONO_STACK, spacing: 1.4 });
    } else {
      text(ctx, `+${site.amount} ${site.res.toUpperCase()}`, x + w - 14, ry + 12, {
        size: 9, align: 'right', color: def.color, font: MONO_STACK, spacing: 0.6,
      });
      text(ctx, 'ready to land', x + w - 14, ry + 24, { size: 8, align: 'right', color: PALETTE.faint, font: MONO_STACK });
    }
    ry += 36;
    hairline(ctx, x + 14, ry - 10, x + w - 14, ry - 10, 'rgba(70, 94, 128, 0.16)');
  }
}
