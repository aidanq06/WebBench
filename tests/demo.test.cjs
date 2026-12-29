const { test } = require('node:test');
const assert = require('node:assert/strict');
const cases = require('../prototype/cases.js')();
const diagram = require('../prototype/evidence.js');
const { models, groups, createRun } = require('../prototype/demo.js')(cases);
const ids = cases.map(item => item.id);

test('each model family has its own mark, with unique gradient references', () => {
  const mark = require('../prototype/marks.js');
  const providers = { Qwen3: 'qwen', 'Llama 3.2': 'meta', 'Gemma 3': 'google' };
  const ids = new Set();
  for (const model of models) {
    assert.equal(model.provider, providers[model.name]);
    const svg = mark(model.provider);
    assert.match(svg, /<svg .*aria-hidden="true"/);
    const local = Array.from(svg.matchAll(/id="([^"]+)"/g), m => m[1]);
    for (const [, ref] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(local.includes(ref));
    for (const id of local) {
      assert.ok(!ids.has(id));
      ids.add(id);
    }
  }
});

test('each benchmark appears once in one of four groups', () => {
  assert.equal(new Set(ids).size, 12);
  for (const group of groups) {
    assert.equal(cases.filter(item => item.group === group).length, 3);
  }
});

test('each example has a matching answer and a distinct failure with evidence', () => {
  for (const item of cases) {
    assert.equal(item.answer, item.expected, item.id);
    assert.notEqual(item.alternative.answer, item.expected, item.id);
    for (const response of [item, item.alternative]) {
      assert.ok(response.reasoning.length && response.proof && response.answer);
    }
  }
});

test('a custom run preserves test order and never adds a duplicate', () => {
  const run = createRun(0, ['scheduling', 'spatial', 'spatial']);
  assert.deepEqual(run.ids, ['spatial', 'scheduling']);
  assert.deepEqual(run.results.map(item => item.correct), [true, false]);
  assert.equal(run.results[1].answer, '10:30 AM');
  assert.equal(run.results[1].test.expected, '10:45 AM');
});

test('the right scripted answers are used for each model', () => {
  models.forEach((model, index) => {
    const { results } = createRun(index, ids);
    const missed = results.filter(item => !item.correct).map(item => item.test.id);
    assert.deepEqual(missed.sort(), [...model.misses].sort());
  });
});

test('diagrams reveal grading evidence only after a response', () => {
  for (const item of cases) {
    const pass = { test: item, correct: true, answer: item.expected };
    const miss = { test: item, correct: false, answer: item.alternative.answer };
    const prompt = diagram(pass, false);
    assert.match(prompt, /<text /, item.id);
    assert.equal(prompt, diagram(miss, false), item.id);
    assert.notEqual(prompt, diagram(pass, true), item.id);
    assert.notEqual(prompt, diagram(miss, true), item.id);
  }
});
