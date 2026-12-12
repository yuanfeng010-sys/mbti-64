# 部署说明（64mbti.top 线上环境）

## 从 v2.8.8 升级到 v2.8.9

1. 在非公开目录解压源码，备份现有静态文件、线上配置、树洞程序和数据库。保留现网 `config.js`、`/etc/treehole.env` 和 SQLite 数据。旧配置没有 `treeholeEnabled` 时默认启用树洞，纯静态站请显式设为 `false`。
2. 主站发布目录只放 `index.html`、`css/`、`js/`、`data/`、`assets/` 及现网 `config.js`。首次部署可使用包内配置。先更新资源再切换入口。服务端程序、检查脚本和文档留在公开目录之外。
3. 启用树洞时，另行将 `treehole/index.html` 和 `treehole/app.py` 一起更新至原服务目录（下例为 `/opt/treehole/`），使用原环境配置重启树洞服务。新增响应字段沿用原表结构，无需重建数据库或更换现有密钥。
4. 核对两个页面引用的资源版本均为 `2.8.9`。验证续答、旧分享链接、单人和双人海报、树洞列表和回复。需要回退时，一并恢复先前的静态文件和树洞程序，保留最新留言数据。

本站为纯静态站，线上部署在 Oracle Cloud 东京节点（Ubuntu 24.04）的 Nginx 上，
站点根目录 `/var/www/mbti64`，域名 `64mbti.top`，HTTPS 由 Let's Encrypt 证书
（自动续期）提供，HTTP 自动跳转 HTTPS。

## Nginx 关键配置

站点配置在服务器 `/etc/nginx/sites-available/64mbti-top`，443 块内包含一条
首页不缓存规则（2026-12-11 加入）：

```nginx
location = /index.html {
    add_header Cache-Control "no-cache, must-revalidate";
}
```

原因：`index.html` 若无 `Cache-Control`，浏览器会启发式缓存旧首页，
导致用户打开旧版界面与新版资源串版（例如题库数字、弹窗菜单缺失）。
静态资源（JS/CSS/图片）靠版本号查询参数（`?v=x.y.z`）破缓存，
每次发版更新两个入口文件的版本号（主站 index.html 和独立部署的 treehole/index.html）。
app.js 与 i18n.js 从各自 script 地址继承版本参数。先上传资源，最后原子切换入口。
查询串能使新入口请求新地址，不能保护旧页面继续加载已被覆盖的同名资源。
大版本建议将资源放在版本目录并保留前一版。验收 /、/index.html 与 /shudong/ 的响应头，
检查 CDN 缓存键包含查询串，微信中分别测试历史链接、冷启动、断网重试。

## 发布流程

以下示例假设暂存目录 `~/mbti64-vXXX/` 只包含上述主站运行文件，并且服务器已有线上配置。同步前先备份现网目录与树洞数据。

```bash
sudo rsync -a --chown=1101:1101 --exclude config.js ~/mbti64-vXXX/ /var/www/mbti64/
find /var/www/mbti64 -type d -exec chmod 755 {} +
find /var/www/mbti64 -type f -exec chmod 644 {} +
```

注意：

- **不加 `--delete`**，避免误删服务器上仓库外的文件。
- **`config.js` 排除同步**：服务器上的 `config.js` 为线上配置，不被部署覆盖。
- 同步后核对关键文件 md5，并从外部 curl 验证首页与树洞返回 200。

## 树洞（/shudong/）

树洞留言板源码在本仓库 `treehole/` 目录：

- `treehole/app.py`：零依赖 Python 后端，跑在服务器 `/opt/treehole/app.py`，
  监听 `127.0.0.1:8899`，数据 SQLite（`/var/lib/treehole/messages.db`，
  数据库文件不进仓库）。
- `treehole/index.html`：树洞前端，服务器上放在 `/opt/treehole/index.html`，
  由后端直接提供；Nginx 在 443 块内把 `/shudong/` 反代到后端。
- `treehole/treehole.service` 的新模板启用本机反代模式，读取独立的 `/etc/treehole.env`。该文件由 root 持有、权限 0600，放在 Web 根目录外。用两个独立随机值设置 TREEHOLE_SALT 和 TREEHOLE_ADMIN_KEY，每个可用一次 `openssl rand -hex 32` 在服务器本地生成。缺少私有 salt 服务会拒绝启动，没有管理员口令则禁用删帖。
- 先备份旧 unit、反代配置和数据库（SQLite 在线备份或停服后备份，考虑 WAL）。准备好环境文件，再部署后端并更新 unit。更换 salt 及网络标识计算方式后旧点赞去重与冷却标识不再匹配，旧帖和点赞数仍保留。
- 在 Nginx 的 http 块引入 `treehole/nginx-limits.conf`，443 server 块用 `treehole/nginx-shudong.conf`。本机反代应覆盖 X-Real-IP，禁止后端公网直连。若另有 CDN，先在边缘和源站校验可信代理链，不能直接沿用这份单层配置。合并父级的安全响应头，执行 `nginx -t` 后再重载。确认不记录带旧分享查询串的访问日志。
- `systemctl daemon-reload` 后重启服务，验证两位独立访客正常发帖和点赞。旧客户端共享出口时依然可能相互限流。统计冷却记录会在后续成功计数时清理，留言、回复和点赞的去重标识随记录保留。管理操作为隐藏，不清空数据库行。回滚时成套恢复原服务、配置并验证，数据库勿覆盖新留言。

仅发布主站时无需调整反代规则或数据库。需要本版树洞功能时，按前述升级步骤另行更新树洞程序。
