// The rules of the crossing: what a jump costs, what a sweep shows, what a survey brings back,
// and the log that remembers it. No canvas, no DOM: a scene plays these calls and then draws.
import { TUNING } from './config.js';
import { makeGalaxy, laneBetween, allSites, siteDefinition } from './galaxy.js';

export class Mission {
  constructor(seed) {
    this.seed = seed;
    this.galaxy = makeGalaxy(seed);
    this.day = 1;
    this.fuel = TUNING.fuelStart;
    this.probes = TUNING.probesStart;
    this.stock = { ice: 0, he3: 0, salvage: 0, spore: 0, intel: 0 };
    this.keys = 0;
    this.current = this.galaxy.startId;
    this.visited = new Set([this.current]);
    this.log = [];
    this.selected = null;
    this.mode = 'chart';
    this.surface = null;
    this.finished = null;
    this.start = this.galaxy.byId.get(this.current);
    this.start.scanned = true;
    this.note('LAUNCH', `${this.start.name} yard cleared. KESTREL under survey orders, tank at ${Math.round(this.fuel)}.`, '#f5b24a');
  }

  get system() {
    return this.galaxy.byId.get(this.current);
  }

  note(tag, text, color = '#93a5bd') {
    this.log.push({ day: this.day, tag, text, color });
    if (this.log.length > 40) this.log.shift();
  }

  lane(to) {
    return laneBetween(this.galaxy, this.current, to);
  }

  canJump(to) {
    const lane = this.lane(to);
    if (!lane) return { ok: false, why: 'no lane' };
    if (to === this.current) return { ok: false, why: 'here' };
    if (this.fuel < lane.fuel) return { ok: false, why: `needs ${lane.fuel} fuel` };
    return { ok: true, lane };
  }

  jump(to) {
    const check = this.canJump(to);
    if (!check.ok) return check;
    const from = this.system;
    const target = this.galaxy.byId.get(to);
    this.fuel = Math.max(0, this.fuel - check.lane.fuel);
    this.day += check.lane.days;
    this.current = to;
    this.visited.add(to);
    this.mode = 'chart';
    this.selected = to;
    this.note('JUMP', `${from.name} → ${target.name}, ${check.lane.fuel} fuel, ${check.lane.days} days. Tank ${Math.round(this.fuel)}.`, '#7fb4dd');
    if (target.depot) {
      const before = this.fuel;
      this.fuel = Math.min(TUNING.fuelMax, this.fuel + 18);
      this.note('CACHE', `A dead tanker at ${target.name}: ${Math.round(this.fuel - before)} fuel siphoned.`, '#9fd88a');
    }
    return { ok: true };
  }

  scan() {
    const system = this.system;
    if (system.scanned) return { ok: false, why: 'already swept' };
    this.day += TUNING.scanDays;
    system.scanned = true;
    const sites = allSites(system).length;
    this.note(
      'SWEEP',
      `${system.name} resolved: ${system.planets.length} worlds, ${sites} site${sites === 1 ? '' : 's'} on the return.`,
      '#5fd0d6',
    );
    return { ok: true };
  }

  siteAt(planetId, siteName) {
    const system = this.system;
    const planet = system.planets.find((p) => p.id === planetId);
    if (!planet) return null;
    const site = planet.sites.find((s) => s.name === siteName);
    return site ? { planet, site } : null;
  }

  canSurvey(planetId, siteName) {
    const found = this.siteAt(planetId, siteName);
    if (!found) return { ok: false, why: 'no such site' };
    if (this.system.surveyed.has(siteName)) return { ok: false, why: 'already surveyed' };
    if (this.probes <= 0) return { ok: false, why: 'no probes left' };
    return { ok: true, ...found };
  }

  survey(planetId, siteName) {
    const check = this.canSurvey(planetId, siteName);
    if (!check.ok) return check;
    const { planet, site } = check;
    const system = this.system;
    this.day += TUNING.surveyDays;
    this.probes -= 1;
    system.surveyed.add(site.name);
    this.stock[site.res] = (this.stock[site.res] || 0) + site.amount;
    const amount = site.amount;
    const res = site.res.toUpperCase();
    if (site.kind === 'monolith' && site.key) {
      this.keys += 1;
      this.note('SHARD', `${site.name} on ${planet.id}: ${res} +${amount}, and a route older than the charter. KEY ${this.keys}/${TUNING.shardKeys}.`, '#c9a6ef');
    } else {
      this.note('SURVEY', `${site.name} · ${planet.id}: ${res} +${amount}. Probe spent, ${this.probes} left.`, site.color || '#93a5bd');
    }
    this.lastFind = { planet, site, res, amount, day: this.day };
    return { ok: true, planet, site };
  }

  refine() {
    if (this.stock.ice < TUNING.refineIceCost) return { ok: false, why: 'no ice aboard' };
    this.stock.ice -= TUNING.refineIceCost;
    this.fuel = Math.min(TUNING.fuelMax, this.fuel + TUNING.refineIcePerFuel);
    this.day += 1;
    this.note('REFINE', `One ice core cracked in the kettle: +${TUNING.refineIcePerFuel} fuel, day spent. Tank ${Math.round(this.fuel)}.`, '#7fd8e8');
    return { ok: true };
  }

  get sitesSurveyed() {
    let count = 0;
    for (const system of this.galaxy.systems) count += system.surveyed.size;
    return count;
  }

  get sitesKnown() {
    let count = 0;
    for (const system of this.galaxy.systems) if (system.scanned) count += allSites(system).length;
    return count;
  }

  get worth() {
    const stock = this.stock;
    return stock.ice * 2 + stock.he3 * 6 + stock.salvage * 5 + stock.spore * 9 + stock.intel * 4 + this.keys * 25;
  }

  /** A site's short tag, as the chart and the cards show it. */
  static tag(site) {
    const def = siteDefinition(site.kind);
    return def.label;
  }
}

export function describeSite(site) {
  return siteDefinition(site.kind);
}
