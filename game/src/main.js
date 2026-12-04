// PALE HORIZON: boot the plot, draw the view, take the keys. In play this runs a frame loop; a
// screenshot asks for one staged frame (?shot=chart|system|surface|notes&seed=7) and draws that.
import { PALETTE, WORLD, TUNING, FONT_STACK, MONO_STACK } from './config.js';
import { Mission } from './sim.js';
import { allSites } from './galaxy.js';
import { text, panel, hairline, bracket, roundRect, hexAlpha, measure, siteMark } from './art.js';
import { drawChart, planCourse, reachableSet, drawHoverReadout, MAP } from './chart.js';
import { drawSystemView, systemSiteList } from './systemview.js';
import { drawSurface, surfaceCard } from './surface.js';
import { drawNotes } from './notes.js';
import { topBar, logPanel, siteCard, stockStrip, hintBar, gaugeBar, compass } from './hud.js';
import { chartScene, systemScene, surfaceScene, notesScene } from './scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? 7) || 7;

let mission = null;
let view = { selected: null, hovered: null, route: null, reachable: null, time: 0 };
let mode = 'chart';
let surfaceState = null;
let hover = null;
let mouse = { x: 0, y: 0 };
let clock = 0;

function setCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = WORLD.width * dpr;
  canvas.height = WORLD.height * dpr;
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function announce(line) {
  if (status) status.textContent = line;
}

function startInteractive() {
  mission = new Mission(seed);
  mission.scan();
  view.reachable = reachableSet(mission.galaxy, mission.current, mission.fuel);
  view.selected = mission.galaxy.startId;
  announce('Chart open. Pick a sun on the plot, then J to jump.');
  requestAnimationFrame(loop);
}

function stageScene() {
  if (shot === 'system') {
    const scene = systemScene(seed);
    mission = scene.mission;
    mode = 'system';
    view = { ...view, ...scene.view, reachable: reachableSet(mission.galaxy, mission.current, mission.fuel) };
  } else if (shot === 'surface') {
    const scene = surfaceScene(seed);
    mission = scene.mission;
    mode = 'surface';
    surfaceState = scene.state;
    view = { ...view, ...scene.view };
  } else if (shot === 'notes') {
    const scene = notesScene(seed);
    mission = scene.mission;
    mode = 'notes';
    view = { ...view, ...scene.view };
  } else {
    const scene = chartScene(seed);
    mission = scene.mission;
    mode = 'chart';
    view = { ...view, ...scene.view };
  }
  draw();
  document.title = `PALE HORIZON · ${mode}`;
}

function loop(now) {
  clock = now / 1000;
  view.time = clock;
  draw();
  requestAnimationFrame(loop);
}

function draw() {
  if (!mission) return;
  ctx.clearRect(0, 0, WORLD.width, WORLD.height);
  ctx.fillStyle = PALETTE.void;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);

  if (mode === 'notes') {
    drawNotes(ctx, mission, view);
    topBar(ctx, mission, { view: 'FIELD NOTES', note: `DAY ${mission.day} · ${mission.sitesSurveyed} SITES WORKED` });
  } else if (mode === 'surface') {
    topBar(ctx, mission, { view: 'SURFACE', note: `ROVER DOWN · ${surfaceState.planet.id}` });
    drawSurface(ctx, mission, surfaceState, view);
    surfaceCard(ctx, mission, surfaceState, 912, 84, 332, 182);
    sideSites(ctx, 912, 274, 332, 216);
    stockStrip(ctx, 912, 498, 332, mission);
    logPanel(ctx, 40, 548, 1204, 142, mission, { rows: 4 });
    hintBar(ctx, 706, [
      { key: 'X', label: 'survey this site · 2 days, 1 probe' },
      { key: 'TAB', label: 'back to chart' },
      { key: 'R', label: 'refine ice into fuel' },
    ], { x: 40, width: 1204 });
  } else if (mode === 'system') {
    topBar(ctx, mission, { view: 'IN SYSTEM', note: `${mission.system.name} · SWEEP ON RECORD` });
    drawSystemView(ctx, mission, view);
    systemSiteList(ctx, mission, 912, 84, 332, 330);
    stockStrip(ctx, 912, 422, 332, mission);
    text(ctx, 'L lands the rover at the next site', 912, 492, { size: 9, color: PALETTE.faint, font: MONO_STACK, spacing: 0.6 });
    text(ctx, 'TAB returns to the chart', 912, 508, { size: 9, color: PALETTE.faint, font: MONO_STACK, spacing: 0.6 });
    logPanel(ctx, 40, 548, 1204, 142, mission, { rows: 4 });
    hintBar(ctx, 706, [
      { key: 'L', label: 'land at the next site' },
      { key: 'X', label: 'survey · 2 days, 1 probe' },
      { key: 'TAB', label: 'chart' },
    ], { x: 40, width: 1204 });
  } else {
    topBar(ctx, mission, { view: 'CHART', note: undefined });
    drawChart(ctx, mission, view);
    const selected = view.selected !== null ? mission.galaxy.byId.get(view.selected) : null;
    siteCard(ctx, 912, 84, 332, 300, mission, { system: selected || mission.system, title: 'SELECTED SYSTEM' });
    courseCard(ctx, 912, 392, 332, 96);
    stockStrip(ctx, 912, 496, 332, mission);
    logPanel(ctx, 40, 548, 1204, 142, mission, { rows: 4 });
    hintBar(ctx, 706, [
      { key: 'J', label: 'jump on the course' },
      { key: 'S', label: 'sweep the system' },
      { key: 'X', label: 'survey a site' },
      { key: 'TAB', label: 'in-system' },
    ], { x: 40, width: 1204 });
    if (hover) drawHoverReadout(ctx, mission, hover, { x: mouse.x, y: mouse.y });
  }

  if (mission.finished === 'won') drawEnding();
}

function courseCard(ctx, x, y, w, h) {
  const route = view.route;
  panel(ctx, x, y, w, h, { fill: 'rgba(7, 12, 21, 0.9)' });
  text(ctx, 'COURSE', x + 14, y + 19, { size: 9, spacing: 2.4, color: PALETTE.faint, font: MONO_STACK });
  if (!route || route.ids.length < 2) {
    text(ctx, 'pick a sun to plot a course', x + 14, y + 44, { size: 10, color: PALETTE.dim });
    return;
  }
  const enough = mission.fuel >= route.fuel;
  text(ctx, `${route.ids.length - 1} JUMPS`, x + 14, y + 46, { size: 17, color: PALETTE.ink, font: MONO_STACK, weight: 600 });
  text(ctx, `${route.fuel} FUEL`, x + 120, y + 46, { size: 17, color: enough ? PALETTE.amber : PALETTE.magenta, font: MONO_STACK, weight: 600 });
  text(ctx, `${route.days} DAYS`, x + 226, y + 46, { size: 17, color: PALETTE.dim, font: MONO_STACK, weight: 600 });
  const names = route.ids.map((id) => mission.galaxy.byId.get(id).name);
  const line = names.length > 4 ? `${names.slice(0, 3).join(' → ')} → … → ${names[names.length - 1]}` : names.join(' → ');
  text(ctx, line, x + 14, y + 68, { size: 8.6, color: PALETTE.faint, font: MONO_STACK, spacing: 0.4 });
  text(ctx, enough ? 'tank covers the plot' : `short ${route.fuel - mission.fuel} fuel — refine ice at the kettle`, x + 14, y + 88, {
    size: 8.6, color: enough ? PALETTE.green : PALETTE.magenta, font: MONO_STACK, spacing: 0.4,
  });
}

function sideSites(ctx, x, y, w, h) {
  const system = mission.system;
  const known = allSites(system);
  panel(ctx, x, y, w, h, { fill: 'rgba(7, 12, 21, 0.9)' });
  text(ctx, 'SITES IN REACH', x + 14, y + 19, { size: 9, spacing: 2.2, color: PALETTE.faint, font: MONO_STACK });
  let index = 0;
  for (const { planet, site } of known) {
    if (index >= 5) break;
    const done = system.surveyed.has(site.name);
    const ry = y + 36 + index * 36;
    siteMark(ctx, x + 20, ry + 6, site.kind, { size: 4.6, color: done ? '#66768c' : (site.color || '#9ec8f0'), alpha: done ? 0.6 : 1 });
    text(ctx, site.name, x + 34, ry + 9, { size: 9.2, color: done ? PALETTE.faint : PALETTE.ink, font: MONO_STACK });
    text(ctx, done ? 'WORKED' : `+${site.amount}`, x + w - 14, ry + 9, {
      size: 8.6, align: 'right', color: done ? PALETTE.faint : (site.color || PALETTE.cyan), font: MONO_STACK,
    });
    index += 1;
  }
  if (known.length === 0) text(ctx, 'no sweep on record', x + 14, y + 40, { size: 9.6, color: PALETTE.dim });
}

function drawEnding() {
  ctx.fillStyle = 'rgba(3, 6, 11, 0.8)';
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  panel(ctx, 340, 220, 600, 260, { fill: 'rgba(8, 13, 22, 0.96)', edge: hexAlpha(PALETTE.amber, 0.5) });
  text(ctx, 'THE PALE HORIZON', 640, 276, { size: 26, align: 'center', weight: 700, spacing: 6, color: PALETTE.ink });
  text(ctx, `You stood on it on day ${mission.day}, with ${mission.sitesSurveyed} sites in the book.`, 640, 310, {
    size: 12, align: 'center', color: PALETTE.dim,
  });
  text(ctx, `${mission.worth} cr of samples · ${mission.keys} shard keys · tank ${Math.round(mission.fuel)}`, 640, 336, {
    size: 10, align: 'center', color: PALETTE.cyan, font: MONO_STACK,
  });
  text(ctx, 'press R to fly again', 640, 420, { size: 9, align: 'center', color: PALETTE.faint, font: MONO_STACK, spacing: 2 });
}

function nodeAt(px, py) {
  let best = null;
  let bestD = 22;
  for (const system of mission.galaxy.systems) {
    const d = Math.hypot(system.x - px, system.y - py);
    if (d < bestD) {
      best = system;
      bestD = d;
    }
  }
  return best;
}

function pickTarget() {
  if (view.selected !== null) return view.selected;
  return mission.current;
}

function tryJump() {
  const target = view.selected;
  if (target === null || target === mission.current) return;
  const result = mission.jump(target);
  if (!result.ok) {
    announce(`Cannot jump: ${result.why}.`);
    return;
  }
  view.reachable = reachableSet(mission.galaxy, mission.current, mission.fuel);
  view.route = null;
  view.selected = mission.current;
  if (mission.current === mission.galaxy.shardId) {
    if (mission.keys >= TUNING.shardKeys) mission.finished = 'won';
    else {
      const shardSite = allSites(mission.system).find(({ site }) => site.kind === 'shard');
      if (shardSite) mission.note('SHARD', `${shardSite.site.name} answers: ${TUNING.shardKeys - mission.keys} keys still missing.`, '#e0709a');
    }
  }
  announce(mission.log[mission.log.length - 1].text);
}

function trySurvey() {
  const system = mission.system;
  const next = allSites(system).find(({ site }) => !system.surveyed.has(site.name));
  if (!next) {
    announce('Nothing left to survey here. Sweep another sun.');
    return;
  }
  const result = mission.survey(next.planet.id, next.site.name);
  announce(result.ok ? mission.log[mission.log.length - 1].text : `Cannot survey: ${result.why}.`);
}

function tryLand() {
  const system = mission.system;
  const next = allSites(system).find(({ site }) => !system.surveyed.has(site.name));
  if (!next) {
    announce('No landable site in this system.');
    return;
  }
  surfaceState = {
    planet: next.planet,
    site: next.site,
    sites: allSites(system)
      .filter((entry) => entry.site !== next.site)
      .slice(0, 3)
      .map((entry, index) => ({ ...entry, distance: 140 + index * 240, done: system.surveyed.has(entry.site.name) })),
    walkBack: 620,
  };
  mission.surface = surfaceState;
  mode = 'surface';
  announce(`Rover down at ${next.site.name}. X surveys it, TAB takes you back up.`);
}

addEventListener('keydown', (event) => {
  if (!mission) return;
  const key = event.key.toLowerCase();
  if (key === 'tab') {
    event.preventDefault();
    mode = mode === 'chart' ? 'system' : mode === 'system' ? 'chart' : 'chart';
    if (mode === 'system' && !mission.system.scanned) mission.scan();
    return;
  }
  if (key === 'c') {
    mode = 'notes';
    return;
  }
  if (key === 'j' || key === 'enter') tryJump();
  else if (key === 's') {
    const result = mission.scan();
    announce(result.ok ? mission.log[mission.log.length - 1].text : 'This system is already swept.');
  } else if (key === 'x') trySurvey();
  else if (key === 'l') tryLand();
  else if (key === 'r') {
    if (mode === 'notes') {
      mission = new Mission(seed);
      mission.scan();
      mode = 'chart';
      view = { ...view, selected: mission.current, route: null, reachable: reachableSet(mission.galaxy, mission.current, mission.fuel) };
      return;
    }
    const result = mission.refine();
    if (!result.ok) announce(`Kettle refuses: ${result.why}.`);
    else announce(mission.log[mission.log.length - 1].text);
  }
});

canvas.addEventListener('mousemove', (event) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = ((event.clientX - rect.left) / rect.width) * WORLD.width;
  mouse.y = ((event.clientY - rect.top) / rect.height) * WORLD.height;
  if (mode === 'chart' || mode === 'system') {
    hover = nodeAt(mouse.x, mouse.y);
    view.hovered = hover ? hover.id : null;
  }
});

canvas.addEventListener('click', (event) => {
  if (!mission) return;
  const rect = canvas.getBoundingClientRect();
  const px = ((event.clientX - rect.left) / rect.width) * WORLD.width;
  const py = ((event.clientY - rect.top) / rect.height) * WORLD.height;
  const node = nodeAt(px, py);
  if (node) {
    view.selected = node.id;
    view.route = planCourse(mission.galaxy, mission.current, node.id);
  }
});

setCanvas();
if (shot) stageScene();
else startInteractive();
