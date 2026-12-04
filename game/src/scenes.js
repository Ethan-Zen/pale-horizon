// The four frames that go in the screenshots, each one a real game played forward by script:
// the same seed always lands on the same chart, in the same system, on the same ridge.
import { Mission } from './sim.js';
import { allSites } from './galaxy.js';
import { planCourse, reachableSet } from './chart.js';

/** Fly a short honest survey: jump out two lanes, sweep, and spend the probes on what is there. */
function fly(mission, jumps) {
  let cursor = mission.galaxy.startId;
  for (let i = 0; i < jumps; i += 1) {
    const options = mission.galaxy.adjacency
      .get(cursor)
      .filter((edge) => !mission.visited.has(edge.to))
      .sort((a, b) => a.fuel - b.fuel);
    const next = options[0];
    if (!next) break;
    mission.jump(next.to);
    cursor = next.to;
    if (!mission.system.scanned) mission.scan();
    let worked = 0;
    for (const { planet, site } of allSites(mission.system)) {
      if (mission.probes <= 1 || worked >= 2) break;
      if (mission.system.surveyed.has(site.name)) continue;
      mission.survey(planet.id, site.name);
      worked += 1;
    }
  }
}

function richestNeighbour(mission) {
  const here = mission.galaxy.adjacency.get(mission.current).map((edge) => edge.to);
  let best = null;
  let bestScore = -1;
  for (const id of here) {
    const system = mission.galaxy.byId.get(id);
    const sites = allSites(system).length;
    const score = sites + (system.shard ? 2 : 0);
    if (score > bestScore) {
      best = id;
      bestScore = score;
    }
  }
  return best;
}

/** State for the chart cover: mid-crossing, a course the tank can pay, the log already carrying finds. */
export function chartScene(seed = 7) {
  const mission = new Mission(seed);
  fly(mission, 3);

  // Plot the far jump the tank can actually make: the longest course that still leaves a reserve.
  const candidates = mission.galaxy.systems
    .filter((system) => !mission.visited.has(system.id))
    .sort((a, b) => (b.planets.reduce((sum, p) => sum + p.sites.length, 0) >= 2 ? 1 : 0)
      - (a.planets.reduce((sum, p) => sum + p.sites.length, 0) >= 2 ? 1 : 0) || b.x - a.x);
  let best = null;
  for (const system of candidates) {
    const route = planCourse(mission.galaxy, mission.current, system.id);
    if (!route || route.ids.length < 3) continue;
    if (route.fuel > mission.fuel - 8) continue;
    best = { system, route };
    break;
  }
  if (!best && candidates.length > 0) {
    const system = candidates[0];
    const route = planCourse(mission.galaxy, mission.current, system.id);
    if (route) best = { system, route };
  }

  return {
    mission,
    view: {
      selected: best ? best.system.id : mission.current,
      hovered: null,
      route: best ? best.route : null,
      reachable: reachableSet(mission.galaxy, mission.current, mission.fuel),
      time: 1.6,
    },
  };
}

/** State for the in-system frame: a swept system with sites pinned and the cutter on station. */
export function systemScene(seed = 7) {
  const mission = new Mission(seed);
  fly(mission, 2);
  const target = richestNeighbour(mission);
  if (target !== null) {
    mission.jump(target);
    mission.scan();
  }
  // Work one site so the plot carries a "worked" mark beside the live ones.
  const known = allSites(mission.system);
  const workable = known.find(({ site }) => !mission.system.surveyed.has(site.name));
  if (workable) mission.survey(workable.planet.id, workable.site.name);
  const focus = mission.system.planets.find((planet) => planet.sites.some((site) => !mission.system.surveyed.has(site.name)));
  mission.stationIndex = focus ? mission.system.planets.indexOf(focus) : 0;
  return { mission, view: { time: 2.2, focus: focus ? focus.id : null } };
}

/** State for the surface frame: a landing, three sites ahead, the primary overhead. */
export function surfaceScene(seed = 7) {
  const mission = new Mission(seed);
  fly(mission, 3);
  const target = richestNeighbour(mission);
  if (target !== null) {
    mission.jump(target);
    mission.scan();
  }
  const system = mission.system;
  const landable = system.planets
    .map((planet) => ({ planet, site: planet.sites.find((site) => !system.surveyed.has(site.name)) }))
    .find((entry) => entry.site) || null;
  if (landable) mission.survey(landable.planet.id, landable.site.name);

  const sites = [];
  let index = 0;
  const seen = new Set();
  const candidates = [];
  for (const planet of system.planets) {
    for (const site of planet.sites) {
      if (landable && site === landable.site) continue;
      candidates.push({ site, planet });
    }
  }
  // Different kinds first, so the ridge shows three different finds rather than three of one.
  candidates.sort((a, b) => (seen.has(a.site.kind) ? 1 : 0) - (seen.has(b.site.kind) ? 1 : 0));
  for (const entry of candidates) {
    if (sites.length >= 3) break;
    seen.add(entry.site.kind);
    sites.push({ ...entry, distance: 120 + index * 260, done: system.surveyed.has(entry.site.name) });
    index += 1;
  }
  const state = {
    planet: landable ? landable.planet : system.planets[0],
    site: landable ? landable.site : null,
    sites,
    walkBack: 620,
  };
  mission.surface = state;
  return { mission, view: { time: 1.1 }, state };
}

/** State for the field-notes frame: the catalogue of everything found so far, on one page. */
export function notesScene(seed = 7) {
  const mission = new Mission(seed);
  fly(mission, 4);
  mission.jump(richestNeighbour(mission) ?? mission.current);
  mission.scan();
  for (const { planet, site } of allSites(mission.system)) {
    if (mission.probes <= 2) break;
    mission.survey(planet.id, site.name);
  }
  return { mission, view: { time: 0.8 } };
}
