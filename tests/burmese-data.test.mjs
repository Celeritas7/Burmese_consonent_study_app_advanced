import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { burmese } from '../src/data/burmese.js';
import { toDev } from '../src/services/transliterate.js';
import { extractHistoricalData, readDataModule, sha256, verifyHistoricalBundle, verifyValue } from '../scripts/verify-burmese-data.mjs';

const provenance = JSON.parse(readFileSync(new URL('../docs/burmese-data-provenance.json', import.meta.url), 'utf8'));
const source = readFileSync(new URL('../src/data/burmese.js', import.meta.url), 'utf8');

test('restored source matches the ordered value recovered from all three original repository bundles', () => {
  assert.equal(provenance.valueSha256, '5c5c37e7ff9e4f319e380dc812eb176fb0c26c5113aaa5b251f03a4bf070f189');
  assert.equal(provenance.literalSha256, '2f35c26d15bbb386cb58726d8e7223478187699c145d54986c981cf4c23c153a');
  assert.deepEqual(provenance.sources.map(item => item.blob), [
    '9454e39e6bb51006061a0f394fa62084726812e7',
    'a6edc0f310b1ffe3a28f5e1cf92555e7e677c2cd',
    'f102d66894fcd82ec2010b90410a638d47b5d6dd',
  ]);
  assert.deepEqual(readDataModule(source), burmese);
  assert.equal(verifyValue(burmese, provenance), burmese);
});

test('original character order still fills every existing consonant and writing group', () => {
  const characters = burmese.consonants.map(entry => entry.char);
  assert.equal(characters.length, 36);
  assert.equal(new Set(characters).size, 36);
  assert.deepEqual([
    characters.slice(0, 5), characters.slice(5, 11), characters.slice(11, 16),
    characters.slice(16, 21), characters.slice(21, 26), characters.slice(26),
  ], [
    ['က', 'ခ', 'ဂ', 'ဃ', 'င'], ['စ', 'ဆ', 'ဇ', 'ဈ', 'ဉ', 'ည'],
    ['ဋ', 'ဌ', 'ဍ', 'ဎ', 'ဏ'], ['တ', 'ထ', 'ဒ', 'ဓ', 'န'],
    ['ပ', 'ဖ', 'ဗ', 'ဘ', 'မ'], ['ယ', 'ရ', 'လ', 'ဝ', 'ရှ', 'သ', 'ဿ', 'ဟ', 'ဠ', 'အ'],
  ]);
  assert.deepEqual(Object.fromEntries(Object.entries(burmese).map(([key, values]) => [key, values.length])), provenance.counts);
});

test('the actual transliterator consumes original consonants, conjuncts and vowel forms without substitution', () => {
  for (const entry of burmese.consonants) assert.equal(toDev(entry.char), entry.devanagari + '1');
  const medials = new Set(burmese.medials.map(entry => entry.char));
  for (const entry of burmese.conjuncts) {
    for (const variant of entry.variants) {
      assert.ok(burmese.consonants.some(consonant => consonant.char === variant.base));
      assert.ok(medials.has(variant.medial));
      assert.equal(toDev(variant.char), entry.devanagari + '1');
    }
  }
  assert.deepEqual(['ကာ', 'ကါ', 'ကို', 'ကျာ', 'ကြာ', 'ရှာ', 'ကသ်'].map(toDev),
    ['का', 'का', 'को', 'चा', 'चा', 'शा', 'कस्']);
});

test('source verification refuses executable, ambiguous and prototype-changing data syntax', () => {
  for (const unsafe of [
    'export const burmese = (() => ({}))();',
    'export const burmese = {x: dangerous()};',
    'export const burmese = {get consonants(){return [];}};',
    'export const burmese = {...other};',
    'export const burmese = {["consonants"]: []};',
    'export const burmese = {consonants: [], consonants: []};',
    'export const burmese = {__proto__: {}};',
    'export const burmese = {consonants: [,]};',
    'export const burmese = {}; globalThis.executed = true;',
  ]) assert.throws(() => readDataModule(unsafe), undefined, unsafe);
});

test('historical extraction reads only the unique inert object and verifies complete source bytes', () => {
  const literal = JSON.stringify(burmese);
  const historical = 'throw new Error("This code must never run"); const original = ' + literal + ';';
  const extracted = extractHistoricalData(historical);
  assert.deepEqual(extracted.value, burmese);
  const fixtureProvenance = { ...provenance, literalSha256: sha256(literal), sources: [{
    commit: 'fictional-test-only', blob: 'fictional-test-only', bundleSha256: sha256(historical),
    start: extracted.start, end: extracted.end,
  }] };
  assert.equal(verifyHistoricalBundle(historical, fixtureProvenance).commit, 'fictional-test-only');
  assert.throws(() => verifyHistoricalBundle(historical + '\n', fixtureProvenance), /Bundle bytes/);
  assert.throws(() => extractHistoricalData(historical + 'const duplicate = ' + literal + ';'), /exactly one/);
  assert.throws(() => extractHistoricalData('const original = ' + literal.replace('"consonants":[', '"consonants":[dangerous(),') + ';'), /Executable/);
});

test('build validation rejects omitted entries, reordered characters and silent label or note edits', () => {
  const changed = action => { const value = structuredClone(burmese); action(value); return value; };
  for (const value of [
    changed(data => data.consonants.pop()),
    changed(data => data.consonants.reverse()),
    changed(data => { data.consonants[0].devanagari = 'substitute'; }),
    changed(data => { data.consonants[31].note += ' '; }),
    changed(data => { delete data.medials; }),
    changed(data => { data.conjuncts[0].variants.pop(); }),
  ]) assert.throws(() => verifyValue(value, provenance));
});
