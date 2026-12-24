import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const css = readFileSync(new URL('../src/app/tokens.css', import.meta.url),'utf8');
const tokens = new Map(Array.from(css.matchAll(/--([\w-]+):\s*([^;]+);/g), m => [m[1], m[2]]));
function luminance(name) {
  const value = tokens.get(name);
  const alias = value.match(/^var\(--([\w-]+)\)$/);
  if (alias) return luminance(alias[1]);
  assert.match(value, /^#[0-9a-f]{6}$/i);
  const [r,g,b] = value.slice(1).match(/../g).map(hex => {
    const v = parseInt(hex, 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return .2126*r + .7152*g + .0722*b;
}
for (const [fg, bg, minimum = 4.5] of [
  ['ink','canvas'], ['muted','canvas'], ['secondary-on-white','surface'],
  ['on-action','action'], ['on-action','hover'], ['on-panel','panel'],
  ['accent','panel'], ['ink','time'], ['action','canvas'], ['ink','accent'],
  ['success','success-bg'], ['danger','danger-bg'], ['on-action','danger'],
  ['warning','warning-bg'], ['focus','canvas',3], ['focus','surface',3],
  ['input-edge','canvas',3],
]) {
  const [dark,light] = [luminance(fg),luminance(bg)].sort((a,b) => a-b);
  const ratio = (light+.05)/(dark+.05);
  console.log(fg, bg, ratio.toFixed(2));
  assert.ok(ratio >= minimum);
}
