// The chart: thirty-three suns on a spiral arm, the lanes that join them, and the planets and
// sites each one keeps. Pure data from a seed; nothing here draws or decides a move.
import { TUNING, WORLD } from './config.js';
import { makeRng } from './rng.js';

const STAR_NAMES = [
  'HAVEL', 'ITHACA', 'CYDNIA', 'MARROW', 'THULE', 'VESPER', 'ANSEL', 'KHEPRI',
  'ORIN', 'PELL', 'RILL', 'SABIK', 'TARN', 'UMBER', 'VALE', 'WREN', 'YEW',
  'ZEPHYR', 'ASHKEEP', 'BRACK', 'CORVID', 'DUNMORE', 'EIGER', 'FEN', 'GALLOW',
  'HOLLOW', 'INDIGO', 'JUNIPER', 'KITE', 'LANTERN', 'MOTH', 'NIX', 'OBSIDIAN', 'PALE',
];

const STAR_CLASSES = [
  { id: 'A', color: '#dfe9ff', size: 7.2, planets: [2, 4], blurb: 'white main sequence' },
  { id: 'G', color: '#ffe3b0', size: 6.4, planets: [2, 4], blurb: 'yellow dwarf' },
  { id: 'K', color: '#ffc58a', size: 5.6, planets: [2, 4], blurb: 'orange dwarf' },
  { id: 'M', color: '#ff9d78', size: 4.6, planets: [1, 3], blurb: 'red dwarf' },
  { id: 'WD', color: '#cfe6ff', size: 3.4, planets: [1, 2], blurb: 'white dwarf remnant' },
  { id: 'B', color: '#bcd0ff', size: 5.0, planets: [2, 3], blurb: 'binary pair' },
];

const PLANET_KINDS = [
  { id: 'rock', label: 'rock', weight: 3, hues: ['#8a7f72', '#a2947f', '#6f6659'] },
  { id: 'ice', label: 'ice world', weight: 3, hues: ['#bcd8e4', '#8fb6c8', '#dceaf2'] },
  { id: 'gas', label: 'gas giant', weight: 2, hues: ['#d8a877', '#c1906a', '#e0bd92'] },
  { id: 'ocean', label: 'ocean world', weight: 2, hues: ['#5f9fc4', '#3f7fa8', '#7bb6d0'] },
  { id: 'lava', label: 'cinder world', weight: 1, hues: ['#8d5a4a', '#a86a52', '#6c4438'] },
  { id: 'moon', label: 'barren moon', weight: 2, hues: ['#9d9a92', '#b3afa6', '#85827b'] },
];

const SITES = {
  wreck: {
    label: 'WRECK', color: '#e69a6b', res: 'salvage',
    names: ['ORPHEUS WRECK', 'TENDER-9 HULK', 'CINDER GRAVEYARD', 'HALF-KEEL DERELICT'],
    line: 'a hull cut open along its spine, still warm in one compartment',
  },
  vent: {
    label: 'VENT', color: '#f2c96b', res: 'he3',
    names: ['HE-3 VENT FIELD', 'CRYOVENT TERRACE', 'SHELF VENT 4', 'BOILING STAIRS'],
    line: 'gas shouldering out of a crack, cold enough to burn',
  },
  glacier: {
    label: 'ICE', color: '#7fd8e8', res: 'ice',
    names: ['DEEP ICE SHELF', 'BLUE FISSURE', 'GLASS GLACIER', 'THIN WHITE SEA'],
    line: 'ice a kilometre thick, cracked in a way that suggests a tide',
  },
  monolith: {
    label: 'SHARD', color: '#c9a6ef', res: 'intel',
    names: ['STANDING SHARD', 'BLACK MONOLITH', 'LISTENING STONE', 'THE SENTINEL'],
    line: 'a slab of something that is not rock, humming at a frequency you feel in your teeth',
  },
  spore: {
    label: 'LIFE', color: '#b6e08a', res: 'spore',
    names: ['SPORE GARDEN', 'PALE BLOOM', 'SALT MEADOW', 'FIRST GRASS'],
    line: 'something growing where nothing should, in a ring, facing the sun',
  },
  relay: {
    label: 'BEACON', color: '#9ec8f0', res: 'intel',
    names: ['DEAD RELAY', 'SURVEY BEACON 11', 'THE LIGHTHOUSE', 'OLD LISTENER'],
    line: 'a survey beacon still repeating a route home for a crew that never came back',
  },
};

const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

function weightedKind(rng) {
  const total = PLANET_KINDS.reduce((sum, k) => sum + k.weight, 0);
  let roll = rng.next() * total;
  for (const kind of PLANET_KINDS) {
    roll -= kind.weight;
    if (roll <= 0) return kind;
  }
  return PLANET_KINDS[0];
}

/** Spread points over the chart: a broad spiral arm with jitter, no two closer than `minGap`. */
function placeSystems(rng, count, minGap) {
  const points = [];
  const strands = [-0.15, 0.0, 0.15];
  let guard = 0;
  while (points.length < count && guard < 60000) {
    guard += 1;
    const t = rng.next();
    const strand = strands[Math.floor(rng.next() * strands.length)];
    const x = 0.055 + 0.885 * t + rng.between(-0.035, 0.035);
    const y = 0.80 - 0.52 * t + Math.sin(t * 4.4 + 0.6) * 0.09 + strand + rng.between(-0.045, 0.045);
    if (x < 0.045 || x > 0.955 || y < 0.07 || y > 0.93) continue;
    if (points.some((p) => Math.hypot(p.x - x, p.y - y) < minGap)) continue;
    points.push({ x, y });
  }
  return points;
}

function laneFuel(distance) {
  const raw = 3 + distance * 62;
  return Math.max(TUNING.laneFuelMin, Math.min(TUNING.laneFuelMax, Math.round(raw)));
}

function connectLanes(systems, rng) {
  const lanes = [];
  const seen = new Set();
  const key = (a, b) => (a < b ? `${a}:${b}` : `${b}:${a}`);

  for (const system of systems) {
    const near = systems
      .filter((other) => other.id !== system.id)
      .map((other) => ({ other, d: Math.hypot(other.nx - system.nx, other.ny - system.ny) }))
      .sort((a, b) => a.d - b.d);
    const count = rng.int(3, 4);
    for (let i = 0; i < count && i < near.length; i += 1) {
      const pair = near[i];
      if (pair.d > 0.2) continue;
      const k = key(system.id, pair.other.id);
      if (seen.has(k)) continue;
      seen.add(k);
      lanes.push({ a: Math.min(system.id, pair.other.id), b: Math.max(system.id, pair.other.id), fuel: laneFuel(pair.d), days: TUNING.jumpDaysPerLane });
    }
  }

  // Join whatever is still cut off from the rest, shortest link first.
  const parent = new Map(systems.map((s) => [s.id, s.id]));
  const find = (id) => {
    let root = id;
    while (parent.get(root) !== root) root = parent.get(root);
    return root;
  };
  for (const lane of lanes) {
    const ra = find(lane.a);
    const rb = find(lane.b);
    if (ra !== rb) parent.set(ra, rb);
  }
  const isolated = systems.filter((s) => find(s.id) !== find(systems[0].id));
  for (const system of isolated) {
    const nearest = systems
      .filter((other) => other.id !== system.id)
      .map((other) => ({ other, d: Math.hypot(other.nx - system.nx, other.ny - system.ny) }))
      .sort((a, b) => a.d - b.d)[0];
    if (!nearest) continue;
    const k = key(system.id, nearest.other.id);
    if (!seen.has(k)) {
      seen.add(k);
      lanes.push({ a: Math.min(system.id, nearest.other.id), b: Math.max(system.id, nearest.other.id), fuel: laneFuel(nearest.d), days: TUNING.jumpDaysPerLane });
    }
    parent.set(find(system.id), find(nearest.other.id));
  }
  return lanes;
}

function makeSites(rng, richness, keyEligible, used) {
  const sites = [];
  const count = Math.max(0, Math.min(3, richness));
  const pool = rng.shuffle(['wreck', 'vent', 'glacier', 'spore', 'relay', 'monolith']);
  for (let i = 0; i < count; i += 1) {
    const kind = pool[i % pool.length];
    const def = SITES[kind];
    let name = rng.pick(def.names);
    if (used && used.has(name)) {
      let n = 2;
      while (used.has(`${name} ${ROMAN[n - 1] || n}`)) n += 1;
      name = `${name} ${ROMAN[n - 1] || n}`;
    }
    if (used) used.add(name);
    const amount = kind === 'monolith' ? 1 : rng.int(1, 3);
    sites.push({
      kind,
      name,
      res: def.res,
      amount,
      line: def.line,
      color: def.color,
      key: kind === 'monolith' && keyEligible && rng.chance(0.72),
    });
  }
  return sites;
}

export function makeGalaxy(seed) {
  const rng = makeRng(seed);
  const points = placeSystems(rng, STAR_NAMES.length, 0.084);

  // The chart reads left to right: the lowest point is the yard you fly out of, the far point is the Shard.
  const byX = points.slice().sort((a, b) => a.x - b.x);
  const startPoint = byX[0];
  const shardPoint = points.slice().sort((a, b) => b.x - a.x)[0];

  const siteNames = new Set();
  const systems = points.map((point, index) => {
    const name = STAR_NAMES[(index + 3) % STAR_NAMES.length];
    const star = STAR_CLASSES[rng.int(0, 1) === 0 ? rng.int(0, 2) : rng.int(2, STAR_CLASSES.length - 1)];
    const isStart = point === startPoint;
    const isShard = point === shardPoint;
    const planetCount = isStart ? 2 : rng.int(star.planets[0], star.planets[1]);
    const planets = [];
    for (let p = 0; p < planetCount; p += 1) {
      const kind = weightedKind(rng);
      const orbit = 62 + p * rng.between(38, 52);
      planets.push({
        id: `${name}-${ROMAN[p]}`,
        label: ROMAN[p],
        kind: kind.id,
        kindLabel: kind.label,
        hue: rng.pick(kind.hues),
        radius: kind.id === 'gas' ? rng.between(24, 36) : rng.between(10, 16),
        orbit,
        ring: kind.id === 'gas' && rng.chance(0.55),
        moon: rng.chance(0.4),
        richness: isShard ? rng.int(2, 3) : rng.int(0, 2),
        sites: [],
      });
    }
    for (const planet of planets) {
      planet.sites = makeSites(rng, planet.richness, !isStart && !isShard, siteNames);
    }
    if (isShard) {
      planets[0].sites = [{
        kind: 'shard', name: 'THE PALE HORIZON', res: 'intel', amount: 1,
        line: 'the thing the charts call a horizon, standing on a world with no night', color: '#f0b3d8', key: false,
      }];
      planets[0].richness = 1;
    }
    return {
      id: index,
      name: isStart ? 'HAVEL' : isShard ? 'PALE' : name,
      x: WORLD.marginX + point.x * WORLD.chartW,
      y: WORLD.marginY + point.y * WORLD.chartH,
      nx: point.x,
      ny: point.y,
      star: star.id,
      starColor: star.color,
      starSize: star.size,
      starBlurb: star.blurb,
      planets,
      start: isStart,
      shard: isShard,
      depot: !isStart && !isShard && rng.chance(0.16),
      scanned: false,
      surveyed: new Set(),
    };
  });

  // Names: the yard at one end, the Shard at the other, and the rest of the table dealt out
  // between them without a repeat.
  const ordered = systems.slice().sort((a, b) => a.x - b.x);
  const pool = rng.shuffle(STAR_NAMES.filter((name) => name !== 'HAVEL' && name !== 'PALE'));
  let cursor = 0;
  ordered.forEach((system, index) => {
    if (index === 0) system.name = 'HAVEL';
    else if (index === ordered.length - 1) system.name = 'PALE';
    else system.name = pool[cursor++ % pool.length];
    system.start = index === 0;
    system.shard = index === ordered.length - 1;
  });

  const lanes = connectLanes(systems, rng);
  const byId = new Map(systems.map((s) => [s.id, s]));
  for (const lane of lanes) {
    lane.ax = byId.get(lane.a).x;
    lane.ay = byId.get(lane.a).y;
    lane.bx = byId.get(lane.b).x;
    lane.by = byId.get(lane.b).y;
  }
  const adjacency = new Map(systems.map((s) => [s.id, []]));
  for (const lane of lanes) {
    adjacency.get(lane.a).push({ to: lane.b, fuel: lane.fuel, days: lane.days, lane });
    adjacency.get(lane.b).push({ to: lane.a, fuel: lane.fuel, days: lane.days, lane });
  }
  const startSystem = systems.find((s) => s.start);
  const shardSystem = systems.find((s) => s.shard);
  return { seed, systems, lanes, byId, adjacency, startId: startSystem.id, shardId: shardSystem.id };
}

export function laneBetween(galaxy, a, b) {
  return galaxy.lanes.find((lane) => (lane.a === a && lane.b === b) || (lane.a === b && lane.b === a)) || null;
}

export function siteDefinition(kind) {
  return SITES[kind] || SITES.wreck;
}

export function allSites(system) {
  const out = [];
  for (const planet of system.planets) {
    for (const site of planet.sites) out.push({ planet, site });
  }
  return out;
}
