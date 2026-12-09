/**
 * MBTI 64 全局品牌与分享配置
 * 修改此文件即可自定义你的测试站名称、海报底部署名与二维码/分享文案，无需改动核心代码。
 */
window.MBTI_CONFIG = {
  // 品牌主名称（显示在首屏顶部徽章与页面标题）
  brandName: 'MBTI 64',

  // 品牌副标（显示在导出海报顶部）
  brandTagline: '64 TYPE PERSONALITY ARCHIVE',

  // 海报底部署名水印（可随时改成你的抖音号 / 小红书号 / 公众号名称）
  posterWatermark: 'MBTI 64 · 人格实验室',

  // 海报底部引导文案
  posterCtaText: '长按保存或截图分享 · 测测你的 64 面真实人格',

  // 分享链接（留空则自动使用当前网页地址）
  shareUrl: '',

  // 常规模式与 Gay 彩蛋模式首屏文案
  copy: {
    normalHeroTitle: '探索你的 64 面真实人格',
    normalHeroSub: '16 型经典角色 × 4 重进阶亚型 · 7 级精准量表',
    gayHeroTitle: '探索你的 64 面真实人格',
    gayHeroSub: '已解锁 Plan B 高定图鉴 · 专属话题与结果解析',
  },

  // 5 个测试阶段名称（120 题每 24 题一个阶段，60 题每 12 题一个阶段）
  stages: [
    { id: 1, title: '第一幕 · 能量场域', subtitle: '独处充电还是社交升温' },
    { id: 2, title: '第二幕 · 感知与审美', subtitle: '现实细节还是灵感直觉' },
    { id: 3, title: '第三幕 · 理性与温度', subtitle: '逻辑框架还是情绪共鸣' },
    { id: 4, title: '第四幕 · 节奏与秩序', subtitle: '掌控规划还是随性流动' },
    { id: 5, title: '终幕 · 64型内核', subtitle: '果断/纠结 与 温暖/高冷' },
  ],
};
