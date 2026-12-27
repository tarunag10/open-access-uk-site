// Keeps the committed browser bundle (`src/app.js`) in sync with the leaf
// module sources in `src/`.
//
// `src/app.js` is a single committed bundle made of:
//   - inlined `shared/*` sections (copied from the parent suite repo),
//   - one IIFE section per leaf module in `src/`,
//   - a final `src/app.js` entry section.
// This script regenerates the leaf sections from the module files and leaves
// the shared sections and the entry section byte-identical.
//
// Usage:
//   node scripts/sync-bundle.mjs          # rewrite src/app.js
//   node scripts/sync-bundle.mjs --check  # exit 1 if a leaf section is stale

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const bundlePath = resolve(root, 'src/app.js');
const entryFile = 'src/app.js';
const checkOnly = process.argv.includes('--check');

const IMPORT_RE = /^import\s+\{([^}]+)\}\s+from\s+['"]([^'"]+)['"]\s*;?\s*$/gm;

function splitSections(source) {
  const parts = source.split(/^\/\/ ===== (.+?) =====\n/m);
  const sections = [];
  for (let i = 1; i < parts.length; i += 2) {
    sections.push({ file: parts[i], body: parts[i + 1] });
  }
  return { preamble: parts[0], sections };
}

function parseImportNames(names) {
  return names
    .split(',')
    .map((n) => n.trim())
    .filter(Boolean)
    .map((n) => {
      const [imported, local] = n.split(/\s+as\s+/);
      return `${imported.trim()}: ${(local || imported).trim()}`;
    })
    .join(', ');
}

function transformModule(sourceText) {
  const bindings = [];
  let body = sourceText.replace(IMPORT_RE, (_match, names, importPath) => {
    bindings.push(`const { ${parseImportNames(names)} } = ${moduleVar(importPath)};`);
    return '';
  });
  body = body.replace(/^\n+/, '');

  const exported = new Set();
  body = body.replace(
    /^export\s+(async\s+function|function|const|let|var|class)\s+(\w+)/gm,
    (_m, kind, name) => {
      exported.add(name);
      return `${kind} ${name}`;
    }
  );
  if (/^export\s*\{/m.test(body)) {
    throw new Error('Leaf modules must export named declarations, not grouped exports');
  }
  return [
    '(() => {',
    ...(bindings.length ? [bindings.join('\n')] : []),
    body.trimEnd(),
    `return { ${[...exported].join(', ')} };`,
    '})()'
  ].join('\n');
}

const bundle = readFileSync(bundlePath, 'utf8');
const { preamble, sections } = splitSections(bundle);

// Shared sections declare their own bundled variable; reuse those exact names
// so the inlined shared text stays byte-identical to the parent suite repo.
const sharedVars = new Map();
for (const section of sections) {
  if (section.file.startsWith('shared/') || section.file.startsWith('../shared/')) {
    const match = section.body.match(/^const (\w+) = \(\(\) => \{/);
    if (match) sharedVars.set(`../../${section.file.replace(/^\.\.\//, '')}`, match[1]);
  }
}

function moduleVar(importPath) {
  if (sharedVars.has(importPath)) return sharedVars.get(importPath);
  const file = importPath.replace(/^\.\//, '').replace(/\.js$/, '');
  return `__bundle_src_${file.replace(/[^a-zA-Z0-9]+/g, '_')}`;
}

const stale = [];
const rebuilt = [];
for (const section of sections) {
  const isLeafSource =
    section.file.startsWith('src/') && section.file !== entryFile && section.file.endsWith('.js');
  if (!isLeafSource) {
    rebuilt.push(`// ===== ${section.file} =====\n${section.body.trimEnd()}\n`);
    continue;
  }
  const file = resolve(root, section.file);
  if (!existsSync(file)) {
    throw new Error(`Bundle references missing source file: ${section.file}`);
  }
  const body = transformModule(readFileSync(file, 'utf8'));
  const varName = moduleVar(`./${section.file.replace(/^src\//, '')}`);
  const segment = `// ===== ${section.file} =====\nconst ${varName} = ${body};\n`;
  const current = `// ===== ${section.file} =====\n${section.body}`;
  if (current.trimEnd() !== segment.trimEnd()) stale.push(section.file);
  rebuilt.push(segment);
}

const next = preamble + rebuilt.join('\n');

if (!stale.length && next === bundle) {
  console.log('Bundle is in sync with src/ modules');
  process.exit(0);
}
if (checkOnly) {
  console.error(`src/app.js is stale (${stale.join(', ')}): run node scripts/sync-bundle.mjs`);
  process.exit(1);
}
writeFileSync(bundlePath, next);
console.log(`Updated src/app.js from: ${stale.join(', ') || 'formatting'}`);
