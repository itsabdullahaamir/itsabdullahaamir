// Generates the four pixel-art shot button SVGs into assets/{shot}.svg.
// Run directly: node game/buttons.mjs

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PALETTE, drawText, textWidth } from './board.mjs';

const SHOTS = ['drive', 'pull', 'sweep', 'defend'];
const W = 176;
const H = 56;
const BORDER = 4;
const SIZE = 4;

function renderButton(shot) {
  const label = shot.toUpperCase();
  const tw = textWidth(label, SIZE);
  const th = 7 * SIZE;
  const tx = Math.round((W - tw) / 2);
  const ty = Math.round((H - th) / 2);

  const borderPath =
    `M0 0h${W}v${BORDER}h-${W}z` +
    `M0 ${H - BORDER}h${W}v${BORDER}h-${W}z` +
    `M0 ${BORDER}h${BORDER}v${H - BORDER * 2}h-${BORDER}z` +
    `M${W - BORDER} ${BORDER}h${BORDER}v${H - BORDER * 2}h-${BORDER}z`;

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" shape-rendering="crispEdges">` +
    `<title>Play ${label}</title>` +
    `<rect x="0" y="0" width="${W}" height="${H}" fill="${PALETTE.ink}"/>` +
    `<path fill="${PALETTE.bone}" d="${borderPath}"/>` +
    drawText(label, tx, ty, SIZE, PALETTE.bone) +
    `</svg>\n`
  );
}

const here = dirname(fileURLToPath(import.meta.url));
const assetsDir = resolve(here, '..', 'assets');
mkdirSync(assetsDir, { recursive: true });

for (const shot of SHOTS) {
  const outPath = resolve(assetsDir, `${shot}.svg`);
  writeFileSync(outPath, renderButton(shot), 'utf8');
  console.log(`wrote ${outPath}`);
}
