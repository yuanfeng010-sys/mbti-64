// node tests/simulate.mjs [seed] — run production functions without a DOM or network.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
const read = name => fs.readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const seed = Number(process.argv[2] || 285);
let x = seed;
const math = Object.create(Math);
math.random = () => ((x = (1664525 * x + 1013904223) >>> 0) / 2 ** 32);
const sb = vm.createContext({
  document: { documentElement: { dataset: {} }, getElementById: () => null },
  matchMedia: () => ({ matches: true }), Math: math, t: s => s,
});
sb.window = sb;
for (const [, file] of read('index.html').matchAll(/<script defer src="([^"?]+)\?/g)) {
  if (file === 'js/i18n.js' || file === 'js/app.js') continue;
  vm.runInContext(read(file), sb, { filename: file });
}
const src = read('js/app.js');
const bootstrap = src.lastIndexOf('\n  init()');
assert(bootstrap > 0, 'Update bootstrap marker in test');
vm.runInContext(src.slice(0, bootstrap) + '\n  window.test = {savedEdition, ZH_EDITION, buildQuestionSet, computeResult, scoreToPct, state, LIKERT_OPTIONS}; })();', sb);
const { buildQuestionSet, computeResult, scoreToPct, state, LIKERT_OPTIONS } = sb.test;
const cfg = sb.MBTI_CONFIG;
const dims = ['EI', 'SN', 'TF', 'JP', 'AO', 'HC'];
// All occupations except "other" have distinct regular and Gay banks.
// A 120-question paper uses every item of its occupation, once per ID.
const occupationIds = cfg.occupations.map(o => o.id).filter(id => id !== 'other');
const occupations = sb.MBTI_QUESTIONS_OCC;
for (const bank of [occupations.general, occupations.gay]) {
  assert.deepEqual(Object.keys(bank).sort(), Array.from(occupationIds).sort());
  for (const code of occupationIds) {
    assert.equal(bank[code].length, 48, code);
    for (const dim of dims) for (const dir of [1, -1]) {
      assert.equal(bank[code].filter(q => q.dim === dim && q.dir === dir).length, 4, code + dim);
    }
    assert(bank[code].every(q => !q.adult && q.id.startsWith('occ-' + code + '-') &&
      q.id.endsWith('-g') === (bank === occupations.gay)), code);
  }
}
for (const { id: occId } of cfg.occupations) {
  const prior = sb.test.savedEdition({ edition: 'zh-scenes-3', occId });
  assert.equal(prior === sb.test.ZH_EDITION, occId === 'tech' || occId === 'other', occId);
  assert.equal(sb.test.savedEdition({ edition: 'mixed', occId }), 'mixed');
}
const walk = obj => obj && typeof obj === 'object' ? (obj.id && obj.dim ? [obj] : Object.values(obj).flatMap(walk)) : [];
const items = Object.keys(sb).filter(k => /^MBTI_(QUESTIONS_|EXTRA_)/.test(k)).flatMap(k => walk(sb[k]));
assert.equal(items.length, 2064);
assert.equal(new Set(items.map(q => q.id)).size, items.length);
assert.equal(new Set(items.map(q => q.text)).size, items.length, 'Duplicate Chinese question');
const tb = walk(sb.MBTI_TIEBREAKERS);
assert.equal(tb.length, 36);
const ages = Object.entries(sb.MBTI_AGE_PACKS).flatMap(([bank, packs]) =>
  Object.entries(packs).flatMap(([pack, values]) => Object.keys(values).map(id => [bank, pack, id])));
assert.equal(ages.length, 96);

// The adult gate covers the question text as well as the adult flag. Check the
// actual Chinese scenarios so a wholesale copy edit cannot erase these topics.
const adultItems = items.filter(q => q.adult);
assert.equal(adultItems.length, 328);
const adultTopics = ['约炮', '小蓝', '无套', '尺寸', '私密照'];
for (const [role, pack] of Object.entries(sb.MBTI_QUESTIONS_ROLE)) {
  for (const word of adultTopics) {
    assert(pack.some(q => q.adult && q.text.includes(word)), role + ' missing ' + word);
  }
}
for (const pack of [sb.MBTI_QUESTIONS_MALE, sb.MBTI_QUESTIONS_FEMALE]) {
  for (const word of ['约炮', '无套', '尺寸']) {
    assert(pack.some(q => q.adult && q.text.includes(word)), 'missing ' + word);
  }
}
// “尺寸” alone can also refer to shoes, furniture or luggage.
const restrictedCopy = /约炮|小蓝|无套|私密照|炮友|装高潮|性幻想|性生活|开房/;
for (const q of items.filter(q => !q.adult)) {
  assert(!restrictedCopy.test(q.text + q.tag), 'adult copy outside gate: ' + q.id);
}
for (const [bank, pack, id] of ages) {
  const q = sb.MBTI_AGE_PACKS[bank][pack][id];
  assert(!restrictedCopy.test(q.text + q.tag), 'adult copy in age variant: ' + id);
}
for (const q of tb) {
  assert(!restrictedCopy.test(JSON.stringify(q)), 'adult copy in follow-up: ' + q.id);
}
const seenAdult = new Set();
// Snapshot from v2.8.5. Text and tags are editable, scoring keys are frozen.
const fingerprint = createHash('sha256').update(JSON.stringify([
  items.map(q => [q.id, q.dim, q.dir, !!q.adult, q.q60]).sort(),
  tb.map(q => [q.id, q.dim, q.optionA.pole, q.optionB.pole]).sort(), ages.sort(),
])).digest('hex');
assert.equal(fingerprint, 'ff902a70f6d02f4daf144edfb3a215410dc1b4eb46eba85ad6e9ba453338c023');
assert.deepEqual(Array.from(LIKERT_OPTIONS, o => o.value), [5, 2.5, 1, 0, -1, -2.5, -5]);
assert.deepEqual([-50, -5, 0, 5, 50].map(v => scoreToPct(v, 50)), [4, 42, 51, 58, 96]);
let n = 0;
const positive = new Set();
for (const persona of ['male', 'female', 'gay']) {
  const gay = persona === 'gay';
  const profiles = [null, ...Object.keys(gay ? sb.MBTI_QUESTIONS_ROLE : sb.MBTI_QUESTIONS_RELSTATUS)];
  for (const mode of ['60', '120']) for (const { id: age } of cfg.ageGroups)
  for (const { id: occ } of cfg.occupations) for (const pack of profiles) for (const adult of [false, true]) {
    const draw = ids => buildQuestionSet(persona, mode, age, ids, occ, gay ? pack : null, gay ? null : pack, adult);
    const qs = draw(null);
    const ids = qs.map(q => q.id);
    const msg = JSON.stringify({ seed, persona, mode, age, occ, pack, adult });
    const scale = Number(mode) / 60;
    assert.equal(qs.length, +mode, msg);
    for (const q of qs) {
      if (!adult) assert(!restrictedCopy.test(q.text), msg + ' ' + q.id);
      if (q.adult) seenAdult.add(q.id);
      if (q.isRole) {
        const groups = gay ? sb.MBTI_QUESTIONS_ROLE : sb.MBTI_QUESTIONS_RELSTATUS;
        assert(groups[pack].some(r => r.id === q.id), msg + ' wrong pack: ' + q.id);
      }
    }
    assert.equal(new Set(ids).size, +mode, msg);
    assert.equal(qs.filter(q => q.adult).length, adult ? scale * 8 : 0, msg);
    assert.equal(qs.filter(q => q.isRole).length, pack && adult ? scale * 4 : 0, msg);
    assert.equal(qs.filter(q => q.isOccupation).length, occ === 'other' ? 0 : scale * 24, msg);
    const allowed = new Set(((gay ? occupations.gay : occupations.general)[occ] || []).map(q => q.id));
    assert(qs.every(q => !q.isOccupation || allowed.has(q.id)), msg + ' wrong occupation or persona');
    assert(!qs.some(q => (q.isFemale && persona !== 'female') || (q.isMale && persona !== 'male')), msg);
    assert.equal(qs.filter(q => q.adult && q.dir === 1).length, adult ? scale * 4 : 0, msg);
    assert.equal(qs.filter(q => q.isRole && q.dir === 1).length, pack && adult ? scale * 2 : 0, msg);
    if (adult) positive.add(mode + '/' + qs.filter(q => q.adult && q.dir === 1).length);
    for (let k = 0; k < 5; k++) {
      const group = qs.slice(k * 12 * scale, (k + 1) * 12 * scale);
      for (const d of dims) for (const sign of [1, -1]) {
        assert.equal(group.filter(q => q.dim === d && q.dir === sign).length, scale, msg);
      }
    }
    assert.deepEqual(draw(ids).map(q => q.id), ids, msg);
    Object.assign(state, { questions: qs, mode, persona, ageId: age, occId: occ });
    const sign = n % 2 ? 1 : -1;
    state.answers = Object.fromEntries(qs.map(q => [q.id, sign * 5 * q.dir]));
    const result = computeResult();
    assert.equal(result.fullCode, sign === 1 ? 'ENTJ-AH' : 'ISFP-OC', msg);
    const decoded = sb.MBTI_MATCHMAKER.decodeReferralCode(result.myRefCode, cfg);
    assert.deepEqual([decoded.fullCode, decoded.persona, decoded.occId, decoded.ageId], [result.fullCode, persona, occ, age]);
    n++;
  }
}
console.log('Adult coverage %d/%d, gate and Chinese topic checks passed', seenAdult.size, adultItems.length);
console.log('PASS seed=%d: %d papers, 2064 ids, 96 age variants, 36 follow-ups; length/adult-positive: %s', seed, n, [...positive].join(', '));

// Same answers, different warmth. H/C must never contribute to T/F.
// One strongly endorsed T item and two F follow-ups can cross the midpoint.
for (const persona of ['male', 'gay']) {
  const questions = buildQuestionSet(persona, '60', '25-34', null, 'tech', null, null, false);
  const followUps = sb.MBTI_TIEBREAKERS[persona === 'gay' ? 'gay' : 'general'].TF;
  const tf = questions.find(q => q.dim === 'TF' && q.dir === -1);
  for (const warmth of [1, -1]) {
    const answers = Object.fromEntries(questions.map(q => [q.id, q.dim === 'TF' ? 0 :
      q.dir * 5 * (q.dim === 'JP' ? -1 : q.dim === 'HC' ? warmth : 1)]));
    answers[tf.id] = -5;
    Object.assign(state, { persona, mode: '60', questions, answers, ambiguousDims: [],
      tieBreakerQueue: [], tbAnswers: {} });
    const before = computeResult();
    assert.equal(before.baseType, 'ENTP');
    assert.equal(before.scores.T, 58);
    state.ambiguousDims = ['TF'];
    state.tieBreakerQueue = followUps;
    followUps.forEach((q, i) => { state.tbAnswers[q.id] = i === 0 ? 1 : -1; });
    const after = computeResult();
    assert.equal(after.baseType, 'ENFP');
    assert.equal(after.scores.F, 54);
  }
}
console.log('PASS: T/F reversal, reverse-coded item, H/C independence');
