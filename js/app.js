/**
 * MBTI 64 v2.0 · 核心交互、分龄题库组卷、红娘匹配、推荐码与赞赏控制引擎
 */
(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const CONFIG = window.MBTI_CONFIG;
  const PROFILES = window.MBTI_PROFILES;
  const QUESTIONS_GENERAL = window.MBTI_QUESTIONS_GENERAL;
  const QUESTIONS_GAY = window.MBTI_QUESTIONS_GAY;
  const EXTRA_GENERAL = window.MBTI_EXTRA_GENERAL || [];
  const EXTRA_GAY = window.MBTI_EXTRA_GAY || [];
  const AGE_PACKS = window.MBTI_AGE_PACKS;
  const TIEBREAKERS = window.MBTI_TIEBREAKERS;
  const MM = window.MBTI_MATCHMAKER;

  const STORAGE_KEY = 'mbti64_progress_v4';
  const PROFILE_KEY = 'mbti64_user_profile_v2';
  const THEME_KEY = 'mbti64_theme';
  const RESULT_STATS_URL = '/shudong/api/stats/result';
  const RESULT_COUNTED_KEY = 'mbti64_result_counted_v1';

  // 非线性笃定权重（强化“完全是/完全反对”核心本能，大幅减少轻微摇摆互相抵消回 50%）
  const LIKERT_OPTIONS = [
    { value: 5,    label: '完全是',     size: 38, color: '#10b981' },
    { value: 2.5,  label: '大部分是',   size: 31, color: '#34d399' },
    { value: 1,    label: '小部分是',   size: 24, color: '#6ee7b7' },
    { value: 0,    label: '中立',       size: 20, color: '#94a3b8' },
    { value: -1,   label: '小部分反对', size: 24, color: '#c4b5fd' },
    { value: -2.5, label: '大部分反对', size: 31, color: '#a78bfa' },
    { value: -5,   label: '完全反对',   size: 38, color: '#8b5cf6' },
  ];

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
    persona: 'male',
    mode: '120',
    ageId: '25-34',
    occId: 'tech',
    agePref: 'any',
    nickname: '',
    referrer: null, // decoded referral object { code, baseType, suffix, fullCode, persona, ageId, occId, nickname }

    view: 'landing',
    heroIdx: 0,
    carouselPlaying: !reducedMotion.matches,
    carouselTimer: null,
    heroTimer: null,
    toastTimer: null,

    questions: [],
    currentIndex: 0,
    answers: {},
    lastStageId: 1,
    isAdvancing: false,

    // Adaptive Tie-Breaker runtime
    tieBreakerQueue: [],
    tbIndex: 0,
    tbAnswers: {}, // { [tbId]: +1 | -1 }
    ambiguousDims: [],
    isTbAdvancing: false,

    result: null,
    resultPlanOverride: null,
    isSharedView: false,
    mmUnlocked: false,
    relationMode: 'lover', // 'lover' | 'crush' | 'friend' | 'work'
    dualCompat: null,
    posterMode: 'single', // 'single' | 'dual'
    posterTheme: 'dark',
  };

  const $ = (id) => document.getElementById(id);

  const els = {
    appShell: $('appShell'),
    auroraPrimary: $('auroraPrimary'),
    dynamicIsland: $('dynamicIsland'),
    islandDot: $('islandDot'),
    islandText: $('islandText'),

    views: {
      landing: $('view-landing'),
      quiz: $('view-quiz'),
      tiebreaker: $('view-tiebreaker'),
      analyzing: $('view-analyzing'),
      result: $('view-result'),
    },

    // Landing
    brandTitleText: $('brandTitleText'),
    brandHomeBtn: $('brandHomeBtn'),
    openGalleryBtn: $('openGalleryBtn'),
    pauseCarouselBtn: $('pauseCarouselBtn'),
    pauseIcon: $('pauseIcon'),
    referrerBanner: $('referrerBanner'),
    referrerMiniImg: $('referrerMiniImg'),
    referrerBannerTitle: $('referrerBannerTitle'),
    referrerBannerSub: $('referrerBannerSub'),
    clearReferrerBtn: $('clearReferrerBtn'),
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
    openRefCodeLandingBtn: $('openRefCodeLandingBtn'),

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

    // Tie-Breaker
    tbBackQuizBtn: $('tbBackQuizBtn'),
    tbCounter: $('tbCounter'),
    tbThemeToggleBtn: $('tbThemeToggleBtn'),
    tbIntroText: $('tbIntroText'),
    tbProgressFill: $('tbProgressFill'),
    tbCard: $('tbCard'),
    tbDimBadge: $('tbDimBadge'),
    tbTagChip: $('tbTagChip'),
    tbPromptText: $('tbPromptText'),
    tbOptABtn: $('tbOptABtn'),
    tbOptATitle: $('tbOptATitle'),
    tbOptADesc: $('tbOptADesc'),
    tbOptBBtn: $('tbOptBBtn'),
    tbOptBTitle: $('tbOptBTitle'),
    tbOptBDesc: $('tbOptBDesc'),
    tbPrevBtn: $('tbPrevBtn'),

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
    resultProfileChips: $('resultProfileChips'),
    resultKeywords: $('resultKeywords'),
    resultQuote: $('resultQuote'),
    resultTestMeta: $('resultTestMeta'),
    calibrationBanner: $('calibrationBanner'),
    dimensionsList: $('dimensionsList'),
    balancedNote: $('balancedNote'),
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

    // Dual Match
    dualMatchCard: $('dualMatchCard'),
    dualHeading: $('dualHeading'),
    changeRefCodeBtn: $('changeRefCodeBtn'),
    dualRelTabs: $('dualRelTabs'),
    dualBestBadge: $('dualBestBadge'),
    dualMeImg: $('dualMeImg'),
    dualMeCode: $('dualMeCode'),
    dualMeSub: $('dualMeSub'),
    dualOtherImg: $('dualOtherImg'),
    dualOtherCode: $('dualOtherCode'),
    dualOtherSub: $('dualOtherSub'),
    dualScoreNum: $('dualScoreNum'),
    dualTierTitle: $('dualTierTitle'),
    dualSubBars: $('dualSubBars'),
    dualOtherDimsWrap: $('dualOtherDimsWrap'),
    dualOtherDimsTitle: $('dualOtherDimsTitle'),
    dualOtherDimsGrid: $('dualOtherDimsGrid'),
    dualVerdict: $('dualVerdict'),
    dualStrengthsList: $('dualStrengthsList'),
    dualWeaknessesList: $('dualWeaknessesList'),
    dualActivitiesList: $('dualActivitiesList'),
    dualFutureList: $('dualFutureList'),
    dualTipLabel: $('dualTipLabel'),
    dualDatingTip: $('dualDatingTip'),
    generateDualPosterBtn: $('generateDualPosterBtn'),

    // Referral Box
    myRefCodeDisplay: $('myRefCodeDisplay'),
    copyMyRefCodeBtn: $('copyMyRefCodeBtn'),
    copyInviteLinkBtn: $('copyInviteLinkBtn'),
    enterFriendCodeFromResultBtn: $('enterFriendCodeFromResultBtn'),

    // Matchmaker
    mmOrientationTag: $('mmOrientationTag'),
    mmInnerContent: $('mmInnerContent'),
    mmLockVeil: $('mmLockVeil'),
    mmStageLine: $('mmStageLine'),
    mmTopMatches: $('mmTopMatches'),
    mmCareersRow: $('mmCareersRow'),
    mmCareerReason: $('mmCareerReason'),
    mmIdealAge: $('mmIdealAge'),
    mmMindsetTip: $('mmMindsetTip'),
    mmCautionText: $('mmCautionText'),
    unlockMatchmakerBtn: $('unlockMatchmakerBtn'),

    // Reward
    rewardCardBanner: $('rewardCardBanner'),
    openRewardBtn: $('openRewardBtn'),
    rewardDialog: $('rewardDialog'),
    rewardDialogTitle: $('rewardDialogTitle'),
    rewardDialogSub: $('rewardDialogSub'),
    rewardTiersGrid: $('rewardTiersGrid'),
    rewardReplyBox: $('rewardReplyBox'),
    rewardQrImg: $('rewardQrImg'),
    rewardSkipBtn: $('rewardSkipBtn'),

    // Actions
    copyShareLinkBtn: $('copyShareLinkBtn'),
    retakeTestBtn: $('retakeTestBtn'),
    goTreeholeBtn: $('goTreeholeBtn'),
    shareWeiboBtn: $('shareWeiboBtn'),
    shareWechatBtn: $('shareWechatBtn'),
    shareDouyinBtn: $('shareDouyinBtn'),
    shareSystemBtn: $('shareSystemBtn'),
    generatePosterBtn: $('generatePosterBtn'),

    // Profile & Occ & Ref Dialogs
    profileDialog: $('profileDialog'),
    ageOptionsGrid: $('ageOptionsGrid'),
    openOccPickerBtn: $('openOccPickerBtn'),
    selectedOccDisplay: $('selectedOccDisplay'),
    agePrefGrid: $('agePrefGrid'),
    nicknameInput: $('nicknameInput'),
    confirmStartQuizBtn: $('confirmStartQuizBtn'),
    occDialog: $('occDialog'),
    occGrid: $('occGrid'),
    refCodeDialog: $('refCodeDialog'),
    refCodeInput: $('refCodeInput'),
    refRelGrid: $('refRelGrid'),
    refNicknameInput: $('refNicknameInput'),
    refErrorText: $('refErrorText'),
    confirmRefCodeBtn: $('confirmRefCodeBtn'),

    // Poster & Gallery Dialogs
    posterDialog: $('posterDialog'),
    posterDialogTitle: $('posterDialogTitle'),
    posterLoading: $('posterLoading'),
    posterPreviewImg: $('posterPreviewImg'),
    downloadPosterBtn: $('downloadPosterBtn'),
    sharePosterBtn: $('sharePosterBtn'),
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
    }, 2600);
  }

  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.dataset.theme = theme;
    const metaScheme = document.querySelector('meta[name="color-scheme"]');
    if (metaScheme) metaScheme.content = theme;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.content = theme === 'dark' ? '#000000' : '#ffffff';

    document.querySelectorAll('.theme-chip').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.setTheme === theme));
    });
    const icon = theme === 'dark' ? '☀' : '☾';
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
  }

  function getCurrentGroupCode() {
    if (state.view === 'result' && state.result) {
      return PROFILES.types[state.result.baseType].group;
    }
    const list = state.persona === 'gay' ? HERO_ROSTER.gay : HERO_ROSTER.normal;
    const item = list[state.heroIdx % list.length];
    return PROFILES.types[item.code].group;
  }

  // Fetch report styles once, ahead of scoring or a direct shared-result view.
  let resultStyles;
  function loadResultStyles() {
    if (!resultStyles) {
      resultStyles = new Promise((resolve) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'css/result.css';
        link.onload = resolve;
        link.onerror = () => {
          resultStyles = null;
          resolve();
        };
        document.head.appendChild(link);
      });
    }
    return resultStyles;
  }

  function switchView(nextView) {
    els.appShell.dataset.from = state.view;
    state.view = nextView;
    els.appShell.classList.toggle('wide-mode', nextView === 'result');
    Object.entries(els.views).forEach(([key, node]) => {
      node.hidden = key !== nextView;
    });
    window.scrollTo({ top: 0, behavior: 'instant' });
    syncAurora();
  }

  // ==================== PROFILE & REFERRER PERSISTENCE ====================
  function loadSavedProfilePrefs() {
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      if (!raw) return;
      const p = JSON.parse(raw);
      if (p.ageId) state.ageId = p.ageId;
      if (p.occId) state.occId = p.occId;
      if (p.agePref) state.agePref = p.agePref;
      if (p.nickname) state.nickname = p.nickname;
    } catch (e) {}
  }

  function saveProfilePrefs() {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify({
        ageId: state.ageId,
        occId: state.occId,
        agePref: state.agePref,
        nickname: state.nickname,
      }));
    } catch (e) {}
  }

  function renderReferrerBanner() {
    if (!state.referrer) {
      els.referrerBanner.classList.add('hidden');
      return;
    }
    const ref = state.referrer;
    const refPlan = ref.persona === 'gay' ? 'planB' : 'planA';
    const refProfile = PROFILES.types[ref.baseType];
    const who = ref.nickname ? `「${ref.nickname} · ${ref.fullCode}」` : `「${ref.fullCode} ${refProfile.name}」`;
    els.referrerMiniImg.src = getAssetPath(refPlan, ref.baseType);
    els.referrerBannerTitle.textContent = t('💌 来自好友 ${who} 的邀请', { 'who': who });
    els.referrerBannerSub.textContent = t('测完立即揭晓你和 TA 的红娘契合度与双人海报');
    els.referrerBanner.classList.remove('hidden');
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
      els.heroTitle.textContent = t(CONFIG.copy.gayHeroTitle);
      els.heroSubtitle.textContent = t(CONFIG.copy.gayHeroSub);
      els.personaHint.textContent = t('✨ Plan B 彩蛋生效中');
    } else {
      els.heroTitle.textContent = t(CONFIG.copy.normalHeroTitle);
      els.heroSubtitle.textContent = t(CONFIG.copy.normalHeroSub);
      els.personaHint.textContent = t('Plan A 经典版');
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
      els.heroCharTag.textContent = t(curr.tag);
      syncAurora(profile.group);
    };

    clearTimeout(state.heroTimer);
    if (animate && !reducedMotion.matches) {
      els.heroAvatarImg.classList.add('switching');
      state.heroTimer = setTimeout(() => {
        apply();
        els.heroAvatarImg.classList.remove('switching');
      }, 145);
    } else {
      apply();
      els.heroAvatarImg.classList.remove('switching');
    }

    // Keep focus and hit areas stable when the portrait or locale changes.
    list.forEach((item, i) => {
      let dot = els.carouselDots.children[i];
      if (!dot) {
        dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'carousel-dot';
        dot.addEventListener('click', () => {
          state.heroIdx = i;
          renderCarousel(true);
          resetCarouselTimer();
        });
        els.carouselDots.appendChild(dot);
      }
      dot.setAttribute('aria-pressed', String(i === state.heroIdx));
      dot.setAttribute('aria-label', t('查看 ${item.code}', { 'item.code': item.code }));
    });
  }

  function syncPlayback() {
    els.pauseIcon.textContent = state.carouselPlaying ? '❚❚' : '▶';
    els.pauseCarouselBtn.setAttribute('aria-label', state.carouselPlaying ? t('暂停自动轮播') : t('继续自动轮播'));
    document.body.classList.toggle('paused', !state.carouselPlaying);
  }

  // Move only the fixed light layer. Never cancel a gesture or write scrollTop.
  function setupDepth() {
    const layer = document.querySelector('.ambient-stage');
    let pending = false;
    const paint = () => {
      pending = false;
      const offset = Math.min(96, Math.max(0, window.scrollY) * 0.14);
      layer.style.transform = reducedMotion.matches ? '' : `translate3d(0, ${-offset}px, 0)`;
    };
    const update = () => {
      if (pending || reducedMotion.matches) return;
      pending = true;
      requestAnimationFrame(paint);
    };
    window.addEventListener('scroll', update, { passive: true });
    reducedMotion.addEventListener('change', () => {
      if (reducedMotion.matches) {
        state.carouselPlaying = false;
        resetCarouselTimer();
        syncPlayback();
      }
      paint();
    });
    paint();
  }

  function resetCarouselTimer() {
    clearInterval(state.carouselTimer);
    if (!state.carouselPlaying) return;
    state.carouselTimer = setInterval(() => {
      if (state.view === 'landing' && !document.hidden && !els.galleryDialog.open) {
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

  // ==================== 18+ PROFILE & OCCUPATION SHEETS ====================
  function renderProfileDialogUI() {
    els.ageOptionsGrid.innerHTML = '';
    CONFIG.ageGroups.forEach((ag) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'age-chip-btn';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(ag.id === state.ageId));
      btn.innerHTML = `<strong>${t(ag.label)}</strong><span>${t(ag.sub)}</span>`;
      btn.addEventListener('click', () => {
        state.ageId = ag.id;
        renderProfileDialogUI();
      });
      els.ageOptionsGrid.appendChild(btn);
    });

    const occ = MM.getOccMeta(state.occId, CONFIG);
    els.selectedOccDisplay.textContent = `${occ.icon} ${t(occ.label)}`;

    els.agePrefGrid.innerHTML = '';
    CONFIG.agePrefs.forEach((pf) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pref-chip-btn';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(pf.id === state.agePref));
      btn.textContent = t(pf.label);
      btn.addEventListener('click', () => {
        state.agePref = pf.id;
        renderProfileDialogUI();
      });
      els.agePrefGrid.appendChild(btn);
    });

    els.nicknameInput.value = state.nickname || '';
  }

  function renderOccDialogGrid() {
    els.occGrid.innerHTML = '';
    CONFIG.occupations.forEach((occ) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `occ-option-btn${occ.id === state.occId ? ' selected' : ''}`;
      btn.innerHTML = `<span>${occ.icon}</span><span>${t(occ.label)}</span>`;
      btn.addEventListener('click', () => {
        state.occId = occ.id;
        renderProfileDialogUI();
        els.occDialog.close();
      });
      els.occGrid.appendChild(btn);
    });
  }

  // ==================== STRATIFIED RANDOM SAMPLER (660+ POOL + EXACT 10/5 ADULT QUOTA) ====================
  function shuffleArray(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function getMasterPool(persona, ageId) {
    const isGay = persona === 'gay';
    const baseBank = isGay ? QUESTIONS_GAY : QUESTIONS_GENERAL;
    const extraBank = isGay ? EXTRA_GAY : EXTRA_GENERAL;
    const ageObj = MM.getAgeMeta(ageId, CONFIG);
    const packKey = ageObj.pack; // 'young' | 'prime' | 'mature'
    const modeKey = isGay ? 'gay' : 'general';
    const overrides = (AGE_PACKS[modeKey] && AGE_PACKS[modeKey][packKey]) || {};

    const adaptedBase = baseBank.map((q) => {
      const ov = overrides[q.id];
      return ov ? { ...q, tag: ov.tag, text: ov.text, isAgeAdapted: true } : { ...q, isAgeAdapted: false };
    });
    const adaptedExtra = extraBank.map((q) => ({ ...q, isAgeAdapted: false }));
    return adaptedBase.concat(adaptedExtra);
  }

  function buildQuestionSet(persona, mode, ageId, savedQuestionIds = null) {
    const masterPool = getMasterPool(persona, ageId);

    // 若从断点续答恢复，按上次随机抽好的题目 ID 序列精确还原
    if (Array.isArray(savedQuestionIds) && savedQuestionIds.length > 0) {
      const byId = new Map(masterPool.map((q) => [q.id, q]));
      const restored = savedQuestionIds.map((id) => byId.get(id)).filter(Boolean);
      const expectedTotal = mode === '60' ? 60 : 120;
      if (restored.length === expectedTotal) return restored;
    }

    const dimsOrder = ['EI', 'SN', 'TF', 'JP', 'AO', 'HC'];
    const isQuick = mode === '60';
    const targetPerPole = isQuick ? 5 : 10; // 每维正反向各 5（60题）或各 10（120题）
    const targetAdult = isQuick ? 5 : 10;   // 精确成人/亲密话题配额：60题=5个，120题=10个

    // 1. 分层随机抽取精确数量的成人/亲密话题（尽量覆盖不同维度且平衡正反）
    const adultPool = masterPool.filter((q) => q.adult);
    const pickedAdults = [];
    const adultBucketCounts = {};
    const shuffledDims = shuffleArray(dimsOrder);

    // 先按打乱后的维度轮询抽取，避免某个维度堆太多成人题
    const adultByDimDir = {};
    adultPool.forEach((q) => {
      const key = `${q.dim}_${q.dir}`;
      if (!adultByDimDir[key]) adultByDimDir[key] = [];
      adultByDimDir[key].push(q);
    });
    Object.keys(adultByDimDir).forEach((k) => {
      adultByDimDir[k] = shuffleArray(adultByDimDir[k]);
    });

    // 轮询抽取：先每个维度拿 1 个正向/反向交替，直到凑满 targetAdult（5 或 10）
    let round = 0;
    while (pickedAdults.length < targetAdult && round < 6) {
      const dirPref = round % 2 === 0 ? 1 : -1;
      for (const dim of shuffleArray(shuffledDims)) {
        if (pickedAdults.length >= targetAdult) break;
        const primaryKey = `${dim}_${dirPref}`;
        const fallbackKey = `${dim}_${-dirPref}`;
        const bucket = (adultByDimDir[primaryKey] && adultByDimDir[primaryKey].length > 0)
          ? primaryKey
          : (adultByDimDir[fallbackKey] && adultByDimDir[fallbackKey].length > 0)
          ? fallbackKey
          : null;
        if (bucket && (adultBucketCounts[bucket] || 0) < Math.min(2, targetPerPole)) {
          const item = adultByDimDir[bucket].pop();
          pickedAdults.push(item);
          adultBucketCounts[bucket] = (adultBucketCounts[bucket] || 0) + 1;
        }
      }
      round++;
    }

    // 2. 为 12 个 (dim, dir) 桶随机抽取其余非成人题，严格保证每维正反向 1:1 配平
    const finalBuckets = {};
    dimsOrder.forEach((dim) => {
      [1, -1].forEach((dir) => {
        const key = `${dim}_${dir}`;
        const chosenAdult = pickedAdults.filter((q) => q.dim === dim && q.dir === dir);
        const remainingNeed = targetPerPole - chosenAdult.length;

        const nonAdultCandidates = masterPool.filter((q) => !q.adult && q.dim === dim && q.dir === dir);
        const ageCandidates = shuffleArray(nonAdultCandidates.filter((q) => q.isAgeAdapted));
        const generalCandidates = shuffleArray(nonAdultCandidates.filter((q) => !q.isAgeAdapted));

        // 18-24 / 35+ 优先保留 1-2 道年龄专属题，其余全部从大题库随机抽选
        const ageQuota = Math.min(ageCandidates.length, isQuick ? 1 : 2, remainingNeed);
        const pickedNonAdult = [
          ...ageCandidates.slice(0, ageQuota),
          ...shuffleArray([...ageCandidates.slice(ageQuota), ...generalCandidates]).slice(0, remainingNeed - ageQuota),
        ];

        finalBuckets[key] = shuffleArray([...chosenAdult, ...pickedNonAdult]);
      });
    });

    // 3. 分配进 5 幕：每幕内各维度随机排序并保持 2~4 题同维微聚组（每幕正反严格平衡）
    const stageCount = 5;
    const perPolePerStage = targetPerPole / stageCount; // 60题=1, 120题=2
    const assembled = [];

    for (let s = 0; s < stageCount; s++) {
      const stageDims = shuffleArray(dimsOrder);
      stageDims.forEach((dim) => {
        const posSlice = finalBuckets[`${dim}_1`].slice(s * perPolePerStage, (s + 1) * perPolePerStage);
        const negSlice = finalBuckets[`${dim}_-1`].slice(s * perPolePerStage, (s + 1) * perPolePerStage);
        const cluster = [];
        const startPos = Math.random() < 0.5;
        for (let i = 0; i < perPolePerStage; i++) {
          if (startPos) {
            if (posSlice[i]) cluster.push(posSlice[i]);
            if (negSlice[i]) cluster.push(negSlice[i]);
          } else {
            if (negSlice[i]) cluster.push(negSlice[i]);
            if (posSlice[i]) cluster.push(posSlice[i]);
          }
        }
        assembled.push(...cluster);
      });
    }

    return assembled;
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        persona: state.persona,
        mode: state.mode,
        ageId: state.ageId,
        occId: state.occId,
        agePref: state.agePref,
        nickname: state.nickname,
        questionIds: state.questions.map((q) => q.id),
        currentIndex: state.currentIndex,
        answers: state.answers,
        updatedAt: Date.now(),
      }));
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
        const modeLabel = saved.persona === 'gay' ? t('Gay 彩蛋版') : t('常规版');
        els.resumeText.textContent = t('未完成进度（${modeLabel} · ${answeredCount}/${total} 题）', { 'modeLabel': modeLabel, 'answeredCount': answeredCount, 'total': total });
        els.resumeBanner.classList.remove('hidden');
      }
    } catch (e) {}
  }

  function startQuiz(resumeData = null) {
    loadResultStyles();
    state.isSharedView = false;
    state.resultPlanOverride = null;
    state.mmUnlocked = false;
    state.tieBreakerQueue = [];
    state.tbIndex = 0;
    state.tbAnswers = {};
    state.ambiguousDims = [];
    try { sessionStorage.removeItem(RESULT_COUNTED_KEY); } catch (e) {}

    if (resumeData) {
      state.persona = resumeData.persona || 'male';
      state.mode = resumeData.mode || '120';
      state.ageId = resumeData.ageId || state.ageId;
      state.occId = resumeData.occId || state.occId;
      state.agePref = resumeData.agePref || state.agePref;
      state.nickname = resumeData.nickname || state.nickname;
      state.questions = buildQuestionSet(state.persona, state.mode, state.ageId, resumeData.questionIds || null);
      state.answers = resumeData.answers || {};
      state.currentIndex = Math.min(resumeData.currentIndex || 0, state.questions.length - 1);
      renderPersonaAndMode();
    } else {
      state.questions = buildQuestionSet(state.persona, state.mode, state.ageId);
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
      btn.setAttribute('aria-label', t(opt.label));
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
    const ageLabel = t(MM.getAgeMeta(state.ageId, CONFIG).label);

    const updateDOM = () => {
      els.quizStageTitle.textContent = t(stage.title);
      els.quizCounter.textContent = `${state.currentIndex + 1} / ${total}`;
      els.questionTag.textContent = state.persona === 'gay' ? `✨ ${q.tag}` : q.tag;
      els.questionModeChip.textContent = `${ageLabel} · ${state.mode === '60' ? t('快速版') : t('精准版')}`;
      els.questionText.textContent = q.text;

      const pct = (state.currentIndex / total) * 100;
      els.quizProgressFill.style.transform = `scaleX(${Math.max(2, pct) / 100})`;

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
        els.likertSelectedLabel.textContent = t('已选：${found.label}', { 'found.label': t(found.label) });
        els.likertSelectedLabel.classList.add('active');
      } else {
        els.likertSelectedLabel.textContent = t('请凭第一直觉点选圆点');
        els.likertSelectedLabel.classList.remove('active');
      }

      els.prevQuestionBtn.disabled = state.currentIndex === 0;
      els.nextQuestionBtn.disabled = !hasAnswer;
      els.nextQuestionBtn.textContent = state.currentIndex === total - 1 ? t('完成主测 · 进入精准定型 ✨') : t('下一题 →');

      if (stage.id > state.lastStageId) {
        state.lastStageId = stage.id;
        showToast(t('进入 ${stage.title}', { 'stage.title': t(stage.title) }), '#34d399');
      }
    };

    if (direction && !reducedMotion.matches) {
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

    els.likertScale.querySelectorAll('.likert-option').forEach((btn) => {
      btn.setAttribute('aria-checked', String(Number(btn.dataset.val) === opt.value));
    });
    els.likertSelectedLabel.textContent = t('已选：${opt.label}', { 'opt.label': t(opt.label) });
    els.likertSelectedLabel.classList.add('active');
    els.nextQuestionBtn.disabled = false;

    state.isAdvancing = true;
    setTimeout(() => {
      state.isAdvancing = false;
      if (state.currentIndex < state.questions.length - 1) {
        state.currentIndex += 1;
        renderQuestion('next');
      } else {
        finishQuiz();
      }
    }, 250);
  }

  // ==================== NON-LINEAR SCORING & ADAPTIVE TIE-BREAKER ENGINE ====================
  function scoreToPct(rawTotal, maxPossible, rawTieBias = 0) {
    const max = Math.max(1, maxPossible);
    const z = Math.max(-1, Math.min(1, rawTotal / max));
    // 温和 S 型置信映射（tanh）：清晰偏向自然拉开，真正接近 0 的模糊区间保持敏感可检出
    const k = 1.45;
    const curved = Math.tanh(z * k) / Math.tanh(k);
    let pct = Math.round(((curved + 1) / 2) * 100);
    if (pct === 50) {
      pct = (rawTotal + rawTieBias) >= 0 ? 51 : 49;
    }
    return Math.max(4, Math.min(96, pct));
  }

  function computeBaseDimStats() {
    const dims = ['EI', 'SN', 'TF', 'JP', 'AO', 'HC'];
    const totals = {};
    const maxPossible = {};
    dims.forEach((d) => { totals[d] = 0; maxPossible[d] = 0; });

    state.questions.forEach((q) => {
      const ans = state.answers[q.id] ?? 0;
      totals[q.dim] += ans * q.dir;
      maxPossible[q.dim] += 5; // 对应最大笃定权重 ±5
    });

    const prelimPct = {};
    dims.forEach((d) => {
      prelimPct[d] = scoreToPct(totals[d], maxPossible[d]);
    });
    return { dims, totals, maxPossible, prelimPct };
  }

  function computeResult() {
    const { dims, totals, maxPossible } = computeBaseDimStats();

    // 融合「强制二选一」决胜追问得分（每道二选一施加决定性权重，3 道奇数题绝不抵消回 50%）
    const tbSums = {};
    dims.forEach((d) => { tbSums[d] = 0; });
    state.tieBreakerQueue.forEach((item) => {
      const pick = state.tbAnswers[item.id];
      if (pick === 1 || pick === -1) {
        tbSums[item.dim] += pick;
      }
    });

    const pctPos = {};
    const balancedDims = [];
    dims.forEach((d) => {
      const baseMax = maxPossible[d];
      const hasTb = state.ambiguousDims.includes(d);
      const tbUnitWeight = baseMax * 0.16; // 按 60/120 题等比自适应缩放
      const combinedTotal = totals[d] + (hasTb ? tbSums[d] * tbUnitWeight : 0);
      const combinedMax = baseMax + (hasTb ? 3 * tbUnitWeight * 0.55 : 0);
      const finalPct = scoreToPct(combinedTotal, combinedMax, tbSums[d] * 0.01);
      pctPos[d] = finalPct;
      const dominantPct = Math.max(finalPct, 100 - finalPct);
      if (dominantPct <= 57) {
        balancedDims.push(d);
      }
    });

    const baseType = `${pctPos.EI >= 50 ? 'E' : 'I'}${pctPos.SN >= 50 ? 'N' : 'S'}${pctPos.TF >= 50 ? 'T' : 'F'}${pctPos.JP >= 50 ? 'J' : 'P'}`;
    const suffix = `${pctPos.AO >= 50 ? 'A' : 'O'}${pctPos.HC >= 50 ? 'H' : 'C'}`;

    const res = {
      baseType,
      suffix,
      fullCode: `${baseType}-${suffix}`,
      persona: state.persona,
      mode: state.mode,
      ageId: state.ageId,
      occId: state.occId,
      agePref: state.agePref,
      nickname: state.nickname,
      tbCount: state.tieBreakerQueue.length,
      tbDims: state.ambiguousDims.slice(),
      balancedDims,
      scores: {
        E: pctPos.EI, I: 100 - pctPos.EI,
        N: pctPos.SN, S: 100 - pctPos.SN,
        T: pctPos.TF, F: 100 - pctPos.TF,
        J: pctPos.JP, P: 100 - pctPos.JP,
        A: pctPos.AO, O: 100 - pctPos.AO,
        H: pctPos.HC, C: 100 - pctPos.HC,
      },
    };
    res.myRefCode = MM.encodeReferralCode(res, CONFIG);
    return res;
  }

  function finishQuiz() {
    // 扫描 6 个维度：落在 41%–59% 边缘模糊带的维度自动进入「强制二选一决胜追问」
    const { dims, prelimPct } = computeBaseDimStats();
    const ambiguous = dims.filter((d) => prelimPct[d] >= 41 && prelimPct[d] <= 59);

    if (ambiguous.length > 0 && TIEBREAKERS) {
      const bank = state.persona === 'gay' ? TIEBREAKERS.gay : TIEBREAKERS.general;
      const queue = [];
      ambiguous.forEach((d) => {
        if (bank[d]) queue.push(...bank[d]);
      });

      if (queue.length > 0) {
        state.ambiguousDims = ambiguous;
        state.tieBreakerQueue = queue;
        state.tbIndex = 0;
        state.tbAnswers = {};

        const dimLabels = ambiguous.map((d) => d.split('').join('/')).join(MBTI_I18N.listSep());
        els.tbIntroText.textContent = t('检测到 ${dimLabels} 共 ${ambiguous.length} 个维度接近 50% 边缘带！接下来只需完成 ${queue.length} 道「强制二选一」情境题，即可彻底消除模糊、精准锁定你的人格。', { 'dimLabels': dimLabels, 'ambiguous.length': ambiguous.length, 'queue.length': queue.length });
        switchView('tiebreaker');
        renderTieBreaker();
        showToast(t('🎯 触发 ${queue.length} 题边缘维度定型校准', { 'queue.length': queue.length }), '#34d399');
        return;
      }
    }

    // 全部 6 维高置信度清晰明确，直接进入揭晓
    state.ambiguousDims = [];
    state.tieBreakerQueue = [];
    finalizeAndShowResult();
  }

  function renderTieBreaker(animate = false) {
    const item = state.tieBreakerQueue[state.tbIndex];
    const total = state.tieBreakerQueue.length;
    if (!item) return;

    const updateDOM = () => {
      els.tbCounter.textContent = `${state.tbIndex + 1} / ${total}`;
      els.tbProgressFill.style.transform = `scaleX(${Math.max(0.06, state.tbIndex / total)})`;
      els.tbDimBadge.textContent = TIEBREAKERS.dimNames[item.dim] || item.dim;
      els.tbTagChip.textContent = item.tag;
      els.tbPromptText.textContent = item.prompt;

      els.tbOptATitle.textContent = item.optionA.title;
      els.tbOptADesc.textContent = item.optionA.desc;
      els.tbOptBTitle.textContent = item.optionB.title;
      els.tbOptBDesc.textContent = item.optionB.desc;

      const picked = state.tbAnswers[item.id];
      els.tbOptABtn.setAttribute('aria-checked', String(picked === item.optionA.pole));
      els.tbOptBBtn.setAttribute('aria-checked', String(picked === item.optionB.pole));
      els.tbPrevBtn.disabled = state.tbIndex === 0;
    };

    if (animate && !reducedMotion.matches) {
      els.tbCard.classList.add('anim-out');
      setTimeout(() => {
        updateDOM();
        els.tbCard.classList.remove('anim-out');
      }, 150);
    } else {
      updateDOM();
    }
  }

  function handleTieBreakerPick(pole) {
    if (state.isTbAdvancing) return;
    const item = state.tieBreakerQueue[state.tbIndex];
    state.tbAnswers[item.id] = pole;

    els.tbOptABtn.setAttribute('aria-checked', String(pole === item.optionA.pole));
    els.tbOptBBtn.setAttribute('aria-checked', String(pole === item.optionB.pole));

    state.isTbAdvancing = true;
    setTimeout(() => {
      state.isTbAdvancing = false;
      if (state.tbIndex < state.tieBreakerQueue.length - 1) {
        state.tbIndex += 1;
        renderTieBreaker(true);
      } else {
        finalizeAndShowResult();
      }
    }, 240);
  }

  // 匿名结果计数：每次测完只发分型代码（如 INFP-OH），不带任何个人信息；
  // 失败静默丢弃，绝不影响结果页；同一次测试只计一次（重测会重新计数）。
  function recordResultCount(code) {
    if (!code || !/^[EI][NS][TF][JP]-[AO][HC]$/.test(code)) return;
    try {
      if (sessionStorage.getItem(RESULT_COUNTED_KEY)) return;
      sessionStorage.setItem(RESULT_COUNTED_KEY, '1');
    } catch (e) { /* 无 sessionStorage 也照发，后端有 60 秒冷却兜底 */ }
    try {
      fetch(RESULT_STATS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
        keepalive: true,
      }).catch(() => {});
    } catch (e) {}
  }

  function finalizeAndShowResult() {
    clearProgress();
    state.result = computeResult();
    recordResultCount(state.result.fullCode);
    state.resultPlanOverride = null;
    loadResultStyles();
    switchView('analyzing');

    setTimeout(() => {
      renderResultScreen();
      switchView('result');
      showToast(t('已精准锁定你的 ${state.result.fullCode} 完整报告 ✨', { 'state.result.fullCode': state.result.fullCode }), PROFILES.groups[PROFILES.types[state.result.baseType].group].accent);
    }, 1450);
  }

  // ==================== RESULT SCREEN RENDERING ====================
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
    const ageObj = MM.getAgeMeta(res.ageId, CONFIG);
    const occObj = MM.getOccMeta(res.occId, CONFIG);

    document.body.dataset.persona = res.persona;
    syncAurora(base.group);

    els.sharedBanner.classList.toggle('hidden', !state.isSharedView);
    els.resultGroupPill.textContent = `${group.name} · ${group.en}`;
    els.resultAvatarImg.src = getAssetPath(activePlan, res.baseType);
    els.resultAvatarImg.alt = `${res.fullCode} ${base.name}`;
    els.resultFullCode.textContent = res.fullCode;
    els.resultEggBadge.classList.toggle('hidden', activePlan !== 'planB');
    els.switchSkinBtn.textContent = activePlan === 'planB' ? t('切回 Plan A') : t('试看 Plan B ✨');

    const nickPrefix = res.nickname ? `${res.nickname} · ` : '';
    els.resultNameLine.textContent = `${nickPrefix}${base.name} · ${suffixCopy.badge}`;
    els.resultTagline.textContent = copy.tagline;
    els.resultQuote.textContent = `“${copy.quote}”`;
    els.resultTestMeta.textContent = res.mode === '60' ? t('快速 60 题版') : t('精准 120 题版');

    // Age + Occupation chips
    els.resultProfileChips.innerHTML = `
      <span class="meta-chip">${t(ageObj.label)}</span>
      <span class="meta-chip">${occObj.icon} ${t(occObj.label)}</span>
    `;

    // Keywords
    els.resultKeywords.innerHTML = '';
    copy.keywords.forEach((kw) => {
      const chip = document.createElement('span');
      chip.className = 'keyword-chip';
      chip.textContent = `# ${kw}`;
      els.resultKeywords.appendChild(chip);
    });

    // 6-Dimension Energy Bars + Calibration Status & Balanced Badges
    if (res.tbCount && res.tbCount > 0) {
      els.calibrationBanner.textContent = t("🎯 精准定型完成：已针对 ${res.tbDims.map((d) => d.split('').join('/')).join('、')} 边缘维度完成 ${res.tbCount} 题二选一决胜校准", { "res.tbDims.map((d) => d.split('').join('/')).join('、')": res.tbDims.map((d) => d.split('').join('/')).join(MBTI_I18N.listSep()), 'res.tbCount': res.tbCount });
    } else {
      els.calibrationBanner.textContent = t('✦ 高置信一次定型：你的 6 个人格维度倾向非常清晰明确');
    }

    const barSpecs = [
      { dim: 'EI', left: t('E 外向'), right: t('内向 I'), leftPct: res.scores.E, color: '#38bdf8' },
      { dim: 'SN', left: t('N 直觉'), right: t('实感 S'), leftPct: res.scores.N, color: '#a78bfa' },
      { dim: 'TF', left: t('T 思考'), right: t('情感 F'), leftPct: res.scores.T, color: '#34d399' },
      { dim: 'JP', left: t('J 判断'), right: t('知觉 P'), leftPct: res.scores.J, color: '#fbbf24' },
      { dim: 'AO', left: t('A 果断'), right: t('纠结 O'), leftPct: res.scores.A, color: '#f472b6' },
      { dim: 'HC', left: t('H 温暖'), right: t('高冷 C'), leftPct: res.scores.H, color: '#60a5fa' },
    ];
    const balancedSet = new Set(res.balancedDims || []);
    els.dimensionsList.innerHTML = '';
    barSpecs.forEach((spec) => {
      const rightPct = 100 - spec.leftPct;
      const leftDom = spec.leftPct >= 50;
      const isBalanced = balancedSet.has(spec.dim) || Math.max(spec.leftPct, rightPct) <= 56;
      const balPill = isBalanced ? t('<span class="dim-balanced-pill">⚖️ 平衡双修</span>') : '';
      const fillWidth = Math.abs(spec.leftPct - 50);
      const fillStyle = leftDom
        ? `right: 50%; width: ${fillWidth}%; background: ${spec.color};`
        : `left: 50%; width: ${fillWidth}%; background: ${spec.color};`;

      const row = document.createElement('div');
      row.className = 'dim-row';
      row.innerHTML = `
        <div class="dim-row-labels">
          <span class="dim-side ${leftDom ? 'dominant' : ''}">${spec.left} <strong>${spec.leftPct}%</strong>${leftDom ? balPill : ''}</span>
          <span class="dim-side ${!leftDom ? 'dominant' : ''}">${!leftDom ? balPill : ''}<strong>${rightPct}%</strong> ${spec.right}</span>
        </div>
        <div class="dim-bar-track">
          <div class="dim-bar-fill${leftDom ? ' from-right' : ''}" style="${fillStyle}"></div>
          <div class="dim-bar-midline"></div>
        </div>
      `;
      els.dimensionsList.appendChild(row);
    });

    const detectedBal = barSpecs.filter((s) => balancedSet.has(s.dim) || Math.max(s.leftPct, 100 - s.leftPct) <= 56);
    if (detectedBal.length > 0) {
      els.balancedNote.textContent = t("⚖️ 说明：你在 ${detectedBal.map((s) => s.dim.split('').join('/')).join('、')} 维度呈现罕见的「平衡双修」特质——代表你在不同工作与生活场景里可以灵活切换两面，并非测不准。", { "detectedBal.map((s) => s.dim.split('').join('/')).join('、')": detectedBal.map((s) => s.dim.split('').join('/')).join(MBTI_I18N.listSep()) });
      els.balancedNote.classList.remove('hidden');
    } else {
      els.balancedNote.classList.add('hidden');
    }

    // Suffix & Complete Free Portrait
    els.resultSuffixChip.textContent = `-${res.suffix} · ${suffixObj.short}`;
    els.resultSuffixDesc.textContent = suffixCopy.desc;
    els.resultSuffixAdvice.textContent = suffixCopy.advice;
    els.resultSummary.textContent = copy.summary;
    els.resultVibeChip.textContent = isGay && copy.vibe ? copy.vibe : base.en;

    if (isGay) {
      els.normalInsightsBlock.classList.add('hidden');
      els.loveTitle.textContent = t('✨ 约会与恋爱气场');
    } else {
      els.normalInsightsBlock.classList.remove('hidden');
      els.loveTitle.textContent = t('亲密与关系风格');
      els.resultStrengths.innerHTML = base.normal.strengths.map((s) => `<li>${s}</li>`).join('');
      els.resultBlindSpots.innerHTML = base.normal.blindSpots.map((s) => `<li>${s}</li>`).join('');
    }
    els.resultLoveStyle.textContent = copy.loveStyle;

    // Personal Referral Code Box
    els.myRefCodeDisplay.textContent = res.myRefCode;

    // Render Dual Compatibility Card if Referrer Exists
    renderDualCompatibilitySection();

    // Render AI Matchmaker Report (Share-to-Unlock bonus card)
    renderMatchmakerSection();

    // Reward card visibility (strictly on Result page only!)
    els.rewardCardBanner.classList.toggle('hidden', !CONFIG.reward.enabled);
  }

  function renderRefRelationPicker() {
    if (!els.refRelGrid || !MM.RELATION_MODES) return;
    els.refRelGrid.setAttribute('aria-label', t('选择双人关系模式'));
    els.refRelGrid.replaceChildren();
    MM.RELATION_MODES.forEach((mode) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rel-pick-btn';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(state.relationMode === mode.id));
      btn.style.setProperty('--pick-accent', mode.accent);
      const iconSpan = document.createElement('span');
      iconSpan.setAttribute('aria-hidden', 'true');
      iconSpan.textContent = mode.icon;
      const textSpan = document.createElement('span');
      textSpan.textContent = t(mode.label);
      btn.appendChild(iconSpan);
      btn.appendChild(textSpan);
      btn.addEventListener('click', () => {
        state.relationMode = mode.id;
        els.refRelGrid.querySelectorAll('.rel-pick-btn').forEach((b, idx) => {
          b.setAttribute('aria-checked', String(MM.RELATION_MODES[idx].id === mode.id));
        });
      });
      els.refRelGrid.appendChild(btn);
    });
  }

  function renderDualCompatibilitySection() {
    const res = state.result;
    if (!res || !state.referrer) {
      state.dualCompat = null;
      els.dualMatchCard.classList.add('hidden');
      return;
    }

    const ref = state.referrer;
    const compat = MM.computeDualCompatibility(res, ref, CONFIG, PROFILES, state.relationMode);
    state.dualCompat = compat;

    // Theme card accent dynamically by active relationship mode
    els.dualMatchCard.style.setProperty('--rel-accent', compat.modeMeta.accent);
    if (els.dualHeading) {
      els.dualHeading.textContent = compat.modeMeta.heading;
    }

    // 4-Mode Apple Segmented Tabs with Live Score Comparison
    if (els.dualRelTabs && MM.RELATION_MODES) {
      els.dualRelTabs.setAttribute('aria-label', t('切换双人关系模式'));
      els.dualRelTabs.replaceChildren();
      MM.RELATION_MODES.forEach((mode) => {
        const isActive = mode.id === compat.relationMode;
        const isBest = mode.id === compat.bestModeId;
        const score = compat.modeScores ? compat.modeScores[mode.id] : compat.totalScore;
        const tab = document.createElement('button');
        tab.type = 'button';
        tab.className = 'dual-rel-tab';
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-selected', String(isActive));
        tab.style.setProperty('--tab-accent', mode.accent);

        if (isBest) {
          const star = document.createElement('span');
          star.className = 'dual-rel-tab-star';
          star.setAttribute('aria-hidden', 'true');
          star.textContent = '★';
          tab.appendChild(star);
        }

        const lbl = document.createElement('span');
        lbl.className = 'dual-rel-tab-label';
        lbl.textContent = `${mode.icon} ${t(mode.shortLabel)}`;

        const sc = document.createElement('span');
        sc.className = 'dual-rel-tab-score';
        sc.textContent = `${score}%`;

        tab.appendChild(lbl);
        tab.appendChild(sc);
        tab.addEventListener('click', () => {
          if (state.relationMode === mode.id) return;
          state.relationMode = mode.id;
          renderDualCompatibilitySection();
        });
        els.dualRelTabs.appendChild(tab);
      });
    }

    // Best Relationship Mode Highlight Pill
    if (els.dualBestBadge) {
      const viewingBest = compat.relationMode === compat.bestModeId;
      els.dualBestBadge.classList.toggle('is-best', viewingBest);
      els.dualBestBadge.disabled = viewingBest;
      els.dualBestBadge.textContent = viewingBest
        ? t('★ 当前正是你们最契合的关系形态（${compat.bestModeScore}%）', { 'compat.bestModeScore': compat.bestModeScore })
        : t('★ 最适配关系：${compat.bestModeLabel} ${compat.bestModeScore}% · 点此查看', { 'compat.bestModeLabel': compat.bestModeLabel, 'compat.bestModeScore': compat.bestModeScore });
      els.dualBestBadge.onclick = viewingBest
        ? null
        : () => {
            state.relationMode = compat.bestModeId;
            renderDualCompatibilitySection();
          };
    }

    const myPlan = getActivePlan();
    const otherPlan = ref.persona === 'gay' ? 'planB' : 'planA';

    els.dualMeImg.src = getAssetPath(myPlan, res.baseType);
    els.dualMeCode.textContent = res.fullCode;
    els.dualMeSub.textContent = res.nickname || t('你');

    els.dualOtherImg.src = getAssetPath(otherPlan, ref.baseType);
    els.dualOtherCode.textContent = ref.fullCode;
    els.dualOtherSub.textContent = ref.nickname || t('推荐好友');

    els.dualScoreNum.textContent = `${compat.totalScore}%`;
    els.dualTierTitle.textContent = compat.tierTitle;

    // 4 Sub-dimension Bars (Safe DOM rendering)
    els.dualSubBars.replaceChildren();
    compat.subScores.forEach((s) => {
      const item = document.createElement('div');
      item.className = 'dual-sub-item';
      const head = document.createElement('div');
      head.className = 'dual-sub-head';
      const labelEl = document.createElement('span');
      labelEl.textContent = s.label;
      const scoreEl = document.createElement('strong');
      scoreEl.textContent = `${s.score}%`;
      head.appendChild(labelEl);
      head.appendChild(scoreEl);
      const track = document.createElement('div');
      track.className = 'dual-sub-track';
      const fill = document.createElement('div');
      fill.className = 'dual-sub-fill';
      fill.style.width = `${s.score}%`;
      fill.style.background = s.color;
      track.appendChild(fill);
      item.appendChild(head);
      item.appendChild(track);
      els.dualSubBars.appendChild(item);
    });

    // Render referrer's 6-dimension scores if carried in the invite link
    if (ref.scores) {
      const rs = ref.scores;
      const who = ref.nickname || ref.fullCode;
      els.dualOtherDimsTitle.textContent = t('${who} 的六维各项分数', { 'who': who });
      const items = [
        { k: rs.E >= 50 ? t('E 外向') : t('I 内向'), v: Math.max(rs.E, rs.I), c: '#38bdf8' },
        { k: rs.N >= 50 ? t('N 直觉') : t('S 实感'), v: Math.max(rs.N, rs.S), c: '#a78bfa' },
        { k: rs.T >= 50 ? t('T 思考') : t('F 情感'), v: Math.max(rs.T, rs.F), c: '#34d399' },
        { k: rs.J >= 50 ? t('J 判断') : t('P 知觉'), v: Math.max(rs.J, rs.P), c: '#fbbf24' },
        { k: rs.A >= 50 ? t('A 果断') : t('O 纠结'), v: Math.max(rs.A, rs.O), c: '#f472b6' },
        { k: rs.H >= 50 ? t('H 温暖') : t('C 高冷'), v: Math.max(rs.H, rs.C), c: '#60a5fa' },
      ];
      els.dualOtherDimsGrid.replaceChildren();
      items.forEach((it) => {
        const pill = document.createElement('div');
        pill.className = 'other-dim-pill';
        const kSpan = document.createElement('span');
        kSpan.textContent = it.k;
        const vStrong = document.createElement('strong');
        vStrong.style.color = it.c;
        vStrong.textContent = `${it.v}%`;
        pill.appendChild(kSpan);
        pill.appendChild(vStrong);
        els.dualOtherDimsGrid.appendChild(pill);
      });
      els.dualOtherDimsWrap.classList.remove('hidden');
    } else {
      els.dualOtherDimsWrap.classList.add('hidden');
    }

    els.dualVerdict.textContent = compat.verdict;

    // Deep 4-Section Playbook (Strengths / Weaknesses / Activities / Future Roadmap)
    if (els.dualStrengthsList) {
      els.dualStrengthsList.replaceChildren();
      (compat.strengths || []).forEach((line) => {
        const li = document.createElement('li');
        li.textContent = line;
        els.dualStrengthsList.appendChild(li);
      });
    }
    if (els.dualWeaknessesList) {
      els.dualWeaknessesList.replaceChildren();
      (compat.weaknesses || []).forEach((line) => {
        const li = document.createElement('li');
        li.textContent = line;
        els.dualWeaknessesList.appendChild(li);
      });
    }
    if (els.dualActivitiesList) {
      els.dualActivitiesList.replaceChildren();
      (compat.activities || []).forEach((line, idx) => {
        const li = document.createElement('li');
        li.className = 'dual-activity-item';
        const num = document.createElement('span');
        num.className = 'dual-activity-num';
        num.textContent = String(idx + 1);
        const txt = document.createElement('span');
        txt.textContent = line;
        li.appendChild(num);
        li.appendChild(txt);
        els.dualActivitiesList.appendChild(li);
      });
    }
    if (els.dualFutureList) {
      els.dualFutureList.replaceChildren();
      (compat.futurePlan || []).forEach((step) => {
        const li = document.createElement('li');
        li.className = 'dual-roadmap-step';
        const phaseEl = document.createElement('span');
        phaseEl.className = 'dual-roadmap-phase';
        phaseEl.textContent = step.phase;
        const textEl = document.createElement('p');
        textEl.className = 'dual-roadmap-text';
        textEl.textContent = step.text;
        li.appendChild(phaseEl);
        li.appendChild(textEl);
        els.dualFutureList.appendChild(li);
      });
    }

    if (els.dualTipLabel) {
      els.dualTipLabel.textContent = compat.modeMeta.tipLabel;
    }
    els.dualDatingTip.textContent = compat.datingTip;
    els.dualMatchCard.classList.remove('hidden');
  }

  function renderMatchmakerSection() {
    const res = state.result;
    const report = MM.buildMatchmakerReport(res, CONFIG, PROFILES);
    const activePlan = getActivePlan();

    els.mmOrientationTag.textContent = res.persona === 'gay' ? t('✨ Gay 红娘') : t('专属红娘');
    els.mmStageLine.textContent = t('基于你的档案：${report.userStageLabel} · ${report.orientationLabel}', { 'report.userStageLabel': report.userStageLabel, 'report.orientationLabel': report.orientationLabel });

    els.mmTopMatches.innerHTML = report.topMatches.map((m) => `
      <div class="mm-top-item">
        <img src="${getAssetPath(activePlan, m.baseType)}" alt="${m.fullCode}" loading="lazy" decoding="async" />
        <div class="mm-top-code">${m.fullCode}</div>
        <div class="mm-top-name">${m.name}</div>
        <div class="mm-top-score">${t('契合 ${m.score}%', { 'm.score': m.score })}</div>
      </div>
    `).join('');

    els.mmCareersRow.innerHTML = report.recommendedCareers.map((c) => `
      <span class="mm-career-chip">${c.icon} ${t(c.label.split(' / ')[0])}</span>
    `).join('');
    els.mmCareerReason.textContent = report.careerReason;
    els.mmIdealAge.textContent = report.idealAgeText;
    els.mmMindsetTip.innerHTML = report.mindsetTip.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    els.mmCautionText.textContent = t('代表类型 ${report.cautionType}（${report.cautionName}）：${report.cautionReason}', { 'report.cautionType': report.cautionType, 'report.cautionName': report.cautionName, 'report.cautionReason': report.cautionReason });

    els.mmInnerContent.classList.toggle('locked', !state.mmUnlocked);
    els.mmLockVeil.classList.toggle('unlocked', state.mmUnlocked);
  }

  // ==================== SHARE LINKS & REFERRAL URLS ====================
  function getBaseUrl() {
    return CONFIG.shareUrl || `${window.location.origin}${window.location.pathname}`;
  }

  function buildInviteUrl() {
    const res = state.result;
    const rs = [res.scores.E, res.scores.N, res.scores.T, res.scores.J, res.scores.A, res.scores.H].join('-');
    const params = new URLSearchParams({ ref: res.myRefCode, rs });
    if (res.nickname) params.set('rn', res.nickname);
    return `${getBaseUrl()}?${params.toString()}`;
  }

  function buildShareResultUrl() {
    const res = state.result;
    const s = [res.scores.E, res.scores.N, res.scores.T, res.scores.J, res.scores.A, res.scores.H].join('-');
    const params = new URLSearchParams({
      r: res.fullCode,
      p: res.persona,
      m: res.mode,
      a: res.ageId,
      o: res.occId,
      s,
    });
    if (res.nickname) params.set('n', res.nickname);
    return `${getBaseUrl()}?${params.toString()}`;
  }

  async function copyInviteBundle(unlockAfter = false) {
    const res = state.result;
    const base = PROFILES.types[res.baseType];
    const url = buildInviteUrl();
    const who = res.nickname ? t('我是 ${res.nickname}，', { 'res.nickname': res.nickname }) : '';
    const msg = t('${who}刚测出我的 MBTI 64 型是 ${res.fullCode}（${base.name}）✨ 推荐码：${res.myRefCode}，点开测测你和我有多配 👉 ${url}', { 'who': who, 'res.fullCode': res.fullCode, 'base.name': base.name, 'res.myRefCode': res.myRefCode, 'url': url });

    try {
      await navigator.clipboard.writeText(msg);
      showToast(t('已复制专属邀请文案，发给好友即可测双人契合度！'), '#34d399');
    } catch (e) {
      showToast(t('你的推荐码：${res.myRefCode}（已为你解锁）', { 'res.myRefCode': res.myRefCode }), '#a78bfa');
    }

    if (unlockAfter && !state.mmUnlocked) {
      setTimeout(() => {
        state.mmUnlocked = true;
        renderMatchmakerSection();
        showToast(t('✨ 专属红娘天菜报告已全部解锁！'), '#f472b6');
      }, 650);
    }
  }

  // ==================== ONE-CLICK SHARE (RESULT PAGE) ====================
  // Honest limits: no web page can post directly into Douyin/WeChat without
  // their official platform apps. Weibo has a real web share URL (one click).
  // WeChat/Douyin go through the phone's system share sheet (navigator.share,
  // which lists WeChat/Douyin as targets) or the poster PNG download.
  function buildShareText() {
    const res = state.result;
    const base = PROFILES.types[res.baseType];
    const who = res.nickname ? t('我是 ${res.nickname}，', { 'res.nickname': res.nickname }) : '';
    return t('${who}刚测出我的 MBTI 64 型是 ${res.fullCode}（${base.name}）✨ 点开测测你是哪型 👉 ${buildShareResultUrl()}', { 'who': who, 'res.fullCode': res.fullCode, 'base.name': base.name, 'buildShareResultUrl()': buildShareResultUrl() });
  }

  function shareToWeibo() {
    const url = `https://service.weibo.com/share/share.php?url=${encodeURIComponent(buildShareResultUrl())}&title=${encodeURIComponent(buildShareText())}`;
    window.open(url, '_blank', 'noopener');
  }

  async function shareToWeChat() {
    try {
      await navigator.clipboard.writeText(buildShareText());
      showToast(t('分享文案已复制，去微信粘贴发给好友或朋友圈'), '#34d399');
    } catch (e) {
      showToast(t('复制失败，请用“复制结果链接”分享'), '#fbbf24');
    }
  }

  function shareToDouyin() {
    openPosterModal('single');
    showToast(t('海报生成后点下载保存，再去抖音发图文或视频'), '#f472b6');
  }

  async function shareSystem() {
    const text = buildShareText();
    const url = buildShareResultUrl();
    if (navigator.share) {
      try {
        await navigator.share({ title: t('我的 MBTI 64 型结果'), text, url });
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast(t('已复制分享文案'), '#34d399');
    } catch (e) {
      showToast(t('请用“复制结果链接”分享'), '#fbbf24');
    }
  }

  function dataUrlToFile(dataUrl, filename) {
    const [head, b64] = dataUrl.split(',');
    const mime = (head.match(/:(.*?);/) || [])[1] || 'image/png';
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new File([arr], filename, { type: mime });
  }

  async function sharePosterFile() {
    if (!els.posterPreviewImg.src) return;
    const suffixName = state.posterMode === 'dual' && state.referrer
      ? `MATCH-${state.result.fullCode}-x-${state.referrer.fullCode}`
      : state.result.fullCode;
    const filename = `MBTI64-${suffixName}-${state.posterTheme}.png`;
    const file = dataUrlToFile(els.posterPreviewImg.src, filename);
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: t('我的 MBTI 64 型海报'), text: buildShareText() });
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    els.downloadPosterBtn.click();
    showToast(t('当前浏览器不支持直接分享图片，已改为下载，保存后去抖音 / 微信发'), '#fbbf24');
  }

  function parseInitialUrl() {
    const params = new URLSearchParams(window.location.search);

    // 1. Check incoming Referrer invite (?ref=ENTP-AC-G10&rs=78-82-64-32-74-30&rn=林风&rel=friend)
    const relParam = params.get('rel');
    if (relParam && ['lover', 'crush', 'friend', 'work'].includes(relParam)) {
      state.relationMode = relParam;
    }
    const refParam = params.get('ref');
    if (refParam) {
      const decoded = MM.decodeReferralCode(refParam, CONFIG, params.get('rn') || '');
      if (decoded) {
        const rawRs = (params.get('rs') || '').split('-').map((n) => parseInt(n, 10));
        if (rawRs.length === 6 && rawRs.every((n) => !Number.isNaN(n) && n >= 1 && n <= 99)) {
          decoded.scores = {
            E: rawRs[0], I: 100 - rawRs[0],
            N: rawRs[1], S: 100 - rawRs[1],
            T: rawRs[2], F: 100 - rawRs[2],
            J: rawRs[3], P: 100 - rawRs[3],
            A: rawRs[4], O: 100 - rawRs[4],
            H: rawRs[5], C: 100 - rawRs[5],
          };
        }
        state.referrer = decoded;
        if (decoded.persona === 'gay') {
          state.persona = 'gay';
        }
      }
    }

    // 2. Check direct shared result (?r=ENFP-OH&...)
    const r = params.get('r');
    if (r && /^[EI][NS][TF][JP]-[AO][HC]$/.test(r)) {
      const [baseType, suffix] = r.split('-');
      const p = params.get('p');
      const persona = p === 'gay' || p === 'female' ? p : 'male';
      const mode = params.get('m') === '60' ? '60' : '120';
      const ageId = params.get('a') || '25-34';
      const occId = params.get('o') || 'tech';
      const nickname = (params.get('n') || '').slice(0, 8);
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
      state.ageId = ageId;
      state.occId = occId;
      state.nickname = nickname;
      state.isSharedView = true;
      state.result = {
        baseType, suffix, fullCode: r, persona, mode, ageId, occId, agePref: 'any', nickname,
        scores: { E: e, I: 100 - e, N: n, S: 100 - n, T: t, F: 100 - t, J: j, P: 100 - j, A: a, O: 100 - a, H: h, C: 100 - h },
      };
      state.result.myRefCode = MM.encodeReferralCode(state.result, CONFIG);
      renderResultScreen();
      switchView('result');
      return true;
    }
    return false;
  }

  // ==================== REWARD MODAL (5 TIERS) ====================
  function renderRewardModal() {
    const rw = CONFIG.reward;
    els.rewardDialogTitle.textContent = t(rw.title);
    els.rewardDialogSub.textContent = t(rw.subtitle);
    els.rewardQrImg.src = rw.qrImage;
    els.rewardSkipBtn.textContent = `🫶 ${t(rw.skipLabel)}`;

    els.rewardTiersGrid.innerHTML = '';
    rw.tiers.forEach((tier, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'reward-tier-btn';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(idx === 0));
      btn.innerHTML = `
        <span class="reward-tier-left"><span>${tier.emoji}</span><span>${t(tier.name)}</span></span>
        <span class="reward-tier-price">${t(tier.price)}</span>
      `;
      btn.addEventListener('click', () => {
        els.rewardTiersGrid.querySelectorAll('.reward-tier-btn').forEach((b, i) => {
          b.setAttribute('aria-checked', String(i === idx));
        });
        els.rewardReplyBox.textContent = t(tier.reply);
      });
      els.rewardTiersGrid.appendChild(btn);
    });
    els.rewardReplyBox.textContent = t(rw.tiers[0].reply);
  }

  // ==================== POSTER & GALLERY DIALOGS ====================
  let posterScript;
  let posterRequest = 0;

  function loadPoster() {
    if (!posterScript) {
      posterScript = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'js/poster.js';
        script.onload = () => window.MBTI_POSTER ? resolve() : reject();
        script.onerror = reject;
        document.head.appendChild(script);
      }).catch((err) => {
        posterScript = null; // Allow a retry after a transient load failure.
        throw err;
      });
    }
    return posterScript;
  }

  async function openPosterModal(posterMode = 'single') {
    if (!state.result) return;
    state.posterMode = posterMode;
    state.posterTheme = state.theme;
    els.posterDialogTitle.textContent = posterMode === 'dual' ? t('双人同框契合度海报') : t('你的 64 型杂志海报');
    document.querySelectorAll('.poster-theme-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.posterTheme === state.posterTheme);
    });
    els.posterDialog.showModal();
    await refreshPosterImage();
  }

  async function refreshPosterImage() {
    const request = ++posterRequest;
    els.posterLoading.textContent = t('正在以 3× Retina 精度绘制高清海报…');
    els.posterLoading.classList.remove('hidden');
    els.downloadPosterBtn.disabled = els.sharePosterBtn.disabled = true;
    els.posterPreviewImg.style.opacity = '0.2';
    try {
      await loadPoster();
      if (request !== posterRequest) return;
      const dataUrl = state.posterMode === 'dual' && state.referrer && state.dualCompat
        ? await window.MBTI_POSTER.renderDualPoster({
            me: state.result,
            other: state.referrer,
            compat: state.dualCompat,
            myPlan: getActivePlan(),
            posterTheme: state.posterTheme,
            config: CONFIG,
            profiles: PROFILES,
          })
        : await window.MBTI_POSTER.renderPoster({
            result: state.result,
            plan: getActivePlan(),
            posterTheme: state.posterTheme,
            config: CONFIG,
            profiles: PROFILES,
          });
      if (request !== posterRequest) return;
      els.downloadPosterBtn.disabled = els.sharePosterBtn.disabled = false;
      els.posterPreviewImg.src = dataUrl;
      els.posterPreviewImg.style.opacity = '1';
      els.posterLoading.classList.add('hidden');
    } catch (err) {
      if (request !== posterRequest) return;
      els.posterLoading.textContent = t('海报绘制失败，请通过线上链接打开以启用 3× Retina 高清导出。');
    }
  }

  function renderGalleryGrid(plan) {
    els.galleryGrid.innerHTML = '';
    ALL_CODES.forEach((code) => {
      const p = PROFILES.types[code];
      const item = document.createElement('div');
      item.className = 'gallery-item';
      item.innerHTML = `
        <img src="${getAssetPath(plan, code)}" alt="${code} ${p.name}" loading="lazy" decoding="async" />
        <div class="gallery-item-code">${code}</div>
        <div class="gallery-item-name">${p.name} · ${p.nickname}</div>
      `;
      els.galleryGrid.appendChild(item);
    });
  }

  // Dragging starts only on the new grabber. The gallery keeps native scrolling.
  function setupGallerySheet() {
    const dialog = els.galleryDialog;
    const handle = dialog.querySelector('.sheet-handle');
    let drag = null;
    let motion = null;

    const reset = () => {
      drag = null;
      if (motion) motion.cancel();
      motion = null;
      dialog.style.transform = '';
    };
    handle.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button !== 0 || motion || drag) return;
      handle.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, y: e.clientY, time: e.timeStamp };
    });
    handle.addEventListener('pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId || reducedMotion.matches) return;
      dialog.style.transform = `translateY(${Math.max(0, e.clientY - drag.y)}px)`;
    });
    const finish = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const dy = e.clientY - drag.y;
      const close = e.type === 'pointerup' && (dy >= 96 || (dy > 36 && dy / Math.max(1, e.timeStamp - drag.time) > 0.65));
      drag = null;
      const from = dialog.style.transform;
      if (reducedMotion.matches || !from || !dialog.animate) {
        reset();
        if (close) dialog.close();
        return;
      }
      const styles = getComputedStyle(dialog);
      motion = dialog.animate([{ transform: from }, { transform: close ? 'translateY(100%)' : 'none' }], {
        duration: close ? 230 : 340,
        easing: styles.getPropertyValue(close ? '--exit' : '--spring').trim(),
      });
      motion.onfinish = () => {
        reset();
        if (close) dialog.close();
      };
    };
    handle.addEventListener('pointerup', finish);
    handle.addEventListener('pointercancel', finish);
    handle.addEventListener('lostpointercapture', finish);
    dialog.addEventListener('close', reset);
  }

  function setupDialogLightDismissFallback() {
    if ('closedBy' in HTMLDialogElement.prototype) return;
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, dialog); });
      dialog.addEventListener('pointerup', (e) => { if (pressedOutside && outside(e, dialog)) dialog.close(); });
    });
  }

  // ==================== EVENT BINDINGS ====================
  function bindEvents() {
    // Explicit OLED Pure Black vs Highlight Light theme switches
    document.querySelectorAll('.theme-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.setTheme;
        if (target === state.theme) return;
        const hadFocus = document.activeElement === btn;
        applyTheme(target);
        if (hadFocus) document.querySelector('.theme-chip[aria-pressed="false"]').focus({ preventScroll: true });
        showToast(target === 'dark' ? t('已切换 OLED 纯黑主题') : t('已切换高亮浅色主题'), target === 'dark' ? '#a78bfa' : '#fbbf24');
      });
    });

    const toggleTheme = () => {
      const next = state.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      showToast(next === 'dark' ? t('已切换 OLED 纯黑主题') : t('已切换高亮浅色主题'), next === 'dark' ? '#a78bfa' : '#fbbf24');
    };
    els.quizThemeToggleBtn.addEventListener('click', toggleTheme);
    els.tbThemeToggleBtn.addEventListener('click', toggleTheme);
    els.resultThemeToggleBtn.addEventListener('click', toggleTheme);

    // Tie-Breaker Controls
    els.tbBackQuizBtn.addEventListener('click', () => {
      switchView('quiz');
      renderQuestion();
    });
    els.tbOptABtn.addEventListener('click', () => {
      const item = state.tieBreakerQueue[state.tbIndex];
      if (item) handleTieBreakerPick(item.optionA.pole);
    });
    els.tbOptBBtn.addEventListener('click', () => {
      const item = state.tieBreakerQueue[state.tbIndex];
      if (item) handleTieBreakerPick(item.optionB.pole);
    });
    els.tbPrevBtn.addEventListener('click', () => {
      if (state.tbIndex > 0) {
        state.tbIndex -= 1;
        renderTieBreaker(false);
      }
    });

    // Carousel
    els.peekLeftBtn.addEventListener('click', () => { state.heroIdx -= 1; renderCarousel(true); resetCarouselTimer(); });
    els.peekRightBtn.addEventListener('click', () => { state.heroIdx += 1; renderCarousel(true); resetCarouselTimer(); });
    els.pauseCarouselBtn.addEventListener('click', () => {
      state.carouselPlaying = !state.carouselPlaying;
      syncPlayback();
      resetCarouselTimer();
    });

    // Persona & Mode
    document.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prevGay = state.persona === 'gay';
        state.persona = btn.dataset.persona;
        if (prevGay !== (state.persona === 'gay')) state.heroIdx = 0;
        renderPersonaAndMode();
        renderCarousel(true);
        resetCarouselTimer();
        showToast(
          state.persona === 'gay' ? t('✨ 已解锁 Plan B 全男潮男图鉴与专属题库') : t("已切换「${state.persona === 'male' ? '男' : '女'}」· Plan A 经典版", { "state.persona === 'male' ? '男' : '女'": state.persona === 'male' ? t('男') : t('女') }),
          state.persona === 'gay' ? '#c084fc' : '#38bdf8'
        );
      });
    });

    document.querySelectorAll('.mode-tile').forEach((tile) => {
      tile.addEventListener('click', () => {
        state.mode = tile.dataset.mode;
        renderPersonaAndMode();
        showToast(state.mode === '60' ? t('已选快速测试 · 60 题') : t('已选精准测试 · 120 题'), '#a78bfa');
      });
    });

    // Start Quiz -> Open 18+ Profile Setup Sheet first!
    els.startQuizBtn.addEventListener('click', () => {
      renderProfileDialogUI();
      els.profileDialog.showModal();
    });

    els.openOccPickerBtn.addEventListener('click', () => {
      renderOccDialogGrid();
      els.occDialog.showModal();
    });

    els.confirmStartQuizBtn.addEventListener('click', () => {
      state.nickname = els.nicknameInput.value.trim().slice(0, 8);
      saveProfilePrefs();
      els.profileDialog.close();
      startQuiz(null);
    });

    // Resume Progress
    els.resumeContinueBtn.addEventListener('click', () => {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (saved) startQuiz(saved);
      } catch (e) {
        els.profileDialog.showModal();
      }
    });
    els.resumeDiscardBtn.addEventListener('click', () => {
      clearProgress();
      showToast(t('已清除未完成进度'), '#94a3b8');
    });

    // Referral Code Modal (accessible from both Landing & Result!)
    const openRefDialog = () => {
      els.refCodeInput.value = state.referrer ? state.referrer.code : '';
      els.refNicknameInput.value = state.referrer ? (state.referrer.nickname || '') : '';
      els.refErrorText.classList.add('hidden');
      renderRefRelationPicker();
      els.refCodeDialog.showModal();
    };
    els.openRefCodeLandingBtn.addEventListener('click', openRefDialog);
    els.enterFriendCodeFromResultBtn.addEventListener('click', openRefDialog);
    els.changeRefCodeBtn.addEventListener('click', openRefDialog);

    els.confirmRefCodeBtn.addEventListener('click', () => {
      const decoded = MM.decodeReferralCode(els.refCodeInput.value, CONFIG, els.refNicknameInput.value);
      if (!decoded) {
        els.refErrorText.classList.remove('hidden');
        return;
      }
      state.referrer = decoded;
      els.refCodeDialog.close();
      renderReferrerBanner();
      if (state.view === 'result' && state.result) {
        renderDualCompatibilitySection();
        els.dualMatchCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
        showToast(t('💘 已算出你与 ${decoded.fullCode} 的契合度：${state.dualCompat.totalScore}%', { 'decoded.fullCode': decoded.fullCode, 'state.dualCompat.totalScore': state.dualCompat.totalScore }), '#f472b6');
      } else {
        showToast(t('💌 已绑定推荐人 ${decoded.fullCode}，测完立看双人契合度', { 'decoded.fullCode': decoded.fullCode }), '#c084fc');
      }
    });

    els.clearReferrerBtn.addEventListener('click', () => {
      state.referrer = null;
      renderReferrerBanner();
      showToast(t('已移除好友推荐绑定'), '#94a3b8');
    });

    // Quiz Nav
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

    // Result Screen Controls
    els.resultHomeBtn.addEventListener('click', () => {
      if (state.isSharedView && window.history.replaceState) {
        window.history.replaceState({}, '', window.location.pathname);
        state.isSharedView = false;
      }
      switchView('landing');
      checkSavedProgress();
      renderPersonaAndMode();
      renderCarousel(false);
      renderReferrerBanner();
      resetCarouselTimer();
    });

    els.takeOwnTestBtn.addEventListener('click', () => {
      if (window.history.replaceState) {
        window.history.replaceState({}, '', window.location.pathname);
      }
      // Make the shared result person automatically the referrer (with their exact 6 scores!) when friend clicks "我也测一次"!
      if (state.result) {
        const refObj = MM.decodeReferralCode(state.result.myRefCode, CONFIG, state.result.nickname || '');
        if (refObj) {
          refObj.scores = { ...state.result.scores };
          state.referrer = refObj;
        }
      }
      state.isSharedView = false;
      switchView('landing');
      renderPersonaAndMode();
      renderCarousel(false);
      renderReferrerBanner();
    });

    els.switchSkinBtn.addEventListener('click', () => {
      const curr = getActivePlan();
      state.resultPlanOverride = curr === 'planB' ? 'planA' : 'planB';
      renderResultScreen();
      showToast(state.resultPlanOverride === 'planB' ? t('已切换 Plan B 高定形象 ✨') : t('已切换 Plan A 经典形象'), '#c084fc');
    });

    els.retakeTestBtn.addEventListener('click', () => {
      renderProfileDialogUI();
      els.profileDialog.showModal();
    });

    els.copyMyRefCodeBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(state.result.myRefCode);
        showToast(t('已复制推荐码：${state.result.myRefCode}', { 'state.result.myRefCode': state.result.myRefCode }), '#34d399');
      } catch (e) {
        showToast(t('你的推荐码：${state.result.myRefCode}', { 'state.result.myRefCode': state.result.myRefCode }), '#fbbf24');
      }
    });

    els.copyInviteLinkBtn.addEventListener('click', () => copyInviteBundle(true));
    els.unlockMatchmakerBtn.addEventListener('click', () => copyInviteBundle(true));

    els.copyShareLinkBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(buildShareResultUrl());
        showToast(t('结果分享链接已复制！好友点开也能直接测契合度'), '#34d399');
      } catch (e) {
        showToast(t('请直接复制浏览器地址栏分享'), '#fbbf24');
      }
    });

    // Treehole CTA + one-click share row (result page)
    els.goTreeholeBtn.addEventListener('click', () => { window.location.href = '/shudong/'; });
    els.shareWeiboBtn.addEventListener('click', shareToWeibo);
    els.shareWechatBtn.addEventListener('click', shareToWeChat);
    els.shareDouyinBtn.addEventListener('click', shareToDouyin);
    els.shareSystemBtn.addEventListener('click', shareSystem);

    // Reward Dialog (Result Screen Only)
    els.openRewardBtn.addEventListener('click', () => {
      renderRewardModal();
      els.rewardDialog.showModal();
    });
    els.rewardSkipBtn.addEventListener('click', () => {
      els.rewardDialog.close();
      showToast(t(CONFIG.reward.skipToast), '#fbbf24');
    });

    // Posters
    els.generatePosterBtn.addEventListener('click', () => openPosterModal('single'));
    els.generateDualPosterBtn.addEventListener('click', () => openPosterModal('dual'));

    document.querySelectorAll('.poster-theme-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.posterTheme = btn.dataset.posterTheme;
        document.querySelectorAll('.poster-theme-pill').forEach((b) => b.classList.toggle('active', b === btn));
        refreshPosterImage();
      });
    });

    els.downloadPosterBtn.addEventListener('click', () => {
      if (!els.posterPreviewImg.src) return;
      const a = document.createElement('a');
      a.href = els.posterPreviewImg.src;
      const suffixName = state.posterMode === 'dual' && state.referrer
        ? `MATCH-${state.result.fullCode}-x-${state.referrer.fullCode}-${state.relationMode}`
        : state.result.fullCode;
      a.download = `MBTI64-${suffixName}-${state.posterTheme}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast(t('已触发下载，微信内请长按海报图片保存到相册'), '#34d399');
    });

    els.sharePosterBtn.addEventListener('click', sharePosterFile);

    // 16 Character Gallery
    els.openGalleryBtn.addEventListener('click', () => {
      const initPlan = state.persona === 'gay' ? 'planB' : 'planA';
      document.querySelectorAll('.gallery-plan-pill').forEach((b) => b.classList.toggle('active', b.dataset.galleryPlan === initPlan));
      renderGalleryGrid(initPlan);
      els.galleryDialog.showModal();
    });
    // Brand pill: tap to scroll back to the top of the landing page.
    els.brandHomeBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    document.querySelectorAll('.gallery-plan-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.gallery-plan-pill').forEach((b) => b.classList.toggle('active', b === btn));
        renderGalleryGrid(btn.dataset.galleryPlan);
      });
    });

    // Keyboard shortcuts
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

  function rerenderCurrentView() {
    if (els.refCodeDialog && els.refCodeDialog.open) renderRefRelationPicker();
    if (state.view === 'quiz') { renderQuestion(); }
    else if (state.view === 'tiebreaker') { renderTieBreaker(); }
    else if (state.view === 'result' && state.result) { renderResultScreen(); }
    else if (state.view === 'landing') {
      renderPersonaAndMode();
      renderCarousel(false);
      renderReferrerBanner();
      checkSavedProgress();
    }
    // 'analyzing' is transient: nothing to re-render; the result renders when ready.
  }

  async function init() {
    const sharedStyles = new URLSearchParams(location.search).has('r') ? loadResultStyles() : null;
    if (window.MBTI_I18N && window.MBTI_I18N.init) {
      try { await window.MBTI_I18N.init(); } catch (e) {}
      window.MBTI_I18N.onChange(function () {
        document.title = `${CONFIG.brandName} · ${t(CONFIG.copy.normalHeroTitle)}`;
        syncPlayback();
        rerenderCurrentView();
      });
    }
    els.brandTitleText.textContent = CONFIG.brandName;
    document.title = `${CONFIG.brandName} · ${t(CONFIG.copy.normalHeroTitle)}`;
    syncPlayback();
    setupDepth();

    // Purge legacy v1/v2/v3 progress so old saves never collide with the randomized 660+ pool engine
    try {
      localStorage.removeItem('mbti64_progress_v1');
      localStorage.removeItem('mbti64_progress_v2');
      localStorage.removeItem('mbti64_progress_v3');
    } catch (e) {}

    loadSavedProfilePrefs();
    applyTheme(state.theme);
    initLikertScale();
    setupCarouselSwipe();
    setupGallerySheet();
    setupDialogLightDismissFallback();
    bindEvents();

    if (sharedStyles) await sharedStyles;
    if (!parseInitialUrl()) {
      renderPersonaAndMode();
      renderCarousel(false);
      renderReferrerBanner();
      checkSavedProgress();
      resetCarouselTimer();
    }
  }

  init();
})();
