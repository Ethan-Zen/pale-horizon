// The instrument panel: the strip that reports fuel and days, the log that remembers what was
// found, and the cards that name a world and its sites. Shared by every view.
import { PALETTE, FONT_STACK, MONO_STACK, TUNING, SHIP } from './config.js';
import { text, panel, hairline, bracket, roundRect, hexAlpha, ticks, measure, siteMark, wrap } from './art.js';
import { allSites, siteDefinition } from './galaxy.js';

export function topBar(ctx, mission, options = {}) {
  const { view = 'CHART', note = '' } = options;
  const w = 1280;
  ctx.save();
  const grad = ctx.createLinearGradient(0, 0, 0, 66);
  grad.addColorStop(0, 'rgba(9, 15, 26, 0.96)');
  grad.addColorStop(1, 'rgba(6, 10, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, 66);
  hairline(ctx, 0, 65.5, w, 65.5, 'rgba(90, 120, 160, 0.35)');

  text(ctx, 'PALE HORIZON', 40, 30, { size: 15, weight: 700, spacing: 3.4, color: PALETTE.ink });
  text(ctx, `DEEP SURVEY · ${SHIP.name} ${SHIP.registry}`, 40, 47, {
    size: 9.5, spacing: 1.8, color: PALETTE.faint, font: MONO_STACK,
  });

  const statsX = 348;
  const stat = (label, value, sub, x, wdt, color = PALETTE.ink) => {
    text(ctx, label, x, 23, { size: 8.5, spacing: 1.7, color: PALETTE.faint, font: MONO_STACK });
    text(ctx, value, x, 45, { size: 19, weight: 600, color, font: MONO_STACK, spacing: 0.4 });
    if (sub) text(ctx, sub, x + measure(ctx, value, 19, 600, MONO_STACK) + 5, 45, { size: 9, color: PALETTE.faint, font: MONO_STACK });
    if (wdt) hairline(ctx, x + wdt, 14, x + wdt, 52, 'rgba(80, 108, 145, 0.3)');
  };

  stat('CYCLE DAY', String(mission.day).padStart(2, '0'), `/ ${TUNING.endDay}`, statsX, 96);
  stat('FUEL', `${Math.round(mission.fuel)}`, `/ ${TUNING.fuelMax}`, statsX + 118, 96, mission.fuel < 25 ? PALETTE.magenta : PALETTE.amber);
  stat('PROBES', String(mission.probes), mission.probes === 0 ? 'spent' : 'aboard', statsX + 236, 96);
  stat('SITES', String(mission.sitesSurveyed), `of ${mission.sitesKnown || '—'} seen`, statsX + 354, 96, PALETTE.cyan);
  drawKeyPips(ctx, statsX + 472, 30, mission);

  // Fuel as a segmented rule under the numbers, so the tank reads at a glance.
  const fuelW = 214;
  const fuelX = 44;
  const fuelY = 56;
  hairline(ctx, fuelX, fuelY, fuelX + fuelW, fuelY, 'rgba(70, 96, 130, 0.5)');
  const filled = Math.round((mission.fuel / TUNING.fuelMax) * 20);
  for (let i = 0; i < 20; i += 1) {
    ctx.fillStyle = i < filled ? (mission.fuel < 25 ? PALETTE.magenta : PALETTE.amber) : 'rgba(70, 96, 130, 0.45)';
    ctx.fillRect(fuelX + i * (fuelW / 20) + 1, fuelY - 3.5, fuelW / 20 - 2.4, 7);
  }

  // Right side: the view name and the objective, both small and certain.
  text(ctx, view, 1240, 26, { size: 10, align: 'right', spacing: 2.6, color: PALETTE.dim, font: MONO_STACK });
  text(ctx, note || objectiveLine(mission), 1240, 45, { size: 10, align: 'right', color: PALETTE.cyan, font: MONO_STACK, spacing: 0.4 });
  ctx.restore();
}

export function objectiveLine(mission) {
  const shard = mission.galaxy.byId.get(mission.galaxy.shardId);
  if (mission.keys >= TUNING.shardKeys) return `KEYS COMPLETE — SET COURSE FOR ${shard.name}`;
  return `KEYS ${mission.keys}/${TUNING.shardKeys} — FIND THE SHARDS, THEN ${shard.name}`;
}

function drawKeyPips(ctx, x, y, mission) {
  text(ctx, 'SHARD KEYS', x, 23, { size: 8.5, spacing: 1.7, color: PALETTE.faint, font: MONO_STACK });
  for (let i = 0; i < TUNING.shardKeys; i += 1) {
    const cx = x + 22 + i * 26;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, y - 6); ctx.lineTo(cx + 6, y - 1); ctx.lineTo(cx + 3.6, y + 7); ctx.lineTo(cx - 3.6, y + 7); ctx.lineTo(cx - 6, y - 1);
    ctx.closePath();
    const has = i < mission.keys;
    ctx.fillStyle = has ? hexAlpha('#c9a6ef', 0.55) : 'rgba(60, 80, 108, 0.35)';
    ctx.fill();
    ctx.strokeStyle = has ? '#d8bdf5' : 'rgba(90, 116, 150, 0.6)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();
  }
}

export function logPanel(ctx, x, y, w, h, mission, options = {}) {
  const { title = 'SHIP LOG', rows = 6, accent = PALETTE.cyan } = options;
  panel(ctx, x, y, w, h, { fill: 'rgba(7, 12, 21, 0.9)' });
  text(ctx, title, x + 14, y + 19, { size: 9, spacing: 2.4, color: PALETTE.dim, font: MONO_STACK });
  hairline(ctx, x + 14, y + 26, x + w - 14, y + 26, 'rgba(80, 106, 142, 0.4)');
  text(ctx, `${mission.log.length} ENTRIES`, x + w - 14, y + 19, {
    size: 9, align: 'right', spacing: 1.6, color: PALETTE.faint, font: MONO_STACK,
  });

  const entries = mission.log.slice(-rows);
  const rowH = (h - 34) / rows;
  entries.forEach((entry, index) => {
    const ry = y + 32 + index * rowH;
    const fresh = index === entries.length - 1;
    if (fresh) {
      ctx.fillStyle = hexAlpha(accent, 0.07);
      ctx.fillRect(x + 8, ry, w - 16, rowH - 2);
      ctx.fillStyle = hexAlpha(accent, 0.75);
      ctx.fillRect(x + 8, ry, 2, rowH - 2);
    }
    text(ctx, `D${String(entry.day).padStart(2, '0')}`, x + 16, ry + 13, {
      size: 9, color: PALETTE.faint, font: MONO_STACK,
    });
    text(ctx, entry.tag, x + 52, ry + 13, { size: 9, color: entry.color || accent, font: MONO_STACK, spacing: 0.6 });
    const bodyX = x + 112;
    const maxW = w - (bodyX - x) - 14;
    wrap(ctx, entry.text, bodyX, ry + 12, maxW, rowH - 3, {
      size: 9.8, color: fresh ? PALETTE.ink : PALETTE.dim, font: FONT_STACK, lineHeight: 10.9, maxLines: 2,
    });
  });
}

export function siteCard(ctx, x, y, w, h, mission, options = {}) {
  const { system = mission.system, title = null, showSites = true } = options;
  panel(ctx, x, y, w, h, { fill: 'rgba(7, 12, 21, 0.92)' });
  const sites = allSites(system);
  const known = system.scanned;

  text(ctx, title || 'SELECTED SYSTEM', x + 14, y + 19, { size: 9, spacing: 2.4, color: PALETTE.faint, font: MONO_STACK });
  text(ctx, system.name, x + 14, y + 46, { size: 21, weight: 600, spacing: 1.4, color: PALETTE.ink });
  const nameW = measure(ctx, system.name, 21, 600, FONT_STACK, 1.4);
  text(ctx, `${system.star}-CLASS · ${system.starBlurb}`, x + 14, y + 62, { size: 9, color: PALETTE.dim, font: MONO_STACK });

  const rowsY = y + 78;
  const rowH = 30;
  if (!known) {
    // A sun nobody has swept yet: the chart still knows what the glass shows from here.
    const detected = Math.max(1, system.planets.length);
    const rows = [
      ['WORLDS DETECTED', `${detected}`],
      ['SIGNAL', `${(0.32 + system.planets.length * 0.11).toFixed(2)}`],
      ['SITES, EST.', `${system.planets.reduce((sum, p) => sum + p.sites.length, 0)}`],
    ];
    text(ctx, 'NO SWEEP ON RECORD', x + 14, rowsY + 8, { size: 9, color: PALETTE.magenta, font: MONO_STACK, spacing: 1.4 });
    rows.forEach(([label, value], index) => {
      const ry = rowsY + 32 + index * 17;
      text(ctx, label, x + 14, ry, { size: 8.2, color: PALETTE.faint, font: MONO_STACK, spacing: 1.4 });
      text(ctx, value, x + w - 14, ry, { size: 9.6, align: 'right', color: PALETTE.dim, font: MONO_STACK });
    });
    text(ctx, system.shard ? 'the horizon the charts name — 3 keys to stand on it' : 'sweep needed before a landing', x + 14, y + h - 12, {
      size: 8.6, color: system.shard ? PALETTE.magenta : PALETTE.faint, font: MONO_STACK, spacing: 0.6,
    });
    return;
  }

  system.planets.forEach((planet, index) => {
    const py = rowsY + index * rowH;
    if (py + rowH > y + h - 6) return;
    ctx.beginPath();
    ctx.arc(x + 22, py + 9, planet.kind === 'gas' ? 6.4 : 4.6, 0, Math.PI * 2);
    ctx.fillStyle = planet.hue;
    ctx.fill();
    ctx.strokeStyle = 'rgba(10, 18, 30, 0.6)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    text(ctx, planet.id, x + 36, py + 13, { size: 11, color: PALETTE.ink, font: MONO_STACK, spacing: 0.5 });
    text(ctx, planet.kindLabel.toUpperCase(), x + 36, py + 24, { size: 8, color: PALETTE.faint, font: MONO_STACK, spacing: 1.2 });

    let sx = x + w - 14;
    const planetSites = planet.sites.slice(0, 3);
    for (let i = planetSites.length - 1; i >= 0; i -= 1) {
      const site = planetSites[i];
      const def = siteDefinition(site.kind);
      const done = system.surveyed.has(site.name);
      siteMark(ctx, sx - 6, py + 9, site.kind, { size: 5.4, color: def.color, alpha: done ? 0.42 : 1 });
      sx -= 20;
    }
    if (planet.sites.length > 0 && index < system.planets.length - 1) {
      hairline(ctx, x + 14, py + rowH - 4, x + w - 14, py + rowH - 4, 'rgba(70, 94, 128, 0.22)');
    }
  });

  // The one line of the system that matters for the next move.
  const remaining = sites.filter(({ site }) => !system.surveyed.has(site.name));
  const line = remaining.length === 0
    ? `all ${sites.length} sites worked; nothing left on the return`
    : `${remaining.length} site${remaining.length === 1 ? '' : 's'} unworked · ${remaining.filter(({ site }) => site.key).length} shard signal`;
  text(ctx, line, x + 14, y + h - 12, { size: 9.5, color: remaining.length ? PALETTE.cyan : PALETTE.faint, font: MONO_STACK });
}

export function hintBar(ctx, y, hints, options = {}) {
  const { align = 'left', x = 40, width = 1200 } = options;
  ctx.save();
  let cx = align === 'right' ? x + width : x;
  hints.forEach((hint) => {
    const label = hint.key ? `${hint.key}  ${hint.label}` : hint.label;
    const w = measure(ctx, label, 9.5, 400, MONO_STACK, 0.6) + (hint.key ? 24 : 0);
    if (align === 'right') cx -= w;
    if (hint.key) {
      roundRect(ctx, cx, y - 10, 15, 13, 2);
      ctx.strokeStyle = 'rgba(120, 150, 190, 0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();
      text(ctx, hint.key, cx + 7.5, y, { size: 8.5, align: 'center', color: PALETTE.dim, font: MONO_STACK });
    }
    text(ctx, hint.label, cx + (hint.key ? 21 : 0), y, {
      size: 9.5, color: hint.dim ? PALETTE.faint : PALETTE.dim, font: MONO_STACK, spacing: 0.6,
    });
    cx += align === 'right' ? -14 : w + 16;
  });
  ctx.restore();
}

export function stockStrip(ctx, x, y, w, mission) {
  const items = [
    { id: 'ice', label: 'ICE', color: '#7fd8e8' },
    { id: 'he3', label: 'HE-3', color: '#f2c96b' },
    { id: 'salvage', label: 'SALV', color: '#e69a6b' },
    { id: 'spore', label: 'SPORE', color: '#b6e08a' },
    { id: 'intel', label: 'INTEL', color: '#c9a6ef' },
  ];
  panel(ctx, x, y, w, 44, { fill: 'rgba(7, 12, 21, 0.86)' });
  const cell = w / items.length;
  items.forEach((item, index) => {
    const cx = x + 12 + index * cell;
    text(ctx, item.label, cx, y + 16, { size: 8, spacing: 1.4, color: PALETTE.faint, font: MONO_STACK });
    text(ctx, String(mission.stock[item.id] || 0).padStart(2, '0'), cx, y + 34, {
      size: 14, color: item.color, font: MONO_STACK, weight: 600,
    });
    if (index > 0) hairline(ctx, cx - 8, y + 10, cx - 8, y + 34, 'rgba(70, 94, 128, 0.28)');
  });
}

export function gaugeBar(ctx, x, y, w, value, max, color, options = {}) {
  const { height = 5, segments = 0, label = null } = options;
  ctx.save();
  if (segments > 0) {
    const step = w / segments;
    for (let i = 0; i < segments; i += 1) {
      ctx.fillStyle = (i / segments) * max < value ? color : 'rgba(70, 96, 130, 0.35)';
      ctx.fillRect(x + i * step + 0.8, y, step - 1.8, height);
    }
  } else {
    ctx.fillStyle = 'rgba(70, 96, 130, 0.32)';
    ctx.fillRect(x, y, w, height);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, (Math.max(0, Math.min(1, value / max))) * w, height);
  }
  if (label) text(ctx, label, x, y - 6, { size: 8, color: PALETTE.faint, font: MONO_STACK, spacing: 1.2 });
  ctx.restore();
}

export function compass(ctx, x, y, r, mission, options = {}) {
  const { target = null } = options;
  ctx.save();
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(120, 155, 195, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.72, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(120, 155, 195, 0.18)';
  ctx.stroke();
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    const inner = i % 6 === 0 ? r * 0.86 : r * 0.93;
    hairline(ctx, x + Math.cos(a) * inner, y + Math.sin(a) * inner, x + Math.cos(a) * r, y + Math.sin(a) * r, 'rgba(120, 155, 195, 0.35)', 1);
  }
  if (target) {
    const a = Math.atan2(target.y - y, target.x - x);
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.2);
    ctx.lineTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78);
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  text(ctx, 'N', x, y - r - 6, { size: 8, align: 'center', color: PALETTE.faint, font: MONO_STACK });
  ctx.restore();
}

export { ticks };
