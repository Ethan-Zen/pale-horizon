// Tuning for PALE HORIZON: one chart of thirty-odd suns, a survey ship with a fuel tank,
// and a horizon worth crossing. Every number the rules and the art share lives here.

export const WORLD = {
  width: 1280,
  height: 720,
  marginX: 62,
  marginY: 96,
  chartW: 812,
  chartH: 430,
};

export const TUNING = {
  fuelStart: 100,
  fuelMax: 120,
  probesStart: 8,
  scanDays: 1,
  scanFuel: 0,
  surveyDays: 2,
  jumpDaysPerLane: 2,
  refineIcePerFuel: 6,
  refineIceCost: 1,
  shardKeys: 3,
  endDay: 60,
  laneFuelMin: 4,
  laneFuelMax: 15,
};

export const RESOURCES = [
  { id: 'ice', label: 'ICE', unit: 'core', color: '#7fd8e8', blurb: 'volatiles, cracked into fuel' },
  { id: 'he3', label: 'HE-3', unit: 'flask', color: '#f2c96b', blurb: 'fusion stock for the long burn' },
  { id: 'salvage', label: 'SALVAGE', unit: 'crate', color: '#e69a6b', blurb: 'hulls cut open, parts kept' },
  { id: 'spore', label: 'SPORE', unit: 'seal', color: '#b6e08a', blurb: 'life, sealed and labelled' },
  { id: 'intel', label: 'INTEL', unit: 'chart', color: '#c9a6ef', blurb: 'routes the dead left behind' },
];

export const PALETTE = {
  void: '#05080f',
  void2: '#080d18',
  ink: '#e7eef8',
  dim: '#93a5bd',
  faint: '#5b6d86',
  line: '#22304a',
  line2: '#2f415f',
  amber: '#f5b24a',
  amberSoft: '#a97a30',
  cyan: '#5fd0d6',
  cyanSoft: '#2c6d74',
  magenta: '#e0709a',
  green: '#9fd88a',
  warm: '#ffd9a0',
  panel: 'rgba(8, 14, 24, 0.86)',
  panelEdge: 'rgba(120, 160, 205, 0.28)',
};

export const SHIP = {
  name: 'KESTREL',
  hull: 'survey cutter, class IV',
  registry: 'MF-2214',
};

export const FONT_STACK = '"Helvetica Neue", "Inter", "Segoe UI", Arial, sans-serif';
export const MONO_STACK = '"SF Mono", "JetBrains Mono", "DejaVu Sans Mono", monospace';
