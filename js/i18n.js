/**
 * MBTI 64 i18n loader + language switcher (infrastructure only).
 *
 * - Registry: window.MBTI_I18N (API) — language data lives in
 *   window.MBTI_I18N['<lang>'] once the file is loaded.
 * - Language choice: localStorage['mbti64_lang'], default 'zh-CN'.
 * - Language files: data/i18n/<lang>.js (main site) or /data/i18n/<lang>.js
 *   (tree-hole, served under /shudong/). Loaded dynamically; on any
 *   failure (network, syntax error, missing data) fall back to zh-CN.
 * - Overlays replace ONLY text/tag-class copy (tag/text/prompt/title/desc/
 *   name/nickname/tagline/summary/keywords/strengths/blindSpots/loveStyle/
 *   vibe/quote/badge/advice/label/short + dimNames). Never id/dim/dir/q60/
 *   group/code/scoring fields.
 * - t(Chinese original, vars): UI dictionary lookup. The key is the EXACT
 *   Chinese source string (placeholders ${...} verbatim). If no dictionary
 *   is loaded (zh-CN) or the key is absent, the key itself is returned, so
 *   the default zh-CN path is byte-identical to before.
 * - mood(canonicalChinese): tree-hole mood display mapping. The database
 *   always stores the canonical Chinese mood; only the display is mapped.
 * - listSep(): locale list separator for dimension lists (E/I、S/N …).
 *   zh-CN / zh-TW / ja use 、; every other language uses ", ".
 *   Call sites keep the ORIGINAL expression text as the t() vars key and
 *   only change the computed VALUE's separator, so language-file keys
 *   never change.
 * - Static HTML text is translated by a DOM walk (applyStaticText) that
 *   matches exact text nodes / aria-label / title / placeholder / alt /
 *   meta content against the ui dict, storing originals so switching
 *   languages twice works. It skips [data-i18n-skip] subtrees (user
 *   nicknames, tree-hole message content) and script/style.
 */
(function () {
  'use strict';

  var LANGS = [
    { code: 'zh-CN', nativeName: '简体中文' },
    { code: 'zh-TW', nativeName: '繁體中文' },
    { code: 'ja', nativeName: '日本語' },
    { code: 'ko', nativeName: '한국어' },
    { code: 'en', nativeName: 'English' },
    { code: 'fr', nativeName: 'Français' },
    { code: 'de', nativeName: 'Deutsch' },
    { code: 'pt', nativeName: 'Português' },
    { code: 'es', nativeName: 'Español' },
  ];
  // This control has no entry in the shipped UI dictionaries.
  var BACK_TO_TOP = {
    'zh-CN': '回到顶部', 'zh-TW': '回到頂部', ja: 'ページ上部に戻る',
    ko: '맨 위로 이동', en: 'Back to top', fr: 'Retour en haut',
    de: 'Nach oben', pt: 'Voltar ao topo', es: 'Volver arriba',
  };
  var LANG_CODES = {};
  LANGS.forEach(function (l) { LANG_CODES[l.code] = true; });

  var STORAGE_KEY = 'mbti64_lang';
  var LOAD_TIMEOUT_MS = 6000;
  var assetQuery = document.currentScript ? new URL(document.currentScript.src).search : '';

  // List separator per language (dimension lists such as E/I、S/N).
  var LIST_SEP = {
    'zh-CN': '、', 'zh-TW': '、', 'ja': '、',
    ko: ', ', en: ', ', fr: ', ', de: ', ', pt: ', ', es: ', ',
  };

  var current = 'zh-CN';
  var dict = null; // current language file object (null for zh-CN)
  var snapshot = null; // original zh-CN values, taken once before any overlay
  var listeners = [];
  var loadedScripts = {}; // lang code -> true (only after successful load)
  var initPromise = null;

  function isTreeholePage() {
    try {
      return window.location.pathname.indexOf('/shudong') === 0;
    } catch (e) {
      return false;
    }
  }

  function langFileUrl(code) {
    // Main-site pages live at the site root; the tree-hole lives under /shudong/.
    return (isTreeholePage() ? '/data/i18n/' : 'data/i18n/') + code + '.js' + assetQuery;
  }

  function readStoredLang() {
    try {
      var v = window.localStorage.getItem(STORAGE_KEY);
      return LANG_CODES[v] ? v : 'zh-CN';
    } catch (e) {
      return 'zh-CN';
    }
  }

  function getLang() { return current; }
  function getLangs() { return LANGS.slice(); }
  function listSep() { return LIST_SEP[current] || ', '; }

  // ---------------------------------------------------------------- data maps
  function questionMap() {
    var map = {};
    ['MBTI_QUESTIONS_GENERAL', 'MBTI_QUESTIONS_GAY',
     'MBTI_EXTRA_GENERAL', 'MBTI_EXTRA_GAY',
     'MBTI_QUESTIONS_FEMALE', 'MBTI_QUESTIONS_MALE'].forEach(function (name) {
      var arr = window[name];
      if (Array.isArray(arr)) {
        arr.forEach(function (q) { if (q && q.id) map[q.id] = q; });
      }
    });
    // Occupation packs: { general: { occId: [...] }, gay: { occId: [...] } }
    var occ = window.MBTI_QUESTIONS_OCC;
    if (occ) {
      ['general', 'gay'].forEach(function (modeKey) {
        var byOcc = occ[modeKey] || {};
        Object.keys(byOcc).forEach(function (occId) {
          (byOcc[occId] || []).forEach(function (q) { if (q && q.id) map[q.id] = q; });
        });
      });
    }
    // Role packs: { top: [...], versatile: [...], bottom: [...] }
    var roleBank = window.MBTI_QUESTIONS_ROLE;
    if (roleBank) {
      ['top', 'versatile', 'bottom'].forEach(function (rid) {
        (roleBank[rid] || []).forEach(function (q) { if (q && q.id) map[q.id] = q; });
      });
    }
    // Relstatus packs: { single: [...], dating: [...], married: [...], divorced: [...] }
    var relBank = window.MBTI_QUESTIONS_RELSTATUS;
    if (relBank) {
      ['single', 'dating', 'married', 'divorced'].forEach(function (rid) {
        (relBank[rid] || []).forEach(function (q) { if (q && q.id) map[q.id] = q; });
      });
    }
    return map;
  }

  function agePackMap() {
    var map = {};
    var packs = window.MBTI_AGE_PACKS;
    if (!packs) return map;
    Object.keys(packs).forEach(function (bank) {
      var byBand = packs[bank];
      if (!byBand) return;
      Object.keys(byBand).forEach(function (band) {
        var items = byBand[band];
        if (!items) return;
        Object.keys(items).forEach(function (id) {
          map[bank + '.' + band + '.' + id] = items[id];
        });
      });
    });
    return map;
  }

  function tiebreakerMap() {
    var map = {};
    var tb = window.MBTI_TIEBREAKERS;
    if (!tb) return map;
    ['general', 'gay'].forEach(function (bank) {
      var byDim = tb[bank];
      if (!byDim) return;
      Object.keys(byDim).forEach(function (dim) {
        var list = byDim[dim];
        if (!Array.isArray(list)) return;
        list.forEach(function (item) { if (item && item.id) map[item.id] = item; });
      });
    });
    return map;
  }

  function isNonEmptyString(v) {
    return typeof v === 'string' && v.length > 0;
  }

  function isStringArray(v) {
    return Array.isArray(v) && v.every(function (x) { return typeof x === 'string'; });
  }

  // ---------------------------------------------------------------- snapshot
  function snapshotOriginals() {
    if (snapshot) return snapshot;
    var s = {
      questions: {}, agePacks: {}, tiebreakers: {},
      dimNames: {}, profiles: { groups: {}, suffixes: {}, types: {} },
    };
    var qm = questionMap();
    Object.keys(qm).forEach(function (id) {
      s.questions[id] = { tag: qm[id].tag, text: qm[id].text };
    });
    var am = agePackMap();
    Object.keys(am).forEach(function (key) {
      s.agePacks[key] = { tag: am[key].tag, text: am[key].text };
    });
    var tm = tiebreakerMap();
    Object.keys(tm).forEach(function (id) {
      var it = tm[id];
      // pole is deliberately NOT snapshotted: it is a scoring field that
      // the loader never changes, so restore never needs to touch it.
      s.tiebreakers[id] = {
        tag: it.tag, prompt: it.prompt,
        optionA: it.optionA ? { title: it.optionA.title, desc: it.optionA.desc } : null,
        optionB: it.optionB ? { title: it.optionB.title, desc: it.optionB.desc } : null,
      };
    });
    var tb = window.MBTI_TIEBREAKERS;
    if (tb && tb.dimNames) {
      Object.keys(tb.dimNames).forEach(function (code) {
        s.dimNames[code] = tb.dimNames[code];
      });
    }
    var pf = window.MBTI_PROFILES;
    if (pf) {
      if (pf.groups) {
        Object.keys(pf.groups).forEach(function (code) {
          s.profiles.groups[code] = { name: pf.groups[code].name };
        });
      }
      if (pf.suffixes) {
        Object.keys(pf.suffixes).forEach(function (code) {
          var suf = pf.suffixes[code];
          var snap = { short: suf.short, label: suf.label, normal: null, gay: null };
          ['normal', 'gay'].forEach(function (mode) {
            if (suf[mode]) {
              snap[mode] = {
                badge: suf[mode].badge, desc: suf[mode].desc,
                advice: suf[mode].advice,
              };
            }
          });
          s.profiles.suffixes[code] = snap;
        });
      }
      if (pf.types) {
        Object.keys(pf.types).forEach(function (code) {
          var ty = pf.types[code];
          var snap = { name: ty.name, nickname: ty.nickname, normal: null, gay: null };
          ['normal', 'gay'].forEach(function (mode) {
            if (ty[mode]) {
              var m = ty[mode];
              snap[mode] = {
                tagline: m.tagline, summary: m.summary,
                keywords: Array.isArray(m.keywords) ? m.keywords.slice() : m.keywords,
                strengths: Array.isArray(m.strengths) ? m.strengths.slice() : m.strengths,
                blindSpots: Array.isArray(m.blindSpots) ? m.blindSpots.slice() : m.blindSpots,
                loveStyle: m.loveStyle, vibe: m.vibe, quote: m.quote,
              };
            }
          });
          s.profiles.types[code] = snap;
        });
      }
    }
    snapshot = s;
    return s;
  }

  // ---------------------------------------------------------------- apply
  function applyString(target, field, value) {
    if (target && isNonEmptyString(value)) target[field] = value;
  }

  function applyProfileMode(target, src) {
    if (!target || !src) return;
    applyString(target, 'tagline', src.tagline);
    applyString(target, 'summary', src.summary);
    if (isStringArray(src.keywords) && Array.isArray(target.keywords)
        && src.keywords.length === target.keywords.length) {
      target.keywords = src.keywords.slice();
    }
    if (isStringArray(src.strengths) && Array.isArray(target.strengths)
        && src.strengths.length === target.strengths.length) {
      target.strengths = src.strengths.slice();
    }
    if (isStringArray(src.blindSpots) && Array.isArray(target.blindSpots)
        && src.blindSpots.length === target.blindSpots.length) {
      target.blindSpots = src.blindSpots.slice();
    }
    applyString(target, 'loveStyle', src.loveStyle);
    applyString(target, 'vibe', src.vibe);
    applyString(target, 'quote', src.quote);
  }

  function applyLangData(data) {
    if (!data) return;
    var qm = questionMap();
    if (data.questions) {
      Object.keys(data.questions).forEach(function (id) {
        var q = qm[id];
        var tr = data.questions[id];
        if (!q || !tr) return;
        applyString(q, 'tag', tr.tag);
        applyString(q, 'text', tr.text);
      });
    }
    var am = agePackMap();
    if (data.agePacks) {
      Object.keys(data.agePacks).forEach(function (key) {
        var pack = am[key];
        var tr = data.agePacks[key];
        if (!pack || !tr) return;
        applyString(pack, 'tag', tr.tag);
        applyString(pack, 'text', tr.text);
      });
    }
    var tm = tiebreakerMap();
    if (data.tiebreakers) {
      Object.keys(data.tiebreakers).forEach(function (id) {
        var item = tm[id];
        var tr = data.tiebreakers[id];
        if (!item || !tr) return;
        // RED LINE: optionA/optionB pole (1 / -1) is a scoring field.
        // It is read from the SOURCE file only and is NEVER taken from a
        // translation file (ko.js copies it; the other seven do not) and
        // never overwritten or dropped. Only tag / prompt / title / desc
        // are merged here.
        applyString(item, 'tag', tr.tag);
        applyString(item, 'prompt', tr.prompt);
        if (tr.optionA && item.optionA) {
          applyString(item.optionA, 'title', tr.optionA.title);
          applyString(item.optionA, 'desc', tr.optionA.desc);
        }
        if (tr.optionB && item.optionB) {
          applyString(item.optionB, 'title', tr.optionB.title);
          applyString(item.optionB, 'desc', tr.optionB.desc);
        }
      });
    }
    var tb = window.MBTI_TIEBREAKERS;
    if (data.dimNames && tb && tb.dimNames) {
      Object.keys(data.dimNames).forEach(function (code) {
        applyString(tb.dimNames, code, data.dimNames[code]);
      });
    }
    var pf = window.MBTI_PROFILES;
    if (data.profiles && pf) {
      if (data.profiles.groups && pf.groups) {
        Object.keys(data.profiles.groups).forEach(function (code) {
          if (pf.groups[code]) {
            applyString(pf.groups[code], 'name', data.profiles.groups[code].name);
          }
        });
      }
      if (data.profiles.suffixes && pf.suffixes) {
        Object.keys(data.profiles.suffixes).forEach(function (code) {
          var suf = pf.suffixes[code];
          var tr = data.profiles.suffixes[code];
          if (!suf || !tr) return;
          applyString(suf, 'short', tr.short);
          applyString(suf, 'label', tr.label);
          // Subtype copy has its own fields, separate from a base type's portrait.
          ['normal', 'gay'].forEach(function (mode) {
            if (!suf[mode] || !tr[mode]) return;
            ['badge', 'desc', 'advice'].forEach(function (field) {
              applyString(suf[mode], field, tr[mode][field]);
            });
          });
        });
      }
      if (data.profiles.types && pf.types) {
        Object.keys(data.profiles.types).forEach(function (code) {
          var ty = pf.types[code];
          var tr = data.profiles.types[code];
          if (!ty || !tr) return;
          applyString(ty, 'name', tr.name);
          applyString(ty, 'nickname', tr.nickname);
          applyProfileMode(ty.normal, tr.normal);
          applyProfileMode(ty.gay, tr.gay);
        });
      }
    }
  }

  function restoreOriginals() {
    if (!snapshot) return;
    var s = snapshot;
    var qm = questionMap();
    Object.keys(s.questions).forEach(function (id) {
      if (qm[id]) { qm[id].tag = s.questions[id].tag; qm[id].text = s.questions[id].text; }
    });
    var am = agePackMap();
    Object.keys(s.agePacks).forEach(function (key) {
      if (am[key]) { am[key].tag = s.agePacks[key].tag; am[key].text = s.agePacks[key].text; }
    });
    var tm = tiebreakerMap();
    Object.keys(s.tiebreakers).forEach(function (id) {
      var item = tm[id];
      var snap = s.tiebreakers[id];
      if (!item || !snap) return;
      item.tag = snap.tag;
      item.prompt = snap.prompt;
      if (item.optionA && snap.optionA) {
        item.optionA.title = snap.optionA.title;
        item.optionA.desc = snap.optionA.desc;
      }
      if (item.optionB && snap.optionB) {
        item.optionB.title = snap.optionB.title;
        item.optionB.desc = snap.optionB.desc;
      }
    });
    var tb = window.MBTI_TIEBREAKERS;
    if (tb && tb.dimNames) {
      Object.keys(s.dimNames).forEach(function (code) {
        tb.dimNames[code] = s.dimNames[code];
      });
    }
    var pf = window.MBTI_PROFILES;
    if (pf) {
      if (pf.groups) {
        Object.keys(s.profiles.groups).forEach(function (code) {
          if (pf.groups[code]) pf.groups[code].name = s.profiles.groups[code].name;
        });
      }
      if (pf.suffixes) {
        Object.keys(s.profiles.suffixes).forEach(function (code) {
          var suf = pf.suffixes[code];
          var snap = s.profiles.suffixes[code];
          if (!suf || !snap) return;
          suf.short = snap.short;
          suf.label = snap.label;
          ['normal', 'gay'].forEach(function (mode) {
            if (suf[mode] && snap[mode]) {
              suf[mode].badge = snap[mode].badge;
              suf[mode].desc = snap[mode].desc;
              suf[mode].advice = snap[mode].advice;
            }
          });
        });
      }
      if (pf.types) {
        Object.keys(s.profiles.types).forEach(function (code) {
          var ty = pf.types[code];
          var snap = s.profiles.types[code];
          if (!ty || !snap) return;
          ty.name = snap.name;
          ty.nickname = snap.nickname;
          ['normal', 'gay'].forEach(function (mode) {
            if (ty[mode] && snap[mode]) {
              var m = ty[mode], sm = snap[mode];
              m.tagline = sm.tagline;
              m.summary = sm.summary;
              if (Array.isArray(sm.keywords)) m.keywords = sm.keywords.slice();
              if (Array.isArray(sm.strengths)) m.strengths = sm.strengths.slice();
              if (Array.isArray(sm.blindSpots)) m.blindSpots = sm.blindSpots.slice();
              m.loveStyle = sm.loveStyle;
              m.vibe = sm.vibe;
              m.quote = sm.quote;
            }
          });
        });
      }
    }
  }

  // ---------------------------------------------------------------- loading
  function loadLangFile(code) {
    return new Promise(function (resolve) {
      if (loadedScripts[code]) {
        var cached = window.MBTI_I18N && window.MBTI_I18N[code];
        resolve(cached || null);
        return;
      }
      var done = false;
      var timer = setTimeout(function () { finish(null); }, LOAD_TIMEOUT_MS);
      function finish(data) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (data) loadedScripts[code] = true;
        resolve(data || null);
      }
      try {
        var script = document.createElement('script');
        script.src = langFileUrl(code);
        script.async = true;
        script.onload = function () {
          var data = window.MBTI_I18N && window.MBTI_I18N[code];
          // A file that loads but has a syntax error (or wrong shape) leaves
          // no data behind; that is a load failure, not a success.
          finish(data && typeof data === 'object' ? data : null);
        };
        script.onerror = function () { finish(null); };
        document.head.appendChild(script);
      } catch (e) {
        finish(null);
      }
    });
  }

  // ---------------------------------------------------------------- t / mood
  function hasOwn(obj, key) {
    return Object.prototype.hasOwnProperty.call(obj, key);
  }

  // Keep existing locale entries usable until translators replace a changed UI key.
  // A newly translated key always wins.
  var previousKeys = {
    "生成分享海报": "✨ 生成我的杂志级高清长图海报",
    "完整测试": "精准测试",
    "轻松体验": "约 3 分钟 · 题库随机抽选",
    "多看一些场景": "约 7 分钟 · 2064+题库随机",
    "开始测试": "开启我的人格测试",
    "选择题库": "选择角色形象与题库风格",
    "好友推荐码": "💌 输入好友推荐码 · 测双人契合度",
    "测试记录": "🕘 我的测试记录",
    "研究数据": "📊 研究数据",
    "开始前，选一下适合你的场景": "定制你的 18+ 专属档案",
    "仅限年满 18 岁的用户。按实际情况选择，选填项可跳过。": "仅限 18 岁及以上成年人 · 系统将按年龄段自动匹配更精准的职场与生活题库",
    "年龄段": "1. 选择你的成年人年龄段",
    "职业或行业（选填）": "2. 你所在的职业 / 行业领域",
    "匹配时的年龄偏好": "3. 红娘匹配 · 伴侣年龄偏好",
    "昵称（选填，分享前请确认）": "4. 专属昵称（选填 · 用于推荐码与双人海报署名）",
    "可留空。关闭成人话题后不抽角色题。": "不选也可以开始；选了会为你投喂角色视角的题目，并在结果页生成专属深度剖析。",
    "可留空。关闭成人话题后不抽关系题。": "不选也可以开始；选了会为你投喂对应状态的题目，并在结果页生成专属深度剖析。",
    "补充场景": "🎯 边缘维度精准定型",
    "正在整理你在六个维度上的选择…": "正在结合年龄阶段、职业节奏与 6 维量表计算精准解析…",
    "很像我": "完全是",
    "很不像我": "完全反对",
    "居中": "中立",
    "选一个最像你的程度": "请凭第一直觉点选圆点",
    "比较像我": "大部分是",
    "有点像我": "小部分是",
    "有点不像我": "小部分反对",
    "比较不像我": "大部分反对",
    "完成主测": "完成主测 · 进入精准定型 ✨",
    "完整 120 题版": "精准 120 题版",
    "已选完整测试 · 120 题": "已选精准测试 · 120 题"
};

  function lookup(key) {
    if (!dict) return null;
    var ui = dict.ui || {};
    var th = dict.treehole || {};
    if (isTreeholePage()) {
      if (th.ui && hasOwn(th.ui, key)) return th.ui[key];
      if (th.moods && hasOwn(th.moods, key)) return th.moods[key];
      if (hasOwn(ui, key)) return ui[key];
    } else {
      if (hasOwn(ui, key)) return ui[key];
      if (th.ui && hasOwn(th.ui, key)) return th.ui[key];
    }
    return null;
  }

  function t(key, vars) {
    var s = key;
    if (typeof key !== 'string') return key;
    var found = lookup(key);
    if (found == null && hasOwn(previousKeys, key)) found = lookup(previousKeys[key]);
    if (found !== null && found !== undefined) s = found;
    if (vars) {
      s = String(s).replace(/\$\{([^}]+)\}/g, function (m, name) {
        return hasOwn(vars, name) ? vars[name] : m;
      });
    }
    return s;
  }

  // Tree-hole mood display: canonical Chinese mood -> translated mood.
  // The database always keeps the canonical Chinese value.
  function mood(canonical) {
    if (dict && dict.treehole && dict.treehole.moods
        && hasOwn(dict.treehole.moods, canonical)) {
      return dict.treehole.moods[canonical];
    }
    return canonical;
  }

  // ---------------------------------------------------------------- static text
  // The DOM walk translates STATIC HTML text only. JS-rendered text is
  // owned by the t() calls / data overlays and must never be touched here,
  // so a node is only translated when:
  //   (a) its stored original is a UI-dictionary key in some loaded
  //       language (otherwise it is not static copy — e.g. a JS-rendered
  //       value), and
  //   (b) its current text is either that original or a walk-translation
  //       of it under some loaded language (otherwise JS has replaced the
  //       content since, and JS owns it).
  // This keeps the walk from double-translating overlaid content such as
  // a question tag or a result group pill whose placeholder happens to
  // also be a UI key.
  var textOriginals = new WeakMap(); // Text node -> original text

  function dictFor(code) {
    return window.MBTI_I18N ? window.MBTI_I18N[code] : null;
  }

  function lookupInDict(d, key) {
    if (!d) return null;
    if (d.ui && hasOwn(d.ui, key)) return d.ui[key];
    if (d.treehole && d.treehole.ui && hasOwn(d.treehole.ui, key)) {
      return d.treehole.ui[key];
    }
    if (d.treehole && d.treehole.moods && hasOwn(d.treehole.moods, key)) {
      return d.treehole.moods[key];
    }
    return null;
  }

  function isUiKey(key) {
    if (hasOwn(previousKeys, key)) return true;
    for (var i = 0; i < LANGS.length; i++) {
      if (lookupInDict(dictFor(LANGS[i].code), key) !== null) return true;
    }
    return false;
  }

  function isWalkTranslation(orig, text) {
    for (var i = 0; i < LANGS.length; i++) {
      var tr = lookupInDict(dictFor(LANGS[i].code), orig);
      if (tr !== null && tr === text) return true;
      if (hasOwn(previousKeys, orig) && lookupInDict(dictFor(LANGS[i].code), previousKeys[orig]) === text) return true;
    }
    return false;
  }

  // Returns the text to set for a static string, or null to leave it alone.
  function walkTarget(orig, current) {
    var trimmed = orig.trim();
    if (!trimmed) return null;
    if (!isUiKey(trimmed)) return null;
    if (current !== trimmed && !isWalkTranslation(trimmed, current)) {
      return null; // JS replaced the content; JS owns this node.
    }
    if (dict === null) return trimmed;
    var tr = t(trimmed);
    return tr !== null && tr !== undefined ? tr : trimmed;
  }

  function applyStaticText(root) {
    root = root || document;
    var doc = root.ownerDocument || document;
    var walker;
    try {
      walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: function (node) {
          var p = node.parentElement;
          if (!p) return NodeFilter.FILTER_REJECT;
          var tag = p.tagName;
          if (tag === 'SCRIPT' || tag === 'STYLE') return NodeFilter.FILTER_REJECT;
          if (p.closest('[data-i18n-skip]')) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        },
      });
    } catch (e) {
      return;
    }
    var nodes = [];
    var node;
    while ((node = walker.nextNode())) nodes.push(node);
    nodes.forEach(function (textNode) {
      var orig = textOriginals.get(textNode);
      if (orig === undefined) {
        orig = textNode.nodeValue;
        textOriginals.set(textNode, orig);
      }
      // Preserve surrounding whitespace of the stored original.
      var lead = orig.slice(0, orig.length - orig.trimStart().length);
      var trail = orig.slice(orig.trimEnd().length);
      var target = walkTarget(orig, (textNode.nodeValue || '').trim());
      if (target === null) return;
      var next = lead + target + trail;
      if (textNode.nodeValue !== next) textNode.nodeValue = next;
    });

    // Attributes: aria-label / title / placeholder / alt + meta content.
    var els = root.querySelectorAll
      ? root.querySelectorAll('[aria-label], [title], [placeholder], [alt], meta[content]')
      : [];
    Array.prototype.forEach.call(els, function (el) {
      if (el.closest('[data-i18n-skip]')) return;
      var attrs = ['aria-label', 'title', 'placeholder', 'alt'];
      if (el.tagName === 'META') attrs = ['content'];
      attrs.forEach(function (attr) {
        var val = el.getAttribute(attr);
        if (!val) return;
        var dataKey = 'data-i18n-orig-' + attr;
        var orig = el.getAttribute(dataKey);
        if (orig === null) {
          el.setAttribute(dataKey, val);
          orig = val;
        }
        var target = walkTarget(orig, val);
        if (target === null) return;
        if (el.getAttribute(attr) !== target) el.setAttribute(attr, target);
      });
    });

    // <title>
    var titleEl = doc.querySelector('title');
    if (titleEl) {
      var titleOrig = titleEl.getAttribute('data-i18n-orig-title');
      if (titleOrig === null) {
        titleOrig = titleEl.textContent;
        titleEl.setAttribute('data-i18n-orig-title', titleOrig);
      }
      var titleTarget = walkTarget(titleOrig, titleEl.textContent);
      if (titleTarget !== null && titleEl.textContent !== titleTarget) {
        titleEl.textContent = titleTarget;
      }
    }
  }

  // ---------------------------------------------------------------- selectors
  function syncHtmlLang() {
    try {
      document.documentElement.setAttribute('lang', current);
      var brand = document.getElementById('brandHomeBtn');
      if (brand) brand.setAttribute('aria-label', BACK_TO_TOP[current]);
    } catch (e) {}
  }

  // ---------------------------------------------------------------- language menus
  // Globe-button menus (one per header). The button toggles its own menu;
  // an item switches language via setLang(); the active item gets a ✓.
  // Menus sit inside [data-i18n-skip] so the static-text walk never
  // translates the native language names.
  function closeAllLangMenus() {
    try {
      var menus = document.querySelectorAll('.lang-menu');
      Array.prototype.forEach.call(menus, function (m) {
        m.classList.add('hidden');
      });
      var btns = document.querySelectorAll('.lang-btn');
      Array.prototype.forEach.call(btns, function (b) {
        b.setAttribute('aria-expanded', 'false');
      });
    } catch (e) {}
  }

  function syncLangMenus() {
    try {
      var items = document.querySelectorAll('.lang-menu .lang-item');
      Array.prototype.forEach.call(items, function (it) {
        var active = it.getAttribute('data-lang') === current;
        it.classList.toggle('active', active);
        if (active) it.setAttribute('aria-current', 'true');
        else it.removeAttribute('aria-current');
      });
    } catch (e) {}
  }

  function bindLangMenus() {
    try {
      // The landing header owns the native names. Populate other headers once.
      var menus = document.querySelectorAll('.lang-menu');
      Array.prototype.forEach.call(menus, function (menu) {
        if (!menu.childElementCount) menu.replaceChildren(...menus[0].cloneNode(true).children);
      });
      var btns = document.querySelectorAll('.lang-btn');
      Array.prototype.forEach.call(btns, function (btn) {
        if (btn.dataset.i18nBound) return;
        btn.dataset.i18nBound = '1';
        btn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          var wrap = btn.closest('.lang-menu-wrap');
          var menu = wrap ? wrap.querySelector('.lang-menu') : null;
          if (!menu) return;
          var willOpen = menu.classList.contains('hidden');
          closeAllLangMenus();
          // Mutual exclusion: opening a language menu closes the Services menu.
          var sm = document.getElementById('servicesMenu');
          if (sm) sm.classList.add('hidden');
          var sb = document.getElementById('openServicesBtn');
          if (sb) sb.setAttribute('aria-expanded', 'false');
          if (willOpen) {
            menu.classList.remove('hidden');
            btn.setAttribute('aria-expanded', 'true');
          }
        });
      });
      var items = document.querySelectorAll('.lang-menu .lang-item');
      Array.prototype.forEach.call(items, function (it) {
        if (it.dataset.i18nBound) return;
        it.dataset.i18nBound = '1';
        it.addEventListener('click', function () {
          closeAllLangMenus();
          setLang(it.getAttribute('data-lang'));
        });
      });
      if (!document.documentElement.dataset.i18nMenuBound) {
        document.documentElement.dataset.i18nMenuBound = '1';
        document.addEventListener('click', function () { closeAllLangMenus(); });
        document.addEventListener('keydown', function (ev) {
          if (ev.key === 'Escape') closeAllLangMenus();
        });
      }
    } catch (e) {}
  }

  // ---------------------------------------------------------------- init / switch
  function notifyChange() {
    listeners.slice().forEach(function (fn) {
      try { fn(current); } catch (e) {}
    });
    applyStaticText(document);
  }

  function init() {
    if (initPromise) return initPromise;
    initPromise = (async function () {
      current = readStoredLang();
      snapshotOriginals();
      if (current !== 'zh-CN') {
        var data = await loadLangFile(current);
        if (data) {
          dict = data;
          applyLangData(data);
        } else {
          current = 'zh-CN';
          dict = null;
        }
      }
      syncHtmlLang();
      bindLangMenus();
      syncLangMenus();
      if (dict) applyStaticText(document);
      return current;
    })();
    return initPromise;
  }

  var languageRequest = 0;
  function setLang(code) {
    var request = ++languageRequest;
    if (!LANG_CODES[code]) code = 'zh-CN';
    if (code === current && (code === 'zh-CN' ? dict === null : dict !== null)) {
      syncLangMenus();
      return Promise.resolve(current);
    }
    return (async function () {
      snapshotOriginals();
      if (code === 'zh-CN') {
        dict = null;
        restoreOriginals();
      } else {
        var data = await loadLangFile(code);
        if (request !== languageRequest) return current;
        if (data) {
          dict = data;
          restoreOriginals();
          applyLangData(data);
        } else {
          code = 'zh-CN';
          dict = null;
          restoreOriginals();
        }
      }
      current = code;
      try { window.localStorage.setItem(STORAGE_KEY, code); } catch (e) {}
      syncHtmlLang();
      syncLangMenus();
      notifyChange();
      return current;
    })();
  }

  function onChange(fn) {
    if (typeof fn === 'function') listeners.push(fn);
  }

  // If this script ever loads before the selects exist, bind them once the
  // document is ready (normally they already exist: this file loads at the
  // end of <body>).
  if (typeof document !== 'undefined' && document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      bindLangMenus();
      syncLangMenus();
    });
  }

  // API object. Language files assign window.MBTI_I18N['<lang>'] onto it.
  window.MBTI_I18N = window.MBTI_I18N || {};
  window.MBTI_I18N.LANGS = LANGS;
  window.MBTI_I18N.getLang = getLang;
  window.MBTI_I18N.getLangs = getLangs;
  window.MBTI_I18N.init = init;
  window.MBTI_I18N.setLang = setLang;
  window.MBTI_I18N.onChange = onChange;
  window.MBTI_I18N.t = t;
  window.MBTI_I18N.mood = mood;
  window.MBTI_I18N.listSep = listSep;
  window.MBTI_I18N.closeAllLangMenus = closeAllLangMenus;
  window.MBTI_I18N.applyStaticText = applyStaticText;
  window.MBTI_I18N.isTreeholePage = isTreeholePage;
  window.t = t;
})();
