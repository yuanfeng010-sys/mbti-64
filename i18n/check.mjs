// MBTI 64 i18n checker (node).
//
// Usage: node i18n/check.mjs
// - Stubs a window/document, loads the Chinese source data + the real
//   js/i18n.js + the 8 language files.
// - Per language asserts: questions=528, agePacks=96, tiebreakers=36
//   (each with non-empty tag + prompt + optionA/B title/desc), dimNames=6,
//   types=16, suffixes=4, groups=4, moods=6.
// - Union rule: the union of `ui` keys (and of `treehole.ui` keys) across
//   parseable language files is the authority. A language missing any
//   union key FAILS; extra keys are NOT an error.
// - Runtime keys (i18n/ui-keys.json) missing from the union FAIL.
// - Placeholder integrity: every ${...} in a language file's VALUE must
//   appear verbatim in its KEY (a translated placeholder breaks t()).
// - RED LINE (pole): using the REAL loader (MBTI_I18N.setLang), after
//   switching to each language, every tiebreaker optionA/optionB pole
//   (1 / -1, 72 values) and every question scoring field (id/dim/dir/
//   q60/adult) must be identical to the source file, and must be restored
//   after switching back to zh-CN. The loader never reads pole from a
//   translation file (ko.js copies it; the other seven do not).
// - Unparseable language files (ko.js is truncated) FAIL that language
//   but do not crash the checker.
// Writes full detail to i18n/check-report.json and prints a summary.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const I18N_DIR = path.join(ROOT, 'data', 'i18n');
const LANGS = ['zh-TW', 'ja', 'ko', 'en', 'fr', 'de', 'pt', 'es'];
const QUESTION_BANKS = [
  'MBTI_QUESTIONS_GENERAL', 'MBTI_QUESTIONS_GAY',
  'MBTI_EXTRA_GENERAL', 'MBTI_EXTRA_GAY',
];
const SOURCE_FILES = [
  'config.js',
  'data/questions-general.js', 'data/questions-gay.js',
  'data/questions-extra-general.js', 'data/questions-extra-gay.js',
  'data/questions-age-packs.js', 'data/tiebreakers.js', 'data/profiles.js',
];

const failures = [];
function fail(lang, msg) { failures.push({ lang, msg }); }

function read(p) { return fs.readFileSync(path.join(ROOT, p), 'utf8'); }

// ---------------------------------------------------------------- contexts
function makeDataContext() {
  // Minimal window for language files + source data (no DOM needed).
  const sandbox = { console };
  sandbox.window = sandbox;
  const ctx = vm.createContext(sandbox);
  return { sandbox, ctx };
}

function makeLoaderContext() {
  // Full stub so the real js/i18n.js can run (script loading included).
  const sandbox = {
    console,
    setTimeout, clearTimeout,
    NodeFilter: { SHOW_TEXT: 4, FILTER_ACCEPT: 1, FILTER_REJECT: 2, FILTER_SKIP: 3 },
    location: { pathname: '/' },
  };
  sandbox.window = sandbox;
  sandbox.localStorage = {
    _s: {},
    getItem(k) { return k in this._s ? this._s[k] : null; },
    setItem(k, v) { this._s[k] = String(v); },
    removeItem(k) { delete this._s[k]; },
  };
  const ctx = vm.createContext(sandbox);
  sandbox.document = {
    readyState: 'complete',
    documentElement: { setAttribute() {} },
    head: { appendChild(script) { script._load(); } },
    createElement(tag) {
      if (tag !== 'script') return {};
      const script = {
        _src: '', onload: null, onerror: null, async: false,
        set src(v) { this._src = v; },
        get src() { return this._src; },
        _load() {
          const rel = (this._src || '').replace(/^\//, '');
          let code;
          try {
            code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
          } catch (e) {
            if (this.onerror) this.onerror();
            return;
          }
          try {
            vm.runInContext(code, ctx);
          } catch (e) {
            // Syntax error: the browser still fires `load`; the loader's
            // post-load existence check then treats it as a failure.
          }
          if (this.onload) this.onload();
        },
      };
      return script;
    },
    querySelectorAll() { return []; },
    querySelector() { return null; },
    createTreeWalker() { return { nextNode() { return null; } }; },
    addEventListener() {},
  };
  return { sandbox, ctx };
}

function runIn(ctx, file) {
  vm.runInContext(read(file), ctx);
}

// ---------------------------------------------------------------- source ids
function sourceIdSets(sb) {
  const q = new Set();
  for (const name of QUESTION_BANKS) {
    for (const item of sb[name] || []) q.add(item.id);
  }
  const ap = new Set();
  const packs = sb.MBTI_AGE_PACKS || {};
  for (const bank of Object.keys(packs)) {
    for (const band of Object.keys(packs[bank])) {
      for (const id of Object.keys(packs[bank][band])) {
        ap.add(bank + '.' + band + '.' + id);
      }
    }
  }
  const tb = new Set();
  const tbs = sb.MBTI_TIEBREAKERS || {};
  for (const bank of ['general', 'gay']) {
    for (const dim of Object.keys(tbs[bank] || {})) {
      for (const item of tbs[bank][dim]) tb.add(item.id);
    }
  }
  return { questions: q, agePacks: ap, tiebreakers: tb };
}

// ---------------------------------------------------------------- scoring snapshot
function snapshotScoring(sb) {
  const snap = { poles: {}, questions: {}, tiebreakers: {} };
  const tbs = sb.MBTI_TIEBREAKERS || {};
  for (const bank of ['general', 'gay']) {
    for (const dim of Object.keys(tbs[bank] || {})) {
      for (const it of tbs[bank][dim]) {
        snap.poles[it.id] = [it.optionA.pole, it.optionB.pole];
        snap.tiebreakers[it.id] = { id: it.id, dim: it.dim };
      }
    }
  }
  for (const name of QUESTION_BANKS) {
    for (const q of sb[name] || []) {
      snap.questions[q.id] = { dim: q.dim, dir: q.dir, q60: q.q60, adult: q.adult };
    }
  }
  return snap;
}

function scoringDiff(sb, snap) {
  const diffs = [];
  const tbs = sb.MBTI_TIEBREAKERS || {};
  for (const bank of ['general', 'gay']) {
    for (const dim of Object.keys(tbs[bank] || {})) {
      for (const it of tbs[bank][dim]) {
        const s = snap.poles[it.id];
        if (!s || s[0] !== it.optionA.pole || s[1] !== it.optionB.pole) {
          diffs.push('pole changed: ' + it.id);
        }
        if (snap.tiebreakers[it.id] && snap.tiebreakers[it.id].dim !== it.dim) {
          diffs.push('tiebreaker dim changed: ' + it.id);
        }
      }
    }
  }
  for (const name of QUESTION_BANKS) {
    for (const q of sb[name] || []) {
      const s = snap.questions[q.id];
      if (!s || s.dim !== q.dim || s.dir !== q.dir
          || s.q60 !== q.q60 || s.adult !== q.adult) {
        diffs.push('question scoring changed: ' + q.id);
      }
    }
  }
  return diffs;
}

// ---------------------------------------------------------------- main
async function main() {
  const report = {
    generated: new Date().toISOString(),
    languages: {},
    union: { ui: 0, treehole: 0 },
    runtimeMissing: { main: [], treehole: [] },
    overall: 'PASS',
  };

  // ---- Context A: source data + language files (counts / union) ----
  const { sandbox: sbA, ctx: ctxA } = makeDataContext();
  for (const f of SOURCE_FILES) runIn(ctxA, f);
  const srcIds = sourceIdSets(sbA);

  const parsed = {}; // lang -> data object (only parseable files)
  for (const lang of LANGS) {
    const file = path.join(I18N_DIR, lang + '.js');
    try {
      vm.runInContext(fs.readFileSync(file, 'utf8'), ctxA);
    } catch (e) {
      report.languages[lang] = { parseable: false, error: e.message };
      fail(lang, 'unparseable language file: ' + e.message);
      continue;
    }
    const data = sbA.MBTI_I18N && sbA.MBTI_I18N[lang];
    if (!data || typeof data !== 'object') {
      report.languages[lang] = { parseable: false, error: 'registers nothing' };
      fail(lang, 'language file loads but registers no data');
      continue;
    }
    parsed[lang] = data;
    report.languages[lang] = { parseable: true };
  }

  // ---- Union across parseable files ----
  const unionUi = new Set();
  const unionTh = new Set();
  for (const lang of Object.keys(parsed)) {
    Object.keys(parsed[lang].ui || {}).forEach((k) => unionUi.add(k));
    Object.keys((parsed[lang].treehole && parsed[lang].treehole.ui) || {})
      .forEach((k) => unionTh.add(k));
  }
  report.union.ui = unionUi.size;
  report.union.treehole = unionTh.size;

  // ---- Per-language structural counts + union + placeholders ----
  const phRe = /\$\{([^}]+)\}/g;
  for (const lang of LANGS) {
    const entry = report.languages[lang];
    if (!entry.parseable) continue;
    const d = parsed[lang];
    const counts = {
      questions: Object.keys(d.questions || {}).length,
      agePacks: Object.keys(d.agePacks || {}).length,
      tiebreakers: Object.keys(d.tiebreakers || {}).length,
      dimNames: Object.keys(d.dimNames || {}).length,
      types: Object.keys((d.profiles && d.profiles.types) || {}).length,
      suffixes: Object.keys((d.profiles && d.profiles.suffixes) || {}).length,
      groups: Object.keys((d.profiles && d.profiles.groups) || {}).length,
      moods: Object.keys((d.treehole && d.treehole.moods) || {}).length,
      ui: Object.keys(d.ui || {}).length,
      treeholeUi: Object.keys((d.treehole && d.treehole.ui) || {}).length,
    };
    entry.counts = counts;
    const expect = {
      questions: 528, agePacks: 96, tiebreakers: 36, dimNames: 6,
      types: 16, suffixes: 4, groups: 4, moods: 6,
    };
    for (const [k, v] of Object.entries(expect)) {
      if (counts[k] !== v) fail(lang, k + ' = ' + counts[k] + ', expected ' + v);
    }
    // Tiebreaker entries must cover exactly the source ids, each with
    // non-empty tag + prompt + optionA/B title/desc.
    const tbIds = new Set(Object.keys(d.tiebreakers || {}));
    for (const id of srcIds.tiebreakers) {
      if (!tbIds.has(id)) fail(lang, 'tiebreaker missing: ' + id);
    }
    for (const id of tbIds) {
      if (!srcIds.tiebreakers.has(id)) fail(lang, 'tiebreaker unknown id: ' + id);
    }
    const badTb = [];
    for (const [id, tr] of Object.entries(d.tiebreakers || {})) {
      const ok = tr && tr.tag && tr.prompt
        && tr.optionA && tr.optionA.title && tr.optionA.desc
        && tr.optionB && tr.optionB.title && tr.optionB.desc;
      if (!ok) badTb.push(id);
    }
    if (badTb.length) fail(lang, 'tiebreaker incomplete: ' + badTb.join(', '));
    // Question / agePack id sets must match the source.
    for (const id of srcIds.questions) {
      if (!d.questions || !d.questions[id]) fail(lang, 'question missing: ' + id);
    }
    for (const key of srcIds.agePacks) {
      if (!d.agePacks || !d.agePacks[key]) fail(lang, 'agePack missing: ' + key);
    }
    // Union: missing keys are errors, extra keys are not.
    const missingUi = [...unionUi].filter((k) => !d.ui || !(k in d.ui));
    const missingTh = [...unionTh].filter(
      (k) => !d.treehole || !d.treehole.ui || !(k in d.treehole.ui),
    );
    entry.missingUnionUi = missingUi;
    entry.missingUnionTreehole = missingTh;
    if (missingUi.length) fail(lang, 'missing ' + missingUi.length + ' union ui keys');
    if (missingTh.length) fail(lang, 'missing ' + missingTh.length + ' union treehole.ui keys');
    // Placeholder integrity: every ${...} in a VALUE must appear
    // verbatim in its KEY.
    const phBad = [];
    for (const [section, dict] of [['ui', d.ui], ['treehole.ui', d.treehole && d.treehole.ui]]) {
      for (const [k, v] of Object.entries(dict || {})) {
        if (typeof v !== 'string') continue;
        const keyPh = new Set([...k.matchAll(phRe)].map((m) => m[1]));
        for (const m of v.matchAll(phRe)) {
          if (!keyPh.has(m[1])) phBad.push(section + ': ' + k.slice(0, 40));
        }
      }
    }
    entry.placeholderMismatches = phBad;
    if (phBad.length) fail(lang, 'placeholder mismatch: ' + phBad.slice(0, 3).join(' | '));
  }

  // ---- Runtime keys (ui-keys.json) must be in the union ----
  const runtime = JSON.parse(read('i18n/ui-keys.json'));
  report.runtimeMissing.main = runtime.main.filter((k) => !unionUi.has(k));
  report.runtimeMissing.treehole = runtime.treehole.filter((k) => !unionTh.has(k));
  if (report.runtimeMissing.main.length) {
    fail('union', 'runtime main keys missing from union: ' + report.runtimeMissing.main.length);
  }
  if (report.runtimeMissing.treehole.length) {
    fail('union', 'runtime treehole keys missing from union: ' + report.runtimeMissing.treehole.length);
  }

  // ---- Context B: real loader pole check ----
  const { sandbox: sbB, ctx: ctxB } = makeLoaderContext();
  for (const f of [...SOURCE_FILES, 'js/i18n.js']) runIn(ctxB, f);
  const snap = snapshotScoring(sbB);
  const poleResults = {};
  sbB.localStorage._s.mbti64_lang = 'zh-CN';
  await vm.runInContext('window.MBTI_I18N.init()', ctxB);
  let diff = scoringDiff(sbB, snap);
  if (diff.length) fail('zh-CN', 'scoring changed after init: ' + diff.slice(0, 3).join(', '));
  for (const lang of LANGS) {
    const got = await vm.runInContext(
      `window.MBTI_I18N.setLang('${lang}')`, ctxB,
    );
    const entry = report.languages[lang];
    const pr = { setLangReturned: got, poleOk: true, restoredOk: true, diffs: [] };
    diff = scoringDiff(sbB, snap);
    if (diff.length) {
      pr.poleOk = false;
      pr.diffs = diff.slice(0, 5);
      fail(lang, 'pole/scoring changed after setLang: ' + diff.slice(0, 3).join(', '));
    }
    // Switch back to zh-CN and verify the restore.
    await vm.runInContext(`window.MBTI_I18N.setLang('zh-CN')`, ctxB);
    diff = scoringDiff(sbB, snap);
    if (diff.length) {
      pr.restoredOk = false;
      fail(lang, 'pole/scoring not restored after zh-CN: ' + diff.slice(0, 3).join(', '));
    }
    poleResults[lang] = pr;
    if (entry) entry.pole = pr;
  }
  report.pole = poleResults;

  // ---- Verdict + output ----
  report.overall = failures.length ? 'FAIL' : 'PASS';
  fs.writeFileSync(
    path.join(ROOT, 'i18n', 'check-report.json'),
    JSON.stringify(report, null, 2) + '\n',
    'utf8',
  );

  console.log('MBTI 64 i18n check — ' + report.overall);
  console.log('union: ui=' + report.union.ui + ' treehole.ui=' + report.union.treehole);
  console.log('runtime keys missing from union: main=' + report.runtimeMissing.main.length
    + ' treehole=' + report.runtimeMissing.treehole.length);
  for (const lang of LANGS) {
    const e = report.languages[lang];
    if (!e.parseable) {
      console.log('[' + lang + '] FAIL unparseable: ' + e.error);
      continue;
    }
    const c = e.counts;
    const miss = (e.missingUnionUi.length + e.missingUnionTreehole.length);
    const pole = e.pole;
    const status = (miss === 0 && e.placeholderMismatches.length === 0
      && pole && pole.poleOk && pole.restoredOk
      && c.questions === 528 && c.agePacks === 96 && c.tiebreakers === 36
      && c.dimNames === 6 && c.types === 16 && c.suffixes === 4
      && c.groups === 4 && c.moods === 6) ? 'PASS' : 'FAIL';
    console.log('[' + lang + '] ' + status
      + ' q=' + c.questions + ' ap=' + c.agePacks + ' tb=' + c.tiebreakers
      + ' dim=' + c.dimNames + ' types=' + c.types + ' suf=' + c.suffixes
      + ' grp=' + c.groups + ' moods=' + c.moods
      + ' ui=' + c.ui + ' th=' + c.treeholeUi
      + ' missingUnion=' + miss
      + ' phBad=' + e.placeholderMismatches.length
      + ' pole=' + (pole && pole.poleOk && pole.restoredOk ? 'OK' : 'BAD')
      + ' setLang->' + (pole ? pole.setLangReturned : '?'));
    if (e.missingUnionUi.length) {
      console.log('    missing ui (first 20): ' + JSON.stringify(e.missingUnionUi.slice(0, 20)));
    }
    if (e.missingUnionTreehole.length) {
      console.log('    missing treehole.ui (first 20): ' + JSON.stringify(e.missingUnionTreehole.slice(0, 20)));
    }
    if (e.placeholderMismatches.length) {
      console.log('    placeholder mismatches: ' + JSON.stringify(e.placeholderMismatches.slice(0, 5)));
    }
  }
  if (report.runtimeMissing.main.length) {
    console.log('runtime main keys missing from union: ' + JSON.stringify(report.runtimeMissing.main));
  }
  if (report.runtimeMissing.treehole.length) {
    console.log('runtime treehole keys missing from union: ' + JSON.stringify(report.runtimeMissing.treehole));
  }
  if (failures.length) {
    console.log('--- failures (' + failures.length + ') ---');
    for (const f of failures.slice(0, 40)) console.log('  [' + f.lang + '] ' + f.msg);
  }
  console.log('full report: i18n/check-report.json');
  process.exitCode = failures.length ? 1 : 0;
}

main().catch((e) => {
  console.error('checker crashed:', e);
  process.exitCode = 2;
});
