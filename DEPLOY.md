# 部署说明（64mbti.top 线上环境）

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

1. 本地改完后提交并打标签（如 `v2.8.2`），推送 GitHub `main` 与标签。
2. 用 `git archive` 打部署包 zip。
3. 上传服务器解压到暂存目录，先备份现网目录与树洞数据，再同步：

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
- `treehole/treehole.service`：systemd unit 模板，部署到
  `/etc/systemd/system/treehole.service`；其中 `TREEHOLE_ADMIN_KEY`
  为占位符 `__ADMIN_KEY__`，真值只写在服务器的 unit 里，不进仓库。
- `treehole/nginx-shudong.conf`：Nginx 反代片段参考。

重建树洞：把 `app.py`、`index.html` 放到 `/opt/treehole/`（属主 www-data），
建 `/var/lib/treehole/`（属主 www-data），装 unit 并填管理员口令后
`systemctl enable --now treehole`，Nginx 加反代片段后 reload。
部署静态站时不要动树洞后端、数据库与反代规则。
