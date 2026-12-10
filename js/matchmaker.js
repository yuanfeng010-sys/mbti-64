/**
 * MBTI 64 v2.0 · AI 红娘匹配引擎 & 纯前端无数据库推荐码系统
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

  function getAgeMeta(ageId, config) {
    return (config.ageGroups || []).find((a) => a.id === ageId) || config.ageGroups[1];
  }

  function getOccMeta(occId, config) {
    return (config.occupations || []).find((o) => o.id === occId) || config.occupations[config.occupations.length - 1];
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

  // ==================== 双人灵魂契合度算法 ====================
  function computeDualCompatibility(me, other, config, profiles) {
    const mePair = GOLDEN_PAIRS[me.baseType];
    const otherPair = GOLDEN_PAIRS[other.baseType];

    // 1. 人格化学反应 (55..99)
    let cognitive = 74;
    if (mePair.top[0] === other.baseType || otherPair.top[0] === me.baseType) {
      cognitive = 97;
    } else if (mePair.top.includes(other.baseType) || otherPair.top.includes(me.baseType)) {
      cognitive = 91;
    } else if (me.baseType === other.baseType) {
      cognitive = 86; // 镜像灵魂
    } else {
      // N/S 同频加分，E/I & J/P 适度互补加分
      if (me.baseType[1] === other.baseType[1]) cognitive += 10;
      if (me.baseType[0] !== other.baseType[0]) cognitive += 5;
      if (me.baseType[2] === other.baseType[2]) cognitive += 4;
      if (me.baseType[3] !== other.baseType[3]) cognitive += 3;
      if (mePair.caution === other.baseType) cognitive = Math.min(cognitive, 68);
    }

    // 2. 64型心态接住力 (60..98)
    let mindset = 78;
    const meA = me.suffix[0], meH = me.suffix[1];
    const otA = other.suffix[0], otH = other.suffix[1];
    if (meA !== otA) mindset += 12; // A 稳住 O 的内耗，黄金互补
    else if (meA === 'A') mindset += 9; // 双 A 干脆高效
    else mindset += 3; // 双 O 互相理解但需防一起想太多

    if (meH !== otH) mindset += 8; // H 融化 C 的慢热边界
    else if (meH === 'H') mindset += 10; // 双 H 温柔治愈
    else mindset += 4; // 双 C 清冷体面不打扰
    mindset = Math.min(98, mindset);

    // 3. 生活节奏与职业默契 (62..97)
    const meOcc = getOccMeta(me.occId, config);
    const otOcc = getOccMeta(other.occId, config);
    const meAge = getAgeMeta(me.ageId, config);
    const otAge = getAgeMeta(other.ageId, config);
    const careerRule = CAREER_MATCH[meOcc.rhythm] || CAREER_MATCH.flexible;

    let lifestyle = 76;
    if (careerRule.bestOccs.includes(otOcc.id)) lifestyle += 14;
    else if (meOcc.id === otOcc.id && meOcc.id !== 'other') lifestyle += 10;
    else lifestyle += 6;

    const ageDiff = Math.abs(meAge.code - otAge.code);
    if (ageDiff === 0) lifestyle += 6;
    else if (ageDiff === 1) lifestyle += 8; // 适度阅历差反而加分
    else lifestyle += 3;
    lifestyle = Math.min(97, lifestyle);

    // 4. 气场与取向共鸣 (65..98)
    let vibe = 82;
    const bothGay = me.persona === 'gay' && other.persona === 'gay';
    if (bothGay) {
      vibe = 94;
    } else if (me.persona === 'gay' || other.persona === 'gay') {
      vibe = 78; // 跨视角灵魂闺蜜/挚友局
    } else if (me.persona !== other.persona) {
      vibe = 90;
    } else {
      vibe = 86;
    }
    if (me.baseType[1] === other.baseType[1]) vibe = Math.min(98, vibe + 4);

    // 加权总分
    const totalScore = Math.round(cognitive * 0.42 + mindset * 0.26 + lifestyle * 0.18 + vibe * 0.14);

    let tierTitle = t('高甜默契拍档');
    if (totalScore >= 93) tierTitle = bothGay ? t('宿命级灵魂天菜 ✨') : t('宿命级灵魂共振 ✨');
    else if (totalScore >= 87) tierTitle = t('双向奔赴高甜局 💘');
    else if (totalScore >= 80) tierTitle = t('互补升温潜力股 🌙');
    else if (totalScore >= 73) tierTitle = t('反差感拉扯火花 ⚡');
    else tierTitle = t('越磨越懂的慢热局 🥂');

    const meName = profiles.types[me.baseType].name;
    const otName = profiles.types[other.baseType].name;
    const otLabel = other.nickname ? `「${other.nickname}」(${other.fullCode})` : other.fullCode;

    // 定制红娘双人锐评
    let verdict = '';
    if (totalScore >= 91) {
      verdict = t('你的 ${me.fullCode}（${meName}）遇上 ${otLabel}（${otName}），属于极其稀缺的高能化学反应！思维频道天然对齐，加上 ${me.suffix} 与 ${other.suffix} 的情绪互补，聊天几乎不会冷场，越深交越容易上头。', { 'me.fullCode': me.fullCode, meName, otLabel, otName, 'me.suffix': me.suffix, 'other.suffix': other.suffix });
    } else if (totalScore >= 82) {
      verdict = t('${me.fullCode} 与 ${otLabel} 是一组很有质感与张力的组合：你们既保留了各自独立的审美与生活节奏，又能在关键时刻稳稳接住对方的情绪软肋，非常适合一起探索世界与共同成长。', { 'me.fullCode': me.fullCode, otLabel });
    } else {
      verdict = t('你们属于极具“反差魅力”的碰撞组合！${meName} 的行事逻辑与 ${otName} 截然不同——前期可能会觉得对方有点难捉摸，但只要多给彼此一点耐心沟通边界，反而能互相打开全新视野。', { meName, otName });
    }

    // 约会/相处建议
    let datingTip = '';
    if (meA === 'O' && otA === 'O') {
      datingTip = t('相处秘籍：你们俩都属于心里戏偏多的细腻派，遇到小误会千万别互相猜心，直接把想说的话温柔讲出来就能立刻破冰。');
    } else if (meH === 'C' && otH === 'C') {
      datingTip = t('相处秘籍：两位都是自带清冷气场的慢热体面人，谁先主动多迈出半步约一顿微醺晚餐，关系就会瞬间升温。');
    } else if (bothGay) {
      datingTip = t('红娘支招：把双人海报直接甩给对方看！从共同喜欢的音乐、电影或约一家氛围感小馆切入，很容易一拍即合。');
    } else {
      datingTip = t('红娘支招：分享你们的双人匹配海报给对方聊聊哪一条最准，是最自然又不尴尬的破冰开场白。');
    }

    return {
      totalScore,
      tierTitle,
      verdict,
      datingTip,
      bothGay,
      subScores: [
        { label: t('人格化学反应'), score: cognitive, color: '#a78bfa' },
        { label: t('64型情绪接住'), score: mindset, color: '#f472b6' },
        { label: t('职业与生活步调'), score: lifestyle, color: '#38bdf8' },
        { label: t('气场与审美共鸣'), score: vibe, color: '#34d399' },
      ],
    };
  }

  return {
    encodeReferralCode,
    decodeReferralCode,
    buildMatchmakerReport,
    computeDualCompatibility,
    getAgeMeta,
    getOccMeta,
  };
})();
