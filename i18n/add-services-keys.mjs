// Add new i18n/ui-keys.json keys to all 8 language files as Chinese
// placeholders (value = key), so node i18n/check.mjs keeps passing until
// real translations replace them.
//
// Existing keys are read via vm (ground truth — the same way check.mjs
// does it), because the ui dict lives in TWO places: the main `ui: {...}`
// object plus a later Object.assign(....ui, {...}) block (v2.5.0
// four-mode keys). New keys go into the MAIN ui block only.
// Insertion uses a string-aware scan to find the main block's closing
// brace (braces inside ${...} placeholders must not confuse it).
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const keys = JSON.parse(fs.readFileSync(path.join(ROOT, 'i18n', 'ui-keys.json'), 'utf8')).main;
const LANGS = ['zh-TW', 'ja', 'ko', 'en', 'fr', 'de', 'pt', 'es'];

function parseString(src, i) {
  const q = src[i];
  let j = i + 1;
  while (j < src.length) {
    if (src[j] === '\\') { j += 2; continue; }
    if (src[j] === q) return j + 1;
    j++;
  }
  throw new Error('unterminated string');
}

// Index of the closing '}' of the MAIN ui object (the first `  ui: {`).
function mainUiEnd(src) {
  const start = src.indexOf('  ui: {');
  if (start < 0) throw new Error('no ui block');
  let i = src.indexOf('{', start);
  let depth = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === "'" || ch === '"') { i = parseString(src, i); continue; }
    if (ch === '{' || ch === '[') depth++;
    else if (ch === '}' || ch === ']') {
      depth--;
      if (depth === 0) return i;
    }
    i++;
  }
  throw new Error('ui object never closed');
}

function escFor(s, q) {
  return s.replace(/\\/g, '\\\\').replaceAll(q, '\\' + q).replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t');
}

for (const lang of LANGS) {
  const p = path.join(ROOT, 'data', 'i18n', lang + '.js');
  const src = fs.readFileSync(p, 'utf8');
  // ground-truth existing keys via vm
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox);
  const existing = new Set(Object.keys(sandbox.window.MBTI_I18N[lang].ui));
  const missing = keys.filter((k) => !existing.has(k));
  if (!missing.length) { console.log(lang, 'already complete'); continue; }
  const end = mainUiEnd(src);
  // quote style + multiline? from the main ui block's first entry line
  const blockHead = src.slice(src.indexOf('  ui: {'), end);
  const qm = blockHead.match(/^    (['"])/m);
  const q = qm ? qm[1] : "'";
  const multiline = blockHead.includes('\n');
  let insert;
  if (multiline) {
    let j = end - 1;
    while (j > 0 && /\s/.test(src[j])) j--;
    const needComma = src[j] !== ',';
    const lines = missing.map((k) => `    ${q}${escFor(k, q)}${q}: ${q}${escFor(k, q)}${q},`);
    insert = (needComma ? ',' : '') + '\n' + lines.join('\n');
  } else {
    // minified (pt): entries are "k":"v","k":"v"} — comma-separate
    const parts = missing.map((k) => `${q}${escFor(k, q)}${q}:${q}${escFor(k, q)}${q}`);
    insert = ',' + parts.join(',');
  }
  const out = src.slice(0, end) + insert + src.slice(end);
  fs.writeFileSync(p, out);
  // confirm via vm
  const sandbox2 = { window: {} };
  vm.createContext(sandbox2);
  vm.runInContext(out, sandbox2);
  const now = Object.keys(sandbox2.window.MBTI_I18N[lang].ui).length;
  console.log(lang, 'existing', existing.size, 'added', missing.length, 'now', now);
}
