// Offline source verification only. Neither a historical bundle nor the data
// module is imported or evaluated; the existing locked Babel parser reads ASTs.
import { parse } from '@babel/parser';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = new URL('../', import.meta.url);
const sections = ['consonants', 'conjuncts', 'medials', 'finals', 'markers', 'vowels'];
export const sha256 = value => createHash('sha256').update(value).digest('hex');

function propertyName(property) {
  if (property.type !== 'ObjectProperty' || property.computed || property.shorthand)
    throw new Error('Expected an explicit inert data property.');
  const name = property.key.type === 'Identifier' ? property.key.name : property.key.value;
  if (typeof name !== 'string' || ['__proto__', 'prototype', 'constructor'].includes(name))
    throw new Error('Unexpected data property name.');
  return name;
}

export function readInertLiteral(node) {
  if (!node) throw new Error('Missing literal or sparse array entry.');
  switch (node.type) {
    case 'StringLiteral': case 'BooleanLiteral': return node.value;
    case 'NumericLiteral':
      if (!Number.isFinite(node.value)) throw new Error('Non-finite data number.');
      return node.value;
    case 'NullLiteral': return null;
    case 'ArrayExpression': return node.elements.map(readInertLiteral);
    case 'ObjectExpression': {
      const value = {};
      for (const property of node.properties) {
        const key = propertyName(property);
        if (Object.hasOwn(value, key)) throw new Error('Duplicate data property: ' + key);
        value[key] = readInertLiteral(property.value);
      }
      return value;
    }
    default: throw new Error('Executable or unsupported data syntax: ' + node.type);
  }
}

export function readDataModule(source) {
  const body = parse(source, { sourceType: 'module' }).program.body;
  const declaration = body[0]?.declaration;
  if (body.length !== 1 || body[0]?.type !== 'ExportNamedDeclaration' ||
      declaration?.type !== 'VariableDeclaration' || declaration.kind !== 'const' ||
      declaration.declarations.length !== 1 || declaration.declarations[0].id.type !== 'Identifier' ||
      declaration.declarations[0].id.name !== 'burmese')
    throw new Error('Expected only export const burmese with an inert object.');
  const literal = declaration.declarations[0].init;
  if (literal?.type !== 'ObjectExpression') throw new Error('Expected a data object.');
  return readInertLiteral(literal);
}

export function extractHistoricalData(source) {
  const stack = [parse(source, { sourceType: 'module' })], candidates = [];
  while (stack.length) {
    const node = stack.pop();
    if (!node || typeof node !== 'object') continue;
    if (node.type === 'ObjectExpression') {
      const keys = node.properties.filter(property => property.type === 'ObjectProperty')
        .map(property => property.key.name ?? property.key.value);
      if (sections.every(key => keys.includes(key))) candidates.push(node);
    }
    for (const [key, value] of Object.entries(node)) {
      if (key === 'loc') continue;
      if (Array.isArray(value)) stack.push(...value);
      else if (value && typeof value === 'object') stack.push(value);
    }
  }
  if (candidates.length !== 1) throw new Error('Expected exactly one historical dataset object.');
  const node = candidates[0];
  return { value: readInertLiteral(node), literal: source.slice(node.start, node.end), start: node.start, end: node.end };
}

export function verifyValue(value, provenance) {
  if (JSON.stringify(Object.keys(value)) !== JSON.stringify(sections))
    throw new Error('Original dataset sections or order changed.');
  for (const section of sections) {
    if (!Array.isArray(value[section]) || value[section].length !== provenance.counts[section])
      throw new Error('Original dataset count changed: ' + section);
    for (const entry of value[section]) {
      if (!entry || typeof entry !== 'object' || typeof entry.devanagari !== 'string' ||
          !entry.devanagari || typeof entry.roman !== 'string')
        throw new Error('Invalid original label fields: ' + section);
      if (section !== 'conjuncts' && (typeof entry.char !== 'string' || !entry.char))
        throw new Error('Invalid original character: ' + section);
    }
  }
  const variants = value.conjuncts.flatMap(entry => {
    if (!Array.isArray(entry.variants) || !entry.variants.length)
      throw new Error('Missing original conjunct variants.');
    for (const variant of entry.variants)
      if (typeof variant.char !== 'string' || !variant.char || typeof variant.base !== 'string' ||
          typeof variant.medial !== 'string' || variant.char !== variant.base + variant.medial)
        throw new Error('Invalid original conjunct variant.');
    return entry.variants;
  });
  if (variants.length !== provenance.conjunctVariants) throw new Error('Original conjunct coverage changed.');
  if (sha256(JSON.stringify(value)) !== provenance.valueSha256)
    throw new Error('Original dataset checksum differs; review provenance before changing language data.');
  return value;
}

export function verifyHistoricalBundle(source, provenance) {
  const record = provenance.sources.find(item => item.bundleSha256 === sha256(source));
  if (!record) throw new Error('Bundle bytes do not match a recorded original repository blob.');
  const extracted = extractHistoricalData(source);
  if (extracted.start !== record.start || extracted.end !== record.end ||
      sha256(extracted.literal) !== provenance.literalSha256)
    throw new Error('Historical literal or source offsets differ.');
  verifyValue(extracted.value, provenance);
  return record;
}

function main(args) {
  if (args.length && (args.length !== 2 || args[0] !== '--bundle'))
    throw new Error('Usage: node scripts/verify-burmese-data.mjs [--bundle LOCAL_ORIGINAL_BUNDLE]');
  const provenance = JSON.parse(readFileSync(new URL('docs/burmese-data-provenance.json', root), 'utf8'));
  let source;
  try { source = readFileSync(new URL(provenance.sourceModule, root), 'utf8'); }
  catch (cause) { throw new Error('Original src/data/burmese.js is missing or unreadable. See docs/BURMESE-DATA-RECOVERY.md.', { cause }); }
  verifyValue(readDataModule(source), provenance);
  if (args.length) {
    const record = verifyHistoricalBundle(readFileSync(args[1], 'utf8'), provenance);
    console.log('Verified original repository bundle:', record.commit, record.blob);
  }
  console.log('OL3C_BURMESE_ORIGINAL_DATA_PASS: 36 consonants, 7 conjunct variants, 4 medials, 11 finals, 4 markers, 11 vowels.');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fileURLToPath(pathToFileURL(process.argv[1]))) {
  try { main(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
