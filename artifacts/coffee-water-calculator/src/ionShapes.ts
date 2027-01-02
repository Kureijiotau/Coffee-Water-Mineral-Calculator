/**
 * Each ion has a shape, on the bouba / kiki idea: soft blobs round and sweeten a cup, spikes brighten or dry it.
 * The owner's picks, from their own tasting notes (2027-01-02). Draw with `<path d>` or `new Path2D(d)`.
 */
export type ShapeIonId = 'calcium' | 'magnesium' | 'sodium' | 'potassium' | 'bicarbonate' | 'chloride' | 'sulfate';

export const ION_SHAPE_NOTES: Record<ShapeIonId, string> = {
  magnesium: 'Kiki: bright spikes',
  sulfate: 'Thin kiki: crisp and drying',
  potassium: 'Half and half: small flower',
  calcium: 'Heavy pebble, pointed when low',
  sodium: 'Soft bouba blob',
  chloride: 'Sticky drip',
  bicarbonate: 'Cushion ring: blunts spikes',
};

export interface ShapeOptions {
  /** 0–1: how much of the spikes survive the buffer. 1 = fully sharp. */
  sharp?: number;
  /** mg/L: calcium is a little pointed when low and a smooth pebble from 6 up. */
  amount?: number;
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const tri = (u: number) => 1 - Math.abs(2 * (u - Math.floor(u)) - 1);
/** Rounded bumps in the same places as the spikes: what a buffered kiki looks like. */
const bump = (u: number) => 0.5 + 0.5 * Math.cos(u * Math.PI * 2);
const f = (x: number) => Math.round(x * 100) / 100;

/** A closed outline from a radius that changes with the angle, 0 at the top. */
function polar(r: number, steps: number, radius: (turn: number) => number): string {
  let d = '';
  for (let i = 0; i < steps; i++) {
    const turn = i / steps, a = turn * Math.PI * 2, p = radius(turn) * r;
    d += `${i ? 'L' : 'M'}${f(p * Math.sin(a))} ${f(-p * Math.cos(a))}`;
  }
  return d + 'Z';
}

const circle = (r: number, sweep: number) =>
  `M${f(r)} 0A${f(r)} ${f(r)} 0 1 ${sweep} ${f(-r)} 0A${f(r)} ${f(r)} 0 1 ${sweep} ${f(r)} 0Z`;

/** SVG path for an ion's shape, centred on 0,0, about `r` from centre to edge. */
export function ionShapePath(ion: ShapeIonId, r: number, { sharp = 1, amount = 4 }: ShapeOptions = {}): string {
  const k = clamp01(sharp);
  switch (ion) {
    case 'magnesium':
      return polar(r * 1.16, 180, t => (1 - k) * (0.68 + 0.18 * bump(t * 9)) + k * (0.44 + 0.56 * tri(t * 9 + 0.5) ** 1.7));
    case 'sulfate':
      return polar(r * 1.28, 160, t => (1 - k) * (0.42 + 0.34 * bump(t * 4)) + k * (0.2 + 0.8 * tri(t * 4 + 0.5) ** 2.6));
    case 'potassium':
      return polar(r * 1.08, 150, t => 0.6 + 0.4 * Math.abs(Math.cos(t * Math.PI * 5)) ** 0.55);
    case 'sodium':
      return polar(r, 90, t => {
        const a = t * Math.PI * 2;
        return 0.93 + 0.08 * Math.cos(3 * a + 1.4) + 0.035 * Math.sin(5 * a);
      });
    case 'calcium': {
      const point = clamp01((6 - amount) / 4);
      let d = '';
      for (let i = 0; i < 100; i++) {
        const turn = i / 100, a = turn * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
        const grow = (1 + 0.2 * point * (tri(turn * 5 + 0.5) ** 2 - 0.33)) * r;
        const x = Math.sign(s) * Math.abs(s) ** (2 / 3) * 1.1 * grow;
        const y = -Math.sign(c) * Math.abs(c) ** (2 / 3) * 0.88 * grow;
        d += `${i ? 'L' : 'M'}${f(x)} ${f(y)}`;
      }
      return d + 'Z';
    }
    case 'chloride': {
      const p = (x: number, y: number) => `${f(x * r * 0.94)} ${f((y + 0.08) * r * 0.94)}`;
      return `M${p(-0.2, -1.04)}C${p(-0.2, -1.34)} ${p(0.2, -1.34)} ${p(0.2, -1.04)}`
        + `C${p(0.2, -0.62)} ${p(1.02, -0.36)} ${p(1.02, 0.3)}C${p(1.02, 0.86)} ${p(0.57, 1.1)} ${p(0, 1.1)}`
        + `C${p(-0.57, 1.1)} ${p(-1.02, 0.86)} ${p(-1.02, 0.3)}C${p(-1.02, -0.36)} ${p(-0.2, -0.62)} ${p(-0.2, -1.04)}Z`;
    }
    case 'bicarbonate':
      return circle(r, 1) + circle(r * 0.48, 0);
  }
}

/** Spikes soften as KH climbs; a lot of sodium or calcium rounds them a little too. */
export function shapeSharpness(kh: number, sodium = 0, calcium = 0): number {
  return Math.max(0.2, clamp01(1 - (kh - 8) / 22 - 0.02 * Math.max(0, sodium - 4) - 0.015 * Math.max(0, calcium - 5)));
}
