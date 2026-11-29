# Changelog

## Unreleased

### English

- Split mixed snippets into runnable backend/frontend examples and an optional pure quiz. Keep `example.js` as a side-effect-free export entry.
- Validate HTTPS configuration and port; distinguish unconfigured listening, registering, registration success/failure, and shutdown. Register an independent webhook secret and verify its header before dispatch.
- Add real loopback HTTP tests through the actual startup entry with an injected Telegram client, pure scoring/link tests, and CI with the frontend build.
- Declare frontend result/loading/error state; constrain tie-breaking to eligible highest scorers; define empty/no-result behavior. Separate Main Mini App and named-app links and encode start parameters.
- Refresh Railway/Railpack and Telegram client advice using current official docs, keeping the original cache incident as conditional history. Add a cover and preserve the original mechanism image as the historical three-service example.
- No real bot registration, Telegram delivery, client compatibility matrix, or Railway deployment is established by local tests.

### 中文

- 将混合片段拆为可运行的后端、前端和可选纯函数评分；`example.js` 保留无副作用的导出入口。
- 校验 HTTPS 配置与端口，区分未配置监听、注册中、注册成功/失败与关闭；注册独立 Webhook secret，在分发更新前校验请求头。
- 增加经实际启动入口、注入 Telegram client 的 loopback HTTP 测试，以及评分/链接测试和前端构建 CI。
- 显式声明前端 result/loading/error；平局只在合格最高分候选中处理，定义空结果；区分主 Mini App 与具名链接并编码参数。
- 依据当前官方文档更新 Railway/Railpack 和 Telegram 客户端说明，将旧缓存问题保留为条件性历史。添加封面，原机制图保留为三个服务的历史示例。
- 本地测试不代表真实 Bot 注册、Telegram 投递、客户端兼容矩阵或 Railway 部署已经通过。
