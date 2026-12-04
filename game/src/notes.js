// Field notes: the page the survey writes itself, every worked site on one sheet with what it
// gave up, next to the last find written out in full.
import { PALETTE, MONO_STACK, FONT_STACK } from './config.js';
import { text, panel, hairline, roundRect, hexAlpha, measure, siteMark, wrap } from './art.js';
import { allSites, siteDefinition } from './galaxy.js';
import { drawChart } from './chart.js';

export function drawNotes(ctx, mission, view = {}) {
  // The chart, pushed back behind the page.
  ctx.save();
  ctx.globalAlpha = 0.34;
  drawChart(ctx, mission, { time: 0.5, selected: mission.current, route: null });
  ctx.restore();
  ctx.fillStyle = 'rgba(4, 7, 12, 0.72)';
  ctx.fillRect(0, 0, 1280, 720);

  const x = 60;
  const y = 86;
  const w = 1160;
  const h = 576;
  panel(ctx, x, y, w, h, { fill: 'rgba(8, 13, 22, 0.94)', edge: 'rgba(130, 168, 210, 0.3)' });

  // Masthead.
  text(ctx, 'FIELD NOTES', x + 28, y + 40, { size: 21, weight: 700, spacing: 5, color: PALETTE.ink });
  text(ctx, `CYCLE ${String(mission.day).padStart(2, '0')} · ${mission.system.name} · KESTREL ${'MF-2214'}`, x + 28, y + 60, {
    size: 9.5, color: PALETTE.faint, font: MONO_STACK, spacing: 2,
  });
  hairline(ctx, x + 28, y + 74, x + w - 28, y + 74, 'rgba(90, 120, 160, 0.4)');

  const stats = [
    ['SITES WORKED', `${mission.sitesSurveyed}`, PALETTE.ink],
    ['WORTH', `${mission.worth} cr`, PALETTE.amber],
    ['PROBES LEFT', `${mission.probes}`, mission.probes ? PALETTE.ink : PALETTE.magenta],
    ['SHARD KEYS', `${mission.keys}/3`, PALETTE.ink],
  ];
  stats.forEach(([label, value, color], index) => {
    const sx = x + 28 + index * 168;
    text(ctx, label, sx, y + 96, { size: 8, color: PALETTE.faint, font: MONO_STACK, spacing: 1.8 });
    text(ctx, value, sx, y + 120, { size: 20, color, font: MONO_STACK, weight: 600 });
  });

  // Left: the last find, written out.
  const finds = catalogue(mission);
  const last = finds[finds.length - 1] || null;
  const colX = x + 28;
  const colY = y + 146;
  const colW = 470;

  if (last) {
    const def = siteDefinition(last.site.kind);
    panel(ctx, colX, colY, colW, 214, { fill: 'rgba(12, 19, 31, 0.9)', edge: hexAlpha(def.color, 0.4) });
    text(ctx, 'LAST FIND', colX + 16, colY + 22, { size: 8.5, color: PALETTE.faint, font: MONO_STACK, spacing: 2.2 });
    text(ctx, `DAY ${String(last.day).padStart(2, '0')}`, colX + colW - 16, colY + 22, {
      size: 9, align: 'right', color: def.color, font: MONO_STACK, spacing: 1.6,
    });
    siteMark(ctx, colX + 26, colY + 54, last.site.kind, { size: 9, color: def.color });
    text(ctx, def.label, colX + 44, colY + 50, { size: 8.4, color: def.color, font: MONO_STACK, spacing: 2.2 });
    wrap(ctx, last.site.name, colX + 44, colY + 70, colW - 62, 34, {
      size: 18, color: PALETTE.ink, font: FONT_STACK, weight: 600, lineHeight: 21, maxLines: 2,
    });
    text(ctx, `${last.system} · ${last.planet.id}`, colX + 16, colY + 118, { size: 9, color: PALETTE.faint, font: MONO_STACK, spacing: 1.2 });
    wrap(ctx, last.site.line, colX + 16, colY + 132, colW - 32, 56, {
      size: 11, color: PALETTE.dim, font: FONT_STACK, lineHeight: 15, maxLines: 4,
    });
    const chips = [
      `+${last.site.amount} ${last.site.res.toUpperCase()}`,
      last.site.key ? 'SHARD KEY' : 'SAMPLE SEALED',
      `${last.distance ?? 240} M WALK`,
    ];
    let chipX = colX + 16;
    chips.forEach((chip, index) => {
      const cw = measure(ctx, chip, 8.6, 500, MONO_STACK, 1) + 16;
      roundRect(ctx, chipX, colY + 176, cw, 20, 2);
      ctx.fillStyle = index === 0 ? hexAlpha(def.color, 0.18) : 'rgba(120, 150, 190, 0.1)';
      ctx.fill();
      ctx.strokeStyle = index === 0 ? hexAlpha(def.color, 0.5) : 'rgba(120, 150, 190, 0.28)';
      ctx.lineWidth = 1;
      ctx.stroke();
      text(ctx, chip, chipX + 8, colY + 190, { size: 8.6, color: index === 0 ? def.color : PALETTE.dim, font: MONO_STACK, spacing: 1 });
      chipX += cw + 8;
    });
  }

  // Left, below: the ledger of what the hold carries.
  panel(ctx, colX, colY + 230, colW, 152, { fill: 'rgba(12, 19, 31, 0.9)', edge: 'rgba(120, 160, 205, 0.22)' });
  text(ctx, 'HOLD', colX + 16, colY + 252, { size: 8.5, color: PALETTE.faint, font: MONO_STACK, spacing: 2.2 });
  const hold = [
    ['ICE', mission.stock.ice, '#7fd8e8'],
    ['HE-3', mission.stock.he3, '#f2c96b'],
    ['SALVAGE', mission.stock.salvage, '#e69a6b'],
    ['SPORE', mission.stock.spore, '#b6e08a'],
    ['INTEL', mission.stock.intel, '#c9a6ef'],
  ];
  hold.forEach(([label, value, color], index) => {
    const hx = colX + 20 + index * 88;
    text(ctx, String(value).padStart(2, '0'), hx, colY + 290, { size: 19, color, font: MONO_STACK, weight: 600 });
    text(ctx, label, hx, colY + 306, { size: 7.6, color: PALETTE.faint, font: MONO_STACK, spacing: 1.4 });
  });
  text(ctx, 'refine 1 ice → +6 fuel', colX + 16, colY + 360, { size: 8.2, color: PALETTE.faint, font: MONO_STACK, spacing: 0.8 });

  // Right: the catalogue, every site on record in the order it was worked.
  const listX = x + 522;
  const listY = y + 146;
  const listW = w - 522 - 28;
  panel(ctx, listX, listY, listW, 414, { fill: 'rgba(12, 19, 31, 0.9)', edge: 'rgba(120, 160, 205, 0.22)' });
  text(ctx, 'CATALOGUE', listX + 16, listY + 22, { size: 8.5, color: PALETTE.faint, font: MONO_STACK, spacing: 2.2 });
  text(ctx, `${finds.length} SITES`, listX + listW - 16, listY + 22, { size: 8.5, align: 'right', color: PALETTE.faint, font: MONO_STACK, spacing: 1.6 });
  hairline(ctx, listX + 16, listY + 30, listX + listW - 16, listY + 30, 'rgba(80, 106, 142, 0.35)');

  const rowH = 30;
  finds.slice(-12).forEach((find, index) => {
    const def = siteDefinition(find.site.kind);
    const ry = listY + 44 + index * rowH;
    siteMark(ctx, listX + 24, ry + 8, find.site.kind, { size: 5.2, color: def.color });
    text(ctx, find.site.name, listX + 40, ry + 11, { size: 10.2, color: PALETTE.ink, font: MONO_STACK, spacing: 0.4 });
    text(ctx, `${find.system} · ${find.planet.id} · DAY ${String(find.day).padStart(2, '0')}`, listX + 40, ry + 23, {
      size: 8, color: PALETTE.faint, font: MONO_STACK, spacing: 0.8,
    });
    text(ctx, `+${find.site.amount} ${find.site.res.toUpperCase()}`, listX + listW - 16, ry + 11, {
      size: 9, align: 'right', color: def.color, font: MONO_STACK, spacing: 0.6,
    });
    text(ctx, def.label, listX + listW - 16, ry + 23, { size: 7.6, align: 'right', color: PALETTE.faint, font: MONO_STACK, spacing: 1.4 });
    if (index < 11) hairline(ctx, listX + 16, ry + rowH - 4, listX + listW - 16, ry + 23 + 1, 'rgba(70, 94, 128, 0.16)');
  });

  // Footer: what the crossing is for.
  const goalY = y + h - 40;
  hairline(ctx, x + 28, goalY - 16, x + w - 28, goalY - 16, 'rgba(90, 120, 160, 0.3)');
  text(ctx, 'OBJECTIVE', x + 28, goalY + 4, { size: 8.5, color: PALETTE.faint, font: MONO_STACK, spacing: 2.2 });
  text(ctx, `Fly to ${mission.galaxy.byId.get(mission.galaxy.shardId).name} with 3 shard keys. ${mission.keys} in the safe.`, x + 118, goalY + 4, {
    size: 10.5, color: PALETTE.dim, font: FONT_STACK,
  });
  text(ctx, 'TAB BACK TO CHART', x + w - 28, goalY + 4, { size: 8.5, align: 'right', color: PALETTE.faint, font: MONO_STACK, spacing: 1.8 });
}

export function catalogue(mission) {
  const out = [];
  for (const system of mission.galaxy.systems) {
    for (const { planet, site } of allSites(system)) {
      if (!system.surveyed.has(site.name)) continue;
      const entry = mission.log.find((line) => line.text.includes(site.name));
      out.push({ system: system.name, planet, site, day: entry ? entry.day : mission.day });
    }
  }
  out.sort((a, b) => a.day - b.day);
  return out;
}
