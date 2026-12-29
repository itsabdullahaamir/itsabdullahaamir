// Pixel-art SVG scoreboard renderer for Abdullah's GitHub profile cricket match.
// Zero dependencies, Node 24 ESM, flat 8px grid, strict 6-colour palette.

export const PALETTE = Object.freeze({
  ink: '#141210',
  paper: '#d8cfc0',
  shadow: '#3b342e',
  dusk: '#2a3742',
  bone: '#efe7d8',
  red: '#c4321e',
});

const CELL = 8;
const W = 880; // 110 cells
const H = 440; // 55 cells
const COLS = W / CELL;
const ROWS = H / CELL;

// 5x7 bitmap font (each row is a 5-char string of '#' and '.')
const FONT = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.###.'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  J: ['..###', '...#.', '...#.', '...#.', '#..#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  0: ['.###.', '#..##', '#.#.#', '#.#.#', '##..#', '#...#', '.###.'],
  1: ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  2: ['.###.', '#...#', '....#', '..##.', '.#...', '#....', '#####'],
  3: ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  4: ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  5: ['#####', '#....', '#....', '####.', '....#', '....#', '####.'],
  6: ['.###.', '#...#', '#....', '####.', '#...#', '#...#', '.###.'],
  7: ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  8: ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  9: ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  '/': ['....#', '...#.', '...#.', '..#..', '.#...', '.#...', '#....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
  ',': ['.....', '.....', '.....', '.....', '..#..', '..#..', '.#...'],
  "'": ['..#..', '..#..', '.....', '.....', '.....', '.....', '.....'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '?': ['.###.', '#...#', '....#', '..##.', '..#..', '.....', '..#..'],
  '-': ['.....', '.....', '.....', '.###.', '.....', '.....', '.....'],
  ':': ['.....', '..#..', '..#..', '.....', '..#..', '..#..', '.....'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
};

const BUBBLE_LINES = {
  full: ["NEXT ONE'S", 'FULL'],
  short: ["NEXT ONE'S", 'SHORT'],
  spin: ['NEXT ONE', 'SPINS'],
  yorker: ['YORKER', 'COMING'],
};

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function textWidth(str, size) {
  const s = String(str ?? '');
  if (!s.length) return 0;
  return (s.length * 6 - 1) * size;
}

// Returns one <path> element drawing str in the 5x7 bitmap font.
export function drawText(str, x, y, size, color) {
  const s = String(str ?? '').toUpperCase();
  const parts = [];
  for (let i = 0; i < s.length; i++) {
    const glyph = FONT[s[i]] || FONT[' '];
    const ox = x + i * 6 * size;
    for (let row = 0; row < 7; row++) {
      const line = glyph[row];
      let col = 0;
      while (col < 5) {
        if (line[col] === '#') {
          let end = col + 1;
          while (end < 5 && line[end] === '#') end++;
          const rx = ox + col * size;
          const ry = y + row * size;
          const rw = (end - col) * size;
          parts.push(`M${rx} ${ry}h${rw}v${size}h-${rw}z`);
          col = end;
        } else {
          col++;
        }
      }
    }
  }
  return `<path fill="${color}" d="${parts.join('')}"/>`;
}

// Helper to merge grid cells (col, row) by colour into one <path> per colour.
function createLayer() {
  const map = new Map();
  return {
    set(col, row, color) {
      if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return;
      map.set(`${col},${row}`, color);
    },
    rect(col, row, w, h, color) {
      for (let r = row; r < row + h; r++) {
        for (let c = col; c < col + w; c++) {
          this.set(c, r, color);
        }
      }
    },
    stamp(col, row, rows, paletteMap) {
      for (let r = 0; r < rows.length; r++) {
        const line = rows[r];
        for (let c = 0; c < line.length; c++) {
          const ch = line[c];
          if (ch === '.' || ch === ' ') continue;
          const color = paletteMap[ch];
          if (color) this.set(col + c, row + r, color);
        }
      }
    },
    toPaths(order) {
      // Group occupied cells by color -> row -> sorted cols
      const byColor = new Map();
      for (const [key, color] of map) {
        const sep = key.indexOf(',');
        const c = Number(key.slice(0, sep));
        const r = Number(key.slice(sep + 1));
        if (!byColor.has(color)) byColor.set(color, new Map());
        const byRow = byColor.get(color);
        if (!byRow.has(r)) byRow.set(r, []);
        byRow.get(r).push(c);
      }

      const colors = order
        ? [...order.filter((col) => byColor.has(col)), ...[...byColor.keys()].filter((col) => !order.includes(col))]
        : [...byColor.keys()];

      const out = [];
      for (const color of colors) {
        const byRow = byColor.get(color);
        const rows = [...byRow.keys()].sort((a, b) => a - b);
        const d = [];
        for (const r of rows) {
          const cols = byRow.get(r).sort((a, b) => a - b);
          let i = 0;
          while (i < cols.length) {
            const start = cols[i];
            let end = start + 1;
            while (i + 1 < cols.length && cols[i + 1] === end) {
              i++;
              end++;
            }
            const x = start * CELL;
            const y = r * CELL;
            const w = (end - start) * CELL;
            d.push(`M${x} ${y}h${w}v${CELL}h-${w}z`);
            i++;
          }
        }
        if (d.length) out.push(`<path fill="${color}" d="${d.join('')}"/>`);
      }
      return out.join('');
    },
  };
}

// Deterministic hash for subtle crowd / star scatter (no Math.random).
function hash(a, b) {
  let n = (a * 374761393 + b * 668265263) ^ 0x5bf03635;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) % 100;
}

function buildBackground() {
  const g = createLayer();

  // Subtle sparse stars in open dusk sky (kept clear of score, bubble, towers, and figures).
  const stars = [
    [48, 1], [89, 3], [96, 6], [92, 14],
    [15, 22], [35, 21], [54, 21], [75, 20],
  ];
  for (const [c, r] of stars) g.set(c, r, PALETTE.paper);

  // Two symmetric floodlight towers (cols 2..8 and cols 101..107, rows 17..30).
  const towers = [2, 101];
  for (const tc of towers) {
    // Lamp head casing (7x5 cells, ink)
    g.rect(tc, 17, 7, 5, PALETTE.ink);
    // 3x2 grid of bone lamps inside
    for (const lr of [18, 20]) {
      for (const lc of [tc + 1, tc + 3, tc + 5]) {
        g.set(lc, lr, PALETTE.bone);
      }
    }
    // Mast lattice down to stadium roofline (cols tc+2..tc+4, rows 22..29)
    for (let r = 22; r < 30; r++) {
      g.set(tc + 2, r, PALETTE.ink);
      g.set(tc + 4, r, PALETTE.ink);
      g.set(tc + 3, r, r % 2 === 0 ? PALETTE.shadow : PALETTE.ink);
    }
    // Small base plinth above stand
    g.rect(tc + 1, 27, 5, 1, PALETTE.ink);
  }

  // Stadium roofline silhouette: stepped shoulders on far left/right, low bowl across
  // the pitch so bowler's black hair and batter's helmet sit clearly against dusk sky.
  for (let c = 0; c < COLS; c++) {
    let roof = 30;
    if (c < 12 || c >= 98) roof = 28;
    else if (c < 16 || c >= 94) roof = 29;
    // Small pavilion canopy bump behind center sightline
    if (c >= 47 && c <= 62) roof = 29;
    if (c >= 50 && c <= 59) roof = 28;
    g.rect(c, roof, 1, 35 - roof, PALETTE.ink);
  }

  // Stadium fascia / handrail rim (dark shadow)
  for (let c = 0; c < COLS; c++) {
    if (c < 12 || c >= 98) {
      g.set(c, 29, PALETTE.shadow);
    } else if (c < 16 || c >= 94) {
      g.set(c, 30, PALETTE.shadow);
    } else if (c >= 50 && c <= 59) {
      g.set(c, 29, PALETTE.shadow);
    } else {
      g.set(c, 30, PALETTE.shadow);
    }
  }

  // Scattered crowd pixels (shadow + occasional paper). Keep quieter behind figures/ball.
  for (let r = 30; r <= 33; r++) {
    for (let c = 0; c < COLS; c++) {
      // Keep the bowler head/arm area and batter area dimmer for silhouette clarity.
      const nearBowler = c >= 16 && c <= 28 && r <= 31;
      const nearBatter = c >= 72 && c <= 93 && r <= 31;
      const v = hash(c, r);
      if (nearBowler || nearBatter) {
        if (v < 16) g.set(c, r, PALETTE.shadow);
      } else if (r === 30) {
        if (v < 18) g.set(c, r, PALETTE.shadow);
      } else {
        if (v < 34) g.set(c, r, PALETTE.shadow);
        else if (v >= 91) g.set(c, r, PALETTE.paper);
      }
    }
  }

  // Boundary fence wall / strip
  g.rect(0, 34, COLS, 1, PALETTE.ink);
  for (let c = 0; c < COLS; c += 6) {
    g.rect(c, 34, 3, 1, PALETTE.shadow);
  }

  // Outfield grass (dark shadow) rows 35..43
  g.rect(0, 35, COLS, 9, PALETTE.shadow);
  // Subtle dark mowing / depth band near boundary wall
  g.rect(0, 35, COLS, 1, PALETTE.ink);
  for (let c = 0; c < COLS; c += 2) {
    g.set(c, 35, PALETTE.shadow);
  }

  // Bottom dark apron for over strip (rows 44..54)
  g.rect(0, 44, COLS, 11, PALETTE.ink);

  // Paper-coloured pitch strip across the lower third (rows 39..41, cols 16..93)
  g.rect(16, 39, 78, 3, PALETTE.paper);
  // Crisp thin bone pitch edges / creases
  g.rect(28, 39, 1, 3, PALETTE.bone); // bowler popping crease
  g.rect(80, 39, 1, 3, PALETTE.bone); // batter popping crease
  g.rect(86, 39, 1, 3, PALETTE.bone); // bowling crease

  // Very subtle turf seam lip row below pitch edge
  g.rect(16, 42, 78, 1, PALETTE.ink);

  return g.toPaths([PALETTE.ink, PALETTE.shadow, PALETTE.paper, PALETTE.bone]);
}

function buildBowlerBody() {
  const g = createLayer();
  // Abdullah on LEFT facing RIGHT: black hair, bone kit, paper face, ink shoes.
  // Feet sit flush on row 39 (pitch strip top).
  const paletteMap = {
    I: PALETTE.ink,
    B: PALETTE.bone,
    P: PALETTE.paper,
    S: PALETTE.shadow,
  };
  g.stamp(
    17,
    27,
    [
      '.....III..', // r27: black hair (1-cell gap from raised arm at col 20!)
      '.....IPP..', // r28: hair + face facing right
      '......P.P.', // r29: neck + raised front guide hand
      '...BBBBBB.', // r30: shoulders + front arm
      '....BBBB..', // r31: chest leaning into delivery
      '....BBB...', // r32: mid torso
      '....BBB...', // r33: waist
      '...BBBB...', // r34: hips/trousers
      '..BB..BB..', // r35: athletic bowling stride
      '.BB...BB..', // r36: back leg / front leg
      '.B.....B..', // r37: knees
      'BB.....B..', // r38: calves
      'II.....II.', // r39: shoes planted on pitch
    ],
    paletteMap,
  );
  return g.toPaths([PALETTE.ink, PALETTE.paper, PALETTE.bone]);
}

function buildBowlerArm() {
  const g = createLayer();
  // Bowling arm anchored at back shoulder pivot (col 20, row 30 -> (164, 244)).
  // Static base pose: raised straight up at release point!
  const paletteMap = {
    B: PALETTE.bone,
    P: PALETTE.paper,
  };
  g.stamp(
    20,
    24,
    [
      'P', // r24: hand (release point x=160, y=192)
      'P', // r25: forearm
      'P', // r26: elbow
      'B', // r27: short sleeve
      'B', // r28: upper arm
      'B', // r29: deltoid
      'B', // r30: shoulder joint
    ],
    paletteMap,
  );
  return g.toPaths([PALETTE.bone, PALETTE.paper]);
}

function buildBatterBody() {
  const g = createLayer();
  // Batter on RIGHT facing LEFT: ink helmet, paper face, bone kit & pads with paper knee rolls, ink shoes.
  const paletteMap = {
    I: PALETTE.ink,
    B: PALETTE.bone,
    P: PALETTE.paper,
    S: PALETTE.shadow,
  };
  g.stamp(
    75,
    27,
    [
      '.....III..', // r27: helmet dome
      '....IIIII.', // r28: helmet + peak facing left
      '.....PPI..', // r29: face under brim
      '......P...', // r30: neck
      '.....BBB..', // r31: shoulders
      '....BBBB..', // r32: torso
      '....BBBB..', // r33: waist
      '....BBB...', // r34: hips
      '....BB.B..', // r35: thighs
      '...BB..BB.', // r36: pads
      '...PP..PP.', // r37: knee rolls
      '...BB..BB.', // r38: shin guards
      '...II..II.', // r39: shoes planted on pitch
    ],
    paletteMap,
  );
  return g.toPaths([PALETTE.ink, PALETTE.paper, PALETTE.bone]);
}

function buildBatterBat() {
  // Drawn straight, then tilted: a stair-stepped diagonal falls apart when it swings.
  return (
    `<g transform="rotate(38 628 260)">` +
    `<rect x="624" y="252" width="8" height="24" fill="${PALETTE.shadow}"/>` +
    `<rect x="620" y="272" width="16" height="44" fill="${PALETTE.paper}"/>` +
    `<rect x="620" y="252" width="16" height="12" fill="${PALETTE.bone}"/>` +
    `</g>`
  );
}

function buildStumps() {
  // Three crisp vertical bone stumps (cols 87, 89, 91, rows 35..39) + two paper bails on row 35.
  // Each piece is its own <g> so wicket animation knocks them askew independently.
  const stumpRect = (col) =>
    `<rect x="${col * CELL}" y="${35 * CELL}" width="${CELL}" height="${5 * CELL}" fill="${PALETTE.bone}"/>`;
  const bailRect = (col) =>
    `<rect x="${col * CELL}" y="${35 * CELL}" width="${CELL}" height="${CELL}" fill="${PALETTE.paper}"/>`;

  return (
    `<g class="stump stump-l">${stumpRect(87)}</g>` +
    `<g class="stump stump-m">${stumpRect(89)}</g>` +
    `<g class="stump stump-r">${stumpRect(91)}</g>` +
    `<g class="bail bail-l">${bailRect(88)}</g>` +
    `<g class="bail bail-r">${bailRect(90)}</g>`
  );
}

function buildSpeechBubble(nextDelivery) {
  const key = BUBBLE_LINES[nextDelivery] ? nextDelivery : 'full';
  const [line1, line2] = BUBBLE_LINES[key];

  // Placed near the center-right above the pitch, tail pointing down-left toward bowler.
  // Never overlaps score (x=32..293), OVER/BEST (x=32..341), towers (cols 2..8, 101..107), or figures.
  const bx = 416; // col 52
  const by = 24;  // row 3
  const bw = 272; // 34 cells -> ends at 688 (col 86), leaving 192px open sky on right for 6s
  const bh = 96;  // 12 cells -> ends at 120 (row 15), 16px clear above towers at y=136
  const size = 4;

  const x1 = bx + Math.round((bw - textWidth(line1, size)) / 2);
  const x2 = bx + Math.round((bw - textWidth(line2, size)) / 2);
  const y1 = by + 16;
  const y2 = y1 + 36;

  // Main bone box + stepped pixel tail stepping down-left toward Abdullah
  const tailPath =
    `M${bx} ${by}h${bw}v${bh}h-${bw}z` +
    `M${bx - 8} ${by + 72}h8v16h-8z` +
    `M${bx - 16} ${by + 88}h8v16h-8z` +
    `M${bx - 24} ${by + 104}h8v8h-8z`;

  return (
    `<path fill="${PALETTE.bone}" d="${tailPath}"/>` +
    drawText(line1, x1, y1, size, PALETTE.ink) +
    drawText(line2, x2, y2, size, PALETTE.ink)
  );
}

function buildOverStrip(over) {
  const outcomes = Array.isArray(over) ? over.slice(0, 6) : [];
  const boxSize = 64; // 8x8 cells
  const border = 8;   // 1 cell border
  const gap = 16;     // 2 cells gap
  const startX = 208; // (880 - (6*64 + 5*16)) / 2 = 208 (col 26)
  const y = 360;      // row 45 -> ends at 424 (row 53)

  const parts = [];
  for (let i = 0; i < 6; i++) {
    const x = startX + i * (boxSize + gap);
    const has = i < outcomes.length;
    const val = has ? outcomes[i] : null;

    if (!has) {
      // Empty box: shadow outline only
      const d =
        `M${x} ${y}h${boxSize}v${border}h-${boxSize}z` +
        `M${x} ${y + boxSize - border}h${boxSize}v${border}h-${boxSize}z` +
        `M${x} ${y + border}h${border}v${boxSize - border * 2}h-${border}z` +
        `M${x + boxSize - border} ${y + border}h${border}v${boxSize - border * 2}h-${border}z`;
      parts.push(`<path fill="${PALETTE.shadow}" d="${d}"/>`);
      continue;
    }

    if (val === 'W') {
      // Wicket: solid signal red box + bone "W" (only red element besides the ball!)
      parts.push(`<rect x="${x}" y="${y}" width="${boxSize}" height="${boxSize}" fill="${PALETTE.red}"/>`);
      const tw = textWidth('W', 5);
      const tx = x + Math.round((boxSize - tw) / 2);
      const ty = y + Math.round((boxSize - 35) / 2);
      parts.push(drawText('W', tx, ty, 5, PALETTE.bone));
      continue;
    }

    // Scored ball or dot: crisp paper outline on ink
    const outline =
      `M${x} ${y}h${boxSize}v${border}h-${boxSize}z` +
      `M${x} ${y + boxSize - border}h${boxSize}v${border}h-${boxSize}z` +
      `M${x} ${y + border}h${border}v${boxSize - border * 2}h-${border}z` +
      `M${x + boxSize - border} ${y + border}h${border}v${boxSize - border * 2}h-${border}z`;
    parts.push(`<path fill="${PALETTE.paper}" d="${outline}"/>`);

    if (val === 0 || val === '0') {
      // Dot ball: small centred 16x16 bone square
      parts.push(`<rect x="${x + 24}" y="${y + 24}" width="16" height="16" fill="${PALETTE.bone}"/>`);
    } else {
      const label = String(val);
      const tw = textWidth(label, 5);
      const tx = x + Math.round((boxSize - tw) / 2);
      const ty = y + Math.round((boxSize - 35) / 2);
      parts.push(drawText(label, tx, ty, 5, PALETTE.bone));
    }
  }
  return parts.join('');
}

// Grid-snapped ball trajectory frames (absolute SVG coordinates, multiples of 8px).
// Base <rect> is at (BALL_BASE_X, BALL_BASE_Y) = (432, 288).
const BALL_BASE_X = 432;
const BALL_BASE_Y = 288;

function deliveryWaypoints(delivery) {
  // All trajectories start at bowler's raised hand (160, 192), bounce once at y=304 (kissing pitch),
  // and arrive at the batter's contact zone (x=608).
  switch (delivery) {
    case 'short':
      return [
        [22, 160, 192],
        [26, 208, 216],
        [30, 264, 248],
        [34, 312, 280],
        [38, 344, 304], // early pitch!
        [42, 416, 280],
        [46, 488, 264],
        [50, 552, 256],
        [54, 608, 256], // rises chest-high
      ];
    case 'yorker':
      return [
        [22, 160, 192],
        [26, 224, 208],
        [30, 296, 232],
        [34, 376, 256],
        [38, 456, 272],
        [42, 528, 288],
        [46, 584, 304], // right at the feet!
        [50, 608, 304],
      ];
    case 'spin':
      return [
        [22, 160, 192],
        [27, 208, 176], // loopier, slower arc
        [32, 272, 176],
        [37, 336, 192],
        [42, 400, 224],
        [47, 464, 264],
        [52, 520, 304], // late pitch, turns in slowly
        [56, 568, 288],
        [60, 608, 280],
      ];
    case 'full':
    default:
      return [
        [22, 160, 192],
        [26, 216, 208],
        [30, 280, 232],
        [34, 344, 256],
        [38, 416, 280],
        [42, 472, 296],
        [46, 520, 304], // late full pitch
        [50, 568, 296],
        [54, 608, 288],
      ];
  }
}

function outcomeWaypoints(outcome, startPct, hitY) {
  // Outcome begins right after contact at (608, hitY).
  const s = startPct;
  if (outcome === 6 || outcome === '6') {
    return [
      [s + 4, 648, Math.max(200, hitY - 48)],
      [s + 9, 696, 152],
      [s + 14, 744, 96],
      [s + 19, 800, 48],
      [s + 24, 848, 8],
      [s + 29, 896, -24], // flies up and out of frame!
    ];
  }
  if (outcome === 4 || outcome === '4') {
    return [
      [s + 4, 544, 304],
      [s + 8, 472, 304],
      [s + 12, 392, 304],
      [s + 16, 304, 304],
      [s + 20, 216, 304],
      [s + 24, 128, 304],
      [s + 28, 48, 304],
      [s + 32, -24, 304], // races along the ground out of frame!
    ];
  }
  if (outcome === 2 || outcome === '2') {
    return [
      [s + 5, 536, 304],
      [s + 10, 472, 304],
      [s + 16, 416, 304],
      [s + 22, 376, 304],
      [s + 28, 344, 304],
    ];
  }
  if (outcome === 1 || outcome === '1') {
    return [
      [s + 5, 560, 304],
      [s + 11, 520, 304],
      [s + 18, 488, 304],
      [s + 25, 464, 304],
    ];
  }
  if (outcome === 0 || outcome === '0') {
    return [
      [s + 4, 592, 296],
      [s + 9, 584, 304], // dead stop right by the batter
    ];
  }
  if (outcome === 'W') {
    const sy = Math.min(304, Math.max(280, hitY));
    return [
      [s + 3, 648, sy],
      [s + 6, 696, sy], // smashes into stumps!
      [s + 10, 744, Math.min(304, sy + 8)],
      [s + 15, 768, 304],
      [s + 22, 784, 304],
    ];
  }
  return null;
}

function buildKeyframes(delivery, hasLast, outcome) {
  const deliv = deliveryWaypoints(delivery);
  const lastDeliv = deliv[deliv.length - 1];
  const hitPct = lastDeliv[0];
  const hitY = lastDeliv[2];

  const tx = (x) => x - BALL_BASE_X;
  const ty = (y) => y - BALL_BASE_Y;

  // Ball keyframes track bowler's hand during windup (8%, 14%, 20%), travel pitch, then outcome.
  const ballFrames = [];
  ballFrames.push(`0%{opacity:0;transform:translate(${tx(112)}px,${ty(240)}px)}`);
  ballFrames.push(`8%{opacity:1;transform:translate(${tx(112)}px,${ty(240)}px)}`);
  ballFrames.push(`14%{opacity:1;transform:translate(${tx(128)}px,${ty(208)}px)}`);
  ballFrames.push(`20%{opacity:1;transform:translate(${tx(160)}px,${ty(192)}px)}`);
  for (const [pct, x, y] of deliv) {
    ballFrames.push(`${pct}%{opacity:1;transform:translate(${tx(x)}px,${ty(y)}px)}`);
  }

  if (!hasLast) {
    ballFrames.push(`${hitPct + 6}%{opacity:0;transform:translate(${tx(616)}px,${ty(hitY)}px)}`);
    ballFrames.push(`100%{opacity:0;transform:translate(${tx(616)}px,${ty(hitY)}px)}`);
  } else {
    const out = outcomeWaypoints(outcome, hitPct, hitY) || [];
    for (const [pct, x, y] of out) {
      const clamped = Math.min(94, pct);
      const off = x < -8 || x > W + 8 || y < -8;
      ballFrames.push(
        `${clamped}%{opacity:${off ? 0 : 1};transform:translate(${tx(x)}px,${ty(y)}px)}`,
      );
    }
    const lastOut = out[out.length - 1];
    if (lastOut) {
      const [lp, lx, ly] = lastOut;
      if (lp < 94) {
        const off = lx < -8 || lx > W + 8 || ly < -8;
        ballFrames.push(
          `94%{opacity:${off ? 0 : 1};transform:translate(${tx(lx)}px,${ty(ly)}px)}`,
        );
      }
      ballFrames.push(`95%,100%{opacity:0;transform:translate(${tx(lx)}px,${ty(ly)}px)}`);
    } else {
      ballFrames.push(`95%,100%{opacity:0;transform:translate(${tx(608)}px,${ty(hitY)}px)}`);
    }
  }

  // Batter swing timing aligned with arrival percentage
  const windStart = hitPct - 18;
  const backPeak = hitPct - 8;
  const swingHit = hitPct;
  const follow = hitPct + 6;
  const settle = Math.min(92, hitPct + 22);

  let followDeg = 46;
  if (hasLast && (outcome === 6 || outcome === '6')) followDeg = 82;
  else if (hasLast && (outcome === 4 || outcome === '4')) followDeg = 58;
  else if (hasLast && (outcome === 0 || outcome === '0')) followDeg = 12;
  else if (hasLast && outcome === 'W') followDeg = 38;

  const batKeyframes = [
    `0%,${windStart - 1}%{transform:rotate(0deg)}`,
    `${windStart}%{transform:rotate(-24deg)}`,
    `${backPeak}%{transform:rotate(-56deg)}`,
    `${swingHit - 3}%{transform:rotate(-16deg)}`,
    `${swingHit}%{transform:rotate(14deg)}`,
    `${follow}%{transform:rotate(${followDeg}deg)}`,
    `${settle}%{transform:rotate(${Math.round(followDeg * 0.4)}deg)}`,
    `95%,100%{transform:rotate(0deg)}`,
  ].join('');

  // Bowler windmill arm rotates clockwise around shoulder pivot (164px, 244px).
  const armKeyframes = [
    '0%{transform:rotate(-135deg)}',
    '8%{transform:rotate(-90deg)}',
    '14%{transform:rotate(-45deg)}',
    '20%{transform:rotate(0deg)}',
    '26%{transform:rotate(45deg)}',
    '32%{transform:rotate(95deg)}',
    '38%,94%{transform:rotate(125deg)}',
    '95%,100%{transform:rotate(-135deg)}',
  ].join('');

  // Stump knockdown CSS only when last.outcome === 'W'
  let wicketCss = '';
  if (hasLast && outcome === 'W') {
    const k = hitPct + 6; // moment of stump impact
    wicketCss =
      `.stump-l{transform-origin:700px 320px;animation:sl 5s steps(1,end) infinite}` +
      `.stump-m{transform-origin:716px 320px;animation:sm 5s steps(1,end) infinite}` +
      `.stump-r{transform-origin:732px 320px;animation:sr 5s steps(1,end) infinite}` +
      `.bail-l{transform-origin:708px 284px;animation:bl 5s steps(1,end) infinite}` +
      `.bail-r{transform-origin:724px 284px;animation:br 5s steps(1,end) infinite}` +
      `@keyframes sl{0%,${k - 1}%{transform:none}${k}%{transform:translate(8px,-8px) rotate(18deg)}${k + 6}%,94%{transform:translate(24px,0px) rotate(56deg)}95%,100%{transform:none}}` +
      `@keyframes sm{0%,${k - 1}%{transform:none}${k}%{transform:translate(16px,-16px) rotate(32deg)}${k + 6}%,94%{transform:translate(40px,-8px) rotate(78deg)}95%,100%{transform:none}}` +
      `@keyframes sr{0%,${k - 1}%{transform:none}${k}%{transform:translate(16px,-8px) rotate(24deg)}${k + 6}%,94%{transform:translate(48px,0px) rotate(68deg)}95%,100%{transform:none}}` +
      `@keyframes bl{0%,${k - 1}%{transform:none}${k}%{transform:translate(16px,-32px) rotate(45deg)}${k + 6}%,94%{transform:translate(40px,24px) rotate(110deg)}95%,100%{transform:none}}` +
      `@keyframes br{0%,${k - 1}%{transform:none}${k}%{transform:translate(32px,-24px) rotate(60deg)}${k + 6}%,94%{transform:translate(64px,32px) rotate(140deg)}95%,100%{transform:none}}`;
  }

  return (
    `<style>` +
    `.ball,.arm,.bat,.stump,.bail{transform-box:view-box}` +
    `.arm{transform-origin:164px 244px;animation:arm 5s steps(1,end) infinite}` +
    `.bat{transform-origin:628px 260px;animation:bat 5s steps(1,end) infinite}` +
    `.ball{animation:ball 5s steps(1,end) infinite}` +
    `@keyframes arm{${armKeyframes}}` +
    `@keyframes bat{${batKeyframes}}` +
    `@keyframes ball{${ballFrames.join('')}}` +
    wicketCss +
    `@media (prefers-reduced-motion:reduce){` +
    `.arm,.bat,.ball,.stump,.bail{animation:none!important;transform:none!important;opacity:1!important}` +
    `}` +
    `</style>`
  );
}

function buildTitle(state) {
  const runs = state?.runs ?? 0;
  const wickets = state?.wickets ?? 0;
  const balls = state?.balls ?? 0;
  const overText = `${Math.floor(balls / 6)}.${balls % 6}`;
  const next = state?.next ?? 'full';
  let desc = `Cricket match: ${runs}/${wickets} in over ${overText}. Next ball: ${next}.`;
  if (state?.best && typeof state.best.runs === 'number') {
    desc += ` Best innings: ${state.best.runs}.`;
  }
  if (state?.last) {
    const u = state.last.user ? `${state.last.user}` : 'batter';
    const out = state.last.outcome === 'W' ? 'wicket' : `${state.last.outcome} runs`;
    desc += ` Last ball: ${u} played ${state.last.shot ?? 'shot'} for ${out}.`;
    if (state.last.inningsLine) desc += ` ${state.last.inningsLine}`;
  }
  return `<title>${escapeXml(desc)}</title>`;
}

export function renderBoard(state = {}) {
  const runs = Number(state.runs ?? 0);
  const wickets = Number(state.wickets ?? 0);
  const balls = Number(state.balls ?? 0);
  const overNum = `${Math.floor(balls / 6)}.${balls % 6}`;
  const next = BUBBLE_LINES[state.next] ? state.next : 'full';
  const hasLast = state.last != null;
  const outcome = hasLast ? state.last.outcome : null;
  const delivery = hasLast && BUBBLE_LINES[state.last.bowled] ? state.last.bowled : next;

  const scoreStr = `${runs}/${wickets}`;
  const overStr = `OVER ${overNum}`;
  const hasBest = state.best != null && typeof state.best.runs === 'number';
  const bestStr = hasBest ? `BEST ${state.best.runs}` : '';

  const hud =
    drawText(scoreStr, 32, 24, 9, PALETTE.bone) +
    drawText(overStr, 32, 100, 3, PALETTE.paper) +
    (hasBest ? drawText(bestStr, 216, 100, 3, PALETTE.paper) : '');

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" shape-rendering="crispEdges">` +
    buildTitle(state) +
    buildKeyframes(delivery, hasLast, outcome) +
    `<rect x="0" y="0" width="${W}" height="${H}" fill="${PALETTE.dusk}"/>` +
    buildBackground() +
    hud +
    buildSpeechBubble(next) +
    buildBowlerBody() +
    `<g class="arm">${buildBowlerArm()}</g>` +
    buildStumps() +
    buildBatterBody() +
    `<g class="bat">${buildBatterBat()}</g>` +
    `<rect class="ball" x="${BALL_BASE_X - 4}" y="${BALL_BASE_Y - 8}" width="16" height="16" fill="${PALETTE.red}"/>` +
    buildOverStrip(state.over) +
    `</svg>`;

  return svg;
}
