// The drawing kit: stars, worlds, the cutter, the rover and the small marks that read as a
// survey instrument. Shapes only, so every view draws the same objects at any scale.
import { PALETTE, FONT_STACK, MONO_STACK } from './config.js';
import { makeRng } from './rng.js';

export function text(ctx, value, x, y, options = {}) {
  const {
    size = 12,
    color = PALETTE.ink,
    font = FONT_STACK,
    weight = 400,
    align = 'left',
    baseline = 'alphabetic',
    spacing = 0,
    alpha = 1,
  } = options;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
  ctx.fillText(value, x, y);
  ctx.restore();
}

export function measure(ctx, value, size = 12, weight = 400, font = FONT_STACK, spacing = 0) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${font}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
  const width = ctx.measureText(value).width;
  ctx.restore();
  return width;
}

/** Draws text wrapped to a width, clipped to a height, and returns how many lines it drew. */
export function wrap(ctx, value, x, y, maxW, maxH, options = {}) {
  const { size = 11, color = PALETTE.ink, font = FONT_STACK, weight = 400, lineHeight = size * 1.35, maxLines = 99 } = options;
  ctx.save();
  ctx.font = `${weight} ${size}px ${font}`;
  const words = String(value).split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxW && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  const fit = Math.max(1, Math.min(maxLines, Math.floor(maxH / lineHeight) || 1));
  lines.slice(0, fit).forEach((row, i) => {
    const clipped = i === fit - 1 && lines.length > fit ? `${row.replace(/\s+\S*$/, '')}…` : row;
    text(ctx, clipped, x, y + i * lineHeight, { size, color, font, weight });
  });
  ctx.restore();
  return lines.length;
}

export function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, options = {}) {
  const { fill = PALETTE.panel, edge = PALETTE.panelEdge, radius = 3, alpha = 1, clip = null } = options;
  ctx.save();
  ctx.globalAlpha *= alpha;
  if (clip) {
    ctx.beginPath();
    ctx.rect(clip.x, clip.y, clip.w, clip.h);
    ctx.clip();
  }
  roundRect(ctx, x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  // A lit top edge, the way a cockpit panel catches the cabin light.
  const glow = ctx.createLinearGradient(x, y, x, y + 1.5);
  glow.addColorStop(0, 'rgba(180, 210, 240, 0.20)');
  glow.addColorStop(1, 'rgba(180, 210, 240, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x + 1, y + 1, w - 2, 1.4);
  ctx.restore();
}

export function hairline(ctx, x1, y1, x2, y2, color = PALETTE.line, width = 1, dash = null) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

export function bracket(ctx, x, y, w, h, color = PALETTE.amber, arm = 9, width = 1.4) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x, y + arm); ctx.lineTo(x, y); ctx.lineTo(x + arm, y);
  ctx.moveTo(x + w - arm, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + arm);
  ctx.moveTo(x + w, y + h - arm); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w - arm, y + h);
  ctx.moveTo(x + arm, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, y + h - arm);
  ctx.stroke();
  ctx.restore();
}

export function starfield(ctx, w, h, seed, { count = 420, brightest = 3 } = {}) {
  const rng = makeRng(seed);
  ctx.save();
  for (let i = 0; i < count; i += 1) {
    const x = rng.between(0, w);
    const y = rng.between(0, h);
    const mag = rng.next();
    const r = 0.35 + mag * mag * brightest * 0.42;
    const alpha = 0.16 + mag * 0.72;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = mag > 0.86 ? '#e9f2ff' : mag > 0.5 ? '#cddcf2' : '#9fb2cc';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (mag > 0.972) {
      ctx.globalAlpha = alpha * 0.5;
      ctx.strokeStyle = '#dfeaff';
      ctx.lineWidth = 0.6;
      const arm = 3.4 + mag * 4;
      ctx.beginPath();
      ctx.moveTo(x - arm, y); ctx.lineTo(x + arm, y);
      ctx.moveTo(x, y - arm); ctx.lineTo(x, y + arm);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function nebula(ctx, x, y, radius, color, alpha = 0.18) {
  const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
  grad.addColorStop(0, hexAlpha(color, alpha));
  grad.addColorStop(0.45, hexAlpha(color, alpha * 0.42));
  grad.addColorStop(1, hexAlpha(color, 0));
  ctx.save();
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function hexAlpha(hex, alpha) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** A world: a shaded ball with a terminator, a rim light, and markings that suit its kind. */
export function planet(ctx, x, y, r, options = {}) {
  const {
    hue = '#8a7f72',
    kind = 'rock',
    ring = false,
    sun = { x: x - r * 1.6, y: y - r * 1.2 },
    spin = 0.4,
    shadow = 0.82,
    rim = true,
    detail = true,
  } = options;

  ctx.save();
  if (ring) drawRing(ctx, x, y, r, hue, -0.42, true);

  const angle = Math.atan2(sun.y - y, sun.x - x);
  const gx = x + Math.cos(angle) * r * 0.42;
  const gy = y + Math.sin(angle) * r * 0.42;
  const body = ctx.createRadialGradient(gx, gy, r * 0.08, x, y, r * 1.04);
  body.addColorStop(0, lighten(hue, 0.42));
  body.addColorStop(0.42, hue);
  body.addColorStop(0.78, darken(hue, 0.42));
  body.addColorStop(1, darken(hue, 0.72));
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();

  if (detail && r > 5) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.globalAlpha = 0.5;
    if (kind === 'gas') {
      for (let i = -3; i <= 3; i += 1) {
        const bandY = y + (i / 3.3) * r;
        const bandH = Math.max(1.1, r * 0.13);
        ctx.fillStyle = i % 2 === 0 ? lighten(hue, 0.16) : darken(hue, 0.24);
        ctx.beginPath();
        ctx.ellipse(x + spin * r * 0.1, bandY, r * 1.05, bandH, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === 'ice' || kind === 'ocean') {
      ctx.fillStyle = lighten(hue, 0.5);
      ctx.globalAlpha = 0.32;
      ctx.beginPath();
      ctx.ellipse(x - r * 0.1, y - r * 0.82, r * 0.72, r * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x + r * 0.1, y + r * 0.86, r * 0.62, r * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
      if (kind === 'ocean') {
        ctx.globalAlpha = 0.22;
        ctx.fillStyle = darken(hue, 0.1);
        for (let i = 0; i < 4; i += 1) {
          ctx.beginPath();
          ctx.ellipse(x + r * (i * 0.3 - 0.5), y + r * (0.2 - i * 0.34), r * 0.26, r * 0.14, 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (kind === 'lava') {
      ctx.globalAlpha = 0.75;
      ctx.strokeStyle = '#ff9a5e';
      ctx.lineWidth = Math.max(0.6, r * 0.06);
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x - r * 0.7 + i * r * 0.5, y + r * 0.5 - i * r * 0.2);
        ctx.quadraticCurveTo(x + r * 0.1, y - r * 0.1 + i * r * 0.3, x + r * 0.6, y + r * 0.3);
        ctx.stroke();
      }
    } else {
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = darken(hue, 0.4);
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * Math.PI * 2 + spin;
        const rr = r * (0.2 + ((i * 37) % 10) / 22);
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8, r * (0.06 + ((i * 13) % 7) / 60), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Terminator: the side away from the sun.
    const night = ctx.createRadialGradient(gx, gy, r * 0.42, x, y, r * 1.16);
    night.addColorStop(0, 'rgba(3, 6, 12, 0)');
    night.addColorStop(0.62, `rgba(3, 6, 12, ${0.24 * shadow})`);
    night.addColorStop(1, `rgba(2, 4, 9, ${shadow})`);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = night;
    ctx.fill();
  }

  if (rim) {
    ctx.beginPath();
    ctx.arc(x, y, r - 0.4, -Math.PI * 0.95 + angle, Math.PI * 0.05 + angle);
    ctx.strokeStyle = hexAlpha(lighten(hue, 0.75), 0.55);
    ctx.lineWidth = Math.max(0.5, r * 0.045);
    ctx.stroke();
  }
  if (ring) drawRing(ctx, x, y, r, hue, -0.42, false);
  ctx.restore();
}

function drawRing(ctx, x, y, r, hue, tilt, back) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.globalAlpha = back ? 0.55 : 0.8;
  const bands = [
    { r: r * 1.42, w: r * 0.13, a: 0.5 },
    { r: r * 1.62, w: r * 0.07, a: 0.35 },
    { r: r * 1.78, w: r * 0.04, a: 0.22 },
  ];
  for (const band of bands) {
    ctx.beginPath();
    ctx.strokeStyle = hexAlpha(lighten(hue, 0.5), band.a);
    ctx.lineWidth = band.w;
    if (back) {
      ctx.ellipse(0, 0, band.r, band.r * 0.28, 0, Math.PI, Math.PI * 2);
    } else {
      ctx.ellipse(0, 0, band.r, band.r * 0.28, 0, 0, Math.PI);
    }
    ctx.stroke();
  }
  ctx.restore();
}

export function ship(ctx, x, y, scale, options = {}) {
  const { angle = -0.15, thrust = 0, color = '#d7e3f2', dark = '#5a6b82', glow = true, landing = false } = options;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  if (thrust > 0 && glow) {
    const flame = ctx.createLinearGradient(-26, 0, -46 - thrust * 22, 0);
    flame.addColorStop(0, 'rgba(255, 214, 150, 0.85)');
    flame.addColorStop(0.45, 'rgba(255, 156, 92, 0.5)');
    flame.addColorStop(1, 'rgba(255, 120, 70, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-24, -4.4);
    ctx.quadraticCurveTo(-38 - thrust * 20, 0, -24, 4.4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-34, -2.2);
    ctx.quadraticCurveTo(-46 - thrust * 16, 0, -34, 2.2);
    ctx.closePath();
    ctx.fillStyle = 'rgba(220, 240, 255, 0.8)';
    ctx.fill();
  }

  // Hull: a blunt wedge with a survey dish on the spine.
  const hull = ctx.createLinearGradient(0, -14, 0, 14);
  hull.addColorStop(0, '#f0f6ff');
  hull.addColorStop(0.42, color);
  hull.addColorStop(1, dark);
  ctx.beginPath();
  ctx.moveTo(34, 0);
  ctx.lineTo(16, -7.4);
  ctx.lineTo(-12, -9.6);
  ctx.lineTo(-22, -5.4);
  ctx.lineTo(-22, 5.4);
  ctx.lineTo(-12, 9.6);
  ctx.lineTo(16, 7.4);
  ctx.closePath();
  ctx.fillStyle = hull;
  ctx.fill();
  ctx.strokeStyle = 'rgba(12, 20, 33, 0.55)';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // Nacelles.
  for (const side of [-1, 1]) {
    roundRect(ctx, -26, side * 8 - 2.6, 20, 5.2, 2.4);
    ctx.fillStyle = side < 0 ? '#c3d2e4' : '#aebfd4';
    ctx.fill();
    ctx.strokeStyle = 'rgba(12, 20, 33, 0.5)';
    ctx.lineWidth = 0.7;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-26, side * 8, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = thrust > 0 ? '#ffcf8a' : '#38485f';
    ctx.fill();
  }

  // Spine and dish.
  hairline(ctx, 12, 0, -18, 0, 'rgba(20, 32, 48, 0.5)', 1.2);
  ctx.beginPath();
  ctx.arc(2, -10.4, 5.2, Math.PI * 0.12, Math.PI * 0.88, true);
  ctx.strokeStyle = '#e8f1ff';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  hairline(ctx, 2, -10.4, 2, -6, '#cfe0f2', 0.9);

  // Cabin lights.
  ctx.beginPath();
  ctx.arc(22, 0, 1.9, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(120, 220, 235, 0.95)';
  ctx.fill();
  if (landing) {
    for (const side of [-1, 1]) {
      hairline(ctx, -6, side * 6, -10, side * 13, '#7d8ea6', 1.1);
      ctx.beginPath();
      ctx.arc(-10, side * 13, 1.6, 0, Math.PI * 2);
      ctx.fillStyle = '#7d8ea6';
      ctx.fill();
    }
  }
  ctx.restore();
}

export function rover(ctx, x, y, scale, options = {}) {
  const { heading = 0, light = true, color = '#e7eef8' } = options;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(heading);

  // Tracks it left behind are drawn by the caller; here, the machine.
  ctx.save();
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = '#02040a';
  ctx.beginPath();
  ctx.ellipse(0, 12, 30, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Six wheels, three a side, seen almost side-on.
  for (const side of [0, 1]) {
    for (let i = 0; i < 3; i += 1) {
      const wx = -17 + i * 17;
      const wy = 2 + side * 7;
      ctx.beginPath();
      ctx.arc(wx, wy, 5.6, 0, Math.PI * 2);
      ctx.fillStyle = side === 0 ? '#39434f' : '#2a323c';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(wx, wy, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = '#7b8794';
      ctx.fill();
    }
  }
  // Chassis.
  roundRect(ctx, -24, -8, 48, 12, 2.4);
  const body = ctx.createLinearGradient(0, -8, 0, 4);
  body.addColorStop(0, '#f6faff');
  body.addColorStop(1, '#9daebf');
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = 'rgba(10, 18, 30, 0.6)';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  // Sample box and mast.
  roundRect(ctx, 8, -12, 12, 5, 1);
  ctx.fillStyle = '#c8a06a';
  ctx.fill();
  hairline(ctx, -8, -8, -8, -20, '#c9d6e5', 1.4);
  ctx.beginPath();
  ctx.arc(-8, -22, 4.4, 0.15, Math.PI - 0.15, true);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  hairline(ctx, -8, -22, -8, -18, color, 0.9);
  // Instrument lamp.
  if (light) {
    const lamp = ctx.createRadialGradient(20, -3, 0, 20, -3, 16);
    lamp.addColorStop(0, 'rgba(150, 240, 250, 0.85)');
    lamp.addColorStop(1, 'rgba(150, 240, 250, 0)');
    ctx.fillStyle = lamp;
    ctx.beginPath();
    ctx.arc(20, -3, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(20, -3, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = '#bff4ff';
    ctx.fill();
  }
  ctx.restore();
}

export function beam(ctx, x, y, angle, length, spread, color = '#8fe3ea') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const grad = ctx.createLinearGradient(0, 0, length, 0);
  grad.addColorStop(0, hexAlpha(color, 0.5));
  grad.addColorStop(0.65, hexAlpha(color, 0.14));
  grad.addColorStop(1, hexAlpha(color, 0));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(length, -length * spread);
  ctx.lineTo(length, length * spread);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function scanRing(ctx, x, y, r, color = PALETTE.cyan, alpha = 0.5) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.1;
  ctx.setLineDash([5, 7]);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = alpha * 0.6;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.66, -0.4, 1.9);
  ctx.stroke();
  ctx.restore();
}

export function siteMark(ctx, x, y, kind, options = {}) {
  const { size = 7, color = '#9ec8f0', label = null, labelSide = 1, alpha = 1, pulse = 0 } = options;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);

  if (pulse > 0) {
    ctx.beginPath();
    ctx.arc(0, 0, size + 4 + pulse * 6, 0, Math.PI * 2);
    ctx.strokeStyle = hexAlpha(color, 0.45 * (1 - pulse));
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  ctx.beginPath();
  if (kind === 'monolith' || kind === 'shard') {
    ctx.moveTo(0, -size); ctx.lineTo(size * 0.52, -size * 0.2); ctx.lineTo(size * 0.3, size); ctx.lineTo(-size * 0.3, size); ctx.lineTo(-size * 0.52, -size * 0.2);
  } else if (kind === 'wreck') {
    ctx.moveTo(-size, size * 0.6); ctx.lineTo(-size * 0.2, -size * 0.8); ctx.lineTo(size, -size * 0.2); ctx.lineTo(size * 0.4, size * 0.6);
  } else if (kind === 'vent') {
    ctx.moveTo(-size, size * 0.7); ctx.lineTo(0, -size); ctx.lineTo(size, size * 0.7);
  } else if (kind === 'glacier') {
    ctx.moveTo(-size, size * 0.5); ctx.lineTo(-size * 0.2, -size * 0.9); ctx.lineTo(size * 0.4, -size * 0.1); ctx.lineTo(size, size * 0.5);
  } else if (kind === 'spore') {
    ctx.arc(0, 0, size * 0.82, 0, Math.PI * 2);
  } else if (kind === 'relay') {
    ctx.moveTo(0, size); ctx.lineTo(0, -size * 0.4);
    ctx.moveTo(-size * 0.75, -size * 0.4); ctx.quadraticCurveTo(0, -size * 1.4, size * 0.75, -size * 0.4);
  } else {
    ctx.arc(0, 0, size * 0.7, 0, Math.PI * 2);
  }
  ctx.closePath();
  ctx.fillStyle = hexAlpha(color, 0.28);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  if (label) {
    ctx.globalAlpha = alpha * 0.95;
    text(ctx, label, labelSide > 0 ? size + 6 : -size - 6, 3.6, {
      size: 9,
      color,
      font: MONO_STACK,
      spacing: 0.8,
      align: labelSide > 0 ? 'left' : 'right',
    });
  }
  ctx.restore();
}

export function lighten(hex, amount) {
  return shift(hex, Math.round(255 * amount));
}

export function darken(hex, amount) {
  return shift(hex, -Math.round(255 * amount));
}

function shift(hex, delta) {
  const clean = hex.replace('#', '');
  const parts = [0, 2, 4].map((i) => parseInt(clean.slice(i, i + 2), 16));
  const out = parts.map((v) => Math.max(0, Math.min(255, v + delta)));
  return `#${out.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function arrow(ctx, x1, y1, x2, y2, color, width = 1.2, headSize = 6) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - Math.cos(angle - 0.42) * headSize, y2 - Math.sin(angle - 0.42) * headSize);
  ctx.lineTo(x2 - Math.cos(angle + 0.42) * headSize, y2 - Math.sin(angle + 0.42) * headSize);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function ticks(ctx, x, y, w, count, color = PALETTE.line2) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  for (let i = 0; i <= count; i += 1) {
    const tx = x + (i / count) * w;
    const tall = i % 5 === 0;
    ctx.beginPath();
    ctx.moveTo(tx, y);
    ctx.lineTo(tx, y + (tall ? 5 : 2.6));
    ctx.stroke();
  }
  ctx.restore();
}
