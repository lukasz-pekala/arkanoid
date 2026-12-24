'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('src/js/055-storage-adapter.js', 'utf8');
function fixture() {
  const values = new Map([['galaxyBreakersScores', 'old']]);
  let writable = true, readable = true, warnings = 0;
  const localStorage = {
    getItem(k) { if (!readable) throw Error('blocked'); return values.get(k) ?? null; },
    setItem(k, v) { if (!writable) throw Error('quota'); values.set(k, v); },
    removeItem(k) { if (!writable) throw Error('blocked'); values.delete(k); },
    get length() { if (!readable) throw Error('blocked'); return values.size; },
    key(i) { return [...values.keys()][i]; }
  };
  const ctx = vm.createContext({ localStorage, markStorageUnavailable() { warnings++; } });
  vm.runInContext(source + '\nthis.api = {readStoredValue, readStoredJson, writeStoredValue, removeStoredValue, collectStoredValues};', ctx);
  return { ...ctx.api, values, setWritable(v) { writable = v; }, setReadable(v) { readable = v; }, warnings: () => warnings };
}
test('failed write shadows stale persistent data and exports session value', () => {
  const f = fixture();
  f.setWritable(false);
  assert.equal(f.writeStoredValue('galaxyBreakersScores', 'new'), false);
  assert.equal(f.readStoredValue('galaxyBreakersScores'), 'new');
  assert.equal(f.collectStoredValues('galaxyBreakers').galaxyBreakersScores, 'new');
  assert.equal(f.warnings(), 1);
  f.setWritable(true);
  assert.equal(f.writeStoredValue('galaxyBreakersScores', 'newer'), true);
  assert.equal(f.values.get('galaxyBreakersScores'), 'newer');
  assert.equal(f.readStoredValue('galaxyBreakersScores'), 'newer');
});
test('unavailable storage supports session export and removal', () => {
  const f = fixture();
  f.setReadable(false); f.setWritable(false);
  assert.equal(f.readStoredValue('missing', 'fallback'), 'fallback');
  f.writeStoredValue('galaxyBreakersSettings', '{bad json');
  assert.throws(() => JSON.parse(f.readStoredValue('galaxyBreakersSettings')));
  assert.equal(f.collectStoredValues('galaxyBreakers').galaxyBreakersSettings, '{bad json');
  f.removeStoredValue('galaxyBreakersSettings');
  assert.equal(f.readStoredValue('galaxyBreakersSettings', 'fallback'), 'fallback');
  assert.equal(f.collectStoredValues('galaxyBreakers').galaxyBreakersSettings, undefined);
});
test('failed removal hides persistent value', () => {
  const f = fixture(); f.setWritable(false);
  f.removeStoredValue('galaxyBreakersScores');
  assert.equal(f.readStoredValue('galaxyBreakersScores'), null);
  assert.equal(f.collectStoredValues('galaxyBreakers').galaxyBreakersScores, undefined);
});

test('malformed or incorrectly shaped saves fall back safely', () => {
  const f = fixture();
  for (const raw of ['{broken', 'null', '42', '[]']) {
    f.values.set('object', raw);
    assert.equal(f.readStoredJson('object', null), null);
  }
  f.values.set('scores', '[null, {"score": 10}]');
  assert.equal(f.readStoredJson('scores', []).length, 1);
  f.values.set('scores', '{}');
  assert.equal(f.readStoredJson('scores', []).length, 0);
});
