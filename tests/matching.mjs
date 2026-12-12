// node tests/matching.mjs — exercise the production matching rules offline.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const ctx = vm.createContext({ t: text => text });
ctx.window = ctx;
for (const file of ['config.js', 'data/profiles.js', 'js/matchmaker.js']) {
  vm.runInContext(fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8'), ctx, { filename: file });
}
const { MBTI_CONFIG: config, MBTI_PROFILES: profiles, MBTI_MATCHMAKER: mm } = ctx;
const a = mm.decodeReferralCode('ENTJ-AH-M10', config);
const b = mm.decodeReferralCode('ENFP-OC-F18', config);
const match = (me, other, mode) => mm.computeDualCompatibility(me, other, config, profiles, mode);

// Operations recommends technology, but technology does not recommend operations.
// Retain the existing bonus once, regardless of who entered the code.
assert.equal(match(a, b, 'lover').subScores[2].score, 93);
assert.equal(match(b, a, 'lover').subScores[2].score, 93);
let comparisons = 0;
for (const left of config.occupations) {
  for (const right of config.occupations) {
    const personA = { ...a, occId: left.id };
    const personB = { ...b, occId: right.id };
    for (const { id } of mm.RELATION_MODES) {
      const ab = match(personA, personB, id);
      const ba = match(personB, personA, id);
      const pair = left.id + '/' + right.id + ' ' + id;
      assert.deepEqual(ab.subScores, ba.subScores, pair);
      assert.deepEqual(ab.modeScores, ba.modeScores, pair);
      assert.equal(ab.totalScore, ba.totalScore, pair);
      assert.equal(ab.bestModeId, ba.bestModeId, pair);
      comparisons++;
    }
  }
}
console.log('PASS ' + comparisons + ' symmetric occupation / relationship comparisons');
