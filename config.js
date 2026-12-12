/**
 * MBTI 64 v2.0 全局品牌、档案维度与赞赏配置
 * 修改此文件即可自定义品牌名、海报底部署名、年龄/职业选项与赞赏码，无需修改核心逻辑。
 */
window.MBTI_CONFIG = {
  brandName: 'MBTI 64',
  brandTagline: '64 TYPE PERSONALITY ARCHIVE',
  posterWatermark: 'MBTI 64 · 人格实验室',
  posterCtaText: '长按保存或截图分享 · 测测你的 64 面真实人格',
  dualPosterCtaText: '输入推荐码测测你和 TA 的 64 型灵魂契合度',
  shareUrl: '',
  treeholeEnabled: true, // 纯静态部署没有 /shudong/ 后端时改为 false，同时关闭统计。

  copy: {
    normalHeroTitle: '探索你的 64 面真实人格',
    normalHeroSub: '16 型经典角色 × 4 重进阶亚型 · 7 级精准量表',
    gayHeroTitle: '探索你的 64 面真实人格',
    gayHeroSub: '已解锁 Plan B 高定图鉴 · 专属话题与红娘解析',
  },

  stages: [
    { id: 1, title: '第一幕 · 能量与场域', subtitle: '独处充电还是社交升温' },
    { id: 2, title: '第二幕 · 视角与审美', subtitle: '务实细节还是灵感直觉' },
    { id: 3, title: '第三幕 · 理性与温度', subtitle: '逻辑框架还是情绪共鸣' },
    { id: 4, title: '第四幕 · 节奏与秩序', subtitle: '掌控规划还是随性流动' },
    { id: 5, title: '终幕 · 64型深层内核', subtitle: '果断/纠结 与 温暖/高冷' },
  ],

  // 严格 18+ 成年人年龄分段（映射到 3 套动态年龄题库包：young / prime / mature）
  ageGroups: [
    { id: '18-24', code: 0, label: '18–24 岁', sub: '校园 / 初入职场', pack: 'young' },
    { id: '25-34', code: 1, label: '25–34 岁', sub: '都市进阶 / 稳定期', pack: 'prime' },
    { id: '35-44', code: 2, label: '35–44 岁', sub: '轻熟掌控 / 沉淀期', pack: 'mature' },
    { id: '45+',   code: 3, label: '45+ 岁',   sub: '阅历通透 / 从容期', pack: 'mature' },
  ],

  // 职业大类列表（支持从底部 Apple Sheet 面板一键点选）
  occupations: [
    { id: 'tech',     code: 0,  icon: '💻', label: '互联网 / 科技 / 研发', rhythm: 'fast',     style: 'logic' },
    { id: 'design',   code: 1,  icon: '🎨', label: '设计 / 创意 / 传媒',   rhythm: 'creative', style: 'aesthetic' },
    { id: 'finance',  code: 2,  icon: '📊', label: '金融 / 咨询 / 法律',   rhythm: 'fast',     style: 'logic' },
    { id: 'medical',  code: 3,  icon: '🩺', label: '医疗 / 健康 / 心理',   rhythm: 'steady',   style: 'care' },
    { id: 'edu',      code: 4,  icon: '📚', label: '教育 / 科研 / 学术',   rhythm: 'steady',   style: 'depth' },
    { id: 'public',   code: 5,  icon: '🏛️', label: '体制内 / 国企 / 公共', rhythm: 'steady',   style: 'order' },
    { id: 'biz',      code: 6,  icon: '🚀', label: '商业 / 创业 / 自由职业', rhythm: 'flexible', style: 'drive' },
    { id: 'media',    code: 7,  icon: '🎬', label: '艺术 / 时尚 / 自媒体', rhythm: 'creative', style: 'aesthetic' },
    { id: 'ops',      code: 8,  icon: '📣', label: '运营 / 市场 / 销售',   rhythm: 'social',   style: 'drive' },
    { id: 'eng',      code: 9,  icon: '🏗️', label: '建筑 / 工程 / 制造',   rhythm: 'steady',   style: 'order' },
    { id: 'service',  code: 10, icon: '✈️', label: '航空 / 酒店 / 服务业', rhythm: 'social',   style: 'care' },
    { id: 'fitness',  code: 11, icon: '🏋️', label: '健身 / 运动 / 生活方式', rhythm: 'flexible', style: 'vitality' },
    { id: 'student',  code: 12, icon: '🎓', label: '高校在校 / 留学进修',  rhythm: 'flexible', style: 'depth' },
    { id: 'other',    code: 13, icon: '✨', label: '其他行业 / 暂不透露',  rhythm: 'flexible', style: 'balanced' },
  ],

  // 伴侣年龄段偏好（红娘匹配用）
  agePrefs: [
    { id: 'any',     label: '年龄不限 · 看感觉' },
    { id: 'older',   label: '偏爱年上 · 成熟稳重' },
    { id: 'peer',    label: '偏爱同龄 · 并肩同频' },
    { id: 'younger', label: '偏爱年下 · 鲜活活力' },
  ],

  // 结果页底部自愿赞赏配置（仅在完整结果报告出现后展示）
  reward: {
    enabled: true,
    qrImage: 'assets/reward-wechat.jpg',
    authorName: '林远峰',
    title: '测得准吗？请作者喝点好喝的',
    subtitle: '所有 64 型完整报告、红娘匹配与高清海报永久免费，赞赏完全自愿～',
    skipLabel: '跳过，我最近收入也紧张',
    skipToast: '没关系！祝你早日暴富，帮我转发给朋友测就是最好的支持 ✨',
    tiers: [
      { id: 'cola',   emoji: '🥤', name: '一瓶可乐',   price: '¥3',   reply: '谢谢老板投喂冰阔落！长按下方微信赞赏码选择 ¥3 即可～' },
      { id: 'chips',  emoji: '🍟', name: '一包薯片',   price: '¥6',   reply: '今晚追剧零食有着落了！长按下方赞赏码选 ¥6 就能投喂成功～' },
      { id: 'coffee', emoji: '☕', name: '一杯咖啡',   price: '¥15',  reply: '续命咖啡到账！祝你升职加薪、早日遇见灵魂天菜 ✨' },
      { id: 'vip',    emoji: '💎', name: '土豪请随意', price: '随意', reply: '老板大气！心意无价，长按下方赞赏码随意发挥，祝桃花财运双丰收 ✨' },
    ],
  },
};
