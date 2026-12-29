import { readFileSync, writeFileSync, readdirSync, unlinkSync, mkdirSync } from 'node:fs';
import { renderBoard } from './board.mjs';
import { parseShot, playBall, renderBlock } from './engine.mjs';

const STATE = 'game/state.json';
const README = 'README.md';
const ASSETS = 'assets';

function loadState() { return JSON.parse(readFileSync(STATE, 'utf8')); }
function saveState(s) { writeFileSync(STATE, JSON.stringify(s, null, 2) + '\n'); }

const token = process.env.GITHUB_TOKEN;
const repo = process.env.GITHUB_REPOSITORY;

async function gh(path, opts = {}) {
  const res = await fetch(`https://api.github.com${path}`, {
    ...opts,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(opts.headers || {}),
    },
  });
  if (!res.ok) throw new Error(`${res.status} ${path}`);
  return res.status === 204 ? null : res.json();
}

async function bowl() {
  // GitHub drops queued runs, so every run plays all the open shots, oldest first.
  const issues = await gh(`/repos/${repo}/issues?state=open&sort=created&direction=asc&per_page=100`);
  const shots = issues.filter(i => !i.pull_request && parseShot(i.title)).slice(0, 50);
  const lines = JSON.parse(readFileSync('game/lines.json', 'utf8'));
  let state = loadState();
  const results = [];
  for (const issue of shots) {
    state = playBall(state, { user: issue.user.login, shot: parseShot(issue.title) }, lines);
    const { line, inningsLine } = state.last;
    const score = `${state.runs}/${state.wickets} after ${Math.floor(state.balls / 6)}.${state.balls % 6} overs.`;
    results.push({
      number: issue.number,
      comment: [line, inningsLine ?? score, '[Back to the match](https://github.com/itsabdullahaamir)'].join('\n\n'),
    });
  }
  if (shots.length) {
    saveState(state);
    draw(state);
  }
  writeFileSync(process.env.RESULTS_FILE, JSON.stringify(results));
}

function draw(state) {
  mkdirSync(ASSETS, { recursive: true });
  const board = `board-${state.ballId}.svg`;
  writeFileSync(`${ASSETS}/${board}`, renderBoard(state));
  // A new file name per ball gets past GitHub's image cache.
  for (const f of readdirSync(ASSETS)) {
    if (/^board-\d+\.svg$/.test(f) && f !== board) unlinkSync(`${ASSETS}/${f}`);
  }
  const readme = readFileSync(README, 'utf8');
  const open = '<!-- match:start -->';
  const start = readme.indexOf(open);
  const end = readme.indexOf('<!-- match:end -->');
  if (start === -1 || end < start) throw new Error('README match markers missing');
  writeFileSync(README, readme.slice(0, start + open.length) + '\n' + renderBlock(state) + '\n' + readme.slice(end));
}

async function reply() {
  const results = JSON.parse(readFileSync(process.env.RESULTS_FILE, 'utf8'));
  let failed = false;
  for (const r of results) {
    try {
      await gh(`/repos/${repo}/issues/${r.number}/comments`, { method: 'POST', body: JSON.stringify({ body: r.comment }) });
      await gh(`/repos/${repo}/issues/${r.number}`, { method: 'PATCH', body: JSON.stringify({ state: 'closed', state_reason: 'completed' }) });
    } catch (e) {
      failed = true;
      console.error(`Issue ${r.number}: ${e.message}`);
    }
  }
  if (failed) process.exitCode = 1;
}

const cmd = process.argv[2];
if (cmd === 'bowl') await bowl();
else if (cmd === 'reply') await reply();
else if (cmd === 'render') draw(loadState());
else { console.error('unknown'); process.exit(1); }
