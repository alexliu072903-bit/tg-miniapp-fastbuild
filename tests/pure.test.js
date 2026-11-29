import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateResult, buildMiniAppLink } from '../example.js';
const types = { A: { code: 'A' }, B: { code: 'B' }, C: { code: 'C' } };

test('low-scoring last answer cannot break a tie it does not belong to', () => {
  const answers = { Q1: 'x', Q2: 'x', Q3: 'x', Q4: 'x', Q5: 'x' };
  const matrix = { Q1: { x: { primary: 'A' } }, Q2: { x: { primary: 'A' } }, Q3: { x: { primary: 'B' } }, Q4: { x: { primary: 'B' } }, Q5: { x: { primary: 'C' } } };
  assert.equal(calculateResult(answers, matrix, types).code, 'A');
});
test('a tied eligible last primary can win; a threshold-ineligible type cannot', () => {
  const answers = { Q1: 'x', Q2: 'x' };
  const matrix = { Q1: { x: { primary: 'A' } }, Q2: { x: { primary: 'B' } } };
  assert.equal(calculateResult(answers, matrix, types).code, 'B');
  assert.equal(calculateResult(answers, matrix, types, { minScore: { B: 3 } }).code, 'A');
});
test('empty types, no answers, or no eligible types produce no result', () => {
  assert.equal(calculateResult({}, {}, {}), null);
  assert.equal(calculateResult({}, {}, types), null);
  assert.equal(calculateResult({ Q: 'x' }, { Q: { x: { primary: 'unknown' } } }, types), null);
  assert.equal(calculateResult({ Q: 'x' }, { Q: { x: { primary: 'A' } } }, { A: types.A }, { minScore: { A: 3 } }), null);
});
test('super type still has to be defined, eligible, and reach its threshold', () => {
  const matrix = { Q: { x: { primary: 'B', secondary: 'A' } } };
  assert.equal(calculateResult({ Q: 'x' }, matrix, types, { superTypes: ['A', 'ghost'], superThreshold: 1 }).code, 'A');
  assert.equal(calculateResult({ Q: 'x' }, matrix, types, { superTypes: ['A'], superThreshold: 1, minScore: { A: 2 } }).code, 'B');
});
test('main and named Mini App links are distinct and encode the start parameter', () => {
  assert.equal(buildMiniAppLink({ botUsername: 'example_bot' }), 'https://t.me/example_bot?startapp');
  assert.equal(buildMiniAppLink({ botUsername: 'example_bot', startParameter: 'A&mode=test' }), 'https://t.me/example_bot?startapp=A%26mode%3Dtest');
  assert.equal(buildMiniAppLink({ botUsername: 'example_bot', kind: 'named', appName: 'my_app', startParameter: 'en_RU-1' }), 'https://t.me/example_bot/my_app?startapp=en_RU-1');
  assert.throws(() => buildMiniAppLink({ botUsername: '@example_bot' }));
  assert.throws(() => buildMiniAppLink({ botUsername: 'example_bot', kind: 'named' }));
  assert.throws(() => buildMiniAppLink({ botUsername: 'example_bot', kind: 'named', appName: '../app' }));
});
