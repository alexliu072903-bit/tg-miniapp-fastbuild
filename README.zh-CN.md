# Telegram Mini App Fastbuild

**[English](README.md) | 中文**

一份 Telegram Mini App 部署指南与小型可运行示例。可配合 Claude Code、Codex、Cursor、其他读取 `SKILL.md` 的 Agent，也可以由开发者直接阅读。

![纸飞机沿三个已打勾的服务模块抵达手机](docs/assets/cover.webp)

示例分开了 Webhook 后端、双语前端和可选的人格测试。它不要求所有 Mini App 都采用测试题、数据库或一套新的平台 runtime。

## 先选对入口

- **新项目**：先核对已有 Bot、仓库与域名，再改示例；只有尚无仓库时才初始化 Git。
- **已有部署**：保留仓库、remote、服务和历史，对照实际文件与配置检查，不重新创建。
- **排错**：先确定失败发生在构建、监听、注册、鉴权后的更新处理、页面加载还是启动链接，再改配置。

[Skill](SKILL.md) 提供任务路由；[实现合同](docs/contract.md) 说明状态与验证边界。

## 安装 Skill

Claude Code：

```bash
git clone https://github.com/alexliu072903-bit/tg-miniapp-fastbuild ~/.claude/skills/tg-miniapp-fastbuild
```

Codex：

```bash
git clone https://github.com/alexliu072903-bit/tg-miniapp-fastbuild ~/.codex/skills/tg-miniapp-fastbuild
```

其他 host 使用自己的 skills 目录，或直接读取 `SKILL.md`。已有 checkout 应复用，不覆盖克隆。安装指南不等于授权操作 BotFather、push、修改 Webhook 或部署 Railway。

## 本地运行与验证

需要 Node.js 22+ 与 npm。在本仓库执行：

```bash
npm ci --prefix backend
npm ci --prefix frontend
npm test
npm run build
```

测试从后端的实际启动入口通过 loopback HTTP 调用，只替换 Telegram client；不会请求 Telegram、真实 Bot 或 Railway。禁止本机监听的 sandbox 会报 `EPERM`，应在允许 loopback 的环境运行同一组 HTTP 测试，不跳过它们。CI 执行测试和前端构建。

前端运行 `npm --prefix frontend run dev`。本地后端先将 `backend/.env.example` 复制为 `backend/.env` 并填写，再运行 `npm --prefix backend run dev`。`WEBHOOK_URL` 留空时只启动监听，不联系 Telegram，也不声称 Bot 已就绪；填写公开地址会发起真实注册，只用于你有权配置的 Bot。

## 按文件修改

- [backend/config.js](backend/config.js) 校验配置；[backend/index.js](backend/index.js) 负责 HTTP 与注册状态；[backend/bot.js](backend/bot.js) 提供英俄双语 `/start`。
- [frontend/src/App.jsx](frontend/src/App.jsx) 显式声明语言、页面、result、loading 和 error，默认进入普通应用首页，测试题只是可选分支。
- [链接构造](frontend/src/lib/links.mjs) 与[可选评分](frontend/src/optional/quiz.mjs) 是纯模块。`example.js` 只转导出这些函数，导入时不启动服务。
- 前后端各有自己的 manifest、lockfile 和 Railway 配置。`VITE_*` 是公开的构建期值，不放 Bot Token 或 Webhook secret。

## 分阶段部署

1. **BotFather 与仓库**：新建或复用目标 Bot，token 不进入源码。按产品需要配置 Main Mini App 或具名应用。复用已有 Git 仓库；仓库可见性和 push 需要对应授权。
2. **前端**：Railway 服务 Root Directory 为 `/frontend`，配置文件路径为 `/frontend/railway.json`。构建并提供 `dist`，取得 HTTPS 域名。设置公开的 `VITE_BOT_USERNAME`、`VITE_MINI_APP_KIND`（`main` 或 `named`），具名应用再填 short name，之后重新构建。示例前端没有业务 API 或数据库依赖。
3. **后端**：Root Directory 为 `/backend`，配置文件路径为 `/backend/railway.json`。设置 `BOT_TOKEN`、前端 HTTPS 地址 `MINI_APP_URL`，以及独立随机的 `WEBHOOK_SECRET`。取得后端域名前，`WEBHOOK_URL` 留空；监听状态为 `listening_unconfigured`，`/ready` 返回 503。
4. **注册**：把 `WEBHOOK_URL` 改成后端 HTTPS origin，不带路径或 query。示例追加 `/bot/webhook`，注册时传 `secret_token`。只有 Telegram 接受注册，才进入 `registered`；已配置但注册失败时输出不含秘密的失败信息，CLI 非零退出。
5. **检查投递与客户端**：`/health` 只代表存活，`/ready` 应为 200。缺少或错误的 Webhook secret 在 `handleUpdate` 前返回 403。安全地查看 Webhook 状态，再在获授权的 Bot 上检查 `/start`、应用打开、语言切换和目标链接。按实际客户端与版本核验，包括需要支持的桌面端。

数据库按产品需要添加。有持久化数据时再单独部署 PostgreSQL，凭据保留在服务端。现有机制图展示的是最初的三个服务部署，不是这个 starter 的强制结构。

![原部署流程中的 Bot、代码、服务、Webhook 与公开链接检查](docs/assets/mechanism.zh.svg)

*机制图解释原部署路径，不是已部署系统的截图。*

## 链接与信任边界

在 BotFather 配置 Main Mini App 后，使用 `https://t.me/BOT_USERNAME?startapp`；单独配置的具名应用使用 `https://t.me/BOT_USERNAME/SHORT_NAME`。函数会编码非空 start parameter，不会凭空补 short name。`/app` 仅在实际配置的名称就是 `app` 时成立。[Telegram 主应用文档](https://core.telegram.org/bots/webapps#launching-the-main-mini-app)、[具名链接](https://core.telegram.org/bots/webapps#direct-link-mini-apps)。

前端在 SDK 可用时调用 `ready()`，没有基于身份的业务接口。后续若增加此类接口，应在服务端校验原始 `initData`；`initDataUnsafe` 和分享参数不能当登录凭据。客户端能力要按版本测试，不能笼统认定桌面端不支持。[初始化与校验](https://core.telegram.org/bots/webapps#initializing-mini-apps)、[客户端调试](https://core.telegram.org/bots/webapps#debug-mode-for-mini-apps)。

## 2026 年 11 月 29 日核对的平台说明

- Railway 支持 GitHub 部署；检查服务根目录和分支，不禁止导入。配置文件路径仍从仓库根开始指定，不随服务 Root Directory 改变。[Monorepo 文档](https://docs.railway.com/deployments/monorepo)。
- 示例选用当前 Railpack 配置；已有项目可能使用其他受支持的 builder。[Railway 配置](https://docs.railway.com/config-as-code/reference)。
- 使用 Railway 的 `PORT`。手动覆盖时必须为整数，并让应用和域名指向同一端口。[网络配置示例](https://docs.railway.com/deployments/monorepo)。
- 保持 lockfile 一致，使用 `npm ci` 获得可重复安装。旧项目遇到过 `EBUSY` 缓存冲突，当时用 `npm install` 绕过；现在应先检查日志与缓存配置。Railpack 已说明对 `npm ci` 等命令的缓存处理。[Railpack Node 文档](https://railpack.com/languages/node/)。
- 注册使用独立的 `secret_token` 和对应请求头。Token 格式正确不代表已验证 Bot 所有权或真实投递。[Telegram Webhook API](https://core.telegram.org/bots/api#setwebhook)。

## 来源与范围

最初的指南来自在 Railway 部署的英俄双语人格测试。这次将混合代码拆成可测试示例，并更新只适用于当时部署的说法。本地测试与构建不能代替云端投递、用户身份接口或客户端兼容矩阵的实际验收；本仓库的本地检查不部署真实 BotFather 或 Railway 资源。

MIT 开源。更新见 [CHANGELOG](CHANGELOG.md)。
