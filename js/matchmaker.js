/**
 * MBTI 64 v2.5 · AI 红娘匹配引擎 & 四维关系深度匹配系统（恋人 / 暧昧 / 朋友 / 职场搭档）
 * 纯前端零数据库，兼容全站 9 语言 i18n 体系
 */
window.MBTI_MATCHMAKER = (function () {
  'use strict';

  // 经典荣格八维 / 黄金互补配对表（每个类型 Top 3 理想伴侣 + 易上头易踩坑反差型）
  const GOLDEN_PAIRS = {
    INTJ: { top: ['ENFP', 'ENTP', 'INFJ'], caution: 'ESFJ', cautionReason: '极度看重热闹人情与即时情绪回应的伴侣，容易让你感到社交透支和规则碰撞。' },
    INTP: { top: ['ENTJ', 'ENFJ', 'INFJ'], caution: 'ESFJ', cautionReason: '凡事按传统规矩打卡、高频查岗求情绪反馈的相处模式，会让你迅速想躲进洞穴。' },
    ENTJ: { top: ['INFP', 'INTP', 'ENFP'], caution: 'ISFP', cautionReason: '面对冲突习惯沉默回避、抗拒效率规划的类型，初期氛围感极强，但磨合期容易急死你。' },
    ENTP: { top: ['INFJ', 'INTJ', 'ENFJ'], caution: 'ISTJ', cautionReason: '极度固守固定流程、对跳脱脑洞兴致缺缺的伴侣，久了容易觉得彼此不在同一频道。' },
    INFJ: { top: ['ENTP', 'ENFP', 'INTJ'], caution: 'ESTP', cautionReason: '行动力极强但偏重即时感官刺激、不爱聊深层灵魂话题的对象，容易让你觉得孤独。' },
    INFP: { top: ['ENFJ', 'ENTJ', 'INFJ'], caution: 'ESTJ', cautionReason: '说话过于直白强硬、事事用考核标准衡量感情的类型，很容易无意间刺痛你的柔软内核。' },
    ENFJ: { top: ['INFP', 'ISFP', 'INTP'], caution: 'ISTP', cautionReason: '情感表达极度省电、压力大就喜欢玩失踪独处的酷盖，会让重回应的你反复内耗。' },
    ENFP: { top: ['INTJ', 'INFJ', 'ENTJ'], caution: 'ISTJ', cautionReason: '过于克制古板、把所有浪漫随性都按日程框死的对象，久了容易消磨你的明媚灵气。' },
    ISTJ: { top: ['ESFP', 'ESTP', 'ISFJ'], caution: 'ENFP', cautionReason: '天马行空、计划随时推翻重来的节奏，短期觉得新鲜有趣，长期同居容易让你抓狂。' },
    ISFJ: { top: ['ESTP', 'ESFP', 'ISTJ'], caution: 'ENTP', cautionReason: '喜欢不停颠覆常规、把辩论当情趣的对象，容易让追求安稳踏实的你缺乏安全感。' },
    ESTJ: { top: ['ISFP', 'ISTP', 'INTP'], caution: 'INFP', cautionReason: '面对现实问题偏重情绪感受而非效率解决的对象，容易在沟通节奏上反复错位。' },
    ESFJ: { top: ['ISFP', 'ISTP', 'ENFJ'], caution: 'INTP', cautionReason: '沉浸在自己抽象世界里、忘记回消息也不重仪式感的对象，会让热忱的你觉得被冷落。' },
    ISTP: { top: ['ESFJ', 'ESTJ', 'ENFJ'], caution: 'ENFJ', cautionReason: '情绪浓度太高、总想深度剖析彼此内心世界的伴侣，容易让你觉得喘不过气。' },
    ISFP: { top: ['ENFJ', 'ESFJ', 'ESTJ'], caution: 'ENTJ', cautionReason: '控制欲偏强、喜欢给伴侣排成长进度表的精英型，很容易破坏你珍视的松弛感。' },
    ESTP: { top: ['ISFJ', 'ISTJ', 'INFJ'], caution: 'INFJ', cautionReason: '思虑过深、极其看重长远精神契合的对象，可能觉得你的即兴热忱有点难以捉摸。' },
    ESFP: { top: ['ISTJ', 'ISFJ', 'INTJ'], caution: 'INTJ', cautionReason: '过度克制高冷、对热闹派对与仪式感兴致缺缺的对象，容易浇灭你的热烈分享欲。' },
  };

  // 职业节奏互补推荐表
  const CAREER_MATCH = {
    fast: {
      bestOccs: ['medical', 'edu', 'design', 'biz'],
      reason: '你的工作节奏偏高压快转，最适合能提供情绪托底的稳态行业（医疗/教育），或同样拥有独立掌控感与审美滋养的创意/创业伙伴。',
    },
    creative: {
      bestOccs: ['tech', 'finance', 'media', 'biz'],
      reason: '你的大脑充满审美与灵感，搭配逻辑稳健、行动力强的科技/金融精英能形成惊艳互补；与同频艺术传媒人则能把生活过成杂志大片。',
    },
    steady: {
      bestOccs: ['tech', 'design', 'ops', 'biz'],
      reason: '你自带珍贵的稳定感与生活秩序，与充满探索欲的科技、创意或商业玩家牵手，既能给对方安全港湾，也能为你的日常注入新鲜火花。',
    },
    flexible: {
      bestOccs: ['finance', 'public', 'design', 'tech'],
      reason: '你的时间与思路都偏自由灵活，搭配自律靠谱的金融/体制内/科技伴侣能稳稳锚定生活质感，或与创意同行一起解锁旅居式浪漫。',
    },
    social: {
      bestOccs: ['tech', 'edu', 'design', 'finance'],
      reason: '你日常社交高频、活力充沛，最配安静沉稳、能让你下班后卸下营业面具安心充电的科技、学术或专业型伴侣。',
    },
  };

  const SUFFIX_COMPLEMENT = {
    AC: {
      idealSuffixes: ['AH', 'OH', 'AC'],
      mindsetTip: '你果断又带高冷边界（-AC），最吃**温暖直球（-AH）**的主动融冰，或**温柔细腻（-OH）**带来的反差软化；和同频 -AC 则是顶级强强联手。',
    },
    AH: {
      idealSuffixes: ['OC', 'OH', 'AC'],
      mindsetTip: '你果敢又暖心（-AH），是全网最稀缺的安全感制造机！最容易治愈**外冷内热（-OC）**与**容易内耗（-OH）**的灵魂，双向奔赴甜度极高。',
    },
    OC: {
      idealSuffixes: ['AH', 'AC', 'OH'],
      mindsetTip: '你表面冷静克制、内心其实思虑很细（-OC），最需要**温暖笃定（-AH）**的人稳稳接住你的不安全感，帮你把脑内小剧场一键清空。',
    },
    OH: {
      idealSuffixes: ['AH', 'AC', 'OH'],
      mindsetTip: '你温柔共情却容易深夜内耗（-OH），遇到**果断温暖（-AH）**能被宠成小朋友，遇到**清醒果决（-AC）**则会被稳稳带着走出纠结。',
    },
  };

  // 四大关系模式元数据
  const RELATION_MODES = [
    {
      id: 'lover',
      icon: '💘',
      shortLabel: '恋人',
      label: '恋人 / 伴侣',
      accent: '#f472b6',
      heading: '💘 恋人关系深度匹配',
      tipLabel: '恋人相处支招',
      posterBadge: '💘 MBTI 64 · 恋人契合度',
      posterEn: 'ROMANTIC SOUL MATCH',
    },
    {
      id: 'crush',
      icon: '✨',
      shortLabel: '暧昧',
      label: '暧昧 / 推进中',
      accent: '#c084fc',
      heading: '✨ 暧昧期升温攻略',
      tipLabel: '破冰推进秘籍',
      posterBadge: '✨ MBTI 64 · 暧昧心动度',
      posterEn: 'CRUSH CHEMISTRY INDEX',
    },
    {
      id: 'friend',
      icon: '🤝',
      shortLabel: '朋友',
      label: '朋友 / 搭子',
      accent: '#34d399',
      heading: '🤝 朋友与搭子契合度',
      tipLabel: '友情保鲜秘籍',
      posterBadge: '🤝 MBTI 64 · 挚友契合度',
      posterEn: 'BESTIE WAVELENGTH ARCHIVE',
    },
    {
      id: 'work',
      icon: '💼',
      shortLabel: '搭档',
      label: '职场 / 合伙搭档',
      accent: '#38bdf8',
      heading: '💼 职场与合伙协作度',
      tipLabel: '高效共事法则',
      posterBadge: '💼 MBTI 64 · 搭档协作度',
      posterEn: 'PARTNER SYNERGY ARCHIVE',
    },
  ];

  const VALID_REL_IDS = ['lover', 'crush', 'friend', 'work'];

  function normalizeRelationMode(mode) {
    return VALID_REL_IDS.includes(mode) ? mode : 'lover';
  }

  function getRelationMeta(mode) {
    const id = normalizeRelationMode(mode);
    return RELATION_MODES.find((m) => m.id === id) || RELATION_MODES[0];
  }

  function getAgeMeta(ageId, config) {
    return (config.ageGroups || []).find((a) => a.id === ageId) || config.ageGroups[1];
  }

  function getOccMeta(occId, config) {
    return (config.occupations || []).find((o) => o.id === occId) || config.occupations[config.occupations.length - 1];
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, Math.round(val)));
  }

  // ==================== 零数据库推荐码编解码 ====================
  // 编码格式：MBTI-SUFFIX-PAO（例如 ENTP-AC-G10）
  // P: M(male) / F(female) / G(gay)
  // A: 0..3 (ageGroups code)
  // O: 0..D (occupations code in base36)
  function encodeReferralCode({ baseType, suffix, persona, ageId, occId }, config) {
    const pChar = persona === 'gay' ? 'G' : persona === 'female' ? 'F' : 'M';
    const age = getAgeMeta(ageId, config);
    const occ = getOccMeta(occId, config);
    const occChar = occ.code.toString(36).toUpperCase();
    return `${baseType}-${suffix}-${pChar}${age.code}${occChar}`;
  }

  function decodeReferralCode(rawInput, config, nickname = '') {
    if (!rawInput || typeof rawInput !== 'string') return null;
    const clean = rawInput.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');

    // 支持完整 9 位紧凑码 (ENTPACG10) / 6 位 64型码 (ENTPAC) / 4 位基础码 (ENTP)
    const mFull = clean.match(/^([EI][NS][TF][JP])([AO][HC])([MFG])([0-3])([0-9A-Z])$/);
    if (mFull) {
      const [, baseType, suffix, pChar, ageDigit, occChar] = mFull;
      const persona = pChar === 'G' ? 'gay' : pChar === 'F' ? 'female' : 'male';
      const ageObj = config.ageGroups[Number(ageDigit)] || config.ageGroups[1];
      const occIdx = parseInt(occChar, 36);
      const occObj = config.occupations[occIdx] || config.occupations[config.occupations.length - 1];
      return {
        code: `${baseType}-${suffix}-${pChar}${ageDigit}${occChar}`,
        baseType,
        suffix,
        fullCode: `${baseType}-${suffix}`,
        persona,
        ageId: ageObj.id,
        occId: occObj.id,
        nickname: (nickname || '').trim().slice(0, 8),
      };
    }

    const m64 = clean.match(/^([EI][NS][TF][JP])([AO][HC])$/);
    if (m64) {
      const [, baseType, suffix] = m64;
      return {
        code: `${baseType}-${suffix}`,
        baseType,
        suffix,
        fullCode: `${baseType}-${suffix}`,
        persona: 'male',
        ageId: '25-34',
        occId: 'other',
        nickname: (nickname || '').trim().slice(0, 8),
      };
    }

    const m16 = clean.match(/^([EI][NS][TF][JP])$/);
    if (m16) {
      const [, baseType] = m16;
      return {
        code: baseType,
        baseType,
        suffix: 'AH',
        fullCode: baseType,
        persona: 'male',
        ageId: '25-34',
        occId: 'other',
        nickname: (nickname || '').trim().slice(0, 8),
      };
    }

    return null;
  }

  // ==================== AI 红娘理想伴侣画像报告 ====================
  function buildMatchmakerReport(result, config, profiles) {
    const baseType = result.baseType;
    const suffix = result.suffix;
    const isGay = result.persona === 'gay';
    const ageObj = getAgeMeta(result.ageId, config);
    const occObj = getOccMeta(result.occId, config);
    const agePref = result.agePref || 'any';

    const pairRule = GOLDEN_PAIRS[baseType];
    const suffixRule = SUFFIX_COMPLEMENT[suffix];
    const careerRule = CAREER_MATCH[occObj.rhythm] || CAREER_MATCH.flexible;

    // 组合 Top 3 理想 64 型推荐
    const topMatches = pairRule.top.map((code, idx) => {
      const recSuffix = suffixRule.idealSuffixes[idx] || 'AH';
      const p = profiles.types[code];
      const s = profiles.suffixes[recSuffix];
      return {
        baseType: code,
        suffix: recSuffix,
        fullCode: `${code}-${recSuffix}`,
        name: p.name,
        badge: isGay ? s.gay.badge : s.normal.badge,
        score: idx === 0 ? 96 : idx === 1 ? 92 : 88,
      };
    });

    // 推荐职业列表
    const recommendedCareers = careerRule.bestOccs
      .map((id) => config.occupations.find((o) => o.id === id))
      .filter(Boolean);

    // 动态推演理想伴侣年龄阶段（严格 18+）
    const ageSuggestionMap = {
      '18-24': {
        older: '23–30 岁轻熟引导型（阅历略丰厚、能带你见世界又尊重你的自由）',
        peer: '19–25 岁同频成长型（一起打拼探索、共同攒下青春回忆）',
        younger: '18–22 岁鲜活少年感（能量同频、毫无代沟）',
        any: '20–28 岁（既有同龄人的鲜活共振，又带一点成熟包容度）',
      },
      '25-34': {
        older: '30–40 岁成熟稳重派（情绪极稳、事业有底气，能给你顶级安全感）',
        peer: '25–34 岁势均力敌派（生活步调与消费观同频，一起升级打怪）',
        younger: '21–27 岁明媚活力派（用热烈与新鲜感帮你中和职场疲惫）',
        any: '24–36 岁（已具备独立经济与成熟边界，聊得来比岁数更关键）',
      },
      '35-44': {
        older: '38–50 岁儒雅沉淀派（从容通透、精神契合度极高）',
        peer: '32–44 岁轻熟默契派（历经世事后的惺惺相惜，相处极其省心）',
        younger: '26–35 岁质感进取派（既有活力冲劲又懂成年人分寸感）',
        any: '28–46 岁（看重内在段位、体面质感与长期情绪价值）',
      },
      '45+': {
        older: '45+ 岁从容知己派（波澜不惊、一起把后半生过出顶级松弛感）',
        peer: '40–55 岁深度伴侣派（阅历对等、生活品质与边界高度契合）',
        younger: '32–44 岁轻熟活力派（为你带来鲜活视野与双向滋养）',
        any: '35+ 岁（成熟独立、懂得留白与长情陪伴的灵魂伴侣）',
      },
    };
    const idealAgeText = (ageSuggestionMap[ageObj.id] || ageSuggestionMap['25-34'])[agePref] || ageSuggestionMap['25-34'].any;

    // 结合身份/取向的红娘总结语
    const orientationLabel = isGay
      ? t('Gay 专属天菜画像（Plan B 审美气场）')
      : result.persona === 'female'
      ? t('专属理想伴侣画像（女性视角）')
      : t('专属理想伴侣画像（男性视角）');

    const cautionProfile = profiles.types[pairRule.caution];

    return {
      orientationLabel,
      userStageLabel: `${t(ageObj.label)} · ${occObj.icon} ${t(occObj.label)}`,
      topMatches,
      recommendedCareers,
      careerReason: t(careerRule.reason),
      idealAgeText: t(idealAgeText),
      mindsetTip: t(suffixRule.mindsetTip),
      cautionType: pairRule.caution,
      cautionName: cautionProfile.name,
      cautionReason: t(pairRule.cautionReason),
    };
  }

  // ==================== 两人交互特征提取 ====================
  function analyzePairAxes(me, other, config) {
    const mePair = GOLDEN_PAIRS[me.baseType];
    const otherPair = GOLDEN_PAIRS[other.baseType];
    const m = me.baseType;
    const o = other.baseType;
    const meA = me.suffix[0], meH = me.suffix[1];
    const otA = other.suffix[0], otH = other.suffix[1];

    const meOcc = getOccMeta(me.occId, config);
    const otOcc = getOccMeta(other.occId, config);
    const meAge = getAgeMeta(me.ageId, config);
    const otAge = getAgeMeta(other.ageId, config);
    // Pair scores must not depend on which friend opened the invitation.
    // A recommendation in either direction counts as one complementary pair.
    const meRule = CAREER_MATCH[meOcc.rhythm] || CAREER_MATCH.flexible;
    const otRule = CAREER_MATCH[otOcc.rhythm] || CAREER_MATCH.flexible;

    return {
      mePair,
      otherPair,
      isTop1: mePair.top[0] === o || otherPair.top[0] === m,
      isTop3: mePair.top.includes(o) || otherPair.top.includes(m),
      isSameType: m === o,
      isCaution: mePair.caution === o || otherPair.caution === m,

      ei: m[0] === o[0] ? (m[0] === 'E' ? 'bothE' : 'bothI') : 'diffEI',
      ns: m[1] === o[1] ? (m[1] === 'N' ? 'bothN' : 'bothS') : 'diffNS',
      tf: m[2] === o[2] ? (m[2] === 'T' ? 'bothT' : 'bothF') : 'diffTF',
      jp: m[3] === o[3] ? (m[3] === 'J' ? 'bothJ' : 'bothP') : 'diffJP',
      ao: meA === otA ? (meA === 'A' ? 'bothA' : 'bothO') : 'diffAO',
      hc: meH === otH ? (meH === 'H' ? 'bothH' : 'bothC') : 'diffHC',

      bothGay: me.persona === 'gay' && other.persona === 'gay',
      crossGay: (me.persona === 'gay') !== (other.persona === 'gay'),
      meOcc,
      otOcc,
      careerComplement: meRule.bestOccs.includes(otOcc.id) || otRule.bestOccs.includes(meOcc.id),
      sameOcc: meOcc.id === otOcc.id && meOcc.id !== 'other',
      ageDiff: Math.abs(meAge.code - otAge.code),
      meAge,
      otAge,
    };
  }

  // ==================== 四大关系独立计分内核 ====================
  function scoreMode(modeId, me, other, ax) {
    if (modeId === 'lover') {
      let cognitive = 70;
      if (ax.isTop1) cognitive = 97;
      else if (ax.isTop3) cognitive = 91;
      else if (ax.isSameType) cognitive = 84;
      else {
        if (ax.ns !== 'diffNS') cognitive += 10;
        if (ax.ei === 'diffEI') cognitive += 5;
        if (ax.tf !== 'diffTF') cognitive += 4;
        if (ax.jp === 'diffJP') cognitive += 3;
        if (ax.isCaution) cognitive = Math.min(cognitive, 62);
      }

      let mindset = 72;
      if (ax.ao === 'diffAO') mindset += 14;
      else if (ax.ao === 'bothA') mindset += 10;
      else mindset += 2;
      if (ax.hc === 'diffHC') mindset += 9;
      else if (ax.hc === 'bothH') mindset += 11;
      else mindset += 2;
      mindset = clamp(mindset, 58, 98);

      let lifestyle = 70;
      if (ax.careerComplement) lifestyle += 16;
      else if (ax.sameOcc) lifestyle += 10;
      else lifestyle += 5;
      if (ax.ageDiff === 0) lifestyle += 7;
      else if (ax.ageDiff === 1) lifestyle += 9;
      else lifestyle += 2;
      lifestyle = clamp(lifestyle, 60, 97);

      let vibe = 80;
      if (ax.bothGay) vibe = 95;
      else if (ax.crossGay) vibe = 62;
      else if (me.persona !== other.persona) vibe = 90;
      else vibe = 84;
      if (ax.ns !== 'diffNS') vibe = clamp(vibe + 4, 60, 98);

      let totalScore = Math.round(cognitive * 0.42 + mindset * 0.26 + lifestyle * 0.18 + vibe * 0.14);
      if (ax.crossGay) totalScore = clamp(totalScore - 6, 62, 82);
      return {
        totalScore,
        subScores: [
          { label: t('人格化学反应'), score: cognitive, color: '#a78bfa' },
          { label: t('64型情绪接住'), score: mindset, color: '#f472b6' },
          { label: t('职业与生活步调'), score: lifestyle, color: '#38bdf8' },
          { label: t('气场与审美共鸣'), score: vibe, color: '#34d399' },
        ],
      };
    }

    if (modeId === 'crush') {
      let spark = 70;
      if (ax.isTop1) spark = 96;
      else if (ax.isTop3) spark = 90;
      else if (ax.isSameType) spark = 78;
      else {
        if (ax.ei === 'diffEI') spark += 8;
        if (ax.jp === 'diffJP') spark += 6;
        if (ax.ns !== 'diffNS') spark += 6;
        if (ax.tf === 'diffTF') spark += 4;
        if (ax.isCaution) spark = Math.min(spark, 74); // 反差反而前期容易上头
      }
      spark = clamp(spark, 60, 98);

      let chatFlow = 68;
      if (ax.ns === 'bothN') chatFlow += 18;
      else if (ax.ns === 'bothS') chatFlow += 13;
      else chatFlow += 5;
      if (ax.hc === 'bothH') chatFlow += 10;
      else if (ax.hc === 'diffHC') chatFlow += 7;
      else chatFlow -= 2;
      if (ax.ao !== 'bothO') chatFlow += 3;
      chatFlow = clamp(chatFlow, 58, 98);

      let pace = 68;
      if (ax.ao === 'bothA') pace += 16;
      else if (ax.ao === 'diffAO') pace += 10;
      else pace -= 4;
      if (ax.ei === 'bothE') pace += 10;
      else if (ax.ei === 'diffEI') pace += 6;
      else pace -= 2;
      if (ax.hc === 'bothC') pace -= 6;
      pace = clamp(pace, 54, 97);

      let aura = 81;
      if (ax.bothGay) aura = 95;
      else if (ax.crossGay) aura = 60;
      else if (me.persona !== other.persona) aura = 91;
      else aura = 84;
      if (ax.ns !== 'diffNS' || ax.isTop3) aura = clamp(aura + 3, 58, 98);

      let totalScore = Math.round(spark * 0.36 + chatFlow * 0.28 + pace * 0.20 + aura * 0.16);
      if (ax.crossGay) totalScore = clamp(totalScore - 6, 60, 81);
      return {
        totalScore,
        subScores: [
          { label: t('心动拉扯张力'), score: spark, color: '#c084fc' },
          { label: t('聊天试探同频'), score: chatFlow, color: '#f472b6' },
          { label: t('破冰升温节奏'), score: pace, color: '#fbbf24' },
          { label: t('气场初见吸引'), score: aura, color: '#34d399' },
        ],
      };
    }

    if (modeId === 'friend') {
      let wavelength = 68;
      if (ax.isSameType) wavelength = 95;
      else if (ax.isTop1) wavelength = 93;
      else if (ax.isTop3) wavelength = 89;
      else {
        if (ax.ns !== 'diffNS') wavelength += 16;
        if (ax.tf !== 'diffTF') wavelength += 8;
        if (ax.isCaution) wavelength -= 6;
      }
      wavelength = clamp(wavelength, 60, 98);

      let ease = 70;
      if (ax.jp === 'bothP') ease += 15;
      else if (ax.jp === 'bothJ') ease += 11;
      else ease += 4;
      if (ax.hc === 'bothH') ease += 11;
      else if (ax.hc === 'bothC') ease += 10; // 互不打扰的低功耗友情很舒服
      else ease += 7;
      if (ax.ei === 'bothI') ease += 4;
      ease = clamp(ease, 62, 98);

      let fun = 70;
      if (ax.ei === 'bothE') fun += 15;
      else if (ax.ei === 'diffEI') fun += 11;
      else fun += 8;
      if (ax.ageDiff === 0) fun += 9;
      else if (ax.ageDiff === 1) fun += 7;
      else fun += 3;
      if (ax.careerComplement || ax.sameOcc) fun += 4;
      fun = clamp(fun, 62, 97);

      let trust = 84;
      if (ax.crossGay) trust = 95; // 跨视角灵魂闺蜜/神仙挚友局
      else if (ax.bothGay) trust = 94;
      else trust = 87;
      if (ax.ao === 'diffAO') trust += 5;
      else if (ax.ao === 'bothA') trust += 4;
      else trust += 4;
      trust = clamp(trust, 68, 98);

      const totalScore = Math.round(wavelength * 0.34 + ease * 0.28 + fun * 0.20 + trust * 0.18);
      return {
        totalScore,
        subScores: [
          { label: t('聊天同频指数'), score: wavelength, color: '#34d399' },
          { label: t('相处松弛感'), score: ease, color: '#38bdf8' },
          { label: t('玩乐与搭子合拍'), score: fun, color: '#fbbf24' },
          { label: t('情绪托底与信任'), score: trust, color: '#a78bfa' },
        ],
      };
    }

    // work: 职场 / 合伙搭档
    let synergy = 68;
    if (ax.ns === 'diffNS') synergy += 16; // 战略 N + 落地 S 黄金搭子
    else synergy += 8;
    if (ax.ei === 'diffEI') synergy += 10; // 对外拓展 E + 深度钻研 I
    else synergy += 5;
    if (ax.tf === 'diffTF') synergy += 9; // 理性决策 T + 客户/人心洞察 F
    else if (ax.tf === 'bothT') synergy += 7;
    else synergy += 3;
    if (ax.isTop3) synergy += 3;
    synergy = clamp(synergy, 62, 98);

    let delivery = 66;
    if (ax.jp === 'bothJ') delivery += 18;
    else if (ax.jp === 'diffJP') delivery += 13;
    else delivery += 3;
    if (ax.ao === 'bothA') delivery += 12;
    else if (ax.ao === 'diffAO') delivery += 8;
    else delivery += 1;
    delivery = clamp(delivery, 58, 98);

    let comm = 68;
    if (ax.tf === 'bothT') comm += 14;
    else if (ax.tf === 'diffTF') comm += 9;
    else comm += 7;
    if (ax.hc === 'diffHC') comm += 9;
    else if (ax.hc === 'bothH') comm += 7;
    else comm += 6;
    if (ax.ao === 'bothO') comm -= 5;
    comm = clamp(comm, 58, 97);

    let industry = 70;
    if (ax.careerComplement) industry += 16;
    else if (ax.sameOcc) industry += 13;
    else industry += 5;
    if (ax.ageDiff === 1) industry += 9; // 适度资历差形成传帮带/跨代互补
    else if (ax.ageDiff === 0) industry += 7;
    else industry += 5;
    industry = clamp(industry, 62, 98);

    const totalScore = Math.round(synergy * 0.34 + delivery * 0.28 + comm * 0.22 + industry * 0.16);
    return {
      totalScore,
      subScores: [
        { label: t('能力与视角互补'), score: synergy, color: '#38bdf8' },
        { label: t('执行与交付节奏'), score: delivery, color: '#34d399' },
        { label: t('沟通效率与抗压'), score: comm, color: '#a78bfa' },
        { label: t('行业协同潜力'), score: industry, color: '#fbbf24' },
      ],
    };
  }

  // ==================== 深度内容组装引擎（优势 / 劣势注意 / 适合尝试 / 未来规划） ====================
  function buildDeepInsights(modeId, me, other, ax, totalScore, profiles) {
    const meName = profiles.types[me.baseType].name;
    const otName = profiles.types[other.baseType].name;
    const otLabel = other.nickname ? `「${other.nickname}」(${other.fullCode})` : other.fullCode;

    // 1. 核心优势（3 条，按模式 + 认知交互 + 64型后缀动态组合）
    const strengths = [];
    // 2. 劣势与避坑注意（3 条，具体指出冲突触发点 + 化解方式）
    const weaknesses = [];
    // 3. 适合一起尝试的事（3 条，具体场景提案）
    const activities = [];
    // 4. 两人将来规划（3 个阶段路线图）
    const futurePlan = [];

    if (modeId === 'lover') {
      // 优势
      if (ax.ns === 'bothN') strengths.push(t('精神频道天然对齐：聊天很少停留在琐事表面，能一路聊到梦境、审美与人生底色，灵魂共振感极强。'));
      else if (ax.ns === 'bothS') strengths.push(t('落地安全感拉满：你们都看重看得见的细节与烟火气，会把爱意落实到一日三餐、纪念日与切实陪伴里。'));
      else strengths.push(t('浪漫与落地黄金互补：一方负责造梦与提供情绪想象力，另一方稳稳兜底现实细节，生活既有诗意又不悬空。'));

      if (ax.tf === 'diffTF') strengths.push(t('理性与温度双向托底：遇事时一方能迅速冷静拆局，另一方懂安抚情绪与照顾感受，彼此补齐最缺的软肋。'));
      else if (ax.tf === 'bothF') strengths.push(t('高浓度情绪价值：彼此极其敏锐且懂得心疼对方，擅长用细腻温柔的细节把日常过成治愈系电影。'));
      else strengths.push(t('清醒高效的成年人恋爱：沟通直给不玩心理猜测游戏，彼此尊重独立空间，遇事商量解决极少无谓内耗。'));

      if (ax.ao === 'diffAO') strengths.push(t('64型心态互补（A×O）：果断方能稳稳按住纠结方的深夜胡思乱想，而细腻方让关系始终保持柔软与用心。'));
      else if (ax.hc === 'bothH') strengths.push(t('双向奔赴高甜气场（双 H）：两人都愿意主动表达偏爱与在乎，爱意流动顺畅，很少让对方陷入冷场焦虑。'));
      else if (ax.hc === 'diffHC') strengths.push(t('冰火融化反差甜（H×C）：温暖方的直球偏爱最能融化高冷方的慢热外壳，一旦交心就会极其长情专一。'));
      else strengths.push(t('势均力敌的体面边界：两人都自带清晰自我与节奏感，不会用控制欲绑架爱，越相处越有高级松弛感。'));

      // 劣势与注意
      if (ax.jp === 'diffJP') weaknesses.push(t('计划 vs 随性摩擦：J 方看重提前敲定与确定感，P 方偏爱临场灵感——约定「大事提前定，小事留白」最省心。'));
      else if (ax.jp === 'bothJ') weaknesses.push(t('控制权与原则碰撞：两人都习惯按自己认定的最优解执行，遇分歧别争对错，先划清「谁负责哪块谁拍板」。'));
      else weaknesses.push(t('双随性容易拖延拍板：平时开心自由，但涉及搬家、旅行预订或重大承诺时，需要轮流当一次“定调的人”。'));

      if (ax.tf === 'diffTF') weaknesses.push(t('吵架频道错位警报：T 方急着讲逻辑给方案，F 方其实只想要先被抱一抱——记住「先接情绪，再聊问题」。'));
      else if (ax.tf === 'bothT') weaknesses.push(t('过于讲理忽略温柔：复盘问题很厉害，但小心把亲密关系谈成复盘会，偶尔放下分析直接说句“我心疼你”更管用。'));
      else weaknesses.push(t('情绪共振过载提醒：两人都太在意对方感受，有时会因为怕伤害彼此而把委屈吞下去，积攒久了反而突然爆发。'));

      if (ax.ao === 'bothO') weaknesses.push(t('双 O 内耗放大器：彼此都容易过度解读一句语气或晚回的消息，养成“有不安 24 小时内温柔摊开聊”的习惯。'));
      else if (ax.hc === 'bothC') weaknesses.push(t('双 C 慢热冷战风险：闹别扭时两人都太体面、都在等对方先递台阶，约定谁先发个表情包就算自动休战。'));
      else weaknesses.push(t('能量充电方式差异：留意彼此社交电量槽，累了时提前报备“我需要独处半天充电”，别让对方误以为变冷淡。'));

      // 适合一起尝试
      activities.push(
        ax.ei === 'bothE'
          ? t('周末城市探索 & 双人派对：一起打卡新开的音乐 Livehouse、市集或双人运动，把热烈能量玩到极致。')
          : ax.ei === 'bothI'
          ? t('高质感宅家私享夜：一起做一顿拿手菜、关灯看一部深片或去安静海边短途放空，享受不被打扰的二人世界。')
          : t('动静交替约会法：一次由外向方带队探索新鲜地标，下一次由内向方挑一家安静微醺小馆深度对谈。')
      );
      activities.push(
        ax.ns === 'bothN'
          ? t('深夜主题散步与看展：逛小众艺术展、听播客互推书单，散步聊彼此奇思妙想，越聊越心动。')
          : t('一起完成一件烟火气小项目：亲手布置房间角落、逛菜市场研发新菜谱，或去手工坊互做一件专属小物。')
      );
      activities.push(
        ax.bothGay
          ? t('双人微度假与审美打卡：选一座有设计感酒店的城市来场 48 小时逃离，互拍大片、微醺夜聊，仪式感拉满。')
          : t('无攻略半日盲盒约会：轮流当半天“主理人”安排惊喜行程，既满足新鲜感又能看见彼此隐藏的浪漫面。')
      );

      // 未来规划
      futurePlan.push({
        phase: t('01 · 磨合升温期'),
        text: ax.hc === 'bothC' || ax.ao === 'bothO'
          ? t('建立明确的安全感信号：别靠猜心，固定每周一次不看手机的深度聊天，把各自的雷点与偏爱提前透明化。')
          : t('保持独立光环与新鲜感：在热烈贴近的同时保留各自的朋友圈与兴趣，让彼此始终有聊不完的新话题。'),
      });
      futurePlan.push({
        phase: t('02 · 同居与分工'),
        text: ax.jp === 'diffJP'
          ? t('采用「框架 + 弹性」分工：由更重秩序的一方统筹账单与大日程，更随性的一方负责氛围惊喜与居家美感。')
          : t('提前对齐消费观与家务边界：用共同账户或清晰分工避免琐事消耗爱意，给彼此留出专属的独处角落。'),
      });
      futurePlan.push({
        phase: t('03 · 长期共同成长'),
        text: ax.careerComplement || ax.ageDiff === 1
          ? t('你们的职业与阅历具备天然互补优势，适合一起设定 1–3 年生活蓝图（旅行清单、居住理想或共同资产目标），成为彼此的人生战友。')
          : t('把精力投入在“共同体验”上：每年一起学一项新技能或去一个陌生国度，让关系随人生阶段一起迭代升级。'),
      });
    } else if (modeId === 'crush') {
      // 暧昧优势
      if (ax.isTop3 || ax.ei === 'diffEI') strengths.push(t('天然反差吸引力：你们身上刚好有对方觉得稀奇又着迷的特质，每次互动都自带微妙电流与好奇心。'));
      else strengths.push(t('毫无压力的初见舒适感：相处不用硬找话题或用力凹人设，对方很容易在你面前卸下防备展现真实一面。'));

      if (ax.ns === 'bothN') strengths.push(t('深夜聊天停不下来：一句随口分享就能延展成几个小时的精神拉扯，很容易在思维同频中悄悄动心。'));
      else if (ax.ns === 'bothS') strengths.push(t('细节撩人最致命：顺手记住对方口味、见面时的眼神与贴心小动作，比任何华丽情话都更能精准击中对方。'));
      else strengths.push(t('视角碰撞自带新鲜感：你会带对方看到一个完全不同的世界，聊完总让人忍不住回味“TA 怎么这么有意思”。'));

      if (ax.ao === 'bothA' || ax.hc === 'bothH') strengths.push(t('双向直球信号清晰：只要有好感就藏不住，互动推进丝滑不拖泥带水，极容易快速从好感升级成双向奔赴。'));
      else strengths.push(t('克制拉扯氛围感拉满：若即若离的试探反而最让人上头，每一次主动靠近都会被对方放大记住。'));

      // 暧昧劣势与注意
      if (ax.hc === 'bothC' || ax.ei === 'bothI') weaknesses.push(t('双慢热容易“冷死在试探里”：都在等对方先发消息、先约见面，结果互相以为对方没意思——必须有人先递出明确台阶。'));
      else if (ax.ao === 'bothO') weaknesses.push(t('过度脑补内耗预警：千万别拿着一句话反复分析十遍“TA 是不是敷衍我”，对方可能只是当下忙着工作。'));
      else weaknesses.push(t('节奏快慢落差：一方已经准备好直球加速，另一方可能还在观察安全感——留一点呼吸感，别把试探变成逼问。'));

      if (ax.tf === 'diffTF') weaknesses.push(t('信号解码误差：T 方的好感常藏在“帮你解决问题/给你实用建议”里，F 方别误判成直男/直女冷淡，多看行动少纠结措辞。'));
      else weaknesses.push(t('聊天停在“安全区”太久：光在线上聊梗或分享日常很容易滑进纯友谊区，需要适时加入一点偏爱感与线下见面。'));

      weaknesses.push(t('切忌把对方当成完美滤镜：暧昧期容易脑补对方全是优点，多在不同线下场景里观察 TA 真实的情绪与边界。'));

      // 暧昧适合尝试
      activities.push(t('60–90 分钟轻约会（精品咖啡 / 晚风散步 / 小众展览）：时间不长不短无压力，意犹未尽最容易催生下一次邀约。'));
      activities.push(
        ax.ns === 'bothN'
          ? t('互发歌单 + 深夜语音小聊：分享一首刚好写中此刻心情的歌或这篇双人匹配截图，顺理成章把话题往心动方向带。')
          : t('一起体验轻互动玩法（双人手作 / 探一家氛围小酒馆 / 宠物咖啡）：有共同动作兜底，自然拉近物理距离绝不尴尬。')
      );
      activities.push(t('制造一个“只属于你们俩的暗号梗”：把聊天里好笑的细节或共同喜欢的食物做成专属回扣，迅速建立偏爱感。'));

      // 暧昧推进规划
      futurePlan.push({
        phase: t('01 · 破冰与释放信号'),
        text: ax.hc === 'bothC'
          ? t('先把双人匹配海报发给对方当开场白，用轻松调侃打破端着的气氛，释放“我对你很感兴趣”的安全信号。')
          : t('保持稳定而轻盈的互动频率，在聊天里多给对方一点具体夸奖（夸审美、夸观点），让对方明确感受到区别对待。'),
      });
      futurePlan.push({
        phase: t('02 · 线下升温验证'),
        text: t('2–3 周内尽量安排 1–2 次轻松的线下见面，重点观察你们安静下来时的氛围舒不舒服、以及分别后是否意犹未尽。'),
      });
      futurePlan.push({
        phase: t('03 · 确立关系时机'),
        text: ax.ao === 'bothA' || ax.ao === 'diffAO'
          ? t('当你们已经习惯每天分享日常且线下互动有明显亲近感时，选一个氛围微醺的夜晚温柔直球表态，成功率极高。')
          : t('不用刻意搞宏大告白，先用“以后周末都归我约怎么样”这类半试探半笃定的句子确认心意，最顺滑无压力。'),
      });
    } else if (modeId === 'friend') {
      // 朋友优势
      if (ax.isSameType || ax.ns !== 'diffNS') strengths.push(t('一句话就懂的同频默契：不用费劲解释前因后果，抛一个眼神或半个梗对方就能瞬间接住，聊天极其解压。'));
      else strengths.push(t('互补型宝藏军师：你卡在思维死胡同时，对方总能从另一个完全不同的角度一针见血点醒你。'));

      if (ax.hc === 'bothC' || ax.ei === 'bothI') strengths.push(t('顶级低功耗松弛友情：平时各忙各的完全不内耗，哪怕半个月不联系，再约出来照样像昨天刚见过一样自然。'));
      else if (ax.hc === 'bothH' || ax.ei === 'bothE') strengths.push(t('随时在线的情绪加油站：开心有人一起尖叫庆祝，低落有人第一时间摇人陪你吃顿好的，有 TA 在就很安心。'));
      else strengths.push(t('自带保护欲的互补搭子：热闹组局有人兜底，安静倾诉也有人认真听，动静切换丝滑得像老友多年。'));

      if (ax.crossGay) strengths.push(t('零利益拉扯的神仙挚友局：没有恋爱里的占有欲与猜忌，反而能毫无保留地聊真心话、互挑穿搭和互相把关对象。'));
      else strengths.push(t('真实不装的信任底色：在对方眼前可以放心地卸下社交面具，吐槽、发呆、犯傻都不怕被评判。'));

      // 朋友劣势与注意
      if (ax.jp === 'diffJP') weaknesses.push(t('约出门节奏不同步：J 朋友喜欢提前一周敲定餐厅和路线，P 朋友擅长临出门改主意——出门前先说清“今天是按攻略走还是瞎逛”。'));
      else if (ax.jp === 'bothP') weaknesses.push(t('永远停在“下次一定”：两人都太随性，聊天说要去玩结果拖半年——谁先顺手订下时间地点，这段局才能落地。'));
      else weaknesses.push(t('偶尔太较真各自的观点：两人都很有主见，聊到不同立场时记得求同存异，友情里开心比辩赢更重要。'));

      if (ax.tf === 'diffTF') weaknesses.push(t('安慰方式别踩错雷：F 朋友难过时只想听你一起吐槽共情，T 朋友急着帮分析利弊——先问一句“你今天想听安慰还是听方案？”。'));
      else weaknesses.push(t('小心单向情绪垃圾桶：再铁的关系也要注意双向倾听，别总是在一方累垮时才想起找对方倒苦水。'));

      if (ax.hc === 'diffHC' || ax.ei === 'diffEI') weaknesses.push(t('社交频率预期差：热情方别把对方的偶尔“已读慢回”当疏远，安静方忙完也记得冒个泡回应一下这份在乎。'));
      else weaknesses.push(t('消费与时间边界感：一起旅行或拼单时提前 AA 透明化，好朋友明算账反而能走得更久更体面。'));

      // 朋友适合尝试
      activities.push(
        ax.ei === 'bothE' || ax.ei === 'diffEI'
          ? t('城市微醺夜谈 / 探店盲盒局：找家不用端着的宝藏小馆边吃边聊八卦与人生，或者一起解锁密室、看演唱会。')
          : t('零社交压力充电局：约在安静咖啡馆各自看书工作半天、逛书店互挑一本书，或者窝在一起边吃外卖边吐槽下饭剧。')
      );
      activities.push(
        ax.ns === 'bothN'
          ? t('深夜播客式漫步 & 头脑风暴：沿河散步两小时聊宇宙、聊人生转折、互相做情感和职业军师，越聊越清醒。')
          : t('周末轻户外 / 短途特种兵：去周边看海、爬山露营、逛二手市集或一起打卡一家排队神店，攒下共同快乐记忆。')
      );
      activities.push(t('互相担任“人生外挂”：买衣服互做审美顾问、感情上头时互相泼冷水清醒，关键决定前听听彼此的毒舌真话。'));

      // 朋友长期规划
      futurePlan.push({
        phase: t('01 · 舒适保鲜距离'),
        text: ax.ei === 'bothI' || ax.hc === 'bothC'
          ? t('保持「低频高质」的默契：不用天天硬聊，但每次见面都留出完整半天好好吃饭聊天，就是最舒服的保鲜方式。')
          : t('日常互发搞笑段子和随手拍，每月固定攒 1–2 次线下饭局，让彼此稳稳留在对方的生活半径里。'),
      });
      futurePlan.push({
        phase: t('02 · 长期互助角色'),
        text: ax.tf === 'diffTF'
          ? t('天然的「理性军师 × 情绪树洞」组合：一个帮你兜底情绪，一个帮你看清局势，遇到人生低谷时能互相拉一把。')
          : t('互为彼此的同频见证者：在职场上卷累了、生活迷茫时，有这样一位懂你底色的朋友在，就能快速找回元气。'),
      });
      futurePlan.push({
        phase: t('03 · 未来人生联动'),
        text: t('可以一起攒一份「挚友愿望清单」：来一次跨城/出国结伴旅行、一起尝试个小副业，甚至约定老了也要做彼此的饭搭子。'),
      });
    } else {
      // 职场 / 合伙搭档优势
      if (ax.ns === 'diffNS') strengths.push(t('战略 × 落地王炸组合：N 型负责破局创意、趋势洞察与顶层框架，S 型精准把控细节、成本与落地执行，闭环极强。'));
      else if (ax.ns === 'bothN') strengths.push(t('顶级创新引擎：开脑暴会效率惊人，彼此能迅速听懂抽象概念并叠加出超越常规的商业/创意方案。'));
      else strengths.push(t('超稳交付压舱石：两人都是务实靠谱的实干派，不画大饼、重结果与细节，交给你们的项目极少翻车。'));

      if (ax.ei === 'diffEI') strengths.push(t('对外攻坚 × 对内深耕：E 型擅长商务拓展、拉资源与对外路演，I 型擅长深度打磨产品、方案与核心逻辑，分工天然丝滑。'));
      else if (ax.tf === 'diffTF') strengths.push(t('数据逻辑 × 人心洞察：T 型守住 ROI 与制度底线，F 型精准拿捏用户情绪、品牌温度与团队凝聚力。'));
      else strengths.push(t('沟通极短链路：你们对事情的判断逻辑相近，减少大量反复解释的内耗，拍板和推进速度远超平均水平。'));

      if (ax.jp === 'bothJ' || ax.ao === 'bothA') strengths.push(t('高抗压与强执行力：目标感清晰、守时靠谱，面对突发危机能迅速稳住盘子给出 Plan B。'));
      else strengths.push(t('弹性应变能力出众：面对市场或需求突变不僵化，既有章法又有灵活转身的空间。'));

      // 职场劣势与注意
      if (ax.jp === 'diffJP') weaknesses.push(t('进度与完美主义摩擦：J 方受不了临近 DDL 还在改方案，P 方觉得过早定死会扼杀好点子——必须约定「冻结截止点」。'));
      else if (ax.jp === 'bothP') weaknesses.push(t('双 P 容易发散难收口：好点子一堆但落地容易延期，强烈建议引入看板/里程碑，每次会议必须明确「谁在几号交什么」。'));
      else weaknesses.push(t('双 J 强势主导权之争：两人都习惯掌控全局，共事或合伙前务必先书面明确「最终一票决策边界」，避免互相抢方向盘。'));

      if (ax.ns === 'bothN') weaknesses.push(t('概念完美但易忽略琐碎细节：预算、法务、排期与收尾工作最容易漏掉，推进前强制做一次清单式核对。'));
      else if (ax.ns === 'bothS') weaknesses.push(t('容易陷入路径依赖：执行稳但可能错过跃迁式新机会，每季度留出半天专门做“跳出常规”的复盘和试错。'));
      else weaknesses.push(t('沟通颗粒度落差：N 方爱讲愿景大方向，S 方需要具体步骤和案例——同步需求时用「目标 + 3 条具体交付标准」对齐。'));

      if (ax.tf === 'diffTF') weaknesses.push(t('反馈语气误伤风险：T 方直接指错对事不对人，但 F 方容易觉得不被认可——先肯定做对的部分，再提改进点。'));
      else if (ax.ao === 'bothO') weaknesses.push(t('决策反复犹豫内耗：两人都习惯把风险想得太全而迟迟不敢按下启动键，适合用「小成本 48 小时试跑」代替空想。'));
      else weaknesses.push(t('公私边界提前说清：如果是朋友一起合伙，更要把分工、收益分配与退出机制写在明处，反而最保护长期关系。'));

      // 职场适合尝试
      activities.push(t('先跑一个 2 周轻量试水项目：别一上来就重资产绑定，先一起合作一篇内容、一个小产品或一场活动，实战检验协作手感。'));
      activities.push(
        ax.ns === 'diffNS' || ax.ei === 'diffEI'
          ? t('采用「AB 角互补打法」：一人主导对外沟通与方向创意，另一人主导交付排期与质量把关，把各自强项放大到 200%。')
          : t('建立固定 15 分钟周对齐会：只同步“已完成 / 卡点 / 下周优先级”，把精力全部花在刀刃上。')
      );
      activities.push(t('互做对方的“红队评审”：重要汇报、提案或商业决定前，让对方花 10 分钟专门挑刺，能提前堵住 80% 的盲区。'));

      // 职场将来规划
      futurePlan.push({
        phase: t('01 · 角色与权责切分'),
        text: ax.ns === 'diffNS'
          ? t('明确「创意决策」与「执行交付」双轨负责制，各自领域拥有拍板权，减少交叉干预带来的内耗。')
          : t('按擅长环节拆分模块（例如内容/商务/技术/运营），每个关键产出只设一位第一责任人，协作效率瞬间翻倍。'),
      });
      futurePlan.push({
        phase: t('02 · 协作与止损机制'),
        text: t('约定清晰的沟通规则：分歧超过 20 分钟就用数据或小规模测试说话，复盘只聊“流程怎么优化”，绝不对人贴标签。'),
      });
      futurePlan.push({
        phase: t('03 · 长期复利共赢'),
        text: ax.careerComplement || ax.sameOcc
          ? t('你们的行业背景高度协同，非常适合从单次合作沉淀为长期人脉互推、联名项目甚至轻资产合伙，一起把蛋糕做大。')
          : t('跨行业视角反而能碰撞出稀缺的新机会，保持每季度一次行业信息交换，往往能在关键节点互相带来破局资源。'),
      });
    }

    // 关系段位标题 + 总评 + 一句话支招
    let tierTitle = '';
    let verdict = '';
    let datingTip = '';

    if (modeId === 'lover') {
      if (totalScore >= 93) tierTitle = ax.bothGay ? t('宿命级灵魂天菜 ✨') : t('宿命级灵魂共振 ✨');
      else if (totalScore >= 87) tierTitle = t('双向奔赴高甜局 💘');
      else if (totalScore >= 80) tierTitle = t('互补升温潜力股 🌙');
      else if (totalScore >= 73) tierTitle = t('反差感拉扯火花 ⚡');
      else tierTitle = t('越磨越懂的慢热局 🥂');

      if (totalScore >= 91) {
        verdict = t('你的 ${me.fullCode}（${meName}）遇上 ${otLabel}（${otName}），属于极其稀缺的高能化学反应！思维频道天然对齐，加上 ${me.suffix} 与 ${other.suffix} 的情绪互补，聊天几乎不会冷场，越深交越容易上头。', { 'me.fullCode': me.fullCode, meName, otLabel, otName, 'me.suffix': me.suffix, 'other.suffix': other.suffix });
      } else if (totalScore >= 82) {
        verdict = t('${me.fullCode} 与 ${otLabel} 是一组很有质感与张力的组合：你们既保留了各自独立的审美与生活节奏，又能在关键时刻稳稳接住对方的情绪软肋，非常适合一起探索世界与共同成长。', { 'me.fullCode': me.fullCode, otLabel });
      } else {
        verdict = t('你们属于极具“反差魅力”的碰撞组合！${meName} 的行事逻辑与 ${otName} 截然不同——前期可能会觉得对方有点难捉摸，但只要多给彼此一点耐心沟通边界，反而能互相打开全新视野。', { meName, otName });
      }

      if (ax.ao === 'bothO') datingTip = t('相处秘籍：你们俩都属于心里戏偏多的细腻派，遇到小误会千万别互相猜心，直接把想说的话温柔讲出来就能立刻破冰。');
      else if (ax.hc === 'bothC') datingTip = t('相处秘籍：两位都是自带清冷气场的慢热体面人，谁先主动多迈出半步约一顿微醺晚餐，关系就会瞬间升温。');
      else if (ax.bothGay) datingTip = t('红娘支招：把双人海报直接甩给对方看！从共同喜欢的音乐、电影或约一家氛围感小馆切入，很容易一拍即合。');
      else datingTip = t('红娘支招：分享你们的双人匹配海报给对方聊聊哪一条最准，是最自然又不尴尬的破冰开场白。');
    } else if (modeId === 'crush') {
      if (totalScore >= 92) tierTitle = t('一眼上头电流局 ⚡');
      else if (totalScore >= 85) tierTitle = t('高频心动拉扯期 ✨');
      else if (totalScore >= 78) tierTitle = t('暗流涌动慢热派 🌙');
      else tierTitle = t('需要破冰推一把 🥂');

      if (totalScore >= 88) {
        verdict = t('${me.fullCode}（${meName}）和 ${otLabel}（${otName}）在暧昧期张力极强！彼此自带让对方上头的稀缺魅力，只要抓准节奏在线下制造一次高质感同框，关系很容易顺理成章升级。', { 'me.fullCode': me.fullCode, meName, otLabel, otName });
      } else if (totalScore >= 80) {
        verdict = t('${me.fullCode} 与 ${otLabel} 属于越聊越有味道的升温局：表面或许还带着一点体面克制，但每次分享日常都在悄悄攒好感，差的就是一个更明确的偏爱信号。', { 'me.fullCode': me.fullCode, otLabel });
      } else {
        verdict = t('${meName} 与 ${otName} 的心动节奏不太一样，一个偏快一个偏谨慎，或者两人都太端着——别被慢热表象劝退，换个轻松共同体验往往能瞬间破冰。', { meName, otName });
      }

      datingTip = ax.hc === 'bothC' || ax.ao === 'bothO'
        ? t('破冰口诀：别在手机屏幕前反复揣测，直接把这张暧昧匹配图甩给 TA 问一句“你看第 2 条说你准不准”，就是最高级的试探。')
        : t('推进口诀：趁聊天兴致正高时顺势约一个 1 小时的咖啡或晚风散步，轻盈无压最容易让好感落地。');
    } else if (modeId === 'friend') {
      if (totalScore >= 92) tierTitle = t('神仙灵魂挚友局 🌿');
      else if (totalScore >= 86) tierTitle = t('超合拍快乐搭子 🤝');
      else if (totalScore >= 79) tierTitle = t('互补宝藏损友组 🍸');
      else tierTitle = t('反差跨界新奇局 ✨');

      if (totalScore >= 90) {
        verdict = t('${me.fullCode}（${meName}）遇上 ${otLabel}（${otName}），是难得一见的顶级友情配置！聊天不费力、边界够舒服，既能一起放肆大笑，也能在深夜稳稳接住彼此的疲惫。', { 'me.fullCode': me.fullCode, meName, otLabel, otName });
      } else if (totalScore >= 82) {
        verdict = t('${me.fullCode} 与 ${otLabel} 做朋友非常滋养彼此：你们既有聊得来的共同频道，又能给对方带来新鲜视角与情绪托底，属于越处越省心的长期饭搭子与人生参谋。', { 'me.fullCode': me.fullCode, otLabel });
      } else {
        verdict = t('${meName} 和 ${otName} 的日常节奏挺不一样，反而能把彼此拉出各自的信息茧房！只要尊重不同的约会习惯和社交电量，会成为互相拓宽世界的好搭档。', { meName, otName });
      }

      datingTip = ax.jp === 'diffJP'
        ? t('友情贴士：一起出去玩前先对齐“今天是严谨打卡还是随缘瞎逛”，就能轻松避开 90% 的旅行小摩擦。')
        : t('友情贴士：把这份朋友报告甩进你们的对话框，顺便约顿一直说要吃的饭吧！');
    } else {
      if (totalScore >= 91) tierTitle = t('王炸黄金合伙人 🚀');
      else if (totalScore >= 85) tierTitle = t('高效互补神搭档 💼');
      else if (totalScore >= 78) tierTitle = t('分工清晰潜力组 ⚙️');
      else tierTitle = t('磨合规则见真章 🧭');

      if (totalScore >= 89) {
        verdict = t('${me.fullCode}（${meName}）搭配 ${otLabel}（${otName}），是极其能打的职场/合伙组合！你们在思路开拓、落地节奏与抗压维度形成强力互补，只要分工明确就能跑出 1+1>2 的复利。', { 'me.fullCode': me.fullCode, meName, otLabel, otName });
      } else if (totalScore >= 81) {
        verdict = t('${me.fullCode} 与 ${otLabel} 共事默契度很不错：彼此专业度在线且沟通成本低，提前把目标节点与决策边界划清，非常适合一起啃硬骨头项目或探索轻资产副业。', { 'me.fullCode': me.fullCode, otLabel });
      } else {
        verdict = t('${meName} 与 ${otName} 的工作习惯反差较明显——一个偏重快节奏或结构，一个偏重灵动或共识。先用小项目磨出协作规范，反而能补齐彼此最大的职场盲区。', { meName, otName });
      }

      datingTip = ax.jp === 'diffJP'
        ? t('共事口诀：脑暴阶段放手让创意飞，一旦到了交付节点必须按规则锁死版本，高效又不伤和气。')
        : t('共事口诀：合作前先用一页纸写清「谁拍板、谁交付、怎么分」，清晰边界就是最强信任感。');
    }

    return {
      tierTitle,
      verdict,
      datingTip,
      strengths,
      weaknesses,
      activities,
      futurePlan,
    };
  }

  // ==================== 双人四模式总入口（向后兼容旧签名） ====================
  function computeDualCompatibility(me, other, config, profiles, relationMode = 'lover') {
    const modeId = normalizeRelationMode(relationMode);
    const ax = analyzePairAxes(me, other, config);

    // 同步计算 4 种关系模式的分数，便于前端做直观对比徽章
    const modeScores = {};
    let bestModeId = 'lover';
    let bestScore = -1;
    VALID_REL_IDS.forEach((id) => {
      const s = scoreMode(id, me, other, ax);
      modeScores[id] = s.totalScore;
      if (s.totalScore > bestScore) {
        bestScore = s.totalScore;
        bestModeId = id;
      }
    });

    const active = scoreMode(modeId, me, other, ax);
    const meta = getRelationMeta(modeId);
    const bestMeta = getRelationMeta(bestModeId);
    const deep = buildDeepInsights(modeId, me, other, ax, active.totalScore, profiles);

    return {
      relationMode: modeId,
      modeMeta: {
        id: meta.id,
        icon: meta.icon,
        shortLabel: t(meta.shortLabel),
        label: t(meta.label),
        accent: meta.accent,
        heading: t(meta.heading),
        tipLabel: t(meta.tipLabel),
        posterBadge: t(meta.posterBadge),
        posterEn: meta.posterEn,
      },
      bestModeId,
      bestModeScore: bestScore,
      bestModeLabel: `${bestMeta.icon} ${t(bestMeta.label)}`,
      modeScores,
      totalScore: active.totalScore,
      tierTitle: deep.tierTitle,
      verdict: deep.verdict,
      datingTip: deep.datingTip,
      bothGay: ax.bothGay,
      subScores: active.subScores,
      strengths: deep.strengths,
      weaknesses: deep.weaknesses,
      activities: deep.activities,
      futurePlan: deep.futurePlan,
    };
  }

  function computeAllDualModes(me, other, config, profiles) {
    const out = {};
    VALID_REL_IDS.forEach((id) => {
      out[id] = computeDualCompatibility(me, other, config, profiles, id);
    });
    return out;
  }

  return {
    RELATION_MODES,
    encodeReferralCode,
    decodeReferralCode,
    buildMatchmakerReport,
    computeDualCompatibility,
    computeAllDualModes,
    getAgeMeta,
    getOccMeta,
  };
})();
