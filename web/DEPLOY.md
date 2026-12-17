# 部署指南

「练了吗」Web 版部署到 Vercel 的完整步骤。**本文件只是准备，尚未执行任何部署。**

## 技术栈现状

- Next.js 15.5（App Router）+ React 19 + TypeScript
- Tailwind CSS v4（`src/app/globals.css`）
- Prisma 6
- 本地：SQLite（`DATABASE_URL="file:./dev.db"`）→ 生产：PostgreSQL

Prisma schema 刻意保持 SQLite/Postgres 双兼容：**无 enum、无原生 Json、无 `@db.` 注解**。
枚举值用 `String` 存，JSON 用字符串存。因此换库不需要改 schema。

## 1. 准备数据库

推荐 Neon（免费额度够用，且给的是标准 Postgres 连接串）。备选 Vercel Postgres。

1. 在 Neon / Vercel Postgres 控制台新建一个数据库
2. 拿到连接串，形如：

```
postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require
```

Vercel Postgres 若由 Vercel 托管，平台会自动注入 `POSTGRES_URL` 等变量，
在 Project Settings → Environment Variables 里手动把它复制成 `DATABASE_URL` 即可。

> SQLite 的 `dev.db` **不要**上传到生产。Vercel 的文件系统是只读且临时的，
> 就算能部署上去数据也不会持久化。生产必须用 Postgres。

## 2. 导入仓库到 Vercel

1. Vercel Dashboard → Add New → Project
2. 选择本仓库
3. **Root Directory 设为 `web`**（关键，仓库里 Flutter 代码和 Web 代码同在一个仓库）
4. Framework Preset 选 Next.js，Build Command 保持默认
5. Install Command 保持默认（npm 会读 `web/package.json`）

## 3. 环境变量

在 Project Settings → Environment Variables 添加（三个环境都要配）：

| 变量 | 必需 | 说明 |
| --- | --- | --- |
| `DATABASE_URL` | 是 | Postgres 连接串，见上一步 |
| `AUTH_SECRET` | 是 | JWT 签名密钥。生成：`openssl rand -base64 32` |
| `LLM_BASE_URL` | 否 | OpenAI 兼容端点，不带结尾斜杠，例如 `https://api.example.com/v1` |
| `LLM_API_KEY` | 否 | 云端 LLM 的 key |
| `LLM_MODEL` | 否 | 模型名，例如 `gpt-4o-mini` |

注意：

- **生产必须重新生成 `AUTH_SECRET`**，不要复用本地 `.env` 里的值，否则线上会话可被伪造。
- LLM 三项任一为空，宠物功能会降级成「未配置」的离线回复，页面照常可用，不会 500。
  所以没配 LLM 也能先上线。
- key 只在服务端使用（`src/lib/llm.ts`），不会下发到浏览器。

## 4. 首次部署后同步表结构

部署成功后，在 Vercel 的 Shell 或本地对生产库执行其一：

```bash
# 方式 A：直接按 schema 推送（推荐首次使用，快且无迁移历史负担）
npx prisma db push

# 方式 B：走迁移文件（后续迭代推荐，会留下迁移历史）
npx prisma migrate deploy
```

先把 `DATABASE_URL` 指向生产库再执行。`prisma generate` 在构建阶段会自动跑，
不需要手动执行。

## 5. 关于 Turbopack

开发用 `npm run dev`（`next dev --turbopack`），速度更快。

**生产构建默认走 webpack**。`package.json` 里的 `build` 脚本目前是
`next build --turbopack`，如果构建报错（日志里出现 Turbopack 相关的编译错误、
内存溢出、或资源处理差异），去掉 `--turbopack` 即可：

```json
"build": "next build",
```

Next 15 的 Turbopack build 已可用但仍偶有问题，**生产求稳建议用 webpack**。
这是唯一需要根据实际构建结果二选一的地方。

## 6. 构建期常见坑（本项目已规避）

- 客户端组件 import 了 server-only 模块 → 编译报错。本项目的 `'use client'`
  组件（CheckinClient / GoalEditor / Chat / ThemeToggle / SharePoster）只从
  `src/lib/theme.ts`、`src/lib/poster.ts` 这类纯函数模块取东西，不碰
  `prisma` / `jose`。
- `useSearchParams` 需要 Suspense 包裹 → 本项目没有用到该 hook。
- 动态路由缺 `export const dynamic = 'force-dynamic'` → 所有读用户数据的页面
  （`/`、`/checkin`、`/reports`、`/goal`、`/pet`）都已显式声明，避免被静态化。
  这几个页面都依赖 httpOnly cookie 鉴权 + 每次请求读库，必须是动态的。

## 7. 部署后自检

```bash
# 登录页能打开
curl -I https://<your-domain>/login

# 未登录访问受保护页面应 307 到 /login
curl -I https://<your-domain>/reports

# PWA manifest 可见
curl https://<your-domain>/manifest.webmanifest
```

浏览器端：DevTools → Application 面板应能看到 Manifest 与 Icons；
Lighthouse 应能识别为 PWA（离线壳部分见下方取舍）。

## 8. 本阶段的功能取舍

### Service Worker：已放弃

只保留了 `manifest.ts` + `icon.svg`，**没有引入 service worker**。

理由：next-pwa 与 Next 15 + Turbopack 的组合存在已知冲突，且需要额外的构建配置改动
（`next.config.ts` wrap 配置）。为了一个离线壳承担构建失败的风险不划算。

影响：无法离线打开应用、无法拦截请求做缓存。manifest 仍然生效，所以「添加到主屏幕」、
独立窗口模式、图标、启动画面都正常。后续若真需要离线能力，建议等 Vercel
部署验证通过后，单独用一个手写的 `public/sw.js` + 简单注册逻辑补上，
不要为此改构建配置。

### Web Push：仅方案，未写代码

见文末附录。

## 附录：Web Push 方案（待实现）

优先级最低，本阶段只出方案。

**整体思路**：VAPID 密钥对 + 订阅表 + 定时任务发送。

1. **密钥**：用 `web-push` 库生成一对 VAPID 公私钥，存进环境变量
   `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `VAPID_SUBJECT`（subject 用 `mailto:`）。
   生产密钥必须固定，不能每次启动重新生成，否则已有订阅全部失效。

2. **数据表**：需要新增 `PushSubscription` 表，字段大致为
   `id / userId / endpoint(unique) / p256dh / auth / createdAt`。
   endpoint 是长字符串，唯一索引即可。注意：**这个表涉及 userId，属于用户数据，
   加之前要确认 schema 的双兼容约束（都是 String，无需注解）**。

3. **订阅 API**：
   - `POST /api/push/subscription` 存 endpoint 与两把钥匙，过 `getSessionUserId` 鉴权，
     只允许写自己的订阅（与 P1~P3 的 API 保持同一套写法）。
   - `DELETE /api/push/subscription` 取消订阅。
   - 前端在「打卡页」或「设置」里加开关，调用
     `Notification.requestPermission()` → `pushManager.subscribe({userVisibleOnly: true, applicationServerKey})`
     → 把结果 POST 给服务端。

4. **发送**：建议做成定时任务而非 API 路由（Vercel Cron 或外部调度器），
   每天 21:00 扫描「当天未打卡」的用户，逐个发送。内容按 Flutter 版
   `generateAutonomousCheckInNudge` 的四档口吻生成，注意**必须带自主感支持原则**：
   不说「你必须」，只给选择权。

5. **收尾**：订阅会大量失效（用户卸载、浏览器清理），所以每次发送要处理 404/410，
   收到就删掉对应订阅记录，否则表会膨胀。

**未实现的理由**：需要新增数据表、引入 `web-push` 依赖、配置 VAPID 密钥与定时任务，
超出本阶段「体验收尾」的范围，且属于新增能力而非收尾。建议放在部署上线稳定、
有了真实用户之后再做。
