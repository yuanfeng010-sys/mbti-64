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
每次发版需同步提升 `index.html`、`js/app.js`（`ASSET_V`）、`js/i18n.js`
三处版本号。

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

树洞留言板后端不在本仓库内：零依赖 Python 服务跑在服务器
`127.0.0.1:8899`（systemd 服务 `treehole.service`，数据 SQLite），
Nginx 在 443 块内反代 `/shudong/`。部署静态站时不要动树洞后端、
数据库与 Nginx 反代规则；管理员口令只存在服务器 systemd unit 的
环境变量里，不进仓库。
