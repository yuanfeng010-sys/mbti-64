# MBTI 64 · 探索你的 64 面真实人格

纯静态 MBTI 人格测试站：16 型经典角色 × 4 重进阶亚型，测出 64 种人格。

在线体验：https://64mbti.top

## 功能

- 两种模式：快速测试 60 题 / 完整测试 120 题，7 级量表
- 六个维度：E/I、S/N、T/F、J/P、A/O、H/C，每维正反向均衡出题
- 常规模式 + Gay 彩蛋模式（专属题库、Plan B 高定图鉴、专属结果解析）
- 规则配对建议：按 16 型黄金互补配对表给 Top 3 理想伴侣 + 易踩坑类型，另有职业节奏互补推荐与纯前端推荐码系统
- 分年龄段动态题库：18–24 岁与 35+ 岁自动替换 24 道贴合当下人生处境的场景题，25–34 岁用基准题库
- 测完可导出结果海报（Canvas 生成，含推荐码与分享文案），支持微信打赏
- 测试进度自动保存在浏览器本地，刷新后可继续

## 使用

纯静态 HTML + CSS + JS + WebP，无需安装、无需构建，任意静态服务器都能托管：

```bash
# 本地预览
python3 -m http.server 8000
# 打开 http://localhost:8000/
```

或直接部署到 Nginx / Caddy / GitHub Pages 等静态托管。

## 自定义

改 `config.js` 即可自定义站名、海报文案、水印、分享链接、五个测试阶段名称，无需改核心代码。

## 目录结构

```
index.html          入口页面
config.js           品牌与分享配置
css/                样式
js/                 测试引擎（app.js）、海报生成（poster.js）、红娘匹配（matchmaker.js）
data/               题库与人格档案
  questions-*.js         2064 道主测题，含 1248 道职业场景题
  tiebreakers.js         两个模式各 18 道补充场景
  questions-age-packs.js 分年龄段动态替换题包（18–24 / 35+ 各 24 题）
  profiles.js            64 型人格档案
assets/planA/       常规模式 16 型图鉴
assets/planB/       Gay 模式 16 型高定图鉴
assets/reward-wechat.jpg  微信打赏二维码
```

## 本地验证

运行 `node i18n/check.mjs` 检查语言数据，`node tests/simulate.mjs 285` 验证组卷和计分键，
`python3 -B tests/treehole_test.py` 在临时数据库中检查树洞。它们都是开发时检查，部署静态站无需 Node 或构建步骤。

逐题答案只存本机。完成后向同源树洞发送分型代码作汇总，限流用的网络标识见 DEPLOY.md。
完整分享链接含自选档案与六维分数，分享前请先查看说明。只想分享分型时可选“只复制分型和测试首页”。
此项目面向自我了解与交流，没有经过常模标定，不能用于招聘筛选或临床诊断。

## 开源协议

MIT License，见 [LICENSE](LICENSE)。
