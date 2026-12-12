// Reliable UI-string extractor for the MBTI 64 i18n runtime keys.
//
// The SPEC regex (['"`]([^'"`\n]{1,200})['"`]) truncates multi-line
// template literals and misses bare HTML text nodes. This extractor uses
// a real JS tokenizer (string literals with ${...} nesting, escapes,
// comments) plus an HTML text/attribute parser, so the extracted keys are
// the complete originals.
//
// Usage: node i18n/extract-ui.mjs [output.json]
// Writes: i18n/ui-keys.json  (post-transform runtime key lists)
//   main:     keys the loader looks up on the main site
//             (t() args + config.js values + static index.html text)
//   treehole: keys the loader looks up on the tree-hole page
//             (t() args + static treehole index.html text)
// The 6 canonical moods are keys of treehole.moods, not of treehole.ui,
// so they are not listed here.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CJK = /[\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
const hasCJK = (s) => CJK.test(s);

// ---------------------------------------------------------------- JS tokenizer
// Returns string literals: { value, start, end, quote }.
// Handles ', ", ` with escapes and ${...} nesting (quotes inside an
// interpolation, e.g. s.dim.split(''), do not end the literal). String
// literals nested inside a template interpolation (e.g. the t() call in
// `${t('契合 ${m.score}%', ...)}`) are recorded as separate literals too,
// so their own t() args are not missed.
function tokenizeJS(src) {
  const literals = [];
  const n = src.length;
  function scanString(i) {
    const quote = src[i];
    const start = i;
    i++;
    let value = '';
    while (i < n) {
      const ch = src[i];
      if (quote === '`' && ch === '$' && src[i + 1] === '{') {
        value += '${';
        i += 2;
        // Consume the interpolation until its matching } (depth 1),
        // recording any nested string literals along the way.
        let depth = 1;
        while (i < n && depth > 0) {
          const b = src[i];
          if (b === "'" || b === '"' || b === '`') {
            const nested = scanString(i);
            value += src.slice(i, nested.end);
            i = nested.end;
            continue;
          }
          if (b === '\\') { value += b + (src[i + 1] || ''); i += 2; continue; }
          if (b === '{') depth++;
          if (b === '}') {
            depth--;
            if (depth === 0) break;
          }
          value += b;
          i++;
        }
        if (i < n) { value += '}'; i++; }
        continue;
      }
      if (ch === '\\') { value += ch + (src[i + 1] || ''); i += 2; continue; }
      if (ch === quote) { i++; break; }
      if (quote !== '`' && ch === '\n') break; // unterminated; bail out
      value += ch;
      i++;
    }
    const lit = { value, start, end: i, quote };
    literals.push(lit);
    return lit;
  }
  function scanRange(start, end) {
    let i = start;
    while (i < end) {
      const c = src[i];
      if (c === '/' && src[i + 1] === '/') {
        while (i < end && src[i] !== '\n') i++;
        continue;
      }
      if (c === '/' && src[i + 1] === '*') {
        i += 2;
        while (i < end && !(src[i] === '*' && src[i + 1] === '/')) i++;
        i += 2;
        continue;
      }
      if (c === "'" || c === '"' || c === '`') {
        const r = scanString(i);
        i = r.end;
        continue;
      }
      i++;
    }
  }
  scanRange(0, n);
  return literals;
}

function unescapeJS(raw, quote) {
  // Only the escapes that matter for key identity: \' \" \` \\ \n \t.
  // Keep ${...} verbatim.
  return raw.replace(/\\(.)/g, (_m, ch) => {
    if (ch === 'n') return '\n';
    if (ch === 't') return '\t';
    if (ch === 'r') return '\r';
    return ch;
  });
}

function lineOf(src, idx) {
  return src.slice(0, idx).split('\n').length;
}

function extractJsKeys(src, file) {
  const out = [];
  const lits = tokenizeJS(src);
  for (const lit of lits) {
    const value = unescapeJS(lit.value, lit.quote);
    if (!hasCJK(value)) continue;
    // Context: previous non-space char(s) and next non-space char.
    let p = lit.start - 1;
    while (p >= 0 && /\s/.test(src[p])) p--;
    const prevChar = p >= 0 ? src[p] : '';
    const before = src.slice(Math.max(0, lit.start - 4), lit.start);
    let q = lit.end;
    while (q < src.length && /\s/.test(src[q])) q++;
    const nextChar = q < src.length ? src[q] : '';
    const isObjectKey = (prevChar === '{' || prevChar === ',') && nextChar === ':';
    const isTArg = /t\($/.test(before.replace(/\s+$/, ''));
    // A literal is a runtime key only if it is a t() first arg, or a plain
    // static string (config value, LIKERT label, data-table value). A
    // template literal with ${...} that is NOT a t() arg is a computed
    // string (e.g. the mode-chip or referrer display template), not a
    // lookup key.
    const hasInterpolation = value.includes('${');
    const isRuntimeKey = isTArg || !hasInterpolation;
    out.push({
      text: value, file, line: lineOf(src, lit.start),
      isTArg, isObjectKey, isRuntimeKey,
    });
  }
  return out;
}

// ---------------------------------------------------------------- HTML parser
function extractHtmlKeys(src, file) {
  const out = [];
  // Remove script/style blocks (their strings are extracted as JS).
  const noScript = src
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '');
  // Text nodes.
  const textRe = />([^<]+)</g;
  let m;
  while ((m = textRe.exec(noScript))) {
    const text = m[1].trim();
    if (text && hasCJK(text)) out.push({ text, file, kind: 'text' });
  }
  // Attributes.
  const attrRe = /(placeholder|aria-label|title|alt|content)="([^"]*)"/g;
  while ((m = attrRe.exec(noScript))) {
    const text = m[2].trim();
    if (text && hasCJK(text)) out.push({ text, file, kind: 'attr:' + m[1] });
  }
  return out;
}

// ---------------------------------------------------------------- curation
// Strings that are NOT runtime keys (JS-owned placeholders / never rendered).
const EXCLUDE = new Set([
  '林远峰', // config reward authorName, never rendered anywhere
  // Static placeholders in elements the walker skips (data-i18n-skip):
  // their text comes from overlaid data or t(), never from the walk.
  '竞选者 · 温柔甜心',
  '你',
  '推荐人',
  '来自好友的灵魂契合度邀请',
  '外交家阵营 · DIPLOMATS',
  '职场协作',
  // Language-selector texts (native names + bilingual aria-label):
  // never translated; the <select> carries data-i18n-skip.
  'Language / 语言',
  '简体中文',
  '繁體中文',
  '日本語',
  '한국어',
]);

function read(p) {
  return fs.readFileSync(path.join(ROOT, p), 'utf8');
}

function main() {
  const mainKeys = new Map(); // text -> provenance
  const treeholeKeys = new Map();

  // --- main-site JS (post-transform): t() args + other CJK literals
  // (object keys excluded; they are never looked up).
  for (const f of ['js/app.js', 'js/matchmaker.js', 'js/poster.js']) {
    for (const lit of extractJsKeys(read(f), f)) {
      if (lit.isObjectKey || !lit.isRuntimeKey) continue;
      if (EXCLUDE.has(lit.text)) continue;
      if (!mainKeys.has(lit.text)) {
        mainKeys.set(lit.text, lit.isTArg ? 't() arg' : 'literal');
      }
    }
  }
  // --- config.js: every CJK literal is a runtime key (looked up via t()
  // at render sites), except never-rendered values.
  for (const lit of extractJsKeys(read('config.js'), 'config.js')) {
    if (lit.isObjectKey || !lit.isRuntimeKey) continue;
    if (EXCLUDE.has(lit.text)) continue;
    if (!mainKeys.has(lit.text)) mainKeys.set(lit.text, 'config.js');
  }
  // --- main-site HTML
  for (const k of extractHtmlKeys(read('index.html'), 'index.html')) {
    if (EXCLUDE.has(k.text)) continue;
    if (!mainKeys.has(k.text)) mainKeys.set(k.text, 'index.html ' + k.kind);
  }

  // --- tree-hole: script (last <script> block) + HTML
  const th = read('treehole/index.html');
  const scripts = [...th.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((x) => x[1]);
  const mainScript = scripts[scripts.length - 1];
  for (const lit of extractJsKeys(mainScript, 'treehole/index.html')) {
    if (lit.isObjectKey || !lit.isRuntimeKey) continue;
    if (EXCLUDE.has(lit.text)) continue;
    if (!treeholeKeys.has(lit.text)) {
      treeholeKeys.set(lit.text, lit.isTArg ? 't() arg' : 'literal');
    }
  }
  for (const k of extractHtmlKeys(th, 'treehole/index.html')) {
    if (EXCLUDE.has(k.text)) continue;
    if (!treeholeKeys.has(k.text)) {
      treeholeKeys.set(k.text, 'treehole/index.html ' + k.kind);
    }
  }

  const result = {
    generated: new Date().toISOString().slice(0, 10),
    note: 'Post-transform runtime keys: strings the loader looks up at runtime (t() args, config.js values, static HTML text). Keys are exact Chinese source strings. The 6 canonical moods are keys of treehole.moods, not of treehole.ui, so they are not listed here. Excluded: never-rendered values and static placeholders in data-i18n-skip elements (their text comes from overlaid data / t(), never from the walk).',
    main: [...mainKeys.keys()].sort(),
    treehole: [...treeholeKeys.keys()].sort(),
  };
  fs.writeFileSync(
    process.argv[2] || path.join(ROOT, 'i18n', 'ui-keys.json'),
    JSON.stringify(result, null, 2) + '\n',
    'utf8',
  );
  console.log('main:', result.main.length, 'treehole:', result.treehole.length);
  // Sanity: the 4 full-template keys (previously truncated by the regex)
  // must be present whole.
  const full = [
    '未完成进度（${modeLabel} · ${answeredCount}/${total} 题）',
    '🎯 精准定型完成：已针对 ${res.tbDims.map((d) => d.split(\'\').join(\'/\')).join(\'、\')} 边缘维度完成 ${res.tbCount} 题二选一决胜校准',
    '⚖️ 说明：你在 ${detectedBal.map((s) => s.dim.split(\'\').join(\'/\')).join(\'、\')} 维度呈现罕见的「平衡双修」特质——代表你在不同工作与生活场景里可以灵活切换两面，并非测不准。',
    '已切换「${state.persona === \'male\' ? \'男\' : \'女\'}」· Plan A 经典版',
  ];
  for (const f of full) {
    console.log(result.main.includes(f) ? 'FULL OK  ' : 'FULL MISS', JSON.stringify(f.slice(0, 40)));
  }
  console.log('treehole has 刷新:', [...treeholeKeys.keys()].some((k) => k.includes('刷新')));
}

main();
