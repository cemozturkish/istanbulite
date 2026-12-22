const test = require('node:test');
const assert = require('node:assert/strict');
const { RELEASES, MAX_ITEMS, PLACES, pick } = require('../whats-new.js');

const R = [
  { build: 18, items: [1] }, { build: 17, items: [] }, { build: 16, items: [1] },
];
const builds = (current, seen) => pick(R, current, seen).map(r => r.build);

test('a release is told once, and only once its build is running', () => {
  assert.deepEqual(builds(15, null), []);
  assert.deepEqual(builds(16, null), [16]);
  assert.deepEqual(builds(16, 15), [16]);
  assert.deepEqual(builds(16, 16), []);
});
test('skipped releases come together, newest first; no record gets the newest alone', () => {
  assert.deepEqual(builds(18, 15), [18, 16]);
  assert.deepEqual(builds(18, null), [18]);
});
test('a release with nothing to tell shows nothing', () => {
  assert.deepEqual(builds(17, 16), []);
  assert.deepEqual(builds(17, null), []);
});
test('every entry is complete in both languages and short enough to read', () => {
  RELEASES.forEach((r, i) => {
    assert(Number.isInteger(r.build) && r.version);
    if (i) assert(r.build < RELEASES[i - 1].build, 'newest first');
    assert(r.items.length <= MAX_ITEMS);
    r.items.forEach(it => assert.match(it.at, PLACES, `${r.build} at`));
    r.items.forEach(it => ['k', 'title', 'body'].forEach(f => ['tr', 'en'].forEach(l => {
      assert(it[f][l], `${r.build} ${f}.${l}`);
      assert(it[f][l].length <= 130, `${r.build} ${f}.${l} is too long`);
    })));
  });
});
