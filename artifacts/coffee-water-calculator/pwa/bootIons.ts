import { resolve } from 'node:path';
import { normalizePath, type Plugin } from 'vite';
import { ionColor } from '../src/ChemColor';
import { ION_MAP, type IonId } from '../src/waterData';

// Coordinates are in the original 1024-square illustration. Generate the seven
// moving spheres at build time so they share the calculator's formulas and palette
// without loading React or the chemistry catalog before the splash can paint.
const positions: [IonId, number, number, number, number, number, number][] = [
  // ion           x    y   radius  drift  lift  period (s)
  ['magnesium',   383, 266, 103,    -47,  105,  3.2],
  ['calcium',     626, 306, 107,     38,  124,  3.6],
  ['potassium',   785, 411,  87,     43,   71,  2.6],
  ['chloride',    265, 464, 106,    -54,   78,  2.9],
  ['sulfate',     457, 425, 106,      9,   85,  3.8],
  ['sodium',      393, 605, 100,    -55,   70,  3.3],
  ['bicarbonate', 611, 540, 123,     20,   74,  3.0],
];

function renderIons() {
  return positions.map(([id, x, y, radius, drift, lift, seconds], index) => {
    const formula = ION_MAP[id].formula;
    const size = formula.length > 4 ? 47 : formula.length === 4 ? 62 : 74;
    return `<g transform="translate(${x} ${y}) scale(${radius / 100})" color="${ionColor(id)}">
      <g class="boot-ion" style="--dx:${drift}px;--dy:-${lift}px;--period:${seconds}s;--phase:-${index * 0.09}s">
        <use href="#boot-glass"/>
        <text y="3" font-size="${size}" text-anchor="middle" dominant-baseline="central">${formula}</text>
      </g>
    </g>`;
  }).join('');
}

export function bootIons(): Plugin {
  return {
    name: 'watermancer-boot-ions',
    transformIndexHtml(html, context) {
      // Vite rebases the SVG image in production. In dev it lives outside the web root.
      const logo = '../../assets/watermancer-header-256.webp';
      if (context.server) {
        const path = normalizePath(resolve(context.server.config.root, logo));
        html = html.replace(logo, '/@fs/' + path);
      }
      return html.replace('<!-- boot-ions -->', renderIons());
    },
  };
}
