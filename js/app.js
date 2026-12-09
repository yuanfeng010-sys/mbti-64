/**
 * MBTI 64 · 核心交互与算分引擎
 */
(function () {
  'use strict';

  const CONFIG = window.MBTI_CONFIG;
  const PROFILES = window.MBTI_PROFILES;
  const QUESTIONS_GENERAL = window.MBTI_QUESTIONS_GENERAL;
  const QUESTIONS_GAY = window.MBTI_QUESTIONS_GAY;

  const STORAGE_KEY = 'mbti64_progress_v1';
  const THEME_KEY = 'mbti64_theme';

  // 7 级量表权重与视觉映射
  const LIKERT_OPTIONS = [
    { value: 3, label: '完全是', size: 38, color: '#10b981' },
    { value: 2, label: '大部分是', size: 31, color: '#34d399' },
    { value: 1, label: '小部分是', size: 24, color: '#6ee7b7' },
    { value: 0, label: '中立', size: 20, color: '#94a3b8' },
    { value: -1, label: '小部分反对', size: 24, color: '#c4b5fd' },
    { value: -2, label: '大部分反对', size: 31, color: '#a78bfa' },
    { value: -3, label: '完全反对', size: 38, color: '#8b5cf6' },
  ];

  // 首屏轮播精选角色列表（Plan A 与 Plan B 各自展示最具代表性的高辨识度角色）
  const HERO_ROSTER = {
    normal: [
      { code: 'INTJ', suffix: 'AC', tag: '果断 · 高冷' },
      { code: 'INFP', suffix: 'OH', tag: '纠结 · 温暖' },
      { code: 'ENFP', suffix: 'AH', tag: '果断 · 温暖' },
      { code: 'ISFJ', suffix: 'OH', tag: '纠结 · 温暖' },
      { code: 'ENTJ', suffix: 'AC', tag: '果断 · 高冷' },
      { code: 'ISFP', suffix: 'OC', tag: '纠结 · 高冷' },
    ],
    gay: [
      { code: 'ENFP', suffix: 'OH', tag: '快乐小狗' },
      { code: 'ENTJ', suffix: 'AC', tag: '高定霸总' },
      { code: 'INTJ', suffix: 'AC', tag: '清醒紫老头' },
      { code: 'INFP', suffix: 'OH', tag: '文艺软萌系' },
      { code: 'ISFJ', suffix: 'AH', tag: '温柔守护系' },
      { code: 'ESFP', suffix: 'AH', tag: '闪耀气氛王' },
    ],
  };

  const ALL_CODES = [
    'INTJ', 'INTP', 'ENTJ', 'ENTP',
    'INFJ', 'INFP', 'ENFJ', 'ENFP',
    'ISTJ', 'ISFJ', 'ESTJ', 'ESFJ',
    'ISTP', 'ISFP', 'ESTP', 'ESFP',
  ];

  const state = {
    theme: document.documentElement.dataset.theme || 'dark',
    persona: 'male', // 'male' | 'female' | 'gay'
    mode: '120',     // '60' | '120'
    view: 'landing', // 'landing' | 'quiz' | 'analyzing' | 'result'
    heroIdx: 0,
    carouselPlaying: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    carouselTimer: null,
    toastTimer: null,

    // Quiz runtime
    questions: [],
    currentIndex: 0,
    answers: {}, // { [questionId]: number (-3..3) }
    lastStageId: 1,
    isAdvancing: false,

    // Result runtime
    result: null,
    resultPlanOverride: null, // allow toggling Plan A / Plan B on result screen
    isSharedView: false,
    posterTheme: 'dark',
  };

  // ==================== DOM REFERENCES ====================
  const $ = (id) => document.getElementById(id);

  const els = {
    auroraPrimary: $('auroraPrimary'),
    dynamicIsland: $('dynamicIsland'),
    islandDot: $('islandDot'),
    islandText: $('islandText'),

    views: {
      landing: $('view-landing'),
      quiz: $('view-quiz'),
      analyzing: $('view-analyzing'),
      result: $('view-result'),
    },

    // Landing
    brandDot: $('brandDot'),
    brandTitleText: $('brandTitleText'),
    openGalleryBtn: $('openGalleryBtn'),
    pauseCarouselBtn: $('pauseCarouselBtn'),
    pauseIcon: $('pauseIcon'),
    themeToggleBtn: $('themeToggleBtn'),
    themeIcon: $('themeIcon'),
    carouselStage: $('carouselStage'),
    peekLeftBtn: $('peekLeftBtn'),
    peekRightBtn: $('peekRightBtn'),
    peekLeftImg: $('peekLeftImg'),
    peekRightImg: $('peekRightImg'),
    heroAvatarImg: $('heroAvatarImg'),
    heroCharCode: $('heroCharCode'),
    heroCharName: $('heroCharName'),
    heroCharTag: $('heroCharTag'),
    carouselDots: $('carouselDots'),
    heroTitle: $('heroTitle'),
    heroSubtitle: $('heroSubtitle'),
    resumeBanner: $('resumeBanner'),
    resumeText: $('resumeText'),
    resumeContinueBtn: $('resumeContinueBtn'),
    resumeDiscardBtn: $('resumeDiscardBtn'),
    personaHint: $('personaHint'),
    segThumb: $('segThumb'),
    startQuizBtn: $('startQuizBtn'),

    // Quiz
    quizBackHomeBtn: $('quizBackHomeBtn'),
    quizStageTitle: $('quizStageTitle'),
    quizCounter: $('quizCounter'),
    quizThemeToggleBtn: $('quizThemeToggleBtn'),
    quizProgressFill: $('quizProgressFill'),
    progressMilestones: $('progressMilestones'),
    questionCard: $('questionCard'),
    questionTag: $('questionTag'),
    questionModeChip: $('questionModeChip'),
    questionText: $('questionText'),
    likertSelectedLabel: $('likertSelectedLabel'),
    likertScale: $('likertScale'),
    prevQuestionBtn: $('prevQuestionBtn'),
    nextQuestionBtn: $('nextQuestionBtn'),

    // Result
    resultHomeBtn: $('resultHomeBtn'),
    switchSkinBtn: $('switchSkinBtn'),
    resultThemeToggleBtn: $('resultThemeToggleBtn'),
    sharedBanner: $('sharedBanner'),
    takeOwnTestBtn: $('takeOwnTestBtn'),
    resultGroupPill: $('resultGroupPill'),
    resultAvatarImg: $('resultAvatarImg'),
    resultFullCode: $('resultFullCode'),
    resultEggBadge: $('resultEggBadge'),
    resultNameLine: $('resultNameLine'),
    resultTagline: $('resultTagline'),
    resultKeywords: $('resultKeywords'),
    resultQuote: $('resultQuote'),
    resultTestMeta: $('resultTestMeta'),
    dimensionsList: $('dimensionsList'),
    resultSuffixChip: $('resultSuffixChip'),
    resultSuffixDesc: $('resultSuffixDesc'),
    resultSuffixAdvice: $('resultSuffixAdvice'),
    resultVibeChip: $('resultVibeChip'),
    resultSummary: $('resultSummary'),
    normalInsightsBlock: $('normalInsightsBlock'),
    resultStrengths: $('resultStrengths'),
    resultBlindSpots: $('resultBlindSpots'),
    loveTitle: $('loveTitle'),
    resultLoveStyle: $('resultLoveStyle'),
    idealMatchesRow: $('idealMatchesRow'),
    copyShareLinkBtn: $('copyShareLinkBtn'),
    retakeTestBtn: $('retakeTestBtn'),
    generatePosterBtn: $('generatePosterBtn'),

    // Dialogs
    posterDialog: $('posterDialog'),
    posterLoading: $('posterLoading'),
    posterPreviewImg: $('posterPreviewImg'),
    downloadPosterBtn: $('downloadPosterBtn'),
    galleryDialog: $('galleryDialog'),
    galleryGrid: $('galleryGrid'),
  };

  // ==================== HELPERS ====================
  function getAssetPath(plan, code) {
    return `assets/${plan}/${code}.webp`;
  }

  function getActivePlan() {
    if (state.view === 'result' && state.resultPlanOverride) {
      return state.resultPlanOverride;
    }
    return state.persona === 'gay' ? 'planB' : 'planA';
  }

  function showToast(message, dotColor = '#34d399') {
    clearTimeout(state.toastTimer);
    els.islandText.textContent = message;
    els.islandDot.style.background = dotColor;
    els.dynamicIsland.classList.add('visible');
    state.toastTimer = setTimeout(() => {
      els.dynamicIsland.classList.remove('visible');
    }, 2400);
  }

  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.dataset.theme = theme;
    const metaScheme = document.querySelector('meta[name="color-scheme"]');
    if (metaScheme) metaScheme.content = theme;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.content = theme === 'dark' ? '#08080d' : '#f2f3f8';

    const icon = theme === 'dark' ? '☀' : '☾';
    els.themeIcon.textContent = icon;
    document.querySelectorAll('.theme-icon-sync').forEach((el) => {
      el.textContent = icon;
    });

    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (e) {}

    syncAurora();
  }

  function syncAurora(groupCode) {
    const gCode = groupCode || getCurrentGroupCode();
    const g = PROFILES.groups[gCode] || PROFILES.groups.NT;
    els.auroraPrimary.style.background = state.theme === 'dark' ? g.auraDark : g.auraLight;
    document.documentElement.style.setProperty('--accent', state.theme === 'dark' ? g.accent : g.accentLight);
    els.brandDot.style.background = g.accent;
  }

  function getCurrentGroupCode() {
    if (state.view === 'result' && state.result) {
      return PROFILES.types[state.result.baseType].group;
    }
    const list = state.persona === 'gay' ? HERO_ROSTER.gay : HERO_ROSTER.normal;
    const item = list[state.heroIdx % list.length];
    return PROFILES.types[item.code].group;
  }

  function switchView(nextView) {
    state.view = nextView;
    Object.entries(els.views).forEach(([key, node]) => {
      node.hidden = key !== nextView;
    });
    window.scrollTo({ top: 0, behavior: 'instant' });
    syncAurora();
  }

  // ==================== LANDING & 3D CAROUSEL ====================
  function renderPersonaAndMode() {
    document.body.dataset.persona = state.persona;
    const segIdx = state.persona === 'male' ? 0 : state.persona === 'female' ? 1 : 2;
    els.segThumb.style.transform = `translateX(${segIdx * 100}%)`;

    document.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.persona === state.persona));
    });
    document.querySelectorAll('.mode-tile').forEach((tile) => {
      tile.setAttribute('aria-pressed', String(tile.dataset.mode === state.mode));
    });

    if (state.persona === 'gay') {
      els.heroTitle.textContent = CONFIG.copy.gayHeroTitle;
      els.heroSubtitle.textContent = CONFIG.copy.gayHeroSub;
      els.personaHint.textContent = '✨ Plan B 彩蛋生效中';
    } else {
      els.heroTitle.textContent = CONFIG.copy.normalHeroTitle;
      els.heroSubtitle.textContent = CONFIG.copy.normalHeroSub;
      els.personaHint.textContent = 'Plan A 经典版';
    }
  }

  function renderCarousel(animate = false) {
    const isGay = state.persona === 'gay';
    const plan = isGay ? 'planB' : 'planA';
    const list = isGay ? HERO_ROSTER.gay : HERO_ROSTER.normal;
    const len = list.length;
    state.heroIdx = ((state.heroIdx % len) + len) % len;

    const curr = list[state.heroIdx];
    const prev = list[(state.heroIdx - 1 + len) % len];
    const next = list[(state.heroIdx + 1) % len];
    const profile = PROFILES.types[curr.code];

    const apply = () => {
      els.heroAvatarImg.src = getAssetPath(plan, curr.code);
      els.heroAvatarImg.alt = `${curr.code} ${profile.name}`;
      els.peekLeftImg.src = getAssetPath(plan, prev.code);
      els.peekRightImg.src = getAssetPath(plan, next.code);
      els.heroCharCode.textContent = `${curr.code}-${curr.suffix}`;
      els.heroCharName.textContent = profile.name;
      els.heroCharTag.textContent = curr.tag;
      syncAurora(profile.group);
    };

    if (animate) {
      els.heroAvatarImg.classList.add('switching');
      setTimeout(() => {
        apply();
        els.heroAvatarImg.classList.remove('switching');
      }, 145);
    } else {
      apply();
    }

    // Indicator dots
    els.carouselDots.innerHTML = '';
    list.forEach((item, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = `carousel-dot${i === state.heroIdx ? ' active' : ''}`;
      dot.setAttribute('aria-label', `查看 ${item.code}`);
      dot.addEventListener('click', () => {
        state.heroIdx = i;
        renderCarousel(true);
        resetCarouselTimer();
      });
      els.carouselDots.appendChild(dot);
    });
  }

  function resetCarouselTimer() {
    clearInterval(state.carouselTimer);
    if (!state.carouselPlaying) return;
    state.carouselTimer = setInterval(() => {
      if (state.view === 'landing') {
        state.heroIdx += 1;
        renderCarousel(true);
      }
    }, 3800);
  }

  function setupCarouselSwipe() {
    let startX = 0;
    let deltaX = 0;
    els.carouselStage.addEventListener('touchstart', (e) => {
      startX = e.touches[0].clientX;
      deltaX = 0;
    }, { passive: true });

    els.carouselStage.addEventListener('touchmove', (e) => {
      deltaX = e.touches[0].clientX - startX;
    }, { passive: true });

    els.carouselStage.addEventListener('touchend', () => {
      if (Math.abs(deltaX) > 36) {
        state.heroIdx += deltaX < 0 ? 1 : -1;
        renderCarousel(true);
        resetCarouselTimer();
      }
    });
  }

  // ==================== QUIZ ENGINE & STORAGE ====================
  function buildQuestionSet(persona, mode) {
    const bank = persona === 'gay' ? QUESTIONS_GAY : QUESTIONS_GENERAL;
    return mode === '60' ? bank.filter((q) => q.q60) : bank.slice();
  }

  function saveProgress() {
    try {
      const payload = {
        persona: state.persona,
        mode: state.mode,
        currentIndex: state.currentIndex,
        answers: state.answers,
        updatedAt: Date.now(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {}
  }

  function clearProgress() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
    els.resumeBanner.classList.add('hidden');
  }

  function checkSavedProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      const answeredCount = Object.keys(saved.answers || {}).length;
      const total = saved.mode === '60' ? 60 : 120;
      if (answeredCount > 0 && answeredCount < total) {
        const modeLabel = saved.persona === 'gay' ? 'Gay 彩蛋版' : '常规版';
        els.resumeText.textContent = `未完成进度（${modeLabel} · ${answeredCount}/${total} 题）`;
        els.resumeBanner.classList.remove('hidden');
      }
    } catch (e) {}
  }

  function startQuiz(resumeData = null) {
    state.isSharedView = false;
    state.resultPlanOverride = null;

    if (resumeData) {
      state.persona = resumeData.persona || 'male';
      state.mode = resumeData.mode || '120';
      state.questions = buildQuestionSet(state.persona, state.mode);
      state.answers = resumeData.answers || {};
      state.currentIndex = Math.min(resumeData.currentIndex || 0, state.questions.length - 1);
      renderPersonaAndMode();
    } else {
      state.questions = buildQuestionSet(state.persona, state.mode);
      state.answers = {};
      state.currentIndex = 0;
      clearProgress();
    }

    state.lastStageId = getStageInfo(state.currentIndex, state.questions.length).id;
    renderMilestones();
    switchView('quiz');
    renderQuestion();
  }

  function getStageInfo(idx, total) {
    const perStage = total / 5;
    const stageIdx = Math.min(4, Math.floor(idx / perStage));
    return CONFIG.stages[stageIdx];
  }

  function renderMilestones() {
    els.progressMilestones.innerHTML = '';
    for (let i = 0; i < 5; i++) {
      const dot = document.createElement('span');
      dot.className = 'milestone-dot';
      els.progressMilestones.appendChild(dot);
    }
  }

  function initLikertScale() {
    els.likertScale.innerHTML = '';
    LIKERT_OPTIONS.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'likert-option';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', 'false');
      btn.setAttribute('aria-label', opt.label);
      btn.dataset.val = String(opt.value);

      const circle = document.createElement('span');
      circle.className = 'likert-circle';
      circle.style.width = `${opt.size}px`;
      circle.style.height = `${opt.size}px`;
      circle.style.color = opt.color;

      btn.appendChild(circle);
      btn.addEventListener('click', () => handleSelectAnswer(opt));
      els.likertScale.appendChild(btn);
    });
  }

  function renderQuestion(direction = null) {
    const q = state.questions[state.currentIndex];
    const total = state.questions.length;
    const stage = getStageInfo(state.currentIndex, total);

    const updateDOM = () => {
      els.quizStageTitle.textContent = stage.title;
      els.quizCounter.textContent = `${state.currentIndex + 1} / ${total}`;
      els.questionTag.textContent = state.persona === 'gay' ? `✨ ${q.tag}` : q.tag;
      els.questionModeChip.textContent = state.mode === '60' ? '快速 60 题' : '精准 120 题';
      els.questionText.textContent = q.text;

      const pct = ((state.currentIndex) / total) * 100;
      els.quizProgressFill.style.width = `${Math.max(2, pct)}%`;

      const stageIdx = stage.id - 1;
      els.progressMilestones.querySelectorAll('.milestone-dot').forEach((d, i) => {
        d.classList.toggle('reached', i <= stageIdx);
      });

      const currentVal = state.answers[q.id];
      const hasAnswer = currentVal !== undefined;
      els.likertScale.querySelectorAll('.likert-option').forEach((btn) => {
        const isSel = hasAnswer && Number(btn.dataset.val) === currentVal;
        btn.setAttribute('aria-checked', String(isSel));
      });

      if (hasAnswer) {
        const found = LIKERT_OPTIONS.find((o) => o.value === currentVal);
        els.likertSelectedLabel.textContent = `已选：${found.label}`;
        els.likertSelectedLabel.classList.add('active');
      } else {
        els.likertSelectedLabel.textContent = '请凭第一直觉点选圆点';
        els.likertSelectedLabel.classList.remove('active');
      }

      els.prevQuestionBtn.disabled = state.currentIndex === 0;
      els.nextQuestionBtn.disabled = !hasAnswer;
      els.nextQuestionBtn.textContent = state.currentIndex === total - 1 ? '查看 64 型结果 ✨' : '下一题 →';

      if (stage.id > state.lastStageId) {
        state.lastStageId = stage.id;
        showToast(`进入 ${stage.title}`, '#34d399');
      }
    };

    if (direction) {
      const cls = direction === 'next' ? 'anim-out-left' : 'anim-out-right';
      els.questionCard.classList.add(cls);
      setTimeout(() => {
        updateDOM();
        els.questionCard.classList.remove(cls);
      }, 150);
    } else {
      updateDOM();
    }
  }

  function handleSelectAnswer(opt) {
    if (state.isAdvancing) return;
    const q = state.questions[state.currentIndex];
    state.answers[q.id] = opt.value;
    saveProgress();

    // Instant visual feedback
    els.likertScale.querySelectorAll('.likert-option').forEach((btn) => {
      btn.setAttribute('aria-checked', String(Number(btn.dataset.val) === opt.value));
    });
    els.likertSelectedLabel.textContent = `已选：${opt.label}`;
    els.likertSelectedLabel.classList.add('active');
    els.nextQuestionBtn.disabled = false;

    // Gentle auto-advance
    state.isAdvancing = true;
    setTimeout(() => {
      state.isAdvancing = false;
      if (state.currentIndex < state.questions.length - 1) {
        state.currentIndex += 1;
        renderQuestion('next');
      } else {
        finishQuiz();
      }
    }, 260);
  }

  // ==================== SCORING & 64-TYPE COMPUTATION ====================
  function computeResult() {
    const dims = ['EI', 'SN', 'TF', 'JP', 'AO', 'HC'];
    const totals = {};
    const maxPossible = {};
    dims.forEach((d) => {
      totals[d] = 0;
      maxPossible[d] = 0;
    });

    state.questions.forEach((q) => {
      const ans = state.answers[q.id] ?? 0;
      totals[q.dim] += ans * q.dir;
      maxPossible[q.dim] += 3;
    });

    // Convert each dimension to left-pole percentage (50%..99% or 1%..50%)
    // Note on pole mapping:
    // EI: + => E, - => I
    // SN: + => N, - => S (display S left, N right or E left I right)
    const pctPos = {};
    dims.forEach((d) => {
      const max = maxPossible[d] || 1;
      const ratio = (totals[d] + max) / (2 * max); // 0..1
      let pct = Math.round(ratio * 100);
      // Avoid exact 50% ambiguity by nudging slightly using tie-breaker
      if (pct === 50) pct = totals[d] >= 0 ? 51 : 49;
      pctPos[d] = Math.max(4, Math.min(96, pct));
    });

    const letterE = pctPos.EI >= 50 ? 'E' : 'I';
    const letterN = pctPos.SN >= 50 ? 'N' : 'S';
    const letterT = pctPos.TF >= 50 ? 'T' : 'F';
    const letterJ = pctPos.JP >= 50 ? 'J' : 'P';
    const letterA = pctPos.AO >= 50 ? 'A' : 'O';
    const letterH = pctPos.HC >= 50 ? 'H' : 'C';

    const baseType = `${letterE}${letterN}${letterT}${letterJ}`;
    const suffix = `${letterA}${letterH}`;

    return {
      baseType,
      suffix,
      fullCode: `${baseType}-${suffix}`,
      persona: state.persona,
      mode: state.mode,
      scores: {
        E: pctPos.EI,
        I: 100 - pctPos.EI,
        N: pctPos.SN,
        S: 100 - pctPos.SN,
        T: pctPos.TF,
        F: 100 - pctPos.TF,
        J: pctPos.JP,
        P: 100 - pctPos.JP,
        A: pctPos.AO,
        O: 100 - pctPos.AO,
        H: pctPos.HC,
        C: 100 - pctPos.HC,
      },
    };
  }

  function finishQuiz() {
    clearProgress();
    state.result = computeResult();
    state.resultPlanOverride = null;
    switchView('analyzing');

    setTimeout(() => {
      renderResultScreen();
      switchView('result');
      showToast(`已生成你的 ${state.result.fullCode} 报告 ✨`, PROFILES.groups[PROFILES.types[state.result.baseType].group].accent);
    }, 1550);
  }

  // ==================== RESULT VIEW RENDERING ====================
  function renderResultScreen() {
    const res = state.result;
    if (!res) return;

    const base = PROFILES.types[res.baseType];
    const group = PROFILES.groups[base.group];
    const suffixObj = PROFILES.suffixes[res.suffix];
    const isGay = res.persona === 'gay';
    const copy = isGay ? base.gay : base.normal;
    const suffixCopy = isGay ? suffixObj.gay : suffixObj.normal;
    const activePlan = getActivePlan();

    document.body.dataset.persona = res.persona;
    syncAurora(base.group);

    els.sharedBanner.classList.toggle('hidden', !state.isSharedView);
    els.resultGroupPill.textContent = `${group.name} · ${group.en}`;
    els.resultAvatarImg.src = getAssetPath(activePlan, res.baseType);
    els.resultAvatarImg.alt = `${res.fullCode} ${base.name}`;
    els.resultFullCode.textContent = res.fullCode;
    els.resultEggBadge.classList.toggle('hidden', activePlan !== 'planB');
    els.switchSkinBtn.textContent = activePlan === 'planB' ? '切回 Plan A' : '试看 Plan B ✨';

    els.resultNameLine.textContent = `${base.name} · ${suffixCopy.badge}`;
    els.resultTagline.textContent = copy.tagline;
    els.resultQuote.textContent = `“${copy.quote}”`;
    els.resultTestMeta.textContent = res.mode === '60' ? '快速 60 题版' : '精准 120 题版';

    // Keywords
    els.resultKeywords.innerHTML = '';
    copy.keywords.forEach((kw) => {
      const chip = document.createElement('span');
      chip.className = 'keyword-chip';
      chip.textContent = `# ${kw}`;
      els.resultKeywords.appendChild(chip);
    });

    // 6-Dimension Energy Bars
    const barSpecs = [
      { left: 'E 外向', right: '内向 I', leftPct: res.scores.E, color: '#38bdf8' },
      { left: 'N 直觉', right: '实感 S', leftPct: res.scores.N, color: '#a78bfa' },
      { left: 'T 思考', right: '情感 F', leftPct: res.scores.T, color: '#34d399' },
      { left: 'J 判断', right: '知觉 P', leftPct: res.scores.J, color: '#fbbf24' },
      { left: 'A 果断', right: '纠结 O', leftPct: res.scores.A, color: '#f472b6' },
      { left: 'H 温暖', right: '高冷 C', leftPct: res.scores.H, color: '#60a5fa' },
    ];

    els.dimensionsList.innerHTML = '';
    barSpecs.forEach((spec) => {
      const rightPct = 100 - spec.leftPct;
      const leftDom = spec.leftPct >= 50;
      const fillWidth = Math.abs(spec.leftPct - 50);
      const fillStyle = leftDom
        ? `right: 50%; width: ${fillWidth}%; background: ${spec.color};`
        : `left: 50%; width: ${fillWidth}%; background: ${spec.color};`;

      const row = document.createElement('div');
      row.className = 'dim-row';
      row.innerHTML = `
        <div class="dim-row-labels">
          <span class="dim-side ${leftDom ? 'dominant' : ''}">${spec.left} <strong>${spec.leftPct}%</strong></span>
          <span class="dim-side ${!leftDom ? 'dominant' : ''}"><strong>${rightPct}%</strong> ${spec.right}</span>
        </div>
        <div class="dim-bar-track">
          <div class="dim-bar-fill" style="${fillStyle}"></div>
          <div class="dim-bar-midline"></div>
        </div>
      `;
      els.dimensionsList.appendChild(row);
    });

    // Suffix section
    els.resultSuffixChip.textContent = `-${res.suffix} · ${suffixObj.short}`;
    els.resultSuffixDesc.textContent = suffixCopy.desc;
    els.resultSuffixAdvice.textContent = suffixCopy.advice;

    // Portrait section
    els.resultSummary.textContent = copy.summary;
    els.resultVibeChip.textContent = isGay && copy.vibe ? copy.vibe : `${base.en}`;

    if (isGay) {
      els.normalInsightsBlock.classList.add('hidden');
      els.loveTitle.textContent = '✨ 约会与恋爱气场';
    } else {
      els.normalInsightsBlock.classList.remove('hidden');
      els.loveTitle.textContent = '亲密与关系风格';
      els.resultStrengths.innerHTML = base.normal.strengths.map((s) => `<li>${s}</li>`).join('');
      els.resultBlindSpots.innerHTML = base.normal.blindSpots.map((s) => `<li>${s}</li>`).join('');
    }
    els.resultLoveStyle.textContent = copy.loveStyle;

    // Ideal matches
    els.idealMatchesRow.innerHTML = '';
    copy.idealMatch.forEach((mCode) => {
      const mProfile = PROFILES.types[mCode];
      const card = document.createElement('div');
      card.className = 'match-card';
      card.innerHTML = `
        <img src="${getAssetPath(activePlan, mCode)}" alt="${mCode}" loading="lazy" />
        <div>
          <div class="match-code">${mCode}</div>
          <div class="match-name">${mProfile.name}</div>
        </div>
      `;
      els.idealMatchesRow.appendChild(card);
    });
  }

  // ==================== SHARE LINK ENCODE / DECODE ====================
  function buildShareUrl() {
    const res = state.result;
    const base = CONFIG.shareUrl || `${window.location.origin}${window.location.pathname}`;
    const s = [res.scores.E, res.scores.N, res.scores.T, res.scores.J, res.scores.A, res.scores.H].join('-');
    const params = new URLSearchParams({
      r: res.fullCode,
      p: res.persona,
      m: res.mode,
      s,
    });
    return `${base}?${params.toString()}`;
  }

  function tryLoadSharedResultFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const r = params.get('r');
    if (!r || !/^[EI][NS][TF][JP]-[AO][HC]$/.test(r)) return false;

    const [baseType, suffix] = r.split('-');
    const p = params.get('p');
    const persona = p === 'gay' || p === 'female' ? p : 'male';
    const mode = params.get('m') === '60' ? '60' : '120';
    const rawS = (params.get('s') || '').split('-').map((n) => parseInt(n, 10));
    const valid = rawS.length === 6 && rawS.every((n) => !Number.isNaN(n) && n >= 1 && n <= 99);

    const e = valid ? rawS[0] : (baseType[0] === 'E' ? 72 : 28);
    const n = valid ? rawS[1] : (baseType[1] === 'N' ? 76 : 24);
    const t = valid ? rawS[2] : (baseType[2] === 'T' ? 68 : 32);
    const j = valid ? rawS[3] : (baseType[3] === 'J' ? 70 : 30);
    const a = valid ? rawS[4] : (suffix[0] === 'A' ? 71 : 29);
    const h = valid ? rawS[5] : (suffix[1] === 'H' ? 74 : 26);

    state.persona = persona;
    state.mode = mode;
    state.isSharedView = true;
    state.result = {
      baseType,
      suffix,
      fullCode: r,
      persona,
      mode,
      scores: { E: e, I: 100 - e, N: n, S: 100 - n, T: t, F: 100 - t, J: j, P: 100 - j, A: a, O: 100 - a, H: h, C: 100 - h },
    };
    renderResultScreen();
    switchView('result');
    return true;
  }

  // ==================== POSTER & GALLERY DIALOGS ====================
  async function openPosterModal() {
    if (!state.result) return;
    state.posterTheme = state.theme;
    document.querySelectorAll('.poster-theme-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.posterTheme === state.posterTheme);
    });
    els.posterDialog.showModal();
    await refreshPosterImage();
  }

  async function refreshPosterImage() {
    els.posterLoading.classList.remove('hidden');
    els.posterPreviewImg.style.opacity = '0.2';
    try {
      const dataUrl = await window.MBTI_POSTER.renderPoster({
        result: state.result,
        plan: getActivePlan(),
        posterTheme: state.posterTheme,
        config: CONFIG,
        profiles: PROFILES,
      });
      els.posterPreviewImg.src = dataUrl;
      els.posterPreviewImg.style.opacity = '1';
      els.posterLoading.classList.add('hidden');
    } catch (err) {
      els.posterLoading.textContent = '海报绘制失败，请通过本地服务器或线上链接打开以启用高清导出。';
    }
  }

  function renderGalleryGrid(plan) {
    els.galleryGrid.innerHTML = '';
    ALL_CODES.forEach((code) => {
      const p = PROFILES.types[code];
      const item = document.createElement('div');
      item.className = 'gallery-item';
      item.innerHTML = `
        <img src="${getAssetPath(plan, code)}" alt="${code} ${p.name}" loading="lazy" />
        <div class="gallery-item-code">${code}</div>
        <div class="gallery-item-name">${p.name} · ${p.nickname}</div>
      `;
      els.galleryGrid.appendChild(item);
    });
  }

  // Fallback for Safari lacking <dialog closedby="any">
  function setupDialogLightDismissFallback() {
    if ('closedBy' in HTMLDialogElement.prototype) return;
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = outside(e, dialog);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e, dialog)) dialog.close();
      });
    });
  }

  // ==================== EVENT BINDINGS & INIT ====================
  function bindEvents() {
    // Theme toggles across all views
    const onToggleTheme = () => {
      const next = state.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      showToast(next === 'dark' ? '已切换深色液态玻璃' : '已切换浅色通透玻璃', '#fbbf24');
    };
    els.themeToggleBtn.addEventListener('click', onToggleTheme);
    els.quizThemeToggleBtn.addEventListener('click', onToggleTheme);
    els.resultThemeToggleBtn.addEventListener('click', onToggleTheme);

    // Carousel controls
    els.peekLeftBtn.addEventListener('click', () => {
      state.heroIdx -= 1;
      renderCarousel(true);
      resetCarouselTimer();
    });
    els.peekRightBtn.addEventListener('click', () => {
      state.heroIdx += 1;
      renderCarousel(true);
      resetCarouselTimer();
    });
    els.pauseCarouselBtn.addEventListener('click', () => {
      state.carouselPlaying = !state.carouselPlaying;
      els.pauseIcon.textContent = state.carouselPlaying ? '❚❚' : '▶';
      els.pauseCarouselBtn.setAttribute('aria-label', state.carouselPlaying ? '暂停自动轮播' : '继续自动轮播');
      resetCarouselTimer();
    });

    // Persona segmented control
    document.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prevGay = state.persona === 'gay';
        state.persona = btn.dataset.persona;
        if (prevGay !== (state.persona === 'gay')) {
          state.heroIdx = 0;
        }
        renderPersonaAndMode();
        renderCarousel(true);
        resetCarouselTimer();
        if (state.persona === 'gay') {
          showToast('✨ 已解锁 Plan B 全男潮男图鉴与专属题库', '#c084fc');
        } else {
          showToast(`已切换「${state.persona === 'male' ? '男' : '女'}」· Plan A 经典版`, '#38bdf8');
        }
      });
    });

    // Test mode selector
    document.querySelectorAll('.mode-tile').forEach((tile) => {
      tile.addEventListener('click', () => {
        state.mode = tile.dataset.mode;
        renderPersonaAndMode();
        showToast(state.mode === '60' ? '已选快速测试 · 60 题' : '已选精准测试 · 120 题', '#a78bfa');
      });
    });

    // Start & Resume
    els.startQuizBtn.addEventListener('click', () => startQuiz(null));
    els.resumeContinueBtn.addEventListener('click', () => {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (saved) startQuiz(saved);
      } catch (e) {
        startQuiz(null);
      }
    });
    els.resumeDiscardBtn.addEventListener('click', () => {
      clearProgress();
      showToast('已清除未完成进度', '#94a3b8');
    });

    // Quiz Navigation
    els.quizBackHomeBtn.addEventListener('click', () => {
      switchView('landing');
      checkSavedProgress();
      resetCarouselTimer();
    });
    els.prevQuestionBtn.addEventListener('click', () => {
      if (state.currentIndex > 0) {
        state.currentIndex -= 1;
        renderQuestion('prev');
      }
    });
    els.nextQuestionBtn.addEventListener('click', () => {
      const q = state.questions[state.currentIndex];
      if (state.answers[q.id] === undefined) return;
      if (state.currentIndex < state.questions.length - 1) {
        state.currentIndex += 1;
        renderQuestion('next');
      } else {
        finishQuiz();
      }
    });

    // Result Screen actions
    els.resultHomeBtn.addEventListener('click', () => {
      if (state.isSharedView && window.history.replaceState) {
        window.history.replaceState({}, '', window.location.pathname);
        state.isSharedView = false;
      }
      switchView('landing');
      checkSavedProgress();
      renderPersonaAndMode();
      renderCarousel(false);
      resetCarouselTimer();
    });

    els.takeOwnTestBtn.addEventListener('click', () => {
      if (window.history.replaceState) {
        window.history.replaceState({}, '', window.location.pathname);
      }
      state.isSharedView = false;
      switchView('landing');
      renderPersonaAndMode();
      renderCarousel(false);
    });

    els.switchSkinBtn.addEventListener('click', () => {
      const curr = getActivePlan();
      state.resultPlanOverride = curr === 'planB' ? 'planA' : 'planB';
      renderResultScreen();
      showToast(state.resultPlanOverride === 'planB' ? '已切换 Plan B 高定形象 ✨' : '已切换 Plan A 经典形象', '#c084fc');
    });

    els.retakeTestBtn.addEventListener('click', () => {
      if (window.history.replaceState) {
        window.history.replaceState({}, '', window.location.pathname);
      }
      state.isSharedView = false;
      startQuiz(null);
    });

    els.copyShareLinkBtn.addEventListener('click', async () => {
      const url = buildShareUrl();
      try {
        await navigator.clipboard.writeText(url);
        showToast('分享链接已复制，快发给好友对比吧！', '#34d399');
      } catch (e) {
        showToast('请直接复制浏览器地址栏链接分享', '#fbbf24');
      }
    });

    els.generatePosterBtn.addEventListener('click', openPosterModal);

    // Poster modal controls
    document.querySelectorAll('.poster-theme-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.posterTheme = btn.dataset.posterTheme;
        document.querySelectorAll('.poster-theme-pill').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        refreshPosterImage();
      });
    });

    els.downloadPosterBtn.addEventListener('click', () => {
      if (!els.posterPreviewImg.src) return;
      const a = document.createElement('a');
      a.href = els.posterPreviewImg.src;
      a.download = `MBTI64-${state.result.fullCode}-${state.posterTheme}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast('已触发下载，微信内可直接长按海报保存', '#34d399');
    });

    // Gallery dialog controls
    els.openGalleryBtn.addEventListener('click', () => {
      const initPlan = state.persona === 'gay' ? 'planB' : 'planA';
      document.querySelectorAll('.gallery-plan-pill').forEach((b) => {
        b.classList.toggle('active', b.dataset.galleryPlan === initPlan);
      });
      renderGalleryGrid(initPlan);
      els.galleryDialog.showModal();
    });

    document.querySelectorAll('.gallery-plan-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.gallery-plan-pill').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        renderGalleryGrid(btn.dataset.galleryPlan);
      });
    });

    // Keyboard support for quiz (1-7 keys + ArrowLeft/Right)
    document.addEventListener('keydown', (e) => {
      if (state.view !== 'quiz') return;
      if (e.key >= '1' && e.key <= '7') {
        handleSelectAnswer(LIKERT_OPTIONS[Number(e.key) - 1]);
      } else if (e.key === 'ArrowLeft' && !els.prevQuestionBtn.disabled) {
        els.prevQuestionBtn.click();
      } else if (e.key === 'ArrowRight' && !els.nextQuestionBtn.disabled) {
        els.nextQuestionBtn.click();
      }
    });
  }

  function init() {
    els.brandTitleText.textContent = CONFIG.brandName;
    document.title = `${CONFIG.brandName} · ${CONFIG.copy.normalHeroTitle}`;
    els.pauseIcon.textContent = state.carouselPlaying ? '❚❚' : '▶';

    applyTheme(state.theme);
    initLikertScale();
    setupCarouselSwipe();
    setupDialogLightDismissFallback();
    bindEvents();

    if (!tryLoadSharedResultFromUrl()) {
      renderPersonaAndMode();
      renderCarousel(false);
      checkSavedProgress();
      resetCarouselTimer();
    }
  }

  init();
})();
