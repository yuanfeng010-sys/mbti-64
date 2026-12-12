// node tests/flows.mjs — exercise the actual event handlers with local, in-memory
// storage and a virtual clock. No dependencies, browser, HTTP or persistent data.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';

const read = file => fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const html = read('index.html');
const scripts = [];
for (const [, filename] of html.matchAll(/<script defer src="([^"?]+)\?/g)) {
  if (filename === 'js/i18n.js' || filename === 'js/app.js') continue;
  scripts.push(new vm.Script(read(filename), { filename }));
}
const source = read('js/app.js');
const bootstrap = source.lastIndexOf('\n  init()');
assert(bootstrap > 0, 'Update the app bootstrap marker');
scripts.push(new vm.Script(source.slice(0, bootstrap) + `
  window.flow = { state, els, startQuiz, openHistoryResult, loadHistory, STORAGE_KEY,
    computeTeamAssessment, buildShareResultUrl, buildInviteUrl, displayedChoices };
  initLikertScale();
  bindEvents();
  if (!parseInitialUrl()) checkSavedProgress();
})();`, { filename: 'js/app.js' }));

function storage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
  };
}

// Deliberately small DOM surface: selection, event dispatch and displayed text.
// Real browser layout, network loading and JS translation are tested separately.
function element() {
  const events = new Map();
  const classes = new Set();
  let text = '';
  return {
    children: [], dataset: {}, style: { setProperty() {} }, value: '',
    classList: {
      add: (...names) => names.forEach(name => classes.add(name)),
      remove: (...names) => names.forEach(name => classes.delete(name)),
      contains: name => classes.has(name),
      toggle(name, on = !classes.has(name)) { if (on) classes.add(name); else classes.delete(name); return on; },
    },
    set textContent(value) { this.children.length = 0; text = String(value); },
    get textContent() { return text; },
    set innerHTML(value) { this.children.length = 0; this.html = value; },
    setAttribute(name, value) { this[name] = String(value); },
    appendChild(child) { this.children.push(child); return child; },
    querySelectorAll(selector) { return this.children.filter(child => '.' + child.className === selector); },
    querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; },
    addEventListener(type, fn) {
      if (!events.has(type)) events.set(type, []);
      events.get(type).push(fn);
    },
    dispatch(type) { for (const fn of events.get(type) || []) fn({ target: this }); },
    click() { if (!this.disabled) this.dispatch('click'); },
    showModal() { this.open = true; },
    close() { this.open = false; this.dispatch('close'); },
    scrollIntoView() {}, remove() {},
  };
}

function page({ local = storage(), session = storage(), hash = '' } = {}) {
  // Each simulated reload gets a fresh VM. Only explicit browser storage survives.
  const nodes = new Map();
  const document = Object.assign(element(), {
    head: element(), body: element(), documentElement: element(),
    createElement: element,
    getElementById(id) {
      if (!nodes.has(id)) nodes.set(id, element());
      return nodes.get(id);
    },
  });
  document.getElementById('resumeBanner').classList.add('hidden');
  const location = new URL('https://example.invalid/' + hash);
  const timers = new Map();
  let sequence = 0;
  let seed = 288;
  const math = Object.create(Math);
  math.random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 2 ** 32);
  const context = vm.createContext({
    document, location, URL, URLSearchParams, crypto: webcrypto, Math: math,
    localStorage: local, sessionStorage: session,
    history: { replaceState(_, title, path) { location.href = new URL(path, location).href; } },
    setTimeout(fn) { timers.set(++sequence, fn); return sequence; },
    clearTimeout(id) { timers.delete(id); },
    matchMedia: () => ({ matches: true }),
    scrollTo() {}, addEventListener() {},
    MBTI_I18N: { getLang: () => 'zh-CN', listSep: () => '、' },
    t: (key, vars = {}) => key.replace(/\$\{([^}]+)\}/g, (match, name) => vars[name] ?? match),
  });
  context.window = context;
  scripts.forEach(script => script.runInContext(context));
  const { state, els, STORAGE_KEY, displayedChoices } = context.flow;
  // Reduced motion skips the exit animation. Advance only the requested navigation,
  // leaving unrelated toast, asset and analysis timers pending.
  function advance() {
    const timer = state.navigationTimer;
    assert(timers.has(timer), 'Expected the selected answer to schedule navigation');
    timers.get(timer)();
    timers.delete(timer);
  }
  function answer(value = 0) {
    assert.equal(state.view, 'quiz');
    els.likertScale.children.find(btn => Number(btn.dataset.val) === value).click();
    advance();
  }
  function pick(pole) {
    assert.equal(state.view, 'tiebreaker');
    const [first] = displayedChoices(state.tieBreakerQueue[state.tbIndex]);
    (first.pole === pole ? els.tbOptABtn : els.tbOptBBtn).click();
    advance();
  }
  return {
    ...context.flow, answer, pick, local, session, location,
    progress: () => JSON.parse(local.getItem(STORAGE_KEY)),
    modes: context.MBTI_MATCHMAKER.RELATION_MODES,
  };
}

function quickTest(app) {
  Object.assign(app.state, { mode: '60', adultOn: false, agePref: 'older', ageId: '25-34' });
  app.startQuiz();
}

test('returning to the main quiz keeps 9 of 18 follow-ups, including after reload', () => {
  const app = page();
  quickTest(app);
  for (let i = 0; i < 60; i++) app.answer();
  for (let i = 0; i < 9; i++) app.pick(i % 2 ? 1 : -1);
  const saved = app.progress().tbAnswers;
  assert.equal(Object.keys(saved).length, 9);
  app.els.tbBackQuizBtn.click();
  assert.equal(app.state.view, 'quiz');
  app.els.nextQuestionBtn.click();
  assert.equal(app.els.tbCounter.textContent, '10 / 18');
  assert.deepEqual(app.progress().tbAnswers, saved);
  const again = page(app);
  again.els.resumeContinueBtn.click();
  assert.equal(again.els.tbCounter.textContent, '10 / 18');
  assert.deepEqual({ ...again.state.tbAnswers }, saved);
});

test('history preserves preferences, follow-ups and the 57% borderline dimension', () => {
  const app = page();
  quickTest(app);
  const tf = app.state.questions.find(q => q.dim === 'TF');
  for (const q of app.state.questions) app.answer(q === tf ? -2.5 * q.dir : 0);
  for (let i = 0; i < 18; i++) app.pick(i % 3 === 2 ? -1 : 1);
  const live = app.state.result;
  assert.equal(live.scores.T, 57);
  assert.equal(live.tbCount, 18);
  assert.equal(live.agePref, 'older');
  assert.deepEqual(Array.from(live.balancedDims), ['TF']);
  const again = page(app);
  const [entry] = again.loadHistory();
  assert(!('answers' in entry) && !('tbAnswers' in entry), 'Keep raw answers out of history');
  again.openHistoryResult(entry);
  for (const item of [entry, again.state.result]) {
    for (const field of ['agePref', 'tbCount', 'tbDims', 'balancedDims', 'scores']) {
      assert.deepEqual(structuredClone(item[field]), structuredClone(live[field]), field);
    }
  }
  assert.equal(again.els.balancedNote.classList.contains('hidden'), false);
});

const params = url => new URLSearchParams(new URL(url).hash.slice(1));
const scores = '62-73-64-75-66-77';
const shared = '#r=ENTJ-AH&p=male&m=60&a=25-34&o=other&n=Alex&s=' + scores;

test('forwarding a type-only link never turns illustrative scores into real scores', () => {
  const app = page({ hash: '#r=ENTJ-AH' });
  assert.equal(app.state.isSharedView, true);
  const result = params(app.buildShareResultUrl());
  const invite = params(app.buildInviteUrl());
  assert.equal(result.get('r'), 'ENTJ-AH');
  assert(invite.has('ref'));
  assert(!result.has('s'));
  assert(!invite.has('rs'));
  app.els.takeOwnTestBtn.click();
  assert.equal(app.state.referrer.fullCode, 'ENTJ-AH');
  assert(!app.state.referrer.scores);
});

test('the shared-report CTA reveals an existing unfinished paper without overwriting it', () => {
  const original = page();
  quickTest(original);
  for (let i = 0; i < 30; i++) original.answer();
  const before = original.progress();
  const app = page({ local: original.local, hash: shared });
  app.els.takeOwnTestBtn.click();
  assert.equal(app.state.view, 'landing');
  assert.equal(app.els.resumeBanner.classList.contains('hidden'), false);
  assert.deepEqual(app.progress(), before);
});

test('resume restores real scores and the relationship in the same tab only', () => {
  const app = page({ hash: shared + '&rel=friend' });
  assert.equal(params(app.buildShareResultUrl()).get('s'), scores);
  assert.equal(params(app.buildInviteUrl()).get('rs'), scores);
  app.els.takeOwnTestBtn.click();
  assert.equal(app.location.hash, '');
  assert.equal(app.state.relationMode, 'friend');
  quickTest(app);
  app.answer();
  assert(!JSON.stringify(app.progress()).includes('Alex'), 'No friend details in persistent progress');
  const again = page(app);
  again.els.resumeContinueBtn.click();
  assert.equal(again.state.currentIndex, 1);
  assert.equal(again.state.referrer?.fullCode, 'ENTJ-AH');
  assert.equal(again.state.referrer.nickname, 'Alex');
  assert.equal(again.state.referrer.scores.E, 62);
  assert.equal(again.state.relationMode, 'friend');
  const separate = page({ local: app.local });
  separate.els.resumeContinueBtn.click();
  assert.equal(separate.state.currentIndex, 1);
  assert(!separate.state.referrer);
});

test('cancelling the referral dialog leaves the active relationship untouched', () => {
  const { els, modes, state } = page();
  const original = state.relationMode;
  els.openRefCodeLandingBtn.click();
  const index = modes.findIndex(m => m.id !== original);
  els.refRelGrid.children[index].click();
  els.refCodeDialog.close();
  assert.equal(state.relationMode, original);
});

test('a team pair cannot appear as both best and worst', () => {
  const { computeTeamAssessment } = page();
  const members = ['INTJ-AC', 'ESFP-OH', 'ISFJ-AH', 'ENFP-OC'].map((code, i) => ({ nick: 'M' + i, code }));
  for (const size of [2, 3, 4]) {
    const report = computeTeamAssessment(members.slice(0, size));
    const pairId = pair => [pair.a.nick, pair.b.nick].sort().join('/');
    const best = new Set(report.bestPairs.map(pairId));
    assert(report.pairLines.length > 0);
    for (const pair of report.worstPairs) assert(!best.has(pairId(pair)), pairId(pair));
  }
});

test('after a main answer changes, skip intervening follow-ups that are still valid', () => {
  const app = page();
  quickTest(app);
  const ei = app.state.questions.filter(q => q.dim === 'EI');
  for (const q of app.state.questions) app.answer(ei.slice(0, 2).includes(q) ? 5 * q.dir : 0);
  assert.equal(app.els.tbCounter.textContent, '1 / 15');
  for (let i = 0; i < 6; i++) app.pick(1);
  const kept = app.progress().tbAnswers;
  app.els.tbBackQuizBtn.click();
  const index = app.state.questions.indexOf(ei[0]);
  while (app.state.currentIndex > index) app.els.prevQuestionBtn.click();
  app.answer(0);
  while (app.state.view === 'quiz') app.els.nextQuestionBtn.click();
  assert.equal(app.els.tbCounter.textContent, '1 / 18');
  for (let i = 0; i < 3; i++) app.pick(-1);
  assert.equal(app.els.tbCounter.textContent, '10 / 18');
  for (const [id, value] of Object.entries(kept)) assert.equal(app.state.tbAnswers[id], value);
});

test('cleared invites stay removed after reloading a clean URL', () => {
  for (const prefix of ['?', '#']) {
    const app = page({hash: prefix + 'ref=ENTJ-AH-M10&rel=work&rn=Alex&rs=' + scores});
    assert.equal(app.state.referrer.fullCode, 'ENTJ-AH');
    assert.equal(app.location.hash + app.location.search, '');
    app.els.clearReferrerBtn.click();
    const again = page(app);
    assert(!again.state.referrer);
  }
});

test('invalid or conflicting scores are left out of reports and new invitations', () => {
  for (const bad of ['62-73', '62-73-64-75-66-0', '20-73-64-75-66-77', '62-73-64-75-66-100']) {
    const app = page({hash: '#r=ENTJ-AH&s=' + bad});
    assert.equal(app.els.dimensionsList.children.length, 0);
    assert(!params(app.buildShareResultUrl()).has('s'));
    assert(!params(app.buildInviteUrl()).has('rs'));
  }
  const partial = page({hash: '#r=ENTJ-AH&s=' + scores});
  assert.equal(partial.els.resultTestMeta.textContent, '');
  assert(!params(partial.buildShareResultUrl()).has('m'));
  assert.equal(partial.els.dimensionsList.children.length, 6);
});

test('two team members from different groups are tied, with one unranked score', () => {
  const {computeTeamAssessment} = page();
  const pair = [{nick:'A',code:'INFP-OC'}, {nick:'B',code:'ESFP-OC'}];
  const report = computeTeamAssessment(pair);
  assert.match(report.portrait, /并列最多，各有 1 人/);
  assert.equal(report.bestPairs.length + report.worstPairs.length, 0);
  assert.equal(report.pairLines.filter(line => line.includes('/100')).length, 1);
});

