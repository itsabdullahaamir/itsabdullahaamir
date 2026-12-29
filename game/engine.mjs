const SHOTS = ['drive', 'pull', 'sweep', 'defend'];
const DELIVERIES = ['full', 'short', 'spin', 'yorker'];
const RIGHT = { full: 'drive', short: 'pull', spin: 'sweep', yorker: 'defend' };
const LABELS = { full: 'a full one', short: 'a short one', spin: 'some spin', yorker: 'a yorker' };

function pick(arr, rng) { return arr[Math.floor(rng() * arr.length)]; }
function pickEven(arr, rng) { return arr[Math.floor(rng() * arr.length)]; }

export function parseShot(title) {
  const m = String(title).match(/^shot:\s*(drive|pull|sweep|defend)\s*$/i);
  return m ? m[1].toLowerCase() : null;
}

function probsFor(said, shot, bowled) {
  const right = RIGHT[bowled] === shot;
  if (right) {
    if (shot === 'defend' && bowled === 'yorker') {
      return [['1', 0.45], ['2', 0.20], ['4', 0.10], ['0', 0.23], ['W', 0.02]];
    }
    return [['4', 0.35], ['6', 0.20], ['2', 0.20], ['1', 0.15], ['0', 0.05], ['W', 0.05]];
  }
  // wrong
  if (shot === 'defend') {
    return [['0', 0.65], ['1', 0.27], ['W', 0.08]];
  }
  // wrong attacking
  return [['0', 0.35], ['1', 0.20], ['2', 0.07], ['4', 0.05], ['6', 0.01], ['W', 0.32]];
}

function rollOutcome(probTable, rng) {
  let r = rng();
  for (const [out, p] of probTable) {
    r -= p;
    if (r < 0) return out === 'W' ? 'W' : Number(out);
  }
  const last = probTable[probTable.length - 1];
  return last[0] === 'W' ? 'W' : Number(last[0]);
}

export function playBall(state, { user, shot }, lines, rng = Math.random) {
  const s = JSON.parse(JSON.stringify(state));
  // bluff 10%
  let bowled = s.next;
  let bluff = false;
  if (rng() < 0.1) {
    bluff = true;
    const others = DELIVERIES.filter(d => d !== s.next);
    bowled = others[Math.floor(rng() * others.length)];
  }
  const said = s.next;
  const table = probsFor(said, shot, bowled);
  const outcomeRaw = rollOutcome(table, rng);
  const outcome = outcomeRaw; // number or 'W'

  // line
  const key = outcome === 'W' ? 'wicket' : String(outcome);
  let line = pick(lines[key], rng);
  if (bluff) {
    const bluffLine = lines.bluff[0].replace('{said}', LABELS[said]).replace('{bowled}', LABELS[bowled]);
    line = bluffLine + ' ' + line;
  }

  // update stats
  s.ballId += 1;
  const isWicket = outcome === 'W';
  const runsThis = isWicket ? 0 : outcome;
  if (isWicket) s.wickets += 1;
  else s.runs += runsThis;
  s.balls += 1;
  s.over = s.over.length >= 6 ? [outcome] : [...s.over, outcome];
  // batter
  if (!Object.hasOwn(s.batters, user)) s.batters[user] = { runs: 0, balls: 0, sixes: 0 };
  s.batters[user].balls += 1;
  if (!isWicket) {
    s.batters[user].runs += runsThis;
    if (outcome === 6) s.batters[user].sixes += 1;
  }

  // innings end?
  const inningsEnded = s.wickets >= 5 || s.balls >= 30;
  let inningsLine = null;
  if (inningsEnded) {
    if (s.wickets >= 5) inningsLine = lines.innings.allout.replace('{runs}', s.runs);
    else inningsLine = lines.innings.overs.replace('{runs}', s.runs).replace('{wickets}', s.wickets);
    // best
    const total = s.runs;
    if (s.best === null ? total > 0 : total > s.best.runs) {
      // record?
      if (s.best === null ? total > 0 : total > s.best.runs) {
        inningsLine = inningsLine + ' ' + lines.innings.record.replace('{runs}', total);
      }
      s.best = { runs: total, wickets: s.wickets, innings: s.innings };
    }
    // reset
    s.innings += 1;
    s.runs = 0;
    s.wickets = 0;
    s.balls = 0;
    s.over = [];
  }

  // new next
  s.next = pickEven(DELIVERIES, rng);

  s.last = {
    user,
    shot,
    said,
    bowled,
    outcome,
    line,
    inningsLine,
  };


  return s;
}

export function renderBlock(state) {
  // overs like 3.2
  const oversStr = `${Math.floor(state.balls / 6)}.${state.balls % 6}`;
  const score = `${state.runs}/${state.wickets}`;
  const nextLabel = LABELS[state.next];
  // alt text
  const alt = `Pixel cricket board. The internet is ${score} after ${oversStr} overs. Abdullah says he is bowling ${nextLabel} next.`;
  const img = `<p align="center"><img src="assets/board-${state.ballId}.svg" width="100%" alt="${alt}"></p>`;
  const shots = ['drive', 'pull', 'sweep', 'defend'];
  const links = shots.map(sh => {
    const body = encodeURIComponent('Press Create and leave the title alone. The ball gets bowled in about a minute.');
    const href = `https://github.com/itsabdullahaamir/itsabdullahaamir/issues/new?title=shot%3A+${sh}&body=${body}`;
    const cap = sh.charAt(0).toUpperCase() + sh.slice(1);
    return `<a href="${href}"><img src="assets/${sh}.svg" height="44" alt="${cap}"></a>`;
  }).join(' ');
  const shotsLine = `<p align="center">${links}</p>`;
  let out = img + '\n' + shotsLine;
  if (state.last) {
    const { user, shot, line, inningsLine } = state.last;
    const linkText = user.replace(/\[/g, '\\[').replace(/\]/g, '\\]');
    let bq = `> **[${linkText}](https://github.com/${encodeURIComponent(user)})** chose the ${shot}. ${line}`;
    if (inningsLine) bq += `\n>\n> ${inningsLine}`;
    out += '\n\n' + bq;
  }
  // batters
  const entries = Object.entries(state.batters || {}).map(([u, v]) => ({ u, ...v }));
  entries.sort((a, b) => b.runs - a.runs || a.balls - b.balls);
  const top = entries.slice(0, 5);
  const parts = [];
  if (top.length) {
    const list = top.map(e => {
      const lt = e.u.replace(/\[/g, '\\[').replace(/\]/g, '\\]');
      return `[${lt}](https://github.com/${encodeURIComponent(e.u)}) ${e.runs}`;
    }).join(', ');
    parts.push(`Most runs: ${list}`);
  }
  if (state.best) {
    parts.push(`Best innings: ${state.best.runs}/${state.best.wickets}`);
  }
  if (parts.length) {
    out += '\n\n' + parts.join(' · ');
  }
  return out;
}
