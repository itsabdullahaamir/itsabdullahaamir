import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseShot, playBall, renderBlock } from './engine.mjs';

test('parseShot accept/reject', () => {
  assert.equal(parseShot('shot: drive'), 'drive');
  assert.equal(parseShot('shot: drive; rm -rf'), null);
  assert.equal(parseShot('foo'), null);
});

test('no mutation', () => {
  const s = { ballId:0, innings:1, runs:0, wickets:0, balls:0, next:'full', last:null, over:[], best:null, batters:{} };
  const before = JSON.stringify(s);
  playBall(s, {user:'u', shot:'drive'}, { wicket:['x'], '0':['z'], '1':['a'], '2':['b'], '4':['c'], '6':['d'], bluff:['I said {said}. I bowled {bowled}. I lied.'], innings:{allout:'A', overs:'O', record:'R'} }, () => 0.5);
  assert.equal(JSON.stringify(s), before);
});

const fresh = (o = {}) => ({ ballId: 0, innings: 1, runs: 0, wickets: 0, balls: 0, next: 'full', last: null, over: [], best: null, batters: {}, ...o });
const L = { wicket: ['x'], 0: ['z'], 1: ['a'], 2: ['b'], 4: ['c'], 6: ['d'], bluff: ['B {said} {bowled}'], innings: { allout: 'A{runs}', overs: 'O{runs}', record: 'R' } };
const seq = (...v) => () => v.shift() ?? 0;

test('right shot scores, wrong shot can get out', () => {
  assert.equal(playBall(fresh(), { user: 'u', shot: 'drive' }, L, seq(0.5, 0.1)).last.outcome, 4);
  assert.equal(playBall(fresh(), { user: 'u', shot: 'pull' }, L, seq(0.5, 0.9)).last.outcome, 'W');
});

test('a bluff is judged on the ball actually bowled', () => {
  const { last } = playBall(fresh(), { user: 'u', shot: 'pull' }, L, seq(0.05, 0, 0.1));
  assert.deepEqual([last.said, last.bowled, last.outcome], ['full', 'short', 4]);
});

test('innings ends at 5 wickets and at 30 balls, best only on a higher total', () => {
  const out = playBall(fresh({ wickets: 4, runs: 9, balls: 8, best: { runs: 9, wickets: 5, innings: 1 }, innings: 2 }), { user: 'u', shot: 'pull' }, L, seq(0.5, 0.9));
  assert.deepEqual([out.innings, out.runs, out.balls, out.best.innings, out.last.inningsLine], [3, 0, 0, 1, 'A9']);
  const time = playBall(fresh({ balls: 29, runs: 9 }), { user: 'u', shot: 'drive' }, L, seq(0.5, 0.1));
  assert.deepEqual([time.best.runs, time.last.inningsLine], [13, 'O13 R']);
});

test('the over strip keeps six balls, and awkward usernames count', () => {
  const s = playBall(fresh({ over: [1, 1, 1, 1, 1, 1] }), { user: 'constructor', shot: 'drive' }, L, seq(0.5, 0.1));
  assert.deepEqual([s.over, s.batters.constructor.runs], [[4], 4]);
});
