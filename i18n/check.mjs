// MBTI 64 i18n checker (node).
//
// Usage: node i18n/check.mjs
// - Stubs a window/document, loads the Chinese source data + the real
//   js/i18n.js + the 8 language files.
// - Per language asserts: questions=2064 (528 base + 36 gay adult extra
//   + 1248 occupation-pack + 108 role-pack + 96 relstatus-pack + 24 female-pack + 24 male-pack),
//   agePacks=96, tiebreakers=36
//   (each with non-empty tag + prompt + optionA/B title/desc), dimNames=6,
//   types=16, suffixes=4, groups=4, moods=6. Verify each suffix's actual
//   runtime fields against its language pack and the restored originals.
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
// - Unparseable language files FAIL that language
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
  'data/questions-occupation.js',
  'data/questions-role.js', 'data/questions-relstatus.js', 'data/questions-female.js', 'data/questions-male.js',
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
          const rel = (this._src || '').replace(/^\//, '').split('?')[0];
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

// ---------------------------------------------------------------- occupation packs
const OCC_IDS = ['tech', 'design', 'finance', 'medical', 'edu', 'public',
  'biz', 'media', 'ops', 'eng', 'service', 'fitness', 'student'];
function occupationQuestions(sb) {
  const out = [];
  const occ = sb.MBTI_QUESTIONS_OCC || {};
  for (const modeKey of ['general', 'gay']) {
    for (const occId of Object.keys(occ[modeKey] || {})) {
      for (const q of occ[modeKey][occId] || []) out.push({ modeKey, occId, q });
    }
  }
  return out;
}
function validateOccupationPacks(sb) {
  const problems = [];
  const occ = sb.MBTI_QUESTIONS_OCC;
  if (!occ) return ['MBTI_QUESTIONS_OCC missing'];
  const dims = ['EI', 'SN', 'TF', 'JP', 'AO', 'HC'];
  const seen = new Set();
  for (const name of QUESTION_BANKS) {
    for (const item of sb[name] || []) seen.add(item.id);
  }
  for (const modeKey of ['general', 'gay']) {
    const byOcc = occ[modeKey] || {};
    for (const occId of OCC_IDS) {
      const pack = byOcc[occId];
      if (!Array.isArray(pack)) { problems.push(modeKey + '/' + occId + ' pack missing'); continue; }
      if (pack.length !== 48) problems.push(modeKey + '/' + occId + ' = ' + pack.length + ', expected 48');
      const buckets = {};
      for (const q of pack) {
        const key = q.dim + '_' + q.dir;
        buckets[key] = (buckets[key] || 0) + 1;
        if (!q.id || !q.tag || !q.text) problems.push(modeKey + '/' + occId + ' incomplete: ' + q.id);
        if (q.adult || q.q60) problems.push(modeKey + '/' + occId + ' must not carry adult/q60: ' + q.id);
        if (seen.has(q.id)) problems.push('occupation id conflict: ' + q.id);
        seen.add(q.id);
      }
      for (const dim of dims) {
        for (const dir of [1, -1]) {
          const n = buckets[dim + '_' + dir] || 0;
          if (n !== 4) problems.push(modeKey + '/' + occId + ' bucket ' + dim + '_' + dir + ' = ' + n + ', expected 4');
        }
      }
    }
    for (const occId of Object.keys(byOcc)) {
      if (!OCC_IDS.includes(occId)) problems.push(modeKey + ' unexpected occupation pack: ' + occId);
    }
  }
  return problems;
}

// ---------------------------------------------------------------- role / relstatus packs
const ROLE_KEYS = ['top', 'versatile', 'bottom'];
const REL_KEYS = ['single', 'dating', 'married', 'divorced'];
function adultPackQuestions(sb) {
  const out = [];
  const role = sb.MBTI_QUESTIONS_ROLE || {};
  for (const k of Object.keys(role)) for (const q of role[k] || []) out.push({ pack: 'role/' + k, q });
  const rel = sb.MBTI_QUESTIONS_RELSTATUS || {};
  for (const k of Object.keys(rel)) for (const q of rel[k] || []) out.push({ pack: 'relstatus/' + k, q });
  for (const q of sb.MBTI_QUESTIONS_FEMALE || []) out.push({ pack: 'female', q });
  for (const q of sb.MBTI_QUESTIONS_MALE || []) out.push({ pack: 'male', q });
  return out;
}
function validateAdultPacks(sb) {
  const problems = [];
  const dims = ['EI', 'SN', 'TF', 'JP', 'AO', 'HC'];
  const seen = new Set();
  for (const name of QUESTION_BANKS) for (const item of sb[name] || []) seen.add(item.id);
  for (const { q } of occupationQuestions(sb)) seen.add(q.id);
  const groups = [
    ['MBTI_QUESTIONS_ROLE', ROLE_KEYS, 36, 3],
    ['MBTI_QUESTIONS_RELSTATUS', REL_KEYS, 24, 2],
  ];
  for (const [globalName, keys, packLen, bucketN] of groups) {
    const bank = sb[globalName];
    if (!bank) { problems.push(globalName + ' missing'); continue; }
    for (const k of keys) {
      const pack = bank[k];
      if (!Array.isArray(pack)) { problems.push(globalName + '/' + k + ' pack missing'); continue; }
      if (pack.length !== packLen) problems.push(globalName + '/' + k + ' = ' + pack.length + ', expected ' + packLen);
      const buckets = {};
      for (const q of pack) {
        const key = q.dim + '_' + q.dir;
        buckets[key] = (buckets[key] || 0) + 1;
        if (!q.id || !q.tag || !q.text) problems.push(globalName + '/' + k + ' incomplete: ' + q.id);
        if (q.adult !== true) problems.push(globalName + '/' + k + ' must carry adult:true: ' + q.id);
        if (q.q60) problems.push(globalName + '/' + k + ' must not carry q60: ' + q.id);
        if (seen.has(q.id)) problems.push('adult pack id conflict: ' + q.id);
        seen.add(q.id);
      }
      for (const dim of dims) for (const dir of [1, -1]) {
        const n = buckets[dim + '_' + dir] || 0;
        if (n !== bucketN) problems.push(globalName + '/' + k + ' bucket ' + dim + '_' + dir + ' = ' + n + ', expected ' + bucketN);
      }
    }
    for (const k of Object.keys(bank)) {
      if (!keys.includes(k)) problems.push(globalName + ' unexpected pack: ' + k);
    }
  }
  for (const [globalName, label] of [['MBTI_QUESTIONS_FEMALE', 'female'], ['MBTI_QUESTIONS_MALE', 'male']]) {
    const pack = sb[globalName];
    if (!Array.isArray(pack)) problems.push(globalName + ' missing');
    else {
      if (pack.length !== 24) problems.push(label + ' = ' + pack.length + ', expected 24');
      const buckets = {};
      for (const q of pack) {
        const key = q.dim + '_' + q.dir;
        buckets[key] = (buckets[key] || 0) + 1;
        if (!q.id || !q.tag || !q.text) problems.push(label + ' incomplete: ' + q.id);
        if (q.adult !== true) problems.push(label + ' must carry adult:true: ' + q.id);
        if (q.q60) problems.push(label + ' must not carry q60: ' + q.id);
        if (seen.has(q.id)) problems.push(label + ' id conflict: ' + q.id);
        seen.add(q.id);
      }
      for (const dim of dims) for (const dir of [1, -1]) {
        const n = buckets[dim + '_' + dir] || 0;
        if (n !== 2) problems.push(label + ' bucket ' + dim + '_' + dir + ' = ' + n + ', expected 2');
      }
    }
  }
  return problems;
}

// ---------------------------------------------------------------- deep archives
const DEEP_TYPES = ['INTJ','INTP','ENTJ','ENTP','INFJ','INFP','ENFJ','ENFP',
  'ISTJ','ISFJ','ESTJ','ESFJ','ISTP','ISFP','ESTP','ESFP'];
const DEEP_FIELDS = ['style', 'strength', 'blindspot', 'advice'];
const LANG_SUFFIX = { 'zh-TW': 'ZH_TW', ja: 'JA', ko: 'KO', en: 'EN', fr: 'FR', de: 'DE', pt: 'PT', es: 'ES' };
function validateDeepData(data, keys, label) {
  const problems = [];
  if (!data) return [label + ' missing'];
  for (const type of DEEP_TYPES) {
    for (const k of keys) {
      const seg = data[type] && data[type][k];
      if (!seg) { problems.push(label + ' ' + type + '/' + k + ' missing'); continue; }
      for (const f of DEEP_FIELDS) {
        if (!seg[f] || typeof seg[f] !== 'string' || !seg[f].trim()) {
          problems.push(label + ' ' + type + '/' + k + '.' + f + ' empty');
        }
      }
    }
  }
  return problems;
}

// ---------------------------------------------------------------- source ids
function sourceIdSets(sb) {
  const q = new Set();
  for (const name of QUESTION_BANKS) {
    for (const item of sb[name] || []) q.add(item.id);
  }
  for (const { q: item } of occupationQuestions(sb)) q.add(item.id);
  for (const { q: item } of adultPackQuestions(sb)) q.add(item.id);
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
  for (const { q } of occupationQuestions(sb)) {
    snap.questions[q.id] = { dim: q.dim, dir: q.dir, q60: q.q60, adult: q.adult };
  }
  for (const { q } of adultPackQuestions(sb)) {
    snap.questions[q.id] = { dim: q.dim, dir: q.dir, q60: q.q60, adult: q.adult };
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
  const allQ = [];
  for (const name of QUESTION_BANKS) allQ.push(...(sb[name] || []));
  for (const { q } of occupationQuestions(sb)) allQ.push(q);
  for (const { q } of adultPackQuestions(sb)) allQ.push(q);
  for (const q of allQ) {
    const s = snap.questions[q.id];
    if (!s || s.dim !== q.dim || s.dir !== q.dir
        || s.q60 !== q.q60 || s.adult !== q.adult) {
      diffs.push('question scoring changed: ' + q.id);
    }
  }
  return diffs;
}

function suffixDiff(actual, expected) {
  const diffs = [];
  for (const code of ['AC', 'AH', 'OC', 'OH']) {
    const check = (obj, source, field, name) => {
      const value = source?.[field];
      if (typeof value !== 'string' || !value.trim() || obj?.[field] !== value) {
        diffs.push(code + '.' + name + field);
      }
    };
    for (const key of ['short', 'label']) check(actual?.[code], expected?.[code], key, '');
    for (const mode of ['normal', 'gay']) {
      for (const key of ['badge', 'desc', 'advice']) {
        check(actual?.[code]?.[mode], expected?.[code]?.[mode], key, mode + '.');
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
  const occProblems = validateOccupationPacks(sbA);
  report.occupation = {
    packs: OCC_IDS.length * 2,
    questions: occupationQuestions(sbA).length,
    problems: occProblems,
  };
  for (const msg of occProblems) fail('occupation', msg);
  const adultProblems = validateAdultPacks(sbA);
  report.adultPacks = {
    packs: ROLE_KEYS.length + REL_KEYS.length + 2,
    questions: adultPackQuestions(sbA).length,
    problems: adultProblems,
  };
  for (const msg of adultProblems) fail('adultPacks', msg);
  // Deep archives: zh-CN source + per-language files (lazy-loaded at runtime)
  const deepProblems = [];
  runIn(ctxA, 'data/role-deep.js');
  runIn(ctxA, 'data/relstatus-deep.js');
  deepProblems.push(...validateDeepData(sbA.MBTI_ROLE_DEEP, ROLE_KEYS, 'role-deep zh-CN'));
  deepProblems.push(...validateDeepData(sbA.MBTI_RELSTATUS_DEEP, REL_KEYS, 'relstatus-deep zh-CN'));
  for (const lang of LANGS) {
    const suffix = LANG_SUFFIX[lang];
    for (const [file, globalName, keys, label] of [
      ['data/role-deep.' + lang + '.js', 'MBTI_ROLE_DEEP_' + suffix, ROLE_KEYS, 'role-deep ' + lang],
      ['data/relstatus-deep.' + lang + '.js', 'MBTI_RELSTATUS_DEEP_' + suffix, REL_KEYS, 'relstatus-deep ' + lang],
    ]) {
      try {
        vm.runInContext(read(file), ctxA);
        deepProblems.push(...validateDeepData(sbA[globalName], keys, label));
      } catch (e) {
        deepProblems.push(label + ' unparseable: ' + e.message);
      }
    }
  }
  report.deep = { segments: 48 + 64, problems: deepProblems };
  for (const msg of deepProblems) fail('deep', msg);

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
      questions: 2064, agePacks: 96, tiebreakers: 36, dimNames: 6,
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
  // Counts alone miss entries omitted from the runtime loader.
  const originals = [...sbB.MBTI_QUESTIONS_FEMALE, ...sbB.MBTI_QUESTIONS_MALE]
    .map(q => ({ q, text: q.text, tag: q.tag }));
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
    if (got !== lang) fail(lang, 'loader returned ' + got);
    for (const { q } of originals) {
      const expected = parsed[lang]?.questions?.[q.id];
      if (!expected || q.text !== expected.text || q.tag !== expected.tag) fail(lang, 'overlay missing: ' + q.id);
    }
    entry.suffixDiffs = suffixDiff(sbB.MBTI_PROFILES.suffixes, parsed[lang]?.profiles?.suffixes);
    if (entry.suffixDiffs.length) fail(lang, 'missing subtype overlay: ' + entry.suffixDiffs.join(', '));
    const pr = { setLangReturned: got, poleOk: true, restoredOk: true, diffs: [] };
    diff = scoringDiff(sbB, snap);
    if (diff.length) {
      pr.poleOk = false;
      pr.diffs = diff.slice(0, 5);
      fail(lang, 'pole/scoring changed after setLang: ' + diff.slice(0, 3).join(', '));
    }
    // Switch back to zh-CN and verify the restore.
    await vm.runInContext(`window.MBTI_I18N.setLang('zh-CN')`, ctxB);
    entry.suffixRestoreDiffs = suffixDiff(sbB.MBTI_PROFILES.suffixes, sbA.MBTI_PROFILES.suffixes);
    if (entry.suffixRestoreDiffs.length) fail(lang, 'subtype not restored: ' + entry.suffixRestoreDiffs.join(', '));
    diff = scoringDiff(sbB, snap);
    if (diff.length) {
      pr.restoredOk = false;
      fail(lang, 'pole/scoring not restored after zh-CN: ' + diff.slice(0, 3).join(', '));
    }
    for (const { q, text, tag } of originals) {
      if (q.text !== text || q.tag !== tag) fail(lang, 'original not restored: ' + q.id);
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
  console.log('occupation packs: ' + report.occupation.packs + ' packs, '
    + report.occupation.questions + ' questions, problems=' + report.occupation.problems.length);
  console.log('role/relstatus packs: ' + report.adultPacks.packs + ' packs, '
    + report.adultPacks.questions + ' questions, problems=' + report.adultPacks.problems.length);
  console.log('deep archives: ' + report.deep.segments + ' segments/lang, problems=' + report.deep.problems.length);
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
    const status = failures.some(f => f.lang === lang) ? 'FAIL' : 'PASS';
    console.log('[' + lang + '] ' + status
      + ' q=' + c.questions + ' ap=' + c.agePacks + ' tb=' + c.tiebreakers
      + ' dim=' + c.dimNames + ' types=' + c.types + ' suf=' + c.suffixes
      + ' grp=' + c.groups + ' moods=' + c.moods
      + ' ui=' + c.ui + ' th=' + c.treeholeUi
      + ' missingUnion=' + miss
      + ' phBad=' + e.placeholderMismatches.length
      + ' subtype=' + (e.suffixDiffs.length || e.suffixRestoreDiffs.length ? 'BAD' : 'OK')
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
