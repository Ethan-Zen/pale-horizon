// The chart: a survey plot of the arm, the lanes between suns, and the course the ship means to
// fly. Everything is drawn from the mission's galaxy, so the map is the same map the rules use.
import { PALETTE, MONO_STACK, FONT_STACK, TUNING } from './config.js';
import {
  text, hairline, starfield, nebula, ship, panel, bracket, roundRect, hexAlpha, measure, ticks, siteMark,
} from './art.js';
import { allSites, siteDefinition } from './galaxy.js';

export const MAP = { x: 40, y: 84, w: 876, h: 456 };

export function drawChart(ctx, mission, view) {
  const { selected = null, hovered = null, route = null, time = 0, reachable = null } = view;
  const galaxy = mission.galaxy;

  // Backdrop: the arm, dust, and the stars behind it.
  const bg = ctx.createLinearGradient(MAP.x, MAP.y, MAP.x, MAP.y + MAP.h);
  bg.addColorStop(0, '#060a12');
  bg.addColorStop(0.55, '#080e19');
  bg.addColorStop(1, '#050810');
  ctx.fillStyle = bg;
  ctx.fillRect(MAP.x, MAP.y, MAP.w, MAP.h);
  starfield(ctx, 1280, 720, galaxy.seed + 11, { count: 520, brightest: 3.4 });
  nebula(ctx, MAP.x + MAP.w * 0.24, MAP.y + MAP.h * 0.28, 300, '#4d6fa8', 0.16);
  nebula(ctx, MAP.x + MAP.w * 0.72, MAP.y + MAP.h * 0.74, 340, '#7a4f7a', 0.13);
  nebula(ctx, MAP.x + MAP.w * 0.52, MAP.y + MAP.h * 0.46, 220, '#2f7f86', 0.1);

  drawGrid(ctx, galaxy, mission);

  // Lanes first, so suns sit on top of them.
  for (const lane of galaxy.lanes) {
    const traveled = mission.visited.has(lane.a) && mission.visited.has(lane.b);
    const nearA = galaxy.adjacency.get(mission.current).some((n) => n.to === lane.a || n.to === lane.b);
    const base = traveled ? 'rgba(132, 170, 208, 0.5)' : nearA ? 'rgba(108, 144, 182, 0.36)' : 'rgba(80, 110, 148, 0.24)';
    hairline(ctx, lane.ax, lane.ay, lane.bx, lane.by, base, traveled ? 1.15 : 0.9);
  }

  // The charter route the survey was flown on, kept faint under everything.
  const charter = planCourse(galaxy, galaxy.startId, galaxy.shardId);
  const CYCLE = { ids: charter ? charter.ids : [], fuel: 0, days: 0 };
  if (CYCLE.ids.length > 1) {
    ctx.save();
    ctx.strokeStyle = 'rgba(120, 150, 190, 0.16)';
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 8]);
    ctx.beginPath();
    CYCLE.ids.forEach((id, index) => {
      const sys = galaxy.byId.get(id);
      if (index === 0) ctx.moveTo(sys.x, sys.y);
      else ctx.lineTo(sys.x, sys.y);
    });
    ctx.stroke();
    ctx.restore();
  }

  // The plotted course: amber, dashed, with the fuel it costs.
  if (route && route.ids.length > 1) {
    ctx.save();
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 1.7;
    ctx.setLineDash([7, 5]);
    ctx.lineDashOffset = -time * 14;
    ctx.beginPath();
    route.ids.forEach((id, index) => {
      const sys = galaxy.byId.get(id);
      if (index === 0) ctx.moveTo(sys.x, sys.y);
      else ctx.lineTo(sys.x, sys.y);
    });
    ctx.stroke();
    ctx.restore();

    route.ids.slice(1).forEach((id) => {
      const sys = galaxy.byId.get(id);
      const from = galaxy.byId.get(route.ids[route.ids.indexOf(id) - 1]);
      const mx = (sys.x + from.x) / 2;
      const my = (sys.y + from.y) / 2;
      ctx.beginPath();
      ctx.arc(mx, my, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.amber;
      ctx.fill();
    });

    const first = galaxy.byId.get(route.ids[0]);
    const label = `COURSE · ${route.ids.length - 1} JUMPS · ${route.fuel} FUEL · ${route.days} DAYS`;
    const labelY = MAP.y + MAP.h - 16;
    const wLabel = measure(ctx, label, 9, 500, MONO_STACK, 1.1) + 16;
    const boxX = MAP.x + MAP.w - wLabel - 10;
    roundRect(ctx, boxX, labelY - 11, wLabel, 17, 2);
    ctx.fillStyle = 'rgba(10, 16, 26, 0.9)';
    ctx.fill();
    ctx.strokeStyle = hexAlpha(PALETTE.amber, 0.5);
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, label, boxX + 8, labelY + 1, { size: 9, color: PALETTE.amber, font: MONO_STACK, weight: 500, spacing: 1.1 });
  }

  for (const system of galaxy.systems) drawSystem(ctx, mission, system, {
    selected: selected === system.id,
    hovered: hovered === system.id,
    reachable: reachable ? reachable.has(system.id) : false,
    time,
  });

  drawShipMarker(ctx, mission, time);
  drawScale(ctx, galaxy);

  // Region names, set in the map like chart annotations.
  text(ctx, 'INNER ARM', MAP.x + 18, MAP.y + MAP.h - 18, { size: 9, color: 'rgba(120, 150, 190, 0.32)', font: MONO_STACK, spacing: 3.4 });
  text(ctx, 'THE QUIET', MAP.x + MAP.w * 0.47, MAP.y + 30, { size: 9, color: 'rgba(120, 150, 190, 0.32)', font: MONO_STACK, spacing: 3.4 });
  text(ctx, 'OUTER DARK', MAP.x + MAP.w - 150, MAP.y + MAP.h - 26, { size: 9, color: 'rgba(140, 120, 170, 0.42)', font: MONO_STACK, spacing: 3.4 });
}

function drawGrid(ctx, galaxy, mission) {
  const start = galaxy.byId.get(galaxy.startId);
  ctx.save();
  ctx.strokeStyle = 'rgba(84, 116, 158, 0.09)';
  ctx.lineWidth = 0.8;
  for (let r = 120; r < 560; r += 120) {
    ctx.beginPath();
    ctx.arc(start.x, start.y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    hairline(ctx, start.x, start.y, start.x + Math.cos(a) * 620, start.y + Math.sin(a) * 620, 'rgba(84, 116, 158, 0.07)', 0.8);
  }
  ctx.restore();
}

function drawSystem(ctx, mission, system, options) {
  const { selected, hovered, reachable, time } = options;
  const isCurrent = system.id === mission.current;
  const visited = mission.visited.has(system.id);
  const sites = allSites(system);
  const unworked = sites.filter(({ site }) => !system.surveyed.has(site.name));

  // Glow of the sun itself.
  const glowR = system.starSize * 4.6;
  const glow = ctx.createRadialGradient(system.x, system.y, 0, system.x, system.y, glowR);
  glow.addColorStop(0, hexAlpha(system.starColor, 0.5));
  glow.addColorStop(0.3, hexAlpha(system.starColor, 0.16));
  glow.addColorStop(1, hexAlpha(system.starColor, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(system.x, system.y, glowR, 0, Math.PI * 2);
  ctx.fill();

  // Reachable from here with the fuel aboard: a thin ring, the map's own answer.
  if (reachable) {
    ctx.beginPath();
    ctx.arc(system.x, system.y, system.starSize + 7.5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(120, 200, 210, 0.34)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(system.x, system.y, system.starSize, 0, Math.PI * 2);
  ctx.fillStyle = system.starColor;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(system.x, system.y, system.starSize * 0.55, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.85;
  ctx.fill();
  ctx.globalAlpha = 1;

  if (system.depot) {
    ctx.save();
    ctx.strokeStyle = 'rgba(159, 216, 138, 0.65)';
    ctx.lineWidth = 1;
    const d = system.starSize + 4.5;
    ctx.strokeRect(system.x - d, system.y - d, d * 2, d * 2);
    ctx.restore();
  }

  if (visited && !isCurrent) {
    ctx.beginPath();
    ctx.arc(system.x, system.y, system.starSize + 3.4, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(160, 196, 230, 0.35)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }

  if (system.shard) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 1.6);
    ctx.save();
    ctx.setLineDash([3, 4]);
    ctx.strokeStyle = hexAlpha('#e0709a', 0.55 + pulse * 0.3);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(system.x, system.y, system.starSize + 10 + pulse * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (selected || hovered) {
    const r = system.starSize + 13;
    bracket(ctx, system.x - r, system.y - r, r * 2, r * 2, selected ? PALETTE.amber : 'rgba(180, 210, 240, 0.6)', 7, 1.2);
  }

  // The name, and under it what is known: sites left, or that the return is empty.
  const labelY = system.y + system.starSize + 15;
  text(ctx, system.name, system.x, labelY, {
    size: 9.6, align: 'center', color: isCurrent ? PALETTE.ink : visited ? PALETTE.dim : PALETTE.faint,
    font: MONO_STACK, spacing: 1.5, weight: isCurrent ? 600 : 400,
  });
  if (system.scanned) {
    const count = unworked.length;
    const dotY = labelY + 8;
    if (count > 0) {
      for (let i = 0; i < Math.min(3, count); i += 1) {
        const kind = unworked[i] ? unworked[i].site.kind : 'wreck';
        const def = siteDefinition(kind);
        ctx.beginPath();
        ctx.arc(system.x - 8 + i * 6, dotY, 1.7, 0, Math.PI * 2);
        ctx.fillStyle = def.color;
        ctx.fill();
      }
      text(ctx, `${count}`, system.x + 12, dotY + 3.4, { size: 8, color: PALETTE.faint, font: MONO_STACK });
    }
  } else if (visited) {
    text(ctx, 'UNSWEPT', system.x, labelY + 9.6, { size: 7.4, align: 'center', color: 'rgba(120, 150, 190, 0.55)', font: MONO_STACK, spacing: 1.2 });
  }

  if (isCurrent) {
    const bob = Math.sin(time * 2.2) * 1.4;
    text(ctx, 'KESTREL', system.x, system.y - system.starSize - 26 + bob, {
      size: 8.4, align: 'center', color: PALETTE.cyan, font: MONO_STACK, spacing: 2,
    });
    hairline(ctx, system.x, system.y - system.starSize - 22 + bob, system.x, system.y - system.starSize - 8, hexAlpha(PALETTE.cyan, 0.5), 1);
  }
}

function drawShipMarker(ctx, mission, time) {
  const system = mission.galaxy.byId.get(mission.current);
  const orbit = 26 + Math.sin(time * 0.8) * 2;
  ctx.save();
  ctx.setLineDash([2, 5]);
  ctx.strokeStyle = 'rgba(95, 208, 214, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(system.x, system.y, orbit, orbit * 0.55, -0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const a = time * 0.55;
  const px = system.x + Math.cos(a) * orbit;
  const py = system.y + Math.sin(a) * orbit * 0.55 - 6;
  ship(ctx, px, py, 0.42, { angle: a + Math.PI / 2, thrust: 0.55 });
}

/** Scale bar and plot note, kept in the empty upper-left of the sheet. */
function drawScale(ctx, galaxy) {
  const start = galaxy.byId.get(galaxy.startId);
  const inner = galaxy.systems[1] || start;
  const span = Math.hypot(inner.x - start.x, inner.y - start.y);
  const barW = Math.max(56, span * 0.42);
  const x = MAP.x + 18;
  const y = MAP.y + 40;
  text(ctx, 'SURVEY PLOT · EQUAL-AREA', x, y - 12, { size: 8, color: 'rgba(130, 160, 195, 0.45)', font: MONO_STACK, spacing: 1.6 });
  hairline(ctx, x, y, x + barW, y, 'rgba(140, 170, 205, 0.45)', 1.2);
  hairline(ctx, x, y - 4, x, y + 4, 'rgba(140, 170, 205, 0.45)', 1);
  hairline(ctx, x + barW, y - 4, x + barW, y + 4, 'rgba(140, 170, 205, 0.45)', 1);
  text(ctx, '5 LY', x + barW + 8, y + 3.5, { size: 8.5, color: PALETTE.faint, font: MONO_STACK, spacing: 1 });
}

/** Shortest course by fuel between two systems: what the plot draws when a sun is picked. */
export function planCourse(galaxy, from, to) {
  if (from === to) return { ids: [from], fuel: 0, days: 0 };
  const dist = new Map([[from, 0]]);
  const prev = new Map();
  const queue = [from];
  const seen = new Set();
  while (queue.length > 0) {
    queue.sort((a, b) => (dist.get(a) ?? Infinity) - (dist.get(b) ?? Infinity));
    const id = queue.shift();
    if (seen.has(id)) continue;
    seen.add(id);
    if (id === to) break;
    for (const edge of galaxy.adjacency.get(id)) {
      const cost = (dist.get(id) ?? Infinity) + edge.fuel;
      if (cost < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, cost);
        prev.set(edge.to, id);
        queue.push(edge.to);
      }
    }
  }
  if (!prev.has(to) && to !== from) return null;
  const ids = [to];
  let cursor = to;
  while (cursor !== from) {
    cursor = prev.get(cursor);
    if (cursor === undefined) return null;
    ids.unshift(cursor);
  }
  const fuel = Math.round(dist.get(to) ?? 0);
  return { ids, fuel, days: (ids.length - 1) * TUNING.jumpDaysPerLane };
}

/** Systems one jump from here that the tank can pay for. */
export function reachableSet(galaxy, from, fuel) {
  const out = new Set([from]);
  for (const edge of galaxy.adjacency.get(from)) if (edge.fuel <= fuel) out.add(edge.to);
  return out;
}

export function drawLegend(ctx, x, y) {
  const rows = [
    { mark: 'star', label: 'SUN, SWEPT' },
    { mark: 'ring', label: 'VISITED' },
    { mark: 'diamond', label: 'SHARD SIGNAL' },
    { mark: 'square', label: 'FUEL CACHE' },
  ];
  rows.forEach((row, index) => {
    const ry = y + index * 16;
    if (row.mark === 'star') {
      ctx.beginPath();
      ctx.arc(x + 5, ry, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = '#ffe3b0';
      ctx.fill();
    } else if (row.mark === 'ring') {
      ctx.beginPath();
      ctx.arc(x + 5, ry, 4, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(160, 196, 230, 0.6)';
      ctx.lineWidth = 1;
      ctx.stroke();
    } else if (row.mark === 'diamond') {
      ctx.beginPath();
      ctx.moveTo(x + 5, ry - 4); ctx.lineTo(x + 9, ry); ctx.lineTo(x + 5, ry + 4); ctx.lineTo(x + 1, ry);
      ctx.closePath();
      ctx.strokeStyle = '#e0709a';
      ctx.lineWidth = 1;
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(159, 216, 138, 0.7)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 1.5, ry - 3.5, 7, 7);
    }
    text(ctx, row.label, x + 16, ry + 3.4, { size: 8, color: PALETTE.faint, font: MONO_STACK, spacing: 1.2 });
  });
}

export function drawHoverReadout(ctx, mission, system, options) {
  if (!system) return;
  const { x = 0, y = 0 } = options;
  const lane = mission.galaxy.adjacency.get(mission.current).find((n) => n.to === system.id);
  const lines = [];
  if (system.id === mission.current) lines.push('DOCKED HERE');
  else if (lane) lines.push(lane.fuel <= mission.fuel ? `JUMP READY · ${lane.fuel} FUEL · ${lane.days} DAYS` : `SHORT ${lane.fuel - mission.fuel} FUEL`);
  else lines.push('NO DIRECT LANE');
  const course = planCourse(mission.galaxy, mission.current, system.id);
  if (course && course.ids.length > 2) lines.push(`COURSE ${course.ids.length - 1} JUMPS · ${course.fuel} FUEL`);
  const w = 250;
  const h = 18 + lines.length * 15;
  const px = Math.min(x + 14, MAP.x + MAP.w - w - 8);
  const py = Math.min(y + 12, MAP.y + MAP.h - h - 8);
  panel(ctx, px, py, w, h, { fill: 'rgba(6, 11, 19, 0.94)', edge: 'rgba(120, 160, 205, 0.35)' });
  text(ctx, system.name, px + 10, py + 15, { size: 11, color: PALETTE.ink, font: MONO_STACK, weight: 600, spacing: 1 });
  lines.forEach((line, index) => {
    text(ctx, line, px + 10, py + 29 + index * 15, { size: 9, color: PALETTE.cyan, font: MONO_STACK, spacing: 0.6 });
  });
}

export function drawSiteIndex(ctx, mission, x, y, w) {
  const known = [];
  for (const system of mission.galaxy.systems) {
    if (!system.scanned) continue;
    for (const entry of allSites(system)) {
      known.push({ system, ...entry, done: system.surveyed.has(entry.site.name) });
    }
  }
  text(ctx, `SITES ON RECORD · ${known.length}`, x, y, { size: 8.5, color: PALETTE.faint, font: MONO_STACK, spacing: 1.8 });
  return known;
}
