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
  const OCC_BANK = window.MBTI_QUESTIONS_OCC || {};
  const ROLE_BANK = window.MBTI_QUESTIONS_ROLE || {};
  const ROLE_LABELS = { top: '1 · 攻', versatile: '0.5 · 互攻', bottom: '0 · 受' };
  const REL_BANK = window.MBTI_QUESTIONS_RELSTATUS || {};
  const FEMALE_BANK = window.MBTI_QUESTIONS_FEMALE || [];
  const MALE_BANK = window.MBTI_QUESTIONS_MALE || [];
  const REL_LABELS = { single: '单身', dating: '恋爱中', married: '已婚', divorced: '离异' };

  const STORAGE_KEY = 'mbti64_progress_v4';
  const PROFILE_KEY = 'mbti64_user_profile_v2';
  const THEME_KEY = 'mbti64_theme';
  const RESULT_STATS_URL = '/shudong/api/stats/result';
  const RESULT_COUNTED_KEY = 'mbti64_result_counted_v1';
  const STATS_RESULTS_URL = '/shudong/api/stats/results';
  const HISTORY_KEY = 'mbti64_history_v1';
  const HISTORY_MAX = 20;
  // Use a question revision per pack, independently of the interface language.
  const INVITE_KEY = 'mbti64_tab_invite_v1';
  const TREEHOLE_ENABLED = CONFIG && CONFIG.treeholeEnabled !== false && (!window.location || window.location.protocol !== 'file:');
  const CLOSE_SCORE = 57;
  const ZH_EDITION = 'zh-scenes-4';
  function savedEdition(saved) {
    // Only the twelve non-tech occupation packs changed since draft 3.
    if (saved.edition === 'zh-scenes-3' && (saved.occId === 'other' || saved.occId === 'tech')) {
      return ZH_EDITION;
    }
    return saved.edition || 'v285';
  }
  function questionEdition() {
    const lang = currentLangCode();
    const pack = window.MBTI_I18N && window.MBTI_I18N[lang];
    return lang === 'zh-CN' ? ZH_EDITION : (pack && pack.meta && pack.meta.questionEdition) || 'v285';
  }
  const ASSET_V = document.currentScript ? new URL(document.currentScript.src).search : '';
  const ARTICLES_URL = 'data/articles.js' + ASSET_V;
  const TYPEDEEP_URL = 'data/type-deep.js' + ASSET_V;
  const ROLEDEEP_URL = 'data/role-deep.js' + ASSET_V;
  const RELDEEP_URL = 'data/relstatus-deep.js' + ASSET_V;
  const SERVICES_URL = 'data/services.js' + ASSET_V;
  const TEAM_KEY = 'mbti64_team_v1';
  const TEAM_MAX = 12;

  // 稀有程度排名（静态样本表；只排 16 基本型，64 分型无单独数据）
  // 美国：1998 年 MBTI 手册全国样本 n=3009，合计 100.3% 系四舍五入
  const US_RANKING = [
    ['INFJ', 1.5], ['ENTJ', 1.8], ['INTJ', 2.1], ['ENFJ', 2.5],
    ['ENTP', 3.2], ['INTP', 3.3], ['ESTP', 4.3], ['INFP', 4.4],
    ['ISTP', 5.4], ['ENFP', 8.1], ['ESFP', 8.5], ['ESTJ', 8.7],
    ['ISFP', 8.8], ['ISTJ', 11.6], ['ESFJ', 12.3], ['ISFJ', 13.8],
  ];
  // 中国：64types / Open Psychometrics IPIP-FFM，n=828，自选样本非全国代表
  const CN_RANKING = [
    ['INFP', 1.9], ['INFJ', 2.5], ['ENTP', 3.9], ['ISFJ', 4.2],
    ['ENTJ', 4.6], ['ENFP', 4.8], ['INTJ', 5.2], ['ISFP', 5.6],
    ['ESFP', 5.7], ['INTP', 6.0], ['ESFJ', 6.5], ['ESTJ', 6.6],
    ['ESTP', 6.6], ['ENFJ', 7.7], ['ISTJ', 12.0], ['ISTP', 16.1],
  ];

  // 非线性笃定权重（强化“完全是/完全反对”核心本能，大幅减少轻微摇摆互相抵消回 50%）
  const LIKERT_OPTIONS = [
    { value: 5,    label: '很像我',     size: 38, color: '#10b981' },
    { value: 2.5,  label: '比较像我',   size: 31, color: '#34d399' },
    { value: 1,    label: '有点像我',   size: 24, color: '#6ee7b7' },
    { value: 0,    label: '居中',       size: 20, color: '#94a3b8' },
    { value: -1,   label: '有点不像我', size: 24, color: '#c4b5fd' },
    { value: -2.5, label: '比较不像我', size: 31, color: '#a78bfa' },
    { value: -5,   label: '很不像我',   size: 38, color: '#8b5cf6' },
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
    role: null, // Gay 版角色：'top' | 'versatile' | 'bottom' | null（只存本机，不上传）
    relStatus: null, // 通用版情感状态：'single' | 'dating' | 'married' | 'divorced' | null（只存本机）
    adultOn: false, // New profiles opt in. Saved preferences and old papers retain their setting.
    mode: '120',
    ageId: '25-34',
    occId: 'other', // 未主动选职业时使用通用场景，已保存的偏好优先。
    agePref: 'any',
    nickname: '',
    referrer: null, // decoded referral object { code, baseType, suffix, fullCode, persona, ageId, occId, nickname }

    view: 'landing',
    heroIdx: 0,
    heroTimer: null,
    toastTimer: null,

    questions: [],
    currentIndex: 0,
    answers: {},
    edition: null,
    paperId: null,
    lastStageId: 1,
    isAdvancing: false,
    navigationTimer: null,
    tbFirstPositive: true,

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
    draftRelation: 'lover',
    dualCompat: null,
    posterMode: 'single', // 'single' | 'dual'
    posterTheme: 'dark',
    articlesCategory: 'all',
    currentArticleId: null,
    currentTypeDetailCode: null,
    practitionerType: null,
    practitionerSuffix: 'AC',
    team: [],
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
      articles: $('view-articles'),
      article: $('view-article'),
      research: $('view-research'),
      history: $('view-history'),
      practitioner: $('view-practitioner'),
      team: $('view-team'),
    },

    // Landing
    brandTitleText: $('brandTitleText'),
    brandHomeBtn: $('brandHomeBtn'),
    openGalleryBtn: $('openGalleryBtn'),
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
    tfReview: $('tfReview'),
    tfReviewBody: $('tfReviewBody'),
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
    openHistoryFromResultBtn: $('openHistoryFromResultBtn'),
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
    roleGroup: $('roleGroup'),
    roleGrid: $('roleGrid'),
    relGroup: $('relGroup'),
    relGrid: $('relGrid'),
    adultToggleGrid: $('adultToggleGrid'),
    confirmStartQuizBtn: $('confirmStartQuizBtn'),
    occDialog: $('occDialog'),
    occGrid: $('occGrid'),
    refCodeDialog: $('refCodeDialog'),
    refCodeInput: $('refCodeInput'),
    refRelGrid: $('refRelGrid'),
    refNicknameInput: $('refNicknameInput'),
    refErrorText: $('refErrorText'),
    confirmRefCodeBtn: $('confirmRefCodeBtn'),

    // Type deep archive (result page)
    typeDeepCard: $('typeDeepCard'),
    typeDeepCodeChip: $('typeDeepCodeChip'),
    typeDeepQuoteText: $('typeDeepQuoteText'),
    typeDeepQuoteAuthor: $('typeDeepQuoteAuthor'),
    typeDeepDesc: $('typeDeepDesc'),
    typeDeepCareers: $('typeDeepCareers'),
    typeDeepRelations: $('typeDeepRelations'),
    typeDeepFigures: $('typeDeepFigures'),

    // Role deep archive (result page, Gay + role only)
    roleDeepCard: $('roleDeepCard'),
    roleDeepHeading: $('roleDeepHeading'),
    roleDeepStyle: $('roleDeepStyle'),
    roleDeepStrength: $('roleDeepStrength'),
    roleDeepBlindspot: $('roleDeepBlindspot'),
    roleDeepAdvice: $('roleDeepAdvice'),

    // Poster & Gallery Dialogs
    posterDialog: $('posterDialog'),
    posterDialogTitle: $('posterDialogTitle'),
    posterLoading: $('posterLoading'),
    posterPreviewImg: $('posterPreviewImg'),
    downloadPosterBtn: $('downloadPosterBtn'),
    sharePosterBtn: $('sharePosterBtn'),
    galleryDialog: $('galleryDialog'),
    galleryGrid: $('galleryGrid'),

    // Type detail dialog (from gallery)
    typeDetailDialog: $('typeDetailDialog'),
    typeDetailTitle: $('typeDetailTitle'),
    typeDetailSub: $('typeDetailSub'),
    typeDetailImg: $('typeDetailImg'),
    typeDetailQuoteText: $('typeDetailQuoteText'),
    typeDetailQuoteAuthor: $('typeDetailQuoteAuthor'),
    typeDetailDesc: $('typeDetailDesc'),
    typeDetailCareers: $('typeDetailCareers'),
    typeDetailRelations: $('typeDetailRelations'),
    typeDetailFigures: $('typeDetailFigures'),
    typeDetailTestBtn: $('typeDetailTestBtn'),

    // Articles / Research / History views
    openArticlesBtn: $('openArticlesBtn'),
    openHistoryBtn: $('openHistoryBtn'),
    openResearchBtn: $('openResearchBtn'),
    articlesBackHomeBtn: $('articlesBackHomeBtn'),
    articlesCatChips: $('articlesCatChips'),
    articlesCountLine: $('articlesCountLine'),
    articlesList: $('articlesList'),
    articleBackBtn: $('articleBackBtn'),
    articleDetail: $('articleDetail'),
    articleCatName: $('articleCatName'),
    articleTitle: $('articleTitle'),
    articleSummary: $('articleSummary'),
    articleQuoteText: $('articleQuoteText'),
    articleQuoteAuthor: $('articleQuoteAuthor'),
    articleBody: $('articleBody'),
    articlePrevBtn: $('articlePrevBtn'),
    articleNextBtn: $('articleNextBtn'),
    researchBackHomeBtn: $('researchBackHomeBtn'),
    researchLiveCount: $('researchLiveCount'),
    researchUsTable: $('researchUsTable'),
    researchCnTable: $('researchCnTable'),
    historyBackHomeBtn: $('historyBackHomeBtn'),
    historyEmpty: $('historyEmpty'),
    historyList: $('historyList'),
    clearHistoryBtn: $('clearHistoryBtn'),

    // Services (practitioner report / team assessment)
    openServicesBtn: $('openServicesBtn'),
    servicesMenu: $('servicesMenu'),
    practitionerBackHomeBtn: $('practitionerBackHomeBtn'),
    practTypeChips: $('practTypeChips'),
    practSuffixChips: $('practSuffixChips'),
    practEmpty: $('practEmpty'),
    practReport: $('practReport'),
    copyPractReportBtn: $('copyPractReportBtn'),
    teamBackHomeBtn: $('teamBackHomeBtn'),
    teamNickInput: $('teamNickInput'),
    teamTypeSelect: $('teamTypeSelect'),
    teamSuffixSelect: $('teamSuffixSelect'),
    teamAddBtn: $('teamAddBtn'),
    teamCountLine: $('teamCountLine'),
    teamMemberList: $('teamMemberList'),
    teamEmpty: $('teamEmpty'),
    teamResults: $('teamResults'),
    teamPortrait: $('teamPortrait'),
    teamDistBars: $('teamDistBars'),
    teamTypeChips: $('teamTypeChips'),
    teamStrengths: $('teamStrengths'),
    teamBlindSpots: $('teamBlindSpots'),
    teamPairs: $('teamPairs'),
    teamMembers: $('teamMembers'),
    copyTeamBtn: $('copyTeamBtn'),
    clearTeamBtn: $('clearTeamBtn'),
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
        link.href = 'css/result.css' + ASSET_V;
        const timer = setTimeout(() => link.onerror(), 10000);
        link.onload = () => { clearTimeout(timer); resolve(); };
        link.onerror = () => {
          clearTimeout(timer);
          link.remove();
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
    if (nextView !== 'result') resetTfReview();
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
      if (p.role && ROLE_LABELS[p.role]) state.role = p.role;
      if (p.relStatus && REL_LABELS[p.relStatus]) state.relStatus = p.relStatus;
      if (typeof p.adultOn === 'boolean') state.adultOn = p.adultOn;
    } catch (e) {}
  }

  function saveProfilePrefs() {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify({
        ageId: state.ageId,
        occId: state.occId,
        agePref: state.agePref,
        nickname: state.nickname,
        role: state.role,
        relStatus: state.relStatus,
        adultOn: state.adultOn,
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
  function isSimplifiedChinese() {
    return currentLangCode() === 'zh-CN';
  }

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
    if (isSimplifiedChinese()) {
      els.heroTitle.textContent = '你的 64 型人格';
      els.heroSubtitle.textContent = '从日常选择，看你在六个维度上的偏好';
      els.personaHint.textContent = state.persona === 'gay' ? 'Plan B' : 'Plan A';
    }
  }

  function renderCarousel(animate = false) {
    const isGay = state.persona === 'gay';
    const plan = isGay ? 'planB' : 'planA';
    const list = isGay ? HERO_ROSTER.gay : HERO_ROSTER.normal;
    const len = list.length;
    state.heroIdx = ((state.heroIdx % len) + len) % len;

    const curr = list[state.heroIdx];
    const profile = PROFILES.types[curr.code];

    const apply = () => {
      els.heroAvatarImg.src = getAssetPath(plan, curr.code);
      els.heroAvatarImg.alt = `${curr.code} ${profile.name}`;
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
        });
        els.carouselDots.appendChild(dot);
      }
      dot.setAttribute('aria-pressed', String(i === state.heroIdx));
      dot.setAttribute('aria-label', t('查看 ${item.code}', { 'item.code': item.code }));
    });
  }

  // Manual by default: no background movement or carousel downloads.
  function setupCarouselSwipe() {
    let startX = 0;
    let deltaX = 0;
    let dragHeld = false;
    let suppressClick = false;

    els.carouselStage.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      suppressClick = false;
      startX = e.clientX;
      deltaX = 0;
      dragHeld = true;
      if (!e.target.closest('button')) {
        try { els.carouselStage.setPointerCapture(e.pointerId); } catch (_) {}
      }
    });
    els.carouselStage.addEventListener('pointermove', (e) => {
      if (!dragHeld) return;
      deltaX = e.clientX - startX;
    });
    const endDrag = () => {
      if (!dragHeld) return;
      dragHeld = false;
      if (Math.abs(deltaX) > 36) {
        state.heroIdx += deltaX < 0 ? 1 : -1;
        renderCarousel(true);
        // Swallow the click that follows a drag (e.g. landing on a peek card).
        suppressClick = true;
        setTimeout(() => { suppressClick = false; }, 350);
      }
    };
    els.carouselStage.addEventListener('pointerup', endDrag);
    els.carouselStage.addEventListener('pointercancel', () => {
      dragHeld = false;
    });
    els.carouselStage.addEventListener('click', (e) => {
      if (suppressClick) {
        e.preventDefault();
        e.stopPropagation();
        suppressClick = false;
      }
    }, true);
  }

  // ==================== 18+ PROFILE & OCCUPATION SHEETS ====================
  function renderProfileDialogUI() {
    const previous = document.activeElement;
    const group = previous && previous.closest('#profileDialog [role="radiogroup"]');
    const focusIndex = group ? Array.from(group.children).indexOf(previous) : -1;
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

    // Gay 版二级菜单：1 / 0.5 / 0 角色（选填，可再点一次取消；只存本机）
    if (els.roleGroup && els.roleGrid) {
      els.roleGroup.classList.toggle('hidden', state.persona !== 'gay');
      els.roleGrid.innerHTML = '';
      Object.keys(ROLE_LABELS).forEach((rid) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pref-chip-btn role-chip-btn';
        btn.setAttribute('role', 'radio');
        btn.setAttribute('aria-checked', String(state.role === rid));
        btn.textContent = t(ROLE_LABELS[rid]);
        btn.addEventListener('click', () => {
          state.role = state.role === rid ? null : rid;
          renderProfileDialogUI();
        });
        els.roleGrid.appendChild(btn);
      });
    }

    // 通用版二级菜单：情感状态（与 Gay 角色菜单互斥显示，选填可取消）
    if (els.relGroup && els.relGrid) {
      els.relGroup.classList.toggle('hidden', state.persona === 'gay');
      els.relGrid.innerHTML = '';
      Object.keys(REL_LABELS).forEach((rid) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pref-chip-btn role-chip-btn';
        btn.setAttribute('role', 'radio');
        btn.setAttribute('aria-checked', String(state.relStatus === rid));
        btn.textContent = t(REL_LABELS[rid]);
        btn.addEventListener('click', () => {
          state.relStatus = state.relStatus === rid ? null : rid;
          renderProfileDialogUI();
        });
        els.relGrid.appendChild(btn);
      });
    }

    // 关闭成人话题后，成人题配额为 0，深度剖析照常展示。
    if (els.adultToggleGrid) {
      els.adultToggleGrid.innerHTML = '';
      [['开启', true], ['关闭', false]].forEach(([label, val]) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pref-chip-btn role-chip-btn';
        btn.setAttribute('role', 'radio');
        btn.setAttribute('aria-checked', String(state.adultOn === val));
        btn.textContent = t(label);
        btn.addEventListener('click', () => {
          state.adultOn = val;
          renderProfileDialogUI();
        });
        els.adultToggleGrid.appendChild(btn);
      });
    }

    if (group && group.children[focusIndex]) group.children[focusIndex].focus({ preventScroll: true });
    if (!els.profileDialog.open) {
      els.nicknameInput.value = state.nickname || '';
      $('extraProfile').open = !!(state.nickname || state.role || state.relStatus || state.agePref !== 'any');
      els.profileDialog.querySelector('.dialog-sheet').scrollTop = 0;
    }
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

  // ==================== STRATIFIED RANDOM SAMPLER (2064+ POOL + EXACT 16/8 ADULT QUOTA) ====================
  function shuffleArray(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function getMasterPool(persona, ageId, occId, role, relStatus) {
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
    // 职业题包精准投喂：只并入所选职业对应 persona 的题包（拷贝并打标记，
    // 不污染源数据）；other 或无题包时不并入，组卷退回纯通用逻辑。
    const occPack = (occId && OCC_BANK[modeKey] && OCC_BANK[modeKey][occId]) || [];
    const adaptedOcc = occPack.map((q) => ({ ...q, isAgeAdapted: false, isOccupation: true }));
    // 角色题包：仅 Gay 版且已选角色时并入对应角色题（拷贝打标记）
    const rolePack = (isGay && role && ROLE_BANK[role]) || [];
    const relPack = (!isGay && relStatus && REL_BANK[relStatus]) || [];
    const adaptedRole = rolePack.concat(relPack).map((q) => ({ ...q, isAgeAdapted: false, isRole: true }));
    // 女性专属成人题包：仅 persona=female 并入（拷贝打标记），male/gay 不并入
    const adaptedFemale = persona === 'female'
      ? FEMALE_BANK.map((q) => ({ ...q, isAgeAdapted: false, isFemale: true }))
      : [];
    // 男性专属成人题包：仅 persona=male 并入（拷贝打标记），female/gay 不并入
    const adaptedMale = persona === 'male'
      ? MALE_BANK.map((q) => ({ ...q, isAgeAdapted: false, isMale: true }))
      : [];
    return adaptedBase.concat(adaptedExtra, adaptedOcc, adaptedRole, adaptedFemale, adaptedMale);
  }

  function buildQuestionSet(persona, mode, ageId, savedQuestionIds = null, occId = null, role = null, relStatus = null, adultOn = true) {
    const masterPool = getMasterPool(persona, ageId, occId, role, relStatus);

    // 若从断点续答恢复，按上次随机抽好的题目 ID 序列精确还原
    if (savedQuestionIds !== null) {
      const byId = new Map(masterPool.map((q) => [q.id, q]));
      const restored = savedQuestionIds.map((id) => byId.get(id)).filter(Boolean);
      const expectedTotal = mode === '60' ? 60 : 120;
      if (savedQuestionIds.length !== expectedTotal || restored.length !== expectedTotal ||
          new Set(savedQuestionIds).size !== expectedTotal ||
          (!adultOn && restored.some((q) => q.adult))) {
        throw new Error('Cannot restore original paper');
      }
      return restored;
    }

    const dimsOrder = ['EI', 'SN', 'TF', 'JP', 'AO', 'HC'];
    const isQuick = mode === '60';
    const targetPerPole = isQuick ? 5 : 10; // 每维正反向各 5（60题）或各 10（120题）
    const targetAdult = adultOn === false ? 0 : (isQuick ? 8 : 16); // 成人配额：60题=8、120题=16；开关关闭时为 0

    // 1. 分层随机抽取精确数量的成人/亲密话题（尽量覆盖不同维度且平衡正反）
    // 选了角色时，成人配额至少一半优先从角色题包抽（60 题 ≥4、120 题 ≥8）
    const pickedAdults = [];
    const adultBucketCounts = {};
    const roleTarget = ((persona === 'gay' && role && ROLE_BANK[role]) || (persona !== 'gay' && relStatus && REL_BANK[relStatus])) ? Math.ceil(targetAdult / 2) : 0;

    // 先按来源平分方向配额，再在六维中轮流取题。两个池独立抽取，
    // 共用每桶上限，避免快速版两次都从正向开始。
    function pickAdults(candidates, count) {
      for (const dir of [1, -1]) {
        const buckets = dimsOrder.map((dim) => ({
          key: dim + '_' + dir,
          items: shuffleArray(candidates.filter((q) => q.dir === dir && q.dim === dim)),
        }));
        let need = count / 2;
        while (need > 0) {
          const available = buckets.filter(({ key, items }) => items.length && (adultBucketCounts[key] || 0) < 2);
          if (!available.length) throw new Error('Incomplete adult question pack');
          for (const { key, items } of shuffleArray(available)) {
            pickedAdults.push(items.pop());
            adultBucketCounts[key] = (adultBucketCounts[key] || 0) + 1;
            if (--need === 0) break;
          }
        }
      }
    }

    if (targetAdult) {
      const adultPool = masterPool.filter((q) => q.adult && !q.isOccupation);
      if (roleTarget) pickAdults(adultPool.filter((q) => q.isRole), roleTarget);
      pickAdults(adultPool.filter((q) => !q.isRole), targetAdult - roleTarget);
    }

    // 2. 为 12 个 (dim, dir) 桶随机抽取其余非成人题，严格保证每维正反向 1:1 配平
    const finalBuckets = {};
    dimsOrder.forEach((dim) => {
      [1, -1].forEach((dir) => {
        const key = `${dim}_${dir}`;
        const chosenAdult = pickedAdults.filter((q) => q.dim === dim && q.dir === dir);
        const remainingNeed = targetPerPole - chosenAdult.length;

        const nonAdultCandidates = masterPool.filter((q) => !q.adult && q.dim === dim && q.dir === dir);
        // 职业题定额：60 题每桶 2 道（共 24）、120 题每桶 4 道（共 48）；
        // 未选行业时走通用题。已选行业若缺包，在返回前拒绝残卷。
        const occCandidates = shuffleArray(nonAdultCandidates.filter((q) => q.isOccupation));
        const occQuota = Math.min(occCandidates.length, isQuick ? 2 : 4, remainingNeed);
        const pickedOcc = occCandidates.slice(0, occQuota);
        const restNeed = remainingNeed - occQuota;

        const ageCandidates = shuffleArray(nonAdultCandidates.filter((q) => q.isAgeAdapted && !q.isOccupation));
        const generalCandidates = shuffleArray(nonAdultCandidates.filter((q) => !q.isAgeAdapted && !q.isOccupation));

        // 18-24 / 35+ 优先保留 1-2 道年龄专属题，其余全部从大题库随机抽选
        const ageQuota = Math.min(ageCandidates.length, isQuick ? 1 : 2, restNeed);
        const pickedNonAdult = [
          ...pickedOcc,
          ...ageCandidates.slice(0, ageQuota),
          ...shuffleArray([...ageCandidates.slice(ageQuota), ...generalCandidates]).slice(0, restNeed - ageQuota),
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

    const length = Number(mode);
    const occCount = occId && occId !== 'other' ? length * 0.4 : 0;
    if (assembled.length !== length || new Set(assembled.map((q) => q.id)).size !== length ||
        assembled.filter((q) => q.isOccupation).length !== occCount ||
        assembled.filter((q) => q.adult).length !== targetAdult) {
      throw new Error('Incomplete question set');
    }
    return assembled;
  }

  // 切语言时题目要跟着变：开测时题目是从题库抄出来的副本，i18n 只改题库
  // 原件，副本里的中文不会自己变。这里按 id 从当前题库重新取一份，
  // 顺序、进度、已答答案（按题目 id 存）都不动。
  function refreshQuestionTexts() {
    if (!state.questions || state.questions.length === 0) return;
    const pool = getMasterPool(state.persona, state.ageId, state.occId, state.role, state.relStatus, state.adultOn);
    const byId = new Map(pool.map((q) => [q.id, q]));
    state.questions = state.questions.map((q) => byId.get(q.id) || q);
  }

  // Only one transition owns the cursor, including the outgoing card animation.
  function scheduleMove(fn, delay) {
    clearTimeout(state.navigationTimer);
    state.navigationTimer = setTimeout(fn, delay);
  }

  function cancelMove() {
    clearTimeout(state.navigationTimer);
    state.isAdvancing = state.isTbAdvancing = false;
    els.questionCard.classList.remove('anim-out-left', 'anim-out-right');
    els.tbCard.classList.remove('anim-out');
  }

  function readProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return saved && Object.keys(saved.answers || {}).length ? saved : null;
    } catch (e) { return null; }
  }

  // Other people's details stay in this tab, separate from our own saved answers.
  // A pending invitation is attached to the next paper that is started or resumed.
  function rememberInvite(paperId = null) {
    try {
      const ref = state.referrer;
      if (!ref) { sessionStorage.removeItem(INVITE_KEY); return; }
      sessionStorage.setItem(INVITE_KEY, JSON.stringify({
        paperId, code: ref.code, nickname: ref.nickname,
        scores: scoreString(ref), relation: state.relationMode,
      }));
    } catch (e) {}
  }

  function restoreInvite(saved) {
    if (state.referrer) return;
    try {
      const item = JSON.parse(sessionStorage.getItem(INVITE_KEY));
      if (!item || (item.paperId && (!saved || saved.paperId !== item.paperId))) return;
      const ref = MM.decodeReferralCode(item.code, CONFIG, item.nickname);
      if (!ref) return;
      const scores = readScores(item.scores, ref.fullCode);
      if (scores) ref.scores = scores;
      state.referrer = ref;
      if (MM.RELATION_MODES.some((m) => m.id === item.relation)) state.relationMode = item.relation;
    } catch (e) {}
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        paperId: state.paperId,
        persona: state.persona,
        mode: state.mode,
        ageId: state.ageId,
        occId: state.occId,
        role: state.role,
        relStatus: state.relStatus,
        adultOn: state.adultOn,
        agePref: state.agePref,
        nickname: state.nickname,
        edition: state.edition,
        questionIds: state.questions.map((q) => q.id),
        currentIndex: state.currentIndex,
        answers: state.answers,
        tbAnswers: state.tbAnswers,
        tbFirstPositive: state.tbFirstPositive,
        updatedAt: Date.now(),
      }));
      rememberInvite(state.paperId);
    } catch (e) {}
  }

  function clearProgress() {
    try { sessionStorage.removeItem(INVITE_KEY); } catch (e) {}
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
    els.resumeBanner.classList.add('hidden');
  }

  function checkSavedProgress() {
    try {
      els.resumeBanner.classList.add('hidden');
      const saved = readProgress();
      if (!saved) return;
      const answeredCount = Object.keys(saved.answers || {}).length;
      const total = saved.mode === '60' ? 60 : 120;
      if (answeredCount > 0 && answeredCount <= total) {
        const modeLabel = saved.persona === 'gay' ? t('Gay 彩蛋版') : t('常规版');
        els.resumeText.textContent = t('未完成进度（${modeLabel} · ${answeredCount}/${total} 题）', { 'modeLabel': modeLabel, 'answeredCount': answeredCount, 'total': total });
        if (savedEdition(saved) !== questionEdition()) {
          els.resumeText.textContent += t(' · 题目已更新，继续会沿用旧答案。建议重新开始。');
        }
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

    cancelMove();
    if (resumeData) restoreInvite(resumeData);
    state.paperId = (resumeData && resumeData.paperId) || Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
    state.edition = resumeData ? savedEdition(resumeData) : questionEdition();
    state.tbFirstPositive = resumeData && typeof resumeData.tbFirstPositive === 'boolean'
      ? resumeData.tbFirstPositive : Math.random() < 0.5;
    if (resumeData) {
      if (!Array.isArray(resumeData.questionIds)) throw new Error('Missing paper');
      state.persona = resumeData.persona || 'male';
      state.mode = resumeData.mode || '120';
      state.ageId = resumeData.ageId || state.ageId;
      state.occId = resumeData.occId || state.occId;
      state.role = (resumeData.role && ROLE_LABELS[resumeData.role]) ? resumeData.role : null;
      state.relStatus = (resumeData.relStatus && REL_LABELS[resumeData.relStatus]) ? resumeData.relStatus : null;
      state.adultOn = typeof resumeData.adultOn === 'boolean' ? resumeData.adultOn : true;
      state.agePref = resumeData.agePref || state.agePref;
      state.nickname = resumeData.nickname || '';
      state.questions = buildQuestionSet(state.persona, state.mode, state.ageId, resumeData.questionIds || null, state.occId, state.role, state.relStatus, state.adultOn);
      state.answers = {};
      for (const q of state.questions) {
        const value = (resumeData.answers || {})[q.id];
        if (LIKERT_OPTIONS.some((o) => o.value === value)) state.answers[q.id] = value;
      }
      const gap = state.questions.findIndex((q) => state.answers[q.id] === undefined);
      state.currentIndex = gap < 0 ? state.questions.length - 1 : gap;
      renderPersonaAndMode();
    } else {
      state.questions = buildQuestionSet(state.persona, state.mode, state.ageId, null, state.occId, state.role, state.relStatus, state.adultOn);
      state.answers = {};
      state.currentIndex = 0;
      // Replace a previous paper atomically with the first saved answer, never on opening.
    }

    rememberInvite(resumeData ? state.paperId : null);
    state.lastStageId = getStageInfo(state.currentIndex, state.questions.length).id;
    renderMilestones();
    if (resumeData && state.questions.every((q) => state.answers[q.id] !== undefined)) {
      finishQuiz(resumeData.tbAnswers);
      return;
    }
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
    LIKERT_OPTIONS.forEach((opt, index) => {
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
      const tick = document.createElement('span');
      tick.className = 'scale-tick';
      tick.setAttribute('aria-hidden', 'true');
      tick.textContent = String(index + 1);
      btn.appendChild(tick);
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
      els.quizStageTitle.textContent = isSimplifiedChinese() ? '第 ' + stage.id + ' / 5 组' : t(stage.title);
      els.quizCounter.textContent = `${state.currentIndex + 1} / ${total}`;
      els.questionTag.textContent = state.questions[state.currentIndex].tag;
      els.questionModeChip.textContent = `${ageLabel} · ${state.mode === '60' ? t('快速版') : t('精准版')}`;
      if (isSimplifiedChinese()) els.questionModeChip.textContent = state.mode + ' 题';
      els.questionText.textContent = state.questions[state.currentIndex].text;

      const pct = (state.currentIndex / total) * 100;
      els.quizProgressFill.style.transform = `scaleX(${Math.max(2, pct) / 100})`;

      const stageIdx = stage.id - 1;
      els.progressMilestones.querySelectorAll('.milestone-dot').forEach((d, i) => {
        d.classList.toggle('reached', i <= stageIdx);
      });

      const currentVal = state.answers[q.id];
      const hasAnswer = currentVal !== undefined;
      els.likertScale.querySelectorAll('.likert-option').forEach((btn, i) => {
        btn.setAttribute('aria-label', t(LIKERT_OPTIONS[i].label));
        const isSel = hasAnswer && Number(btn.dataset.val) === currentVal;
        btn.setAttribute('aria-checked', String(isSel));
      });

      if (hasAnswer) {
        const found = LIKERT_OPTIONS.find((o) => o.value === currentVal);
        els.likertSelectedLabel.textContent = t('已选：${found.label}', { 'found.label': t(found.label) });
        els.likertSelectedLabel.classList.add('active');
      } else {
        els.likertSelectedLabel.textContent = isSimplifiedChinese() ? '这句话有多像平时的你？' : t('选一个最像你的程度');
        els.likertSelectedLabel.classList.remove('active');
      }

      els.prevQuestionBtn.disabled = state.currentIndex === 0;
      els.nextQuestionBtn.disabled = !hasAnswer;
      els.nextQuestionBtn.textContent = state.currentIndex === total - 1 ? t('完成主测') : t('下一题 →');

      if (stage.id > state.lastStageId && !isSimplifiedChinese()) {
        state.lastStageId = stage.id;
        showToast(t('进入 ${stage.title}', { 'stage.title': t(stage.title) }), '#34d399');
      }
    };

    if (direction && !reducedMotion.matches) {
      const cls = direction === 'next' ? 'anim-out-left' : 'anim-out-right';
      state.isAdvancing = true;
      els.questionCard.classList.add(cls);
      scheduleMove(() => {
        state.isAdvancing = false;
        updateDOM();
        els.questionCard.classList.remove(cls);
      }, 150);
    } else {
      updateDOM();
    }
  }

  function handleSelectAnswer(opt) {
    if (state.isAdvancing || state.view !== 'quiz') return;
    const q = state.questions[state.currentIndex];
    if (state.edition !== questionEdition()) state.edition = 'mixed';
    state.answers[q.id] = opt.value;
    saveProgress();

    els.likertScale.querySelectorAll('.likert-option').forEach((btn) => {
      btn.setAttribute('aria-checked', String(Number(btn.dataset.val) === opt.value));
    });
    els.likertSelectedLabel.textContent = t('已选：${opt.label}', { 'opt.label': t(opt.label) });
    els.likertSelectedLabel.classList.add('active');
    els.nextQuestionBtn.disabled = false;

    state.isAdvancing = true;
    scheduleMove(() => {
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
      const ans = state.answers[q.id] === undefined ? 0 : state.answers[q.id];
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
    const { dims, totals, maxPossible, prelimPct } = computeBaseDimStats();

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
      if (dominantPct <= CLOSE_SCORE) {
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
      prelimPct: Object.fromEntries(dims.map(d => [d, totals[d] === 0 ? 50 : prelimPct[d]])),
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

  function finishQuiz(savedPicks = state.tbAnswers) {
    const gap = state.questions.findIndex((q) => state.answers[q.id] === undefined);
    if (gap !== -1) {
      state.currentIndex = gap;
      renderQuestion();
      return;
    }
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
        state.tbAnswers = {};
        for (const { id } of queue) {
          const pick = (savedPicks || {})[id];
          if (pick === 1 || pick === -1) state.tbAnswers[id] = pick;
        }
        state.tbIndex = queue.findIndex(({ id }) => !state.tbAnswers[id]);
        if (state.tbIndex < 0) {
          finalizeAndShowResult();
          return;
        }
        saveProgress();

        switchView('tiebreaker');
        renderTieBreaker();
        if (!isSimplifiedChinese()) showToast(t('🎯 触发 ${queue.length} 题边缘维度定型校准', { 'queue.length': queue.length }), '#34d399');
        return;
      }
    }

    // 全部 6 维高置信度清晰明确，直接进入揭晓
    state.ambiguousDims = [];
    state.tieBreakerQueue = [];
    finalizeAndShowResult();
  }

  // Keep the original option/pole pairs. Alternate presentation within each
  // three-item block, and preserve the starting side through reloads.
  function displayedChoices(item) {
    const swap = (state.tbIndex % 2 === 0) !== state.tbFirstPositive;
    return swap ? [item.optionB, item.optionA] : [item.optionA, item.optionB];
  }

  function renderTieBreaker(animate = false) {
    const item = state.tieBreakerQueue[state.tbIndex];
    const total = state.tieBreakerQueue.length;
    if (!item) return;
    els.tbIntroText.textContent = t('有 ${dims} 个维度的选择比较接近。再看 ${count} 个场景，选更像你的回应。', {
      dims: state.ambiguousDims.length, count: total,
    });

    const updateDOM = () => {
      els.tbCounter.textContent = `${state.tbIndex + 1} / ${total}`;
      els.tbProgressFill.style.transform = `scaleX(${Math.max(0.06, state.tbIndex / total)})`;
      els.tbDimBadge.textContent = TIEBREAKERS.dimNames[item.dim] || item.dim;
      els.tbTagChip.textContent = item.tag;
      els.tbPromptText.textContent = item.prompt;

      const [first, second] = displayedChoices(item);
      els.tbOptATitle.textContent = first.title;
      els.tbOptADesc.textContent = first.desc;
      els.tbOptBTitle.textContent = second.title;
      els.tbOptBDesc.textContent = second.desc;

      const picked = state.tbAnswers[item.id];
      els.tbOptABtn.setAttribute('aria-checked', String(picked === first.pole));
      els.tbOptBBtn.setAttribute('aria-checked', String(picked === second.pole));
      els.tbPrevBtn.disabled = state.tbIndex === 0;
    };

    if (animate && !reducedMotion.matches) {
      state.isTbAdvancing = true;
      els.tbCard.classList.add('anim-out');
      scheduleMove(() => {
        state.isTbAdvancing = false;
        updateDOM();
        els.tbCard.classList.remove('anim-out');
      }, 150);
    } else {
      updateDOM();
    }
  }

  function handleTieBreakerPick(pole) {
    if (state.isTbAdvancing || state.view !== 'tiebreaker') return;
    const item = state.tieBreakerQueue[state.tbIndex];
    if (state.edition !== questionEdition()) state.edition = 'mixed';
    state.tbAnswers[item.id] = pole;
    saveProgress();
    const [first, second] = displayedChoices(item);

    els.tbOptABtn.setAttribute('aria-checked', String(pole === first.pole));
    els.tbOptBBtn.setAttribute('aria-checked', String(pole === second.pole));

    state.isTbAdvancing = true;
    scheduleMove(() => {
      state.isTbAdvancing = false;
      // A revised main answer can add an earlier dimension ahead of saved picks.
      const next = state.tieBreakerQueue.findIndex(({ id }) => !state.tbAnswers[id]);
      if (next !== -1) {
        state.tbIndex = next;
        renderTieBreaker(true);
      } else {
        finalizeAndShowResult();
      }
    }, 240);
  }

  // 匿名结果计数：每次测完只发分型代码（如 INFP-OH），不带任何个人信息；
  // 失败静默丢弃，绝不影响结果页；同一次测试只计一次（重测会重新计数）。
  function recordResultCount(code) {
    if (!TREEHOLE_ENABLED || !code || !/^[EI][NS][TF][JP]-[AO][HC]$/.test(code)) return;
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
    state.result = computeResult();
    clearProgress();
    saveHistoryEntry(state.result);
    recordResultCount(state.result.fullCode);
    state.resultPlanOverride = null;
    loadResultStyles();
    switchView('analyzing');

    setTimeout(() => {
      renderResultScreen();
      switchView('result');
      if (!isSimplifiedChinese()) showToast(t('已精准锁定你的 ${state.result.fullCode} 完整报告 ✨', { 'state.result.fullCode': state.result.fullCode }), PROFILES.groups[PROFILES.types[state.result.baseType].group].accent);
    }, 1450);
  }

  // ==================== RESULT SCREEN RENDERING ====================
  function renderResultScreen() {
    const res = state.result;
    if (!res) return;

    renderLocalComparison(res);
    resetTfReview();
    els.tfReview.hidden = !canReviewTf(res);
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
    els.resultNameLine.textContent = nickPrefix + base.name;
    els.resultSuffixChip.title = suffixCopy.badge;
    els.resultTagline.textContent = copy.tagline;
    els.resultQuote.textContent = `“${copy.quote}”`;
    els.resultTestMeta.textContent = res.illustrative || !res.mode ? '' : res.mode === '60' ? t('快速 60 题版') : t('完整 120 题版');
    $('posterDock').classList.toggle('hidden', !!res.illustrative);
    els.shareDouyinBtn.classList.toggle('hidden', !!res.illustrative);

    // Age + Occupation chips
    els.resultProfileChips.classList.toggle('hidden', !!res.incompleteProfile);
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

    // Scores are absent for incomplete legacy links. Never invent percentages.
    const countLabel = res.tbCount ? t('含 ') + res.tbCount + t(' 道补充题。') + ' ' : '';
    els.calibrationBanner.textContent = res.illustrative
      ? t('这份报告没有完整的六维分数，仅显示分型。')
      : countLabel + t('百分比表示这次作答的倾向强度，不代表准确率或人群排名。');
    const barSpecs = !res.scores ? [] : [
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
      // Width is the left pole's displayed percentage, not distance to 50.
      const row = document.createElement('div');
      row.className = 'dim-row';
      row.innerHTML = `
        <div class="dim-row-labels">
          <span class="dim-side ${leftDom ? 'dominant' : ''}">${spec.left} <strong>${spec.leftPct}%</strong></span>
          <span class="dim-side ${!leftDom ? 'dominant' : ''}"><strong>${rightPct}%</strong> ${spec.right}</span>
        </div>
        <div class="dim-bar-track">
          <div class="dim-bar-fill" style="width: ${spec.leftPct}%"></div>
          <div class="dim-bar-midline"></div>
        </div>
      `;
      if (res.prelimPct && res.tbDims && res.tbDims.includes(spec.dim)) {
        const initial = res.prelimPct[spec.dim];
        const pair = spec.dim === 'SN' ? 'NS' : spec.dim;
        const label = pct => pct === 50 ? t('两边持平') :
          (pct > 50 ? pair[0] : pair[1]) + ' ' + Math.max(pct, 100 - pct) + '%';
        const detail = document.createElement('div');
        detail.className = 'dim-followup';
        detail.textContent = t('主测 ') + label(initial) + t(' → 追问后 ') + label(spec.leftPct);
        row.appendChild(detail);
      }
      els.dimensionsList.appendChild(row);
    });

    const detectedBal = barSpecs.filter((s) => balancedSet.has(s.dim) || Math.max(s.leftPct, 100 - s.leftPct) <= CLOSE_SCORE);
    if (detectedBal.length > 0) {
      const near = detectedBal.map((spec) => spec.dim.split('').join('/')).join(MBTI_I18N.listSep());
      els.balancedNote.textContent = near + t(' 两侧接近。换个场景或过段时间再测，字母可能变化。');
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

    // A type-only link has no basis for personal career or age suggestions.
    $('matchmakerCard').classList.toggle('hidden', !!res.incompleteProfile);
    if (!res.incompleteProfile) renderMatchmakerSection();

    // Render Type Deep Archive (quote + careers + 4-mode relations + figures)
    renderResultTypeDeep();
    renderResultRoleDeep();

    // Reward card visibility (strictly on Result page only!)
    els.rewardCardBanner.classList.toggle('hidden', !CONFIG.reward.enabled);
  }

  function renderRefRelationPicker() {
    if (!els.refRelGrid || !MM.RELATION_MODES) return;
    els.refRelGrid.setAttribute('aria-label', t('选择双人关系模式'));
    els.refRelGrid.textContent = '';
    MM.RELATION_MODES.forEach((mode) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rel-pick-btn';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(state.draftRelation === mode.id));
      btn.style.setProperty('--pick-accent', mode.accent);
      const iconSpan = document.createElement('span');
      iconSpan.setAttribute('aria-hidden', 'true');
      iconSpan.textContent = mode.icon;
      const textSpan = document.createElement('span');
      textSpan.textContent = t(mode.label);
      btn.appendChild(iconSpan);
      btn.appendChild(textSpan);
      btn.addEventListener('click', () => {
        state.draftRelation = mode.id;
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
      els.dualRelTabs.textContent = '';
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
    els.dualSubBars.textContent = '';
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
      els.dualOtherDimsGrid.textContent = '';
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
      els.dualStrengthsList.textContent = '';
      (compat.strengths || []).forEach((line) => {
        const li = document.createElement('li');
        li.textContent = line;
        els.dualStrengthsList.appendChild(li);
      });
    }
    if (els.dualWeaknessesList) {
      els.dualWeaknessesList.textContent = '';
      (compat.weaknesses || []).forEach((line) => {
        const li = document.createElement('li');
        li.textContent = line;
        els.dualWeaknessesList.appendChild(li);
      });
    }
    if (els.dualActivitiesList) {
      els.dualActivitiesList.textContent = '';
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
      els.dualFutureList.textContent = '';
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
    $('matchHeading').textContent = t('看看你和哪些类型更合拍');
    $('matchIntro').textContent = t('按预设规则给出三个交流话题。无需先分享。');
    $('matchButtonLabel').textContent = t('查看匹配建议');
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
    els.mmIdealAge.textContent = !res.agePref ? t('这条记录没有保存年龄偏好。') : report.idealAgeText;
    els.mmMindsetTip.innerHTML = report.mindsetTip.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    els.mmCautionText.textContent = t('代表类型 ${report.cautionType}（${report.cautionName}）：${report.cautionReason}', { 'report.cautionType': report.cautionType, 'report.cautionName': report.cautionName, 'report.cautionReason': report.cautionReason });

    els.mmInnerContent.classList.toggle('locked', !state.mmUnlocked);
    els.mmInnerContent.setAttribute('aria-hidden', String(!state.mmUnlocked));
    els.mmLockVeil.classList.toggle('unlocked', state.mmUnlocked);
    els.unlockMatchmakerBtn.disabled = state.mmUnlocked;
    els.mmLockVeil.setAttribute('aria-hidden', String(state.mmUnlocked));
  }

  // ==================== SHARE LINKS & REFERRAL URLS ====================
  function getBaseUrl() {
    if (CONFIG.shareUrl) return CONFIG.shareUrl;
    if (location.protocol === 'file:') return 'https://64mbti.top/';
    return window.location.origin + window.location.pathname;
  }

  const SCORE_PAIRS = ['EI', 'NS', 'TF', 'JP', 'AO', 'HC'];
  function readScores(raw, code) {
    if (typeof raw !== 'string' || !/^\d{1,2}(?:-\d{1,2}){5}$/.test(raw)) return null;
    const values = raw.split('-').map(Number);
    const letters = (code || '').replace('-', '');
    const scores = {};
    for (const [i, pair] of SCORE_PAIRS.entries()) {
      const value = values[i];
      if (value < 1 || value > 99 || (letters[i] && value !== 50 && pair[value > 50 ? 0 : 1] !== letters[i])) return null;
      scores[pair[0]] = value;
      scores[pair[1]] = 100 - value;
    }
    return scores;
  }

  function scoreString(res) {
    return !res || res.illustrative || !res.scores ? '' : SCORE_PAIRS.map(pair => res.scores[pair[0]]).join('-');
  }

  function buildInviteUrl() {
    const res = state.result;
    const params = new URLSearchParams({ ref: res.myRefCode, rel: state.relationMode });
    const scores = scoreString(res);
    if (scores) params.set('rs', scores);
    if (res.nickname) params.set('rn', res.nickname);
    return `${getBaseUrl()}#${params.toString()}`;
  }

  function buildShareResultUrl() {
    const res = state.result;
    const params = new URLSearchParams({ r: res.fullCode });
    if (!res.incompleteProfile) {
      params.set('p', res.persona);
      params.set('a', res.ageId);
      params.set('o', res.occId);
    }
    if (res.mode && !res.illustrative) params.set('m', res.mode);
    const scores = scoreString(res);
    if (scores) params.set('s', scores);
    if (res.nickname) params.set('n', res.nickname);
    return `${getBaseUrl()}#${params.toString()}`;
  }

  async function copyInviteBundle() {
    const res = state.result;
    const base = PROFILES.types[res.baseType];
    const url = buildInviteUrl();
    const who = res.nickname ? t('我是 ${res.nickname}，', { 'res.nickname': res.nickname }) : '';
    const msg = state.isSharedView ? `${res.fullCode} · ${res.myRefCode} · ${url}` : t('${who}刚测出我的 MBTI 64 型是 ${res.fullCode}（${base.name}）✨ 推荐码：${res.myRefCode}，点开测测你和我有多配 👉 ${url}', { 'who': who, 'res.fullCode': res.fullCode, 'base.name': base.name, 'res.myRefCode': res.myRefCode, 'url': url });

    try {
      await navigator.clipboard.writeText(msg);
      showToast(t('已复制专属邀请文案，发给好友即可测双人契合度！'), '#34d399');
    } catch (e) {
      window.prompt(t('请长按复制'), msg);
    }

  }

  // ==================== ONE-CLICK SHARE (RESULT PAGE) ====================
  // Honest limits: no web page can post directly into Douyin/WeChat without
  // their official platform apps. Weibo has a real web share URL (one click).
  // WeChat/Douyin go through the phone's system share sheet (navigator.share,
  // which lists WeChat/Douyin as targets) or the poster PNG download.
  function buildShareText() {
    const res = state.result;
    if (state.isSharedView) return `${res.fullCode} · ${buildShareResultUrl()}`;
    const base = PROFILES.types[res.baseType];
    const who = res.nickname ? t('我是 ${res.nickname}，', { 'res.nickname': res.nickname }) : '';
    return t('${who}刚测出我的 MBTI 64 型是 ${res.fullCode}（${base.name}）✨ 点开测测你是哪型 👉 ${buildShareResultUrl()}', { 'who': who, 'res.fullCode': res.fullCode, 'base.name': base.name, 'buildShareResultUrl()': buildShareResultUrl() });
  }

  function shareToWeibo() {
    const shareUrl = buildShareResultUrl();
    const url = `https://service.weibo.com/share/share.php?url=${encodeURIComponent(shareUrl)}&title=${encodeURIComponent(buildShareText().replace(shareUrl, '').trim())}`;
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
        await navigator.share({ title: t('我的 MBTI 64 型结果'), text: text.replace(url, '').trim(), url });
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
    if (navigator.canShare && navigator.share && typeof File === 'function') {
      try {
        const file = dataUrlToFile(els.posterPreviewImg.src, filename);
        if (!navigator.canShare({ files: [file] })) throw new Error('File sharing unavailable');
        await navigator.share({ files: [file], title: els.posterDialogTitle.textContent });
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    els.downloadPosterBtn.click();
    showToast(t('当前浏览器不支持直接分享图片，已改为下载，保存后去抖音 / 微信发'), '#fbbf24');
  }

  function readShareParams() {
    // Fragments stay out of ordinary HTTP request URLs. Accept pre-2.8.6 links.
    const hash = new URLSearchParams(window.location.hash.slice(1));
    return hash.has('r') || hash.has('ref') ? hash : new URLSearchParams(window.location.search);
  }

  // Consume invitation parameters once. Keep unrelated query keys and anchors intact.
  function clearShareAddress() {
    try {
      const url = new URL(window.location.href);
      const hash = new URLSearchParams(url.hash.slice(1));
      if (hash.has('r') || hash.has('ref')) url.hash = '';
      if (url.searchParams.has('r') || url.searchParams.has('ref')) {
        for (const key of ['r','p','m','a','o','s','n','ref','rs','rel','rn']) url.searchParams.delete(key);
      }
      if (url.href !== window.location.href) window.history.replaceState({}, '', url.href);
    } catch (e) {}
  }

  function parseInitialUrl() {
    const params = readShareParams();

    // 1. Check incoming Referrer invite (?ref=ENTP-AC-G10&rs=78-82-64-32-74-30&rn=林风&rel=friend)
    const relParam = params.get('rel');
    if (relParam && ['lover', 'crush', 'friend', 'work'].includes(relParam)) {
      state.relationMode = relParam;
    }
    const refParam = params.get('ref');
    if (refParam) {
      const decoded = MM.decodeReferralCode(refParam, CONFIG, params.get('rn') || '');
      if (decoded) {
        const scores = readScores(params.get('rs'), decoded.fullCode);
        if (scores) decoded.scores = scores;
        state.referrer = decoded;
        rememberInvite();
        if (!params.has('r')) clearShareAddress();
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
      const mode = ['60', '120'].includes(params.get('m')) ? params.get('m') : null;
      const ageId = CONFIG.ageGroups.some((g) => g.id === params.get('a')) ? params.get('a') : '25-34';
      const occId = CONFIG.occupations.some((o) => o.id === params.get('o')) ? params.get('o') : 'other';
      const nickname = (params.get('n') || '').slice(0, 8);
      const scores = readScores(params.get('s'), r);
      const incompleteProfile = !['male', 'female', 'gay'].includes(p) ||
        ageId !== params.get('a') || occId !== params.get('o');

      state.persona = persona;
      if (mode) state.mode = mode;
      // Keep the visitor’s saved profile separate from the sender’s result.
      state.isSharedView = true;
      state.result = {
        baseType, suffix, fullCode: r, persona, mode, ageId, occId, illustrative: !scores, incompleteProfile, agePref: null, nickname, scores,
      };
      state.result.myRefCode = incompleteProfile ? r : MM.encodeReferralCode(state.result, CONFIG);
      renderResultScreen();
      switchView('result');
      return true;
    }
    restoreInvite(readProgress());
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
        script.src = 'js/poster.js' + ASSET_V;
        const timer = setTimeout(() => script.onerror(), 12000);
        script.onload = () => {
          clearTimeout(timer);
          if (window.MBTI_POSTER) resolve();
          else reject(new Error('Poster renderer missing'));
        };
        script.onerror = () => { clearTimeout(timer); script.remove(); reject(new Error('Poster unavailable')); };
        document.head.appendChild(script);
      }).catch((err) => {
        posterScript = null; // Allow a retry after a transient load failure.
        throw err;
      });
    }
    return posterScript;
  }

  async function openPosterModal(posterMode = 'single') {
    if (!state.result || (posterMode === 'single' && state.result.illustrative)) return;
    state.posterMode = posterMode;
    state.posterTheme = state.theme;
    els.posterDialogTitle.textContent = posterMode === 'dual' ? t('双人同框契合度海报') : t('你的 64 型杂志海报');
    document.querySelectorAll('.poster-theme-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.posterTheme === state.posterTheme);
    });
    if (!els.posterDialog.open) els.posterDialog.showModal();
    await refreshPosterImage();
  }

  async function refreshPosterImage() {
    const request = ++posterRequest;
    els.posterLoading.textContent = t('正在以 3× Retina 精度绘制高清海报…');
    els.posterLoading.classList.remove('hidden');
    els.downloadPosterBtn.disabled = els.sharePosterBtn.disabled = true;
    els.posterPreviewImg.removeAttribute('src');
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
      els.posterLoading.textContent = t('海报生成失败，请检查网络后重新打开。');
    }
  }

  function renderGalleryGrid(plan) {
    els.galleryGrid.innerHTML = '';
    ALL_CODES.forEach((code) => {
      const p = PROFILES.types[code];
      const item = document.createElement('div');
      item.className = 'gallery-item';
      item.tabIndex = 0;
      item.setAttribute('role', 'button');
      item.setAttribute('aria-label', `${code} ${p.name}`);
      item.innerHTML = `
        <img src="${getAssetPath(plan, code)}" alt="${code} ${p.name}" loading="lazy" decoding="async" />
        <div class="gallery-item-code">${code}</div>
        <div class="gallery-item-name">${p.name} · ${p.nickname}</div>
      `;
      const openDetail = () => {
        els.galleryDialog.close();
        openTypeDetail(code, plan);
      };
      item.addEventListener('click', openDetail);
      item.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(); }
      });
      els.galleryGrid.appendChild(item);
    });
  }

  // ==================== ARTICLES / RESEARCH / HISTORY (v2.7 stage 2) ====================
  // Articles & type-deep data ship per language: zh-CN uses the default files,
  // the other eight languages load data/articles.<lang>.js / data/type-deep.<lang>.js
  // which define window.MBTI_ARTICLES_<CODE> / window.MBTI_TYPE_DEEP_<CODE>.
  // Category names/descriptions come from the data files themselves.
  const CONTENT_LANG_SUFFIX = {
    'zh-TW': 'ZH_TW', ja: 'JA', ko: 'KO', en: 'EN',
    fr: 'FR', de: 'DE', pt: 'PT', es: 'ES',
  };

  function currentLangCode() {
    try {
      const l = window.MBTI_I18N && window.MBTI_I18N.getLang ? window.MBTI_I18N.getLang() : 'zh-CN';
      return typeof l === 'string' && l ? l : 'zh-CN';
    } catch (e) { return 'zh-CN'; }
  }

  function articlesGlobalFor(lang) {
    return lang === 'zh-CN' ? 'MBTI_ARTICLES' : 'MBTI_ARTICLES_' + (CONTENT_LANG_SUFFIX[lang] || lang.replace('-', '_').toUpperCase());
  }

  function typeDeepGlobalFor(lang) {
    return lang === 'zh-CN' ? 'MBTI_TYPE_DEEP' : 'MBTI_TYPE_DEEP_' + (CONTENT_LANG_SUFFIX[lang] || lang.replace('-', '_').toUpperCase());
  }

  function articlesUrlFor(lang) {
    return lang === 'zh-CN' ? ARTICLES_URL : 'data/articles.' + lang + '.js' + ASSET_V;
  }

  function typeDeepUrlFor(lang) {
    return lang === 'zh-CN' ? TYPEDEEP_URL : 'data/type-deep.' + lang + '.js' + ASSET_V;
  }

  // Current-language data accessors: prefer the active language, fall back to zh-CN.
  function getArticlesData() {
    return window[articlesGlobalFor(currentLangCode())] || window.MBTI_ARTICLES || null;
  }

  function getTypeDeepData() {
    return window[typeDeepGlobalFor(currentLangCode())] || window.MBTI_TYPE_DEEP || null;
  }

  // One in-flight <script> load per URL; a failed load is forgotten so it can retry.
  const scriptLoadCache = {};
  function loadScriptOnce(src) {
    if (scriptLoadCache[src]) return scriptLoadCache[src];
    const p = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      const timer = setTimeout(() => script.onerror(), 12000);
      script.onload = () => { clearTimeout(timer); resolve(); };
      script.onerror = () => {
        clearTimeout(timer);
        script.remove();
        delete scriptLoadCache[src];
        reject(new Error('script load failed: ' + src));
      };
      document.head.appendChild(script);
    });
    scriptLoadCache[src] = p;
    return p;
  }

  async function loadArticlesData() {
    const lang = currentLangCode();
    if (window[articlesGlobalFor(lang)]) return;
    try { await loadScriptOnce(articlesUrlFor(lang)); } catch (e) { /* fall through to zh-CN fallback */ }
    if (window[articlesGlobalFor(lang)]) return;
    if (lang === 'zh-CN') throw new Error('articles data missing');
    await loadScriptOnce(ARTICLES_URL);
    if (!window.MBTI_ARTICLES) throw new Error('articles data missing');
  }

  async function loadTypeDeepData() {
    const lang = currentLangCode();
    if (window[typeDeepGlobalFor(lang)]) return;
    try { await loadScriptOnce(typeDeepUrlFor(lang)); } catch (e) { /* fall through to zh-CN fallback */ }
    if (window[typeDeepGlobalFor(lang)]) return;
    if (lang === 'zh-CN') throw new Error('type-deep data missing');
    await loadScriptOnce(TYPEDEEP_URL);
    if (!window.MBTI_TYPE_DEEP) throw new Error('type-deep data missing');
  }

  function roleDeepGlobalFor(lang) {
    return lang === 'zh-CN' ? 'MBTI_ROLE_DEEP' : 'MBTI_ROLE_DEEP_' + (CONTENT_LANG_SUFFIX[lang] || lang.replace('-', '_').toUpperCase());
  }

  function roleDeepUrlFor(lang) {
    return lang === 'zh-CN' ? ROLEDEEP_URL : 'data/role-deep.' + lang + '.js' + ASSET_V;
  }

  function getRoleDeepData() {
    return window[roleDeepGlobalFor(currentLangCode())] || window.MBTI_ROLE_DEEP || null;
  }

  async function loadRoleDeepData() {
    const lang = currentLangCode();
    if (window[roleDeepGlobalFor(lang)]) return;
    try { await loadScriptOnce(roleDeepUrlFor(lang)); } catch (e) { /* fall through to zh-CN fallback */ }
    if (window[roleDeepGlobalFor(lang)]) return;
    if (lang === 'zh-CN') throw new Error('role-deep data missing');
    await loadScriptOnce(ROLEDEEP_URL);
    if (!window.MBTI_ROLE_DEEP) throw new Error('role-deep data missing');
  }

  function relDeepGlobalFor(lang) {
    return lang === 'zh-CN' ? 'MBTI_RELSTATUS_DEEP' : 'MBTI_RELSTATUS_DEEP_' + (CONTENT_LANG_SUFFIX[lang] || lang.replace('-', '_').toUpperCase());
  }

  function relDeepUrlFor(lang) {
    return lang === 'zh-CN' ? RELDEEP_URL : 'data/relstatus-deep.' + lang + '.js' + ASSET_V;
  }

  function getRelDeepData() {
    return window[relDeepGlobalFor(currentLangCode())] || window.MBTI_RELSTATUS_DEEP || null;
  }

  async function loadRelDeepData() {
    const lang = currentLangCode();
    if (window[relDeepGlobalFor(lang)]) return;
    try { await loadScriptOnce(relDeepUrlFor(lang)); } catch (e) { /* fall through to zh-CN fallback */ }
    if (window[relDeepGlobalFor(lang)]) return;
    if (lang === 'zh-CN') throw new Error('relstatus-deep data missing');
    await loadScriptOnce(RELDEEP_URL);
    if (!window.MBTI_RELSTATUS_DEEP) throw new Error('relstatus-deep data missing');
  }

  // (Re)load the data files for the active language; used after a language switch.
  function reloadLocalizedData() {
    const work = [];
    if (state.view === 'articles' || state.view === 'article') work.push(loadArticlesData());
    if (state.view === 'practitioner' || state.view === 'team') work.push(loadServicesData());
    if (state.view === 'result' || els.typeDetailDialog.open) work.push(loadTypeDeepData());
    if (state.view === 'result' && !state.isSharedView) {
      if (state.persona === 'gay' && state.role) work.push(loadRoleDeepData());
      if (state.persona !== 'gay' && state.relStatus) work.push(loadRelDeepData());
    }
    return Promise.all(work.map((task) => task.catch(() => {})));
  }

  function goLanding() {
    if (state.isSharedView) clearShareAddress();
    state.isSharedView = false;
    switchView('landing');
    checkSavedProgress();
    renderPersonaAndMode();
    renderCarousel(false);
    renderReferrerBanner();
  }

  // ---------- Articles ----------
  function openArticles() {
    loadResultStyles();
    switchView('articles');
    loadArticlesData().then(renderArticlesList).catch(renderArticlesList);
  }

  function renderArticlesList() {
    const data = getArticlesData();
    if (!data) return;
    const cats = data.categories || [];
    els.articlesCatChips.innerHTML = '';
    const allChip = document.createElement('button');
    allChip.type = 'button';
    allChip.className = 'cat-chip';
    allChip.setAttribute('aria-pressed', String(state.articlesCategory === 'all'));
    allChip.textContent = t('全部');
    allChip.addEventListener('click', () => { state.articlesCategory = 'all'; renderArticlesList(); });
    els.articlesCatChips.appendChild(allChip);
    cats.forEach((cat) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'cat-chip';
      chip.setAttribute('aria-pressed', String(state.articlesCategory === cat.id));
      chip.textContent = cat.name;
      chip.addEventListener('click', () => { state.articlesCategory = cat.id; renderArticlesList(); });
      els.articlesCatChips.appendChild(chip);
    });

    const list = data.articles.filter((a) => state.articlesCategory === 'all' || a.category === state.articlesCategory);
    els.articlesCountLine.textContent = t('共 ${count} 篇文章', { count: list.length });
    els.articlesList.innerHTML = '';
    list.forEach((art) => {
      const cat = cats.find((c) => c.id === art.category);
      const card = document.createElement('article');
      card.className = 'article-card';
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      const tag = document.createElement('span');
      tag.className = 'article-card-tag';
      tag.textContent = cat ? cat.name : '';
      const title = document.createElement('h2');
      title.className = 'article-card-title';
      title.textContent = art.title;
      const summary = document.createElement('p');
      summary.className = 'article-card-summary';
      summary.textContent = art.summary;
      card.appendChild(tag);
      card.appendChild(title);
      card.appendChild(summary);
      const open = () => openArticle(art.id);
      card.addEventListener('click', open);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
      });
      els.articlesList.appendChild(card);
    });
  }

  function openArticle(id) {
    state.currentArticleId = id;
    switchView('article');
    loadArticlesData().then(renderArticleDetail).catch(renderArticleDetail);
  }

  function renderArticleDetail() {
    const data = getArticlesData();
    const art = data && data.articles.find((a) => a.id === state.currentArticleId);
    if (!art) {
      els.articleTitle.textContent = t('这篇文章找不到了');
      els.articleSummary.textContent = '';
      els.articleQuoteText.textContent = '';
      els.articleQuoteAuthor.textContent = '';
      els.articleBody.innerHTML = '';
      els.articleCatName.textContent = '';
      els.articlePrevBtn.disabled = true;
      els.articleNextBtn.disabled = true;
      return;
    }
    const cat = (data.categories || []).find((c) => c.id === art.category);
    els.articleCatName.textContent = cat ? cat.name : '';
    els.articleTitle.textContent = art.title;
    els.articleSummary.textContent = art.summary;
    els.articleQuoteText.textContent = art.quote && art.quote.text ? `“${art.quote.text}”` : '';
    els.articleQuoteAuthor.textContent = art.quote && art.quote.author ? `—— ${art.quote.author}` : '';
    els.articleBody.innerHTML = '';
    (art.body || []).forEach((para) => {
      const p = document.createElement('p');
      p.textContent = para;
      els.articleBody.appendChild(p);
    });
    const idx = data.articles.findIndex((a) => a.id === art.id);
    els.articlePrevBtn.disabled = idx <= 0;
    els.articleNextBtn.disabled = idx < 0 || idx >= data.articles.length - 1;
    els.articlePrevBtn.dataset.targetId = idx > 0 ? data.articles[idx - 1].id : '';
    els.articleNextBtn.dataset.targetId = idx >= 0 && idx < data.articles.length - 1 ? data.articles[idx + 1].id : '';
  }

  // ---------- Services ----------
  // Services data ships per language, same pattern as articles/type-deep:
  // zh-CN uses data/services.js, the other eight load data/services.<lang>.js
  // which define window.MBTI_SERVICES_<CODE>. Suffix notes come from the
  // active language's data file, never hardcoded Chinese.
  function servicesGlobalFor(lang) {
    return lang === 'zh-CN' ? 'MBTI_SERVICES' : 'MBTI_SERVICES_' + (CONTENT_LANG_SUFFIX[lang] || lang.replace('-', '_').toUpperCase());
  }

  function servicesUrlFor(lang) {
    return lang === 'zh-CN' ? SERVICES_URL : 'data/services.' + lang + '.js' + ASSET_V;
  }

  // Current-language data accessor: prefer the active language, fall back to zh-CN.
  function getServicesData() {
    return window[servicesGlobalFor(currentLangCode())] || window.MBTI_SERVICES || null;
  }

  async function loadServicesData() {
    const lang = currentLangCode();
    if (window[servicesGlobalFor(lang)]) return;
    try { await loadScriptOnce(servicesUrlFor(lang)); } catch (e) { /* fall through to zh-CN fallback */ }
    if (window[servicesGlobalFor(lang)]) return;
    if (lang === 'zh-CN') throw new Error('services data missing');
    await loadScriptOnce(SERVICES_URL);
    if (!window.MBTI_SERVICES) throw new Error('services data missing');
  }

  // Services menu: place it under the Services button with JS-measured
  // geometry. Pure CSS anchoring (absolute + right:0 inside the relative
  // wrap) renders at the top-left of the screen on some phone WebViews, so
  // measure the button rect at open time and place the menu explicitly,
  // then read the menu rect back once and correct for any containing-block
  // offset (the rect check makes the placement self-correcting no matter
  // which ancestor ends up being the containing block).
  function placeServicesMenu() {
    var menu = els.servicesMenu, btn = els.openServicesBtn;
    if (!menu || !btn) return;
    var vw = document.documentElement.clientWidth || window.innerWidth;
    var width = Math.min(320, vw - 32);
    var btnRect = btn.getBoundingClientRect();
    var targetRight = Math.min(btnRect.right, vw - 8);
    var targetLeft = Math.max(8, targetRight - width);
    var targetTop = btnRect.bottom + 8;
    menu.style.width = width + 'px';
    menu.style.right = 'auto';
    menu.style.left = targetLeft + 'px';
    menu.style.top = targetTop + 'px';
    var r = menu.getBoundingClientRect();
    if (Math.abs(r.left - targetLeft) > 1 || Math.abs(r.top - targetTop) > 1) {
      menu.style.left = (targetLeft + (targetLeft - r.left)) + 'px';
      menu.style.top = (targetTop + (targetTop - r.top)) + 'px';
    }
  }

  function setServicesMenu(open) {
    if (!els.servicesMenu || !els.openServicesBtn) return;
    if (open && window.MBTI_I18N && typeof window.MBTI_I18N.closeAllLangMenus === 'function') {
      window.MBTI_I18N.closeAllLangMenus();
    }
    els.servicesMenu.classList.toggle('hidden', !open);
    els.openServicesBtn.setAttribute('aria-expanded', String(open));
    if (open) {
      placeServicesMenu();
    } else {
      els.servicesMenu.style.left = '';
      els.servicesMenu.style.top = '';
      els.servicesMenu.style.width = '';
      els.servicesMenu.style.right = '';
    }
  }

  function toggleServicesMenu() {
    setServicesMenu(els.servicesMenu.classList.contains('hidden'));
  }

  async function copyText(text, okMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(okMsg, '#34d399');
      return;
    } catch (e) { /* fall through to textarea fallback */ }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); showToast(okMsg, '#34d399'); }
    catch (e2) { showToast(t('复制失败，请长按手动复制'), '#f87171'); }
    ta.remove();
  }

  // ---- Practitioner report ----
  function openPractitioner() {
    loadResultStyles();
    setServicesMenu(false);
    switchView('practitioner');
    renderPractPicker();
    loadServicesData().then(renderPractReport).catch(renderPractReport);
  }

  function renderPractPicker() {
    els.practTypeChips.innerHTML = '';
    Object.keys(PROFILES.types).forEach((code) => {
      const prof = PROFILES.types[code];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'type-pick-btn';
      btn.setAttribute('aria-pressed', String(state.practitionerType === code));
      const dot = document.createElement('span');
      dot.className = 'type-pick-dot';
      dot.style.background = PROFILES.groups[prof.group].accent;
      const label = document.createElement('span');
      label.textContent = `${code} · ${prof.name}`;
      btn.appendChild(dot);
      btn.appendChild(label);
      btn.addEventListener('click', () => {
        state.practitionerType = code;
        renderPractPicker();
        loadServicesData().then(renderPractReport).catch(renderPractReport);
      });
      els.practTypeChips.appendChild(btn);
    });
    els.practSuffixChips.innerHTML = '';
    Object.keys(PROFILES.suffixes).forEach((suf) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'cat-chip';
      chip.setAttribute('aria-pressed', String(state.practitionerSuffix === suf));
      chip.textContent = `${suf} · ${PROFILES.suffixes[suf].short}`;
      chip.addEventListener('click', () => {
        state.practitionerSuffix = suf;
        renderPractPicker();
        renderPractReport();
      });
      els.practSuffixChips.appendChild(chip);
    });
  }

  function practSection(title, text) {
    const sec = document.createElement('section');
    sec.className = 'page-card';
    const h = document.createElement('h2');
    h.className = 'page-card-title';
    h.textContent = title;
    const p = document.createElement('p');
    p.className = 'page-card-text';
    p.textContent = text;
    sec.appendChild(h);
    sec.appendChild(p);
    return sec;
  }

  function renderPractReport() {
    const data = getServicesData();
    const code = state.practitionerType;
    if (!code || !data || !data.types[code]) {
      els.practEmpty.classList.remove('hidden');
      els.practReport.classList.add('hidden');
      els.practReport.innerHTML = '';
      els.copyPractReportBtn.disabled = true;
      return;
    }
    const rep = data.types[code];
    const prof = PROFILES.types[code];
    const suf = PROFILES.suffixes[state.practitionerSuffix];
    els.practEmpty.classList.add('hidden');
    els.practReport.classList.remove('hidden');
    els.practReport.innerHTML = '';

    const head = document.createElement('section');
    head.className = 'page-card pract-head';
    const img = document.createElement('img');
    img.className = 'pract-avatar';
    img.src = getAssetPath('planA', code);
    img.alt = `${code} ${prof.name}`;
    const title = document.createElement('h2');
    title.className = 'page-card-title';
    title.textContent = `${code} · ${prof.name}（${state.practitionerSuffix} · ${suf.short}）`;
    const one = document.createElement('p');
    one.className = 'page-card-text pract-oneline';
    one.textContent = rep.oneLine;
    head.appendChild(img);
    head.appendChild(title);
    head.appendChild(one);
    els.practReport.appendChild(head);

    els.practReport.appendChild(practSection(t('沟通方式'), rep.communication));
    els.practReport.appendChild(practSection(t('压力信号'), rep.stress));
    els.practReport.appendChild(practSection(t('激励方式'), rep.motivation));
    els.practReport.appendChild(practSection(t('合作建议'), rep.collaboration));
    els.practReport.appendChild(practSection(t('适合场景'), rep.scenes));

    const sufSec = document.createElement('section');
    sufSec.className = 'page-card';
    const sufH = document.createElement('h2');
    sufH.className = 'page-card-title';
    sufH.textContent = t('后缀微调：') + state.practitionerSuffix;
    sufSec.appendChild(sufH);
    [state.practitionerSuffix[0], state.practitionerSuffix[1]].forEach((pole) => {
      const p = document.createElement('p');
      p.className = 'page-card-text';
      p.textContent = data.suffixes[pole];
      sufSec.appendChild(p);
    });
    els.practReport.appendChild(sufSec);

    els.practReport.appendChild(practSection(t('照向你自己的那面镜子'), rep.mirror));

    els.copyPractReportBtn.disabled = false;
  }

  function practReportText() {
    const data = getServicesData();
    const code = state.practitionerType;
    if (!code || !data || !data.types[code]) return '';
    const rep = data.types[code];
    const prof = PROFILES.types[code];
    return [
      `【${t('从业者报告')} · ${code} ${prof.name}（${state.practitionerSuffix}）】`,
      rep.oneLine,
      '',
      `${t('沟通方式')}：${rep.communication}`,
      '',
      `${t('压力信号')}：${rep.stress}`,
      '',
      `${t('激励方式')}：${rep.motivation}`,
      '',
      `${t('合作建议')}：${rep.collaboration}`,
      '',
      `${t('适合场景')}：${rep.scenes}`,
      '',
      `${t('后缀微调：')}${state.practitionerSuffix}`,
      data.suffixes[state.practitionerSuffix[0]],
      data.suffixes[state.practitionerSuffix[1]],
      '',
      `${t('照向你自己的那面镜子')}：${rep.mirror}`,
      '',
      '—— MBTI 64 · https://64mbti.top/',
    ].join('\n');
  }

  // ---- Team assessment ----
  function teamPerson(code) {
    return { baseType: code.slice(0, 4), suffix: code.slice(5), occId: 'other', ageId: 'adult', persona: 'normal' };
  }

  function isValidTeamCode(code) {
    return typeof code === 'string' && /^[A-Z]{4}-[A-Z]{2}$/.test(code)
      && !!PROFILES.types[code.slice(0, 4)] && !!PROFILES.suffixes[code.slice(5)];
  }

  function loadTeam() {
    try {
      const raw = JSON.parse(localStorage.getItem(TEAM_KEY) || '[]');
      state.team = Array.isArray(raw) ? raw.filter((m) => m && isValidTeamCode(m.code)).slice(0, TEAM_MAX) : [];
    } catch (e) { state.team = []; }
  }

  function saveTeam() {
    try { localStorage.setItem(TEAM_KEY, JSON.stringify(state.team)); } catch (e) {}
  }

  function openTeam() {
    loadResultStyles();
    setServicesMenu(false);
    switchView('team');
    loadTeam();
    renderTeamForm();
    renderTeam();
  }

  function renderTeamForm() {
    function populate(select, options) {
      const previous = select.value;
      select.textContent = '';
      for (const [key, label] of options) {
        const opt = document.createElement('option');
        opt.value = key;
        opt.textContent = `${key} · ${label}`;
        select.appendChild(opt);
      }
      if (previous && options.some(([key]) => key === previous)) select.value = previous;
    }
    populate(els.teamTypeSelect, Object.entries(PROFILES.types).map(([key, item]) => [key, item.name]));
    populate(els.teamSuffixSelect, Object.entries(PROFILES.suffixes).map(([key, item]) => [key, item.short]));
  }

  function addTeamMember() {
    if (state.team.length >= TEAM_MAX) {
      showToast(t('团队最多 ${max} 人', { max: TEAM_MAX }), '#f87171');
      return;
    }
    const nick = (els.teamNickInput.value || '').trim();
    const code = `${els.teamTypeSelect.value}-${els.teamSuffixSelect.value}`;
    if (!isValidTeamCode(code)) return;
    state.team.push({ nick: nick || code, code });
    els.teamNickInput.value = '';
    saveTeam();
    renderTeam();
  }

  function removeTeamMember(idx) {
    state.team.splice(idx, 1);
    saveTeam();
    renderTeam();
  }

  // Pure computation: everything here derives from the member list only.
  // LIST_SEP is the ideographic comma 、 written as an escape so the i18n
  // key extractor (which treats every bare CJK literal as a runtime key)
  // does not pick up a stray punctuation key.
  const LIST_SEP = String.fromCharCode(0x3001); // 、
  function computeTeamAssessment(members) {
    const total = members.length;
    const groupCount = { NT: 0, NF: 0, SJ: 0, SP: 0 };
    const typeCount = {};
    let aCount = 0;
    let hCount = 0;
    members.forEach((m) => {
      const base = m.code.slice(0, 4);
      const suf = m.code.slice(5);
      groupCount[PROFILES.types[base].group] += 1;
      typeCount[base] = (typeCount[base] || 0) + 1;
      if (suf[0] === 'A') aCount += 1;
      if (suf[1] === 'H') hCount += 1;
    });
    const oCount = total - aCount;
    const cCount = total - hCount;
    const groupsPresent = Object.keys(groupCount).filter((g) => groupCount[g] > 0);
    const distinctTypes = Object.keys(typeCount).length;
    const topGroup = Object.keys(groupCount).sort((a, b) => groupCount[b] - groupCount[a])[0];

    const strengths = [];
    if (groupCount.NT >= 2) strengths.push(t('推演与规划：团队里有 ${n} 位分析家，遇到复杂问题，有人能把局面拆开、看到三步之后。', { n: groupCount.NT }));
    if (groupCount.NF >= 2) strengths.push(t('共情与愿景：团队里有 ${n} 位外交家，有人能接住情绪、讲清“为什么做”。', { n: groupCount.NF }));
    if (groupCount.SJ >= 2) strengths.push(t('落地与秩序：团队里有 ${n} 位守护者，计划有人盯、细节有人守、答应的事能兑现。', { n: groupCount.SJ }));
    if (groupCount.SP >= 2) strengths.push(t('应变与执行：团队里有 ${n} 位探险家，突发状况来了，有人能立刻上手解决。', { n: groupCount.SP }));
    if (distinctTypes >= 5) strengths.push(t('视角够宽：${n} 种类型，同一个问题能从好几个角度看，不容易一条路走到黑。', { n: distinctTypes }));
    if (groupsPresent.length === 4) strengths.push(t('四组齐全：分析、外交、守护、探险都在，团队没有明显的视角死角。'));
    if (aCount >= oCount + 2) strengths.push(t('拍板快：果断的人占多数，定了的事能立刻动起来。'));
    if (hCount >= Math.ceil(total / 2)) strengths.push(t('氛围暖：温暖的人占一半以上，团队里有人兜底情绪。'));
    if (!strengths.length) strengths.push(t('这个团队人还不多，优势要等更多人进来才看得出来。'));

    const blindSpots = [];
    if (groupCount.NT === 0) blindSpots.push(t('缺长远推演：没有分析家，遇到复杂问题容易只看眼前，少有人问“三年后会怎样”。'));
    if (groupCount.NF === 0) blindSpots.push(t('缺意义感与共情：没有外交家，团队容易只谈 KPI、不谈人，累了也没人接住。'));
    if (groupCount.SJ === 0) blindSpots.push(t('缺落地与秩序：没有守护者，计划容易停在纸面上，细节没人盯、承诺容易落空。'));
    if (groupCount.SP === 0) blindSpots.push(t('缺临场应变：没有探险家，突发状况来了容易手忙脚乱，没人能立刻顶上去。'));
    if (total > 0 && groupCount[topGroup] / total >= 0.6) {
      blindSpots.push(t('视角单一：${group}占了 ${pct}%，团队看问题容易只有一个角度。', { group: PROFILES.groups[topGroup].name, pct: Math.round((groupCount[topGroup] / total) * 100) }));
    }
    if (oCount > aCount) blindSpots.push(t('难拍板：纠结的人比果断的人多，决定容易拖，拖久了会磨掉热情。'));
    if (cCount >= Math.ceil(total * 0.7)) blindSpots.push(t('偏冷：高冷的人占多数，团队里可能没人主动暖场，误会容易攒着不说。'));
    Object.keys(typeCount).forEach((code) => {
      if (typeCount[code] >= 3) blindSpots.push(t('同型扎堆：${code} 有 ${n} 位，优点会放大，短板也会放大。', { code, n: typeCount[code] }));
    });
    const noBlindSpot = blindSpots.length === 0;
    if (noBlindSpot) blindSpots.push(t('暂时没有明显的盲区：四个组都有人，分布也比较均匀。'));

    // Pairwise work-mode compatibility via the real matchmaker.
    let pairs = [];
    if (total >= 2 && window.MBTI_MATCHMAKER) {
      for (let i = 0; i < total; i++) {
        for (let j = i + 1; j < total; j++) {
          const a = members[i];
          const b = members[j];
          const compat = MM.computeDualCompatibility(teamPerson(a.code), teamPerson(b.code), CONFIG, PROFILES, 'work');
          pairs.push({ a, b, score: compat.totalScore });
        }
      }
      pairs.sort((x, y) => y.score - x.score);
    }
    // A single pair (or a tied field) has nothing to rank against.
    const ranked = pairs.length > 1 && pairs[0].score !== pairs[pairs.length - 1].score;
    const bestPairs = ranked ? pairs.filter(p => p.score === pairs[0].score).slice(0, 2) : [];
    const worstPairs = ranked ? pairs.filter(p => p.score === pairs[pairs.length - 1].score && p.score <= 82).slice(0, 2) : [];

    const pairReasonShared = (codeA, codeB) => {
      const reads = [];
      if (codeA[0] === codeB[0]) reads.push(codeA[0] === 'E' ? t('都爱往外聊') : t('都爱先想清楚再说'));
      if (codeA[1] === codeB[1]) reads.push(codeA[1] === 'N' ? t('都爱想大的') : t('都看重实际'));
      if (codeA[2] === codeB[2]) reads.push(codeA[2] === 'T' ? t('都讲道理') : t('都在意感受'));
      if (codeA[3] === codeB[3]) reads.push(codeA[3] === 'J' ? t('都爱计划') : t('都爱灵活'));
      return reads.slice(0, 2).join(LIST_SEP);
    };
    const pairReasonDiff = (codeA, codeB) => {
      const reads = [];
      if (codeA[0] !== codeB[0]) reads.push(t('一个充电靠社交、一个充电靠独处'));
      if (codeA[1] !== codeB[1]) reads.push(t('一个看长远、一个看眼前'));
      if (codeA[2] !== codeB[2]) reads.push(t('一个讲逻辑、一个讲感受'));
      if (codeA[3] !== codeB[3]) reads.push(t('一个要计划、一个要灵活'));
      return reads.slice(0, 2).join(LIST_SEP);
    };

    const pairLines = [];
    if (!ranked && pairs.length) {
      const p = pairs[0];
      if (pairs.length === 1) {
        const details = [pairReasonShared(p.a.code, p.b.code), pairReasonDiff(p.a.code, p.b.code)].filter(Boolean);
        pairLines.push(`${p.a.nick} × ${p.b.nick} · ${p.score}/100`);
        if (details.length) pairLines.push(details.join(MBTI_I18N.listSep()));
      } else {
        pairLines.push(t('各组搭档的职场契合分数相同。') + ' ' + p.score + '/100');
      }
    }
    bestPairs.forEach((p) => {
      const reason = pairReasonShared(p.a.code.slice(0, 4), p.b.code.slice(0, 4));
      pairLines.push(t('${a} 与 ${b} 最合拍（职场契合 ${score} 分）${reason}。', {
        a: p.a.nick, b: p.b.nick, score: p.score, reason: reason ? `：${reason}` : '',
      }));
    });
    if (worstPairs.length) {
      worstPairs.forEach((p) => {
        const reason = pairReasonDiff(p.a.code.slice(0, 4), p.b.code.slice(0, 4));
        pairLines.push(t('${a} 与 ${b} 最容易较劲（职场契合 ${score} 分）${reason}，磨合时先从这里入手。', {
          a: p.a.nick, b: p.b.nick, score: p.score, reason: reason ? `：${reason}` : '',
        }));
      });
    } else if (ranked) {
      pairLines.push(t('这个团队里没有特别容易较劲的搭配，最低的一组也有 ${score} 分。', { score: pairs[pairs.length - 1].score }));
    }

    const groupRole = {
      NT: t('负责看方向'),
      NF: t('负责看人心'),
      SJ: t('负责把事落到地上'),
      SP: t('负责临场应变'),
    };
    const memberLines = members.map((m) => {
      const base = m.code.slice(0, 4);
      const group = PROFILES.types[base].group;
      let best = null;
      pairs.forEach((p) => {
        if (p.a === m && (!best || p.score > best.score)) best = { other: p.b, score: p.score };
        else if (p.b === m && (!best || p.score > best.score)) best = { other: p.a, score: p.score };
      });
      let line = t('${nick}（${code}）：团队里的${group}，${role}。', {
        nick: m.nick, code: m.code, group: PROFILES.groups[group].name, role: groupRole[group],
      });
      if (best && ranked) {
        line += t('和 ${other} 最合拍（职场契合 ${score} 分）。', { other: best.other.nick, score: best.score });
      }
      return line;
    });

    const leaders = groupsPresent.filter(g => groupCount[g] === groupCount[topGroup]);
    const summaryFields = {
      group: leaders.map(g => PROFILES.groups[g].name).join(MBTI_I18N.listSep()), n: groupCount[topGroup], total,
      decide: aCount > oCount ? t('做决定偏果断') : aCount < oCount ? t('做决定偏谨慎') : t('果断与纠结各占一半'),
      mood: hCount === cCount ? 'H / C = 1∶1' : hCount > cCount ? t('氛围偏暖') : t('氛围偏冷'),
      coverage: groupsPresent.length === 4
        ? t('四个组都在，视角比较全。')
        : t('有 ${n} 个组不在场，视角上有空缺。', { n: 4 - groupsPresent.length }),
      spot: noBlindSpot ? '' : t('最需要补的一块：${spot}', { spot: blindSpots[0].split(/[：:]/)[0] }),
    };
    const portrait = leaders.length > 1
      ? t('团队共 ${total} 人，${group}人数并列最多，各有 ${n} 人。${decide}，${mood}。${coverage}${spot}。', summaryFields)
      : t('这是一个以${group}为主（${n}/${total}）的团队，${decide}，${mood}。${coverage}${spot}。', summaryFields);

    return {
      total, groupCount, typeCount, groupsPresent, distinctTypes,
      strengths, blindSpots, bestPairs, worstPairs, pairLines, memberLines, portrait,
    };
  }

  function teamLineList(container, lines) {
    container.innerHTML = '';
    lines.forEach((line) => {
      const p = document.createElement('p');
      p.className = 'page-card-text';
      p.textContent = line;
      container.appendChild(p);
    });
  }

  function renderTeam() {
    const members = state.team;
    els.teamCountLine.textContent = members.length
      ? t('团队共 ${n} 人', { n: members.length })
      : t('团队还是空的，先加一位成员吧');
    els.teamMemberList.innerHTML = '';
    members.forEach((m, idx) => {
      const chip = document.createElement('span');
      chip.className = 'team-member-chip';
      const label = document.createElement('span');
      label.textContent = `${m.nick} · ${m.code}`;
      const rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'team-member-remove';
      rm.setAttribute('aria-label', t('移除 ${nick}', { nick: m.nick }));
      rm.textContent = '✕';
      rm.addEventListener('click', () => removeTeamMember(idx));
      chip.appendChild(label);
      chip.appendChild(rm);
      els.teamMemberList.appendChild(chip);
    });

    const ready = members.length >= 2;
    els.teamEmpty.classList.toggle('hidden', ready);
    els.teamResults.classList.toggle('hidden', !ready);
    els.copyTeamBtn.disabled = !ready;
    if (!ready) return;

    const res = computeTeamAssessment(members);
    els.teamPortrait.textContent = res.portrait;

    els.teamDistBars.innerHTML = '';
    Object.keys(res.groupCount).forEach((g) => {
      const row = document.createElement('div');
      row.className = 'team-dist-row';
      const label = document.createElement('span');
      label.className = 'team-dist-label';
      label.textContent = `${PROFILES.groups[g].name} · ${res.groupCount[g]}`;
      const track = document.createElement('div');
      track.className = 'team-dist-track';
      const fill = document.createElement('div');
      fill.className = 'team-dist-fill';
      fill.style.width = `${Math.round((res.groupCount[g] / res.total) * 100)}%`;
      fill.style.background = PROFILES.groups[g].accent;
      track.appendChild(fill);
      const pct = document.createElement('span');
      pct.className = 'team-dist-pct';
      pct.textContent = `${Math.round((res.groupCount[g] / res.total) * 100)}%`;
      row.appendChild(label);
      row.appendChild(track);
      row.appendChild(pct);
      els.teamDistBars.appendChild(row);
    });
    els.teamTypeChips.innerHTML = '';
    Object.keys(res.typeCount).sort().forEach((code) => {
      const chip = document.createElement('span');
      chip.className = 'team-type-count';
      chip.textContent = `${code} × ${res.typeCount[code]}`;
      els.teamTypeChips.appendChild(chip);
    });

    teamLineList(els.teamStrengths, res.strengths);
    teamLineList(els.teamBlindSpots, res.blindSpots);
    teamLineList(els.teamPairs, res.pairLines);
    teamLineList(els.teamMembers, res.memberLines);
  }

  function teamSummaryText() {
    const members = state.team;
    if (members.length < 2) return '';
    const res = computeTeamAssessment(members);
    const dist = Object.keys(res.groupCount)
      .map((g) => `${PROFILES.groups[g].name} · ${res.groupCount[g]}`)
      .join(LIST_SEP);
    return [
      t('【团队评估小结】'),
      `${t('团队共 ${n} 人', { n: res.total })}：${members.map((m) => `${m.nick}（${m.code}）`).join(LIST_SEP)}`,
      '',
      `${t('这个集体的自画像')}：${res.portrait}`,
      '',
      `${t('四大组分布')}：${dist}`,
      '',
      t('优势：'),
      ...res.strengths.map((s) => `- ${s}`),
      '',
      t('盲区与短板：'),
      ...res.blindSpots.map((s) => `- ${s}`),
      '',
      t('搭配：'),
      ...res.pairLines.map((s) => `- ${s}`),
      '',
      t('每个人在团队里的位置：'),
      ...res.memberLines.map((s) => `- ${s}`),
      '',
      '—— MBTI 64 · https://64mbti.top/',
    ].join('\n');
  }

  // ---------- Research data ----------
  function openResearch() {
    loadResultStyles();
    switchView('research');
    renderResearchTables();
    if (TREEHOLE_ENABLED) fetchResearchCount();
  }

  function renderRankTable(container, rows) {
    if (!container) return;
    const table = document.createElement('table');
    table.className = 'rank-table';
    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    [t('排名'), t('类型'), t('占比')].forEach((label) => {
      const th = document.createElement('th');
      th.textContent = label;
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    table.appendChild(thead);
    const tbody = document.createElement('tbody');
    rows.forEach(([code, pct], i) => {
      const tr = document.createElement('tr');
      const rank = document.createElement('td');
      rank.className = 'rank-num';
      rank.textContent = String(i + 1);
      const type = document.createElement('td');
      const prof = PROFILES.types[code];
      type.textContent = prof ? `${code} · ${prof.name}` : code;
      const share = document.createElement('td');
      share.className = 'rank-pct';
      share.textContent = `${pct}%`;
      tr.appendChild(rank);
      tr.appendChild(type);
      tr.appendChild(share);
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    container.innerHTML = '';
    container.appendChild(table);
  }

  function renderResearchTables() {
    renderRankTable(els.researchUsTable, US_RANKING);
    renderRankTable(els.researchCnTable, CN_RANKING);
  }

  async function fetchResearchCount() {
    els.researchLiveCount.textContent = t('加载中…');
    try {
      const resp = await fetch(STATS_RESULTS_URL, { cache: 'no-store' });
      if (!resp.ok) throw new Error(`stats ${resp.status}`);
      const data = await resp.json();
      const total = typeof data.total === 'number' ? data.total : 0;
      els.researchLiveCount.textContent = t('已有 ${total} 条匿名结果', { total });
    } catch (e) {
      els.researchLiveCount.textContent = t('暂无数据');
    }
  }

  // ---------- Test history (local only, no server calls) ----------
  function loadHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function saveHistoryEntry(res) {
    if (!res || !res.fullCode) return;
    try {
      const list = loadHistory();
      list.unshift({
        ts: Date.now(),
        edition: state.edition,
        fullCode: res.fullCode,
        baseType: res.baseType,
        suffix: res.suffix,
        persona: res.persona,
        mode: res.mode,
        ageId: res.ageId,
        occId: res.occId,
        agePref: res.agePref,
        tbCount: res.tbCount,
        tbDims: res.tbDims,
        balancedDims: res.balancedDims,
        prelimPct: res.prelimPct,
        nickname: res.nickname || '',
        scores: { ...res.scores },
      });
      localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, HISTORY_MAX)));
    } catch (e) {}
  }

  // Comparison stays in this browser. A different form may contribute to any change.
  // Only the live paper has trustworthy item-level answers. Never reconstruct a
  // shared or historical result from the last set of questions in memory.
  function canReviewTf(res) {
    return res && !state.isSharedView && !res.fromHistory && isSimplifiedChinese() &&
      state.edition === ZH_EDITION && state.questions.length === Number(res.mode);
  }

  function resetTfReview() {
    els.tfReview.open = false;
    els.tfReview.hidden = true;
    els.tfReviewBody.textContent = '';
  }

  function renderTfReview() {
    const body = els.tfReviewBody;
    body.textContent = '';
    if (!els.tfReview.open || state.view !== 'result' || !canReviewTf(state.result)) return;
    const { totals, prelimPct, maxPossible } = computeBaseDimStats();
    const followUps = state.tieBreakerQueue.filter((q) => q.dim === 'TF');
    const percent = (tPct) => tPct >= 50 ? 'T ' + tPct + '%' : 'F ' + (100 - tPct) + '%';
    const points = (n) => n === 0 ? '两边都不加分' : (n > 0 ? 'T +' : 'F +') + Math.abs(n);
    const add = (tag, value) => {
      const el = document.createElement(tag);
      el.textContent = value;
      body.appendChild(el);
    };
    const initial = totals.TF === 0 ? '两边持平' : percent(prelimPct.TF);
    add('strong', '主测 ' + initial + (followUps.length ? ' → 追问后 ' + percent(state.result.scores.T) : '（没有追问）'));
    add('p', '先帮朋友找办法，也可以很关心他。这里看你做决定时更看重什么。H/C 的表达方式题不计入 T/F。');
    add('p', '下方是每题的分数。两边相抵后再换算成倾向百分比，分数不能直接当成百分比相加。明细只在本次结果页可见。');
    // Use the same per-item weight as computeResult. Match by pole, never by screen order.
    const weight = maxPossible.TF * 0.16;
    followUps.forEach((q, i) => {
      const pick = state.tbAnswers[q.id];
      const choice = q.optionA.pole === pick ? q.optionA : q.optionB;
      add('h3', 'T/F 追问 ' + (i + 1) + ' · ' + points(pick * weight));
      add('p', q.prompt);
      add('p', '你选了“' + choice.title + '”');
    });
    state.questions.forEach((q, i) => {
      if (q.dim !== 'TF') return;
      const value = state.answers[q.id];
      const answer = LIKERT_OPTIONS.find((opt) => opt.value === value);
      add('h3', '第 ' + (i + 1) + ' 题 · ' + answer.label + ' · ' + points(value * q.dir));
      add('p', q.text);
    });
  }

  function renderLocalComparison(res) {
    const note = $('localComparison');
    note.hidden = true;
    note.textContent = '';
    if (!isSimplifiedChinese() || state.isSharedView || res.fromHistory) return;
    const list = loadHistory();
    if (!list.length || list[0].fullCode !== res.fullCode || savedEdition(list[0]) !== ZH_EDITION) return;
    const previous = list.slice(1).find((item) => savedEdition(item) === ZH_EDITION && item.scores &&
      item.persona === res.persona && item.mode === res.mode && item.ageId === res.ageId && item.occId === res.occId);
    if (!previous) return;
    const changes = ['E', 'N', 'T', 'J', 'A', 'H'].map((pole) => ({
      pole, delta: res.scores[pole] - previous.scores[pole],
    })).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
    const largest = changes[0];
    if (!Number.isFinite(largest.delta)) return;
    note.textContent = largest.delta === 0
      ? '与本机上次同模式、题量、年龄段和职业的记录相比，六维分数相同。'
      : `与本机上次同模式、题量、年龄段和职业的记录相比，${largest.pole} 一侧变化最大（${previous.scores[largest.pole]}% → ${res.scores[largest.pole]}%）。两次抽到的题可能不同。`;
    note.hidden = false;
  }

  function openHistory() {
    if (state.isSharedView) clearShareAddress();
    loadResultStyles();
    switchView('history');
    renderHistory();
  }

  function renderHistory() {
    const list = loadHistory();
    els.historyEmpty.classList.toggle('hidden', list.length > 0);
    els.clearHistoryBtn.classList.toggle('hidden', list.length === 0);
    els.historyList.innerHTML = '';
    const lang = (window.MBTI_I18N && window.MBTI_I18N.getLang) ? window.MBTI_I18N.getLang() : 'zh-CN';
    list.forEach((entry) => {
      const prof = PROFILES.types[entry.baseType];
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'history-item';
      const date = document.createElement('span');
      date.className = 'history-item-date';
      try {
        date.textContent = new Date(entry.ts).toLocaleDateString(lang, { year: 'numeric', month: 'numeric', day: 'numeric' });
      } catch (e) {
        date.textContent = '';
      }
      const code = document.createElement('strong');
      code.className = 'history-item-code';
      code.textContent = entry.fullCode;
      const name = document.createElement('span');
      name.className = 'history-item-name';
      name.textContent = prof ? prof.name : '';
      const mode = document.createElement('span');
      mode.className = 'history-item-mode';
      mode.textContent = entry.mode === '60' ? t('快速 60 题版') : t('完整 120 题版');
      const chevron = document.createElement('span');
      chevron.className = 'history-item-chevron';
      chevron.setAttribute('aria-hidden', 'true');
      chevron.textContent = '›';
      item.appendChild(date);
      item.appendChild(code);
      item.appendChild(name);
      item.appendChild(mode);
      item.appendChild(chevron);
      item.addEventListener('click', () => openHistoryResult(entry));
      els.historyList.appendChild(item);
    });
  }

  function openHistoryResult(entry) {
    if (!entry || !entry.baseType || !entry.suffix) return;
    state.persona = entry.persona || 'male';
    state.mode = entry.mode || '120';
    state.ageId = entry.ageId || '25-34';
    state.occId = entry.occId || 'other';
    state.nickname = entry.nickname || '';
    state.isSharedView = false;
    const scores = readScores(scoreString(entry), entry.fullCode);
    state.result = {
      baseType: entry.baseType,
      suffix: entry.suffix,
      fullCode: entry.fullCode,
      persona: state.persona,
      mode: state.mode,
      ageId: state.ageId,
      occId: state.occId,
      agePref: entry.agePref || null,
      nickname: state.nickname,
      fromHistory: true,
      illustrative: !scores,
      scores,
      tbCount: entry.tbCount || 0,
      tbDims: entry.tbDims || [],
      balancedDims: entry.balancedDims || [],
      prelimPct: entry.prelimPct || null,
    };
    state.result.myRefCode = MM.encodeReferralCode(state.result, CONFIG);
    state.resultPlanOverride = null;
    loadResultStyles();
    renderResultScreen();
    switchView('result');
  }

  // ---------- Type deep archive (result page + gallery detail) ----------
  function fillTypeDeep(target, baseType) {
    const deepData = getTypeDeepData();
    const deep = deepData && deepData[baseType];
    if (!deep) return false;
    target.quote.textContent = deep.quote && deep.quote.text ? `“${deep.quote.text}”` : '';
    target.author.textContent = deep.quote && deep.quote.author ? `—— ${deep.quote.author}` : '';
    target.desc.textContent = deep.description || '';
    target.careers.innerHTML = '';
    (deep.careers || []).forEach((c) => {
      const chip = document.createElement('span');
      chip.className = 'keyword-chip';
      chip.textContent = c;
      target.careers.appendChild(chip);
    });
    target.relations.innerHTML = '';
    (MM.RELATION_MODES || []).forEach((mode) => {
      const line = deep.relations && deep.relations[mode.id];
      if (!line) return;
      const li = document.createElement('li');
      const label = document.createElement('strong');
      label.textContent = `${mode.icon} ${t(mode.label)}：`;
      li.appendChild(label);
      li.appendChild(document.createTextNode(line));
      target.relations.appendChild(li);
    });
    target.figures.innerHTML = '';
    (deep.figures || []).forEach((f) => {
      const li = document.createElement('li');
      const name = document.createElement('strong');
      name.textContent = f.name;
      li.appendChild(name);
      li.appendChild(document.createTextNode(` ${f.note || ''}`));
      target.figures.appendChild(li);
    });
    return true;
  }

  function renderResultTypeDeep() {
    const res = state.result;
    if (!res) return;
    if (!getTypeDeepData()) {
      loadTypeDeepData().then(() => {
        if (state.result && state.result.baseType === res.baseType && state.view === 'result') renderResultTypeDeep();
      }).catch(() => {});
      return;
    }
    const ok = fillTypeDeep({
      quote: els.typeDeepQuoteText,
      author: els.typeDeepQuoteAuthor,
      desc: els.typeDeepDesc,
      careers: els.typeDeepCareers,
      relations: els.typeDeepRelations,
      figures: els.typeDeepFigures,
    }, res.baseType);
    els.typeDeepCodeChip.textContent = res.baseType;
    els.typeDeepCard.classList.toggle('hidden', !ok);
  }

  // Gay 版选了角色 / 通用版选了情感状态才展示「型 × 角色/状态」深度剖析；
  // 未选不展示、不留空位。role/relStatus 只存本机，绝不随匿名计数/分享链接发出。
  function renderResultRoleDeep() {
    const res = state.result;
    if (!els.roleDeepCard) return;
    const isGayRole = !!(state.persona === 'gay' && state.role && ROLE_LABELS[state.role]);
    const isRel = !!(state.persona !== 'gay' && state.relStatus && REL_LABELS[state.relStatus]);
    if (!res || state.isSharedView || res.fromHistory || (!isGayRole && !isRel)) { els.roleDeepCard.classList.add('hidden'); return; }
    const data = isGayRole ? getRoleDeepData() : getRelDeepData();
    if (!data) {
      (isGayRole ? loadRoleDeepData() : loadRelDeepData()).then(() => {
        if (state.result && state.result.baseType === res.baseType && state.view === 'result') renderResultRoleDeep();
      }).catch(() => { els.roleDeepCard.classList.add('hidden'); });
      return;
    }
    const key = isGayRole ? state.role : state.relStatus;
    const seg = data[res.baseType] && data[res.baseType][key];
    if (!seg) { els.roleDeepCard.classList.add('hidden'); return; }
    const label = isGayRole ? t(ROLE_LABELS[state.role]) : t(REL_LABELS[state.relStatus]);
    els.roleDeepHeading.textContent = t('${type} × ${role} 深度剖析', { 'type': res.baseType, 'role': label });
    els.roleDeepStyle.textContent = seg.style || '';
    els.roleDeepStrength.textContent = seg.strength || '';
    els.roleDeepBlindspot.textContent = seg.blindspot || '';
    els.roleDeepAdvice.textContent = seg.advice || '';
    els.roleDeepCard.classList.remove('hidden');
  }

  function fillTypeDetailDialog(code) {
    const ok = fillTypeDeep({
      quote: els.typeDetailQuoteText,
      author: els.typeDetailQuoteAuthor,
      desc: els.typeDetailDesc,
      careers: els.typeDetailCareers,
      relations: els.typeDetailRelations,
      figures: els.typeDetailFigures,
    }, code);
    if (!ok) {
      els.typeDetailDesc.textContent = t('类型档案加载失败，请稍后再试');
    }
    return ok;
  }

  async function openTypeDetail(code, plan) {
    const prof = PROFILES.types[code];
    if (!prof) return;
    loadResultStyles();
    els.typeDetailTitle.textContent = `${code} · ${prof.name}`;
    els.typeDetailSub.textContent = prof.nickname || '';
    els.typeDetailImg.src = getAssetPath(plan || getActivePlan(), code);
    els.typeDetailImg.alt = `${code} ${prof.name}`;
    state.currentTypeDetailCode = code;
    await loadTypeDeepData().catch(() => {});
    fillTypeDetailDialog(code);
    els.typeDetailDialog.showModal();
  }

  // Re-fill the open gallery detail dialog after a language switch.
  function refreshOpenTypeDetail() {
    if (!els.typeDetailDialog || !els.typeDetailDialog.open || !state.currentTypeDetailCode) return;
    fillTypeDetailDialog(state.currentTypeDetailCode);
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

  // Older embedded browsers may only expose an unknown <dialog> element.
  // A stack preserves the profile sheet beneath the occupation picker.
  function setupLegacyDialogs() {
    const stack = [];
    const top = () => stack[stack.length - 1];
    const backdrop = document.createElement('div');
    backdrop.className = 'legacy-backdrop';
    const focusables = (node) => Array.from(node.querySelectorAll('button:not(:disabled),input:not(:disabled),[href]'))
      .filter((el) => el.getClientRects().length > 0);
    const all = Array.from(document.querySelectorAll('dialog'));
    if (all.every((d) => typeof d.showModal === 'function' && typeof d.close === 'function')) return;
    document.body.appendChild(backdrop);
    backdrop.addEventListener('click', () => { if (top()) top().close(); });
    function sync() {
      document.body.classList.toggle('legacy-modal', !!top());
      backdrop.hidden = !top();
      if (top()) {
        backdrop.style.zIndex = 1000 + 2 * stack.length;
        top().style.zIndex = 1001 + 2 * stack.length;
      }
    }
    all.forEach((d) => {
      let previous;
      d.classList.add('legacy-dialog');
      d.setAttribute('role', 'dialog');
      d.setAttribute('aria-modal', 'true');
      d.tabIndex = -1;
      d.showModal = () => {
        if (d.open) return;
        previous = document.activeElement;
        stack.push(d);
        d.open = true;
        d.setAttribute('open', '');
        sync();
        (focusables(d)[0] || d).focus();
      };
      d.close = () => {
        if (!d.open || top() !== d) return;
        stack.pop();
        d.open = false;
        d.removeAttribute('open');
        sync();
        if (previous && previous.isConnected && previous.getClientRects().length) previous.focus();
        d.dispatchEvent(new Event('close'));
      };
      d.addEventListener('submit', (e) => {
        if (e.target.getAttribute('method') === 'dialog') { e.preventDefault(); d.close(); }
      });
    });
    document.addEventListener('keydown', (e) => {
      if (!top()) return;
      if (e.key === 'Escape') { e.preventDefault(); top().close(); return; }
      if (e.key !== 'Tab') return;
      const items = focusables(top());
      const index = items.indexOf(document.activeElement);
      if (index < 0 || (e.shiftKey ? index === 0 : index === items.length - 1)) {
        e.preventDefault();
        (items[e.shiftKey ? items.length - 1 : 0] || top()).focus();
      }
    });
    sync();
  }

  function setupDialogLightDismissFallback() {
    if (typeof HTMLDialogElement === 'undefined' || 'closedBy' in HTMLDialogElement.prototype) return;
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
      let pressedOutside = false;
      // 只认真正点在遮罩上（target 是 dialog 本身）；坐标在部分内置浏览器
      // 动画期间会误判，点弹窗内部绝不能被当成点外关闭。
      dialog.addEventListener('pointerdown', (e) => { pressedOutside = e.target === dialog && outside(e, dialog); });
      dialog.addEventListener('pointerup', (e) => { if (pressedOutside && e.target === dialog && outside(e, dialog)) dialog.close(); });
    });
  }

  // ==================== EVENT BINDINGS ====================
  function bindEvents() {
    els.tfReview.addEventListener('toggle', renderTfReview);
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
      cancelMove();
      switchView('quiz');
      renderQuestion();
    });
    els.tbOptABtn.addEventListener('click', () => {
      const item = state.tieBreakerQueue[state.tbIndex];
      if (item) handleTieBreakerPick(displayedChoices(item)[0].pole);
    });
    els.tbOptBBtn.addEventListener('click', () => {
      const item = state.tieBreakerQueue[state.tbIndex];
      if (item) handleTieBreakerPick(displayedChoices(item)[1].pole);
    });
    els.tbPrevBtn.addEventListener('click', () => {
      if (state.isTbAdvancing || state.isAdvancing) return;
      if (state.tbIndex > 0) {
        state.tbIndex -= 1;
        renderTieBreaker(false);
      }
    });

    // Carousel
    els.peekLeftBtn.addEventListener('click', () => { state.heroIdx -= 1; renderCarousel(true); });
    els.peekRightBtn.addEventListener('click', () => { state.heroIdx += 1; renderCarousel(true); });

    // Persona & Mode
    document.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prevGay = state.persona === 'gay';
        state.persona = btn.dataset.persona;
        if (prevGay !== (state.persona === 'gay')) state.heroIdx = 0;
        renderPersonaAndMode();
        renderCarousel(true);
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
        if (!isSimplifiedChinese()) showToast(state.mode === '60' ? t('已选快速测试 · 60 题') : t('已选完整测试 · 120 题'), '#a78bfa');
      });
    });

    // Start Quiz -> Open 18+ Profile Setup Sheet first!
    els.startQuizBtn.addEventListener('click', () => {
      renderProfileDialogUI();
      if (!els.profileDialog.open) els.profileDialog.showModal();
    });

    els.openOccPickerBtn.addEventListener('click', () => {
      renderOccDialogGrid();
      els.occDialog.showModal();
    });

    els.confirmStartQuizBtn.addEventListener('click', () => {
      if (readProgress() && !window.confirm(t('已有未完成的测试。确定放弃原进度并开始新测试吗？取消后可回首页继续答题。'))) return;
      state.nickname = els.nicknameInput.value.trim().slice(0, 8);
      try {
        $('paperError').hidden = true;
        startQuiz(null);
        saveProfilePrefs();
        els.profileDialog.close();
      } catch (e) {
        $('paperError').hidden = false;
        // 题库等文件没加载完时不要无声弹回首页：留在弹窗里提示重试
        switchView('landing');
        showToast(t('题库加载失败，请检查网络后重试'), '#f87171');
      }
    });

    // Resume Progress
    els.resumeContinueBtn.addEventListener('click', () => {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (saved) startQuiz(saved);
      } catch (e) {
        showToast(t('原试卷暂时无法恢复，请刷新重试，或重置后重新答题。'), '#fbbf24');
      }
    });
    els.resumeDiscardBtn.addEventListener('click', () => {
      if (!window.confirm(t('确定清除未完成的答题进度吗？'))) return;
      clearProgress();
      if (state.referrer) rememberInvite();
      showToast(t('已清除未完成进度'), '#94a3b8');
    });

    // Referral Code Modal (accessible from both Landing & Result!)
    const openRefDialog = () => {
      state.draftRelation = state.relationMode;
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
      if (state.referrer && state.referrer.code === decoded.code && state.referrer.scores) {
        decoded.scores = state.referrer.scores;
      }
      state.referrer = decoded;
      state.relationMode = state.draftRelation;
      if (state.view === 'landing') rememberInvite();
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
      state.relationMode = 'lover';
      rememberInvite();
      clearShareAddress();
      renderReferrerBanner();
      showToast(t('已移除好友推荐绑定'), '#94a3b8');
    });

    // Quiz Nav
    els.quizBackHomeBtn.addEventListener('click', () => {
      cancelMove();
      goLanding();
    });
    els.prevQuestionBtn.addEventListener('click', () => {
      if (state.isTbAdvancing || state.isAdvancing) return;
      if (state.currentIndex > 0) {
        state.currentIndex -= 1;
        renderQuestion('prev');
      }
    });
    els.nextQuestionBtn.addEventListener('click', () => {
      if (state.isTbAdvancing || state.isAdvancing) return;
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
    els.resultHomeBtn.addEventListener('click', goLanding);

    function takeOwnTest() {
      const res = state.result;
      if (res) {
        const ref = MM.decodeReferralCode(res.myRefCode, CONFIG, res.nickname || '');
        if (ref) {
          if (res.scores && !res.illustrative) ref.scores = { ...res.scores };
          state.referrer = ref;
          rememberInvite();
        }
      }
      goLanding();
    }
    els.takeOwnTestBtn.addEventListener('click', takeOwnTest);

    els.switchSkinBtn.addEventListener('click', () => {
      const curr = getActivePlan();
      state.resultPlanOverride = curr === 'planB' ? 'planA' : 'planB';
      renderResultScreen();
      showToast(state.resultPlanOverride === 'planB' ? t('已切换 Plan B 高定形象 ✨') : t('已切换 Plan A 经典形象'), '#c084fc');
    });

    els.retakeTestBtn.addEventListener('click', () => {
      if (state.isSharedView) return takeOwnTest();
      renderProfileDialogUI();
      if (!els.profileDialog.open) els.profileDialog.showModal();
    });

    els.copyMyRefCodeBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(state.result.myRefCode);
        showToast(t('已复制推荐码：${state.result.myRefCode}', { 'state.result.myRefCode': state.result.myRefCode }), '#34d399');
      } catch (e) {
        showToast(t('你的推荐码：${state.result.myRefCode}', { 'state.result.myRefCode': state.result.myRefCode }), '#fbbf24');
      }
    });

    els.copyInviteLinkBtn.addEventListener('click', copyInviteBundle);
    els.unlockMatchmakerBtn.addEventListener('click', () => {
      state.mmUnlocked = true;
      renderMatchmakerSection();
      els.mmTopMatches.scrollIntoView({ block: 'nearest' });
    });
    $('copyTypeOnly').addEventListener('click', async () => {
      const text = state.result.fullCode + ' · ' + getBaseUrl();
      try {
        await navigator.clipboard.writeText(text);
        showToast(t('已复制分型和测试首页'));
      } catch (err) {
        window.prompt(t('请长按复制'), text);
      }
    });

    els.copyShareLinkBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(buildShareResultUrl());
        showToast(t('结果分享链接已复制！好友点开也能直接测契合度'), '#34d399');
      } catch (e) {
        window.prompt(t('请长按复制'), buildShareResultUrl());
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

    els.posterDialog.addEventListener('close', () => {
      posterRequest++;
      els.posterPreviewImg.removeAttribute('src');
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

    // New-view theme toggles (articles / article / research / history headers)
    document.querySelectorAll('.view-theme-toggle-btn').forEach((btn) => {
      btn.addEventListener('click', toggleTheme);
    });

    // Articles / Research / History navigation
    els.openArticlesBtn.addEventListener('click', openArticles);
    els.openHistoryBtn.addEventListener('click', openHistory);
    els.openResearchBtn.addEventListener('click', openResearch);
    els.openHistoryFromResultBtn.addEventListener('click', openHistory);
    els.articlesBackHomeBtn.addEventListener('click', goLanding);
    els.researchBackHomeBtn.addEventListener('click', goLanding);
    els.historyBackHomeBtn.addEventListener('click', goLanding);
    els.articleBackBtn.addEventListener('click', openArticles);
    els.articlePrevBtn.addEventListener('click', () => {
      if (els.articlePrevBtn.dataset.targetId) openArticle(els.articlePrevBtn.dataset.targetId);
    });
    els.articleNextBtn.addEventListener('click', () => {
      if (els.articleNextBtn.dataset.targetId) openArticle(els.articleNextBtn.dataset.targetId);
    });
    els.clearHistoryBtn.addEventListener('click', () => {
      if (!window.confirm(t('确定清空本机的测试记录吗？未完成的进度和个人偏好会保留。'))) return;
      try { localStorage.removeItem(HISTORY_KEY); } catch (e) {}
      renderHistory();
      showToast(t('已清空测试记录'), '#94a3b8');
    });

    // Services dropdown (landing top bar)
    els.openServicesBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleServicesMenu();
    });
    window.addEventListener('resize', () => {
      if (els.servicesMenu && !els.servicesMenu.classList.contains('hidden')) placeServicesMenu();
    });
    els.servicesMenu.querySelectorAll('.services-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.service === 'practitioner') openPractitioner();
        else openTeam();
      });
    });
    document.addEventListener('click', (e) => {
      if (!els.servicesMenu.classList.contains('hidden')
        && !e.target.closest('.services-menu-wrap')) setServicesMenu(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') setServicesMenu(false);
    });

    // Practitioner / Team navigation
    els.practitionerBackHomeBtn.addEventListener('click', goLanding);
    els.teamBackHomeBtn.addEventListener('click', goLanding);
    els.copyPractReportBtn.addEventListener('click', () => {
      const text = practReportText();
      if (text) copyText(text, t('报告已复制，去发给对方吧'));
    });
    els.teamAddBtn.addEventListener('click', addTeamMember);
    els.teamNickInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); addTeamMember(); }
    });
    els.copyTeamBtn.addEventListener('click', () => {
      const text = teamSummaryText();
      if (text) copyText(text, t('团队小结已复制'));
    });
    els.clearTeamBtn.addEventListener('click', () => {
      if (!state.team.length || !window.confirm(t('确定移除全部团队成员吗？'))) return;
      state.team = [];
      saveTeam();
      renderTeam();
      showToast(t('已清空团队'), '#94a3b8');
    });

    // Type detail dialog (from gallery)
    els.typeDetailTestBtn.addEventListener('click', () => {
      els.typeDetailDialog.close();
      goLanding();
    });
    els.typeDetailDialog.addEventListener('close', () => {
      state.currentTypeDetailCode = null;
    });

    window.addEventListener('hashchange', () => {
      if (!/^#(?:ref|r)=/.test(location.hash)) return;
      if (state.view === 'quiz' || state.view === 'tiebreaker') return;
      // Same-tab fragment navigation does not reload the document by itself.
      window.location.reload();
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (state.view !== 'quiz' || e.repeat || e.isComposing || e.ctrlKey || e.altKey || e.metaKey) return;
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
    if (!TREEHOLE_ENABLED) $('storageNote').textContent = t('逐题答案仅存本机。');
    if (els.refCodeDialog && els.refCodeDialog.open) renderRefRelationPicker();
    if (state.view === 'quiz') {
      refreshQuestionTexts();
      if (!state.isAdvancing) renderQuestion();
    }
    else if (state.view === 'tiebreaker') {
      refreshQuestionTexts();
      if (!state.isTbAdvancing) renderTieBreaker();
    }
    else if (state.view === 'result' && state.result) { renderResultScreen(); }
    else if (state.view === 'articles') { renderArticlesList(); }
    else if (state.view === 'article') { renderArticleDetail(); }
    else if (state.view === 'research') { renderResearchTables(); }
    else if (state.view === 'history') { renderHistory(); }
    else if (state.view === 'practitioner') { renderPractPicker(); renderPractReport(); }
    else if (state.view === 'team') { renderTeamForm(); renderTeam(); }
    else if (state.view === 'landing') {
      renderPersonaAndMode();
      renderCarousel(false);
      renderReferrerBanner();
      checkSavedProgress();
    }
    // 'analyzing' is transient: nothing to re-render; the result renders when ready.
  }

  const homeTitle = document.title;
  function syncTitle() {
    document.title = isSimplifiedChinese() ? homeTitle : CONFIG.brandName + ' · ' + t(CONFIG.copy.normalHeroTitle);
  }

  async function init() {
    const required = ['CONFIG', 'QUESTIONS_GENERAL', 'QUESTIONS_GAY', 'EXTRA_GENERAL', 'EXTRA_GAY',
      'QUESTIONS_OCC', 'QUESTIONS_ROLE', 'QUESTIONS_RELSTATUS', 'QUESTIONS_FEMALE', 'QUESTIONS_MALE',
      'AGE_PACKS', 'TIEBREAKERS', 'PROFILES', 'I18N', 'MATCHMAKER'];
    if (required.some((key) => !window['MBTI_' + key])) throw new Error('Missing static asset');
    const sharedStyles = readShareParams().has('r') ? loadResultStyles() : null;
    if (window.MBTI_I18N && window.MBTI_I18N.init) {
      try { await window.MBTI_I18N.init(); } catch (e) {}
      window.MBTI_I18N.onChange(function () {
        syncTitle();
        rerenderCurrentView();
        const requestedLang = currentLangCode();
        reloadLocalizedData().then(() => {
          if (requestedLang !== currentLangCode()) return;
          rerenderCurrentView();
          refreshOpenTypeDetail();
        });
      });
    }
    els.brandTitleText.textContent = CONFIG.brandName;
    if (!TREEHOLE_ENABLED) {
      for (const id of ['openTreeholeBtn', 'goTreeholeBtn', 'liveStatsCard', 'counterInfo', 'counterLimit']) {
        $(id).classList.add('hidden');
      }
      $('storageNote').textContent = t('逐题答案仅存本机。');
    }
    syncTitle();

    // Purge legacy v1/v2/v3 progress so old saves never collide with the randomized 2064+ pool engine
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
    setupLegacyDialogs();
    setupDialogLightDismissFallback();
    bindEvents();

    if (sharedStyles) await sharedStyles;
    let sharedView = false;
    try { sharedView = parseInitialUrl(); } catch (e) { sharedView = false; }
    if (!sharedView) {
      renderPersonaAndMode();
      renderCarousel(false);
      renderReferrerBanner();
      checkSavedProgress();
    }
  }

  init().then(() => {
    els.startQuizBtn.disabled = false;
    window.quizBoot(true);
  }).catch((err) => {
    console.error('MBTI 64 startup failed', err);
    window.quizBoot(false);
  });
})();
