# 老赖不赖 / 美百年门店学习

面向门店团队的短视频与直播实战学习 PWA。菜单栏包含 **好案例、强人设、拍摄教程、剪辑教程、直播陪跑** 五个版块，每个版块都支持管理员实时上传图文与视频，门店同事打开链接即可学习，无需登录。

- 线上地址：https://x13502239474-oss.github.io/store-learning-hub/
- 部署方式：GitHub Pages（静态托管）+ Supabase（数据库 / 存储 / 登录 / Realtime）
- 当前状态：已接入 Supabase 云端同步（项目 `store-learning`，区域 ap-southeast-1），五版块 + 15 篇示例内容已就绪

---

## 一、功能清单

| 模块 | 说明 |
| --- | --- |
| 五个版块 | 好案例、强人设、拍摄教程、剪辑教程、直播陪跑，各有独立主色、头图与内容流 |
| 浏览与检索 | 搜索标题/摘要/标签/正文，按图文/视频筛选，按最新/最热排序 |
| 图文详情 | 轻量 Markdown 正文（`##` 小标题、`-` 列表、`1.` 步骤、`**加粗**`、`>` 引用）、多图九宫格与灯箱预览 |
| 视频播放 | 支持上传视频文件或粘贴可直链播放的视频地址，内置原生播放器（16:9） |
| 实时上传 | 管理员后台上传封面、批量图片（自动压缩至 1920px 内并显示进度）、视频（显示上传进度条） |
| 实时同步 | Supabase Realtime 推送，管理员发布/修改/删除后，门店端无需刷新自动更新；本机模式用 BroadcastChannel 跨标签页同步 |
| 权限控制 | 仅管理员白名单账号可发布、编辑、删除；匿名用户只能读取已发布内容（Postgres RLS 强制） |
| 内容管理 | 内容统计、按版块/状态筛选、草稿、精选置顶、编辑、删除 |
| PWA | 可安装到桌面/主屏幕、离线访问已缓存页面与示例视频、自动更新 |
| 双模式 | 配置 Supabase 即云端同步模式；未配置时自动进入「本机演示模式」（数据存浏览器 IndexedDB），功能完全可用 |

---

## 二、技术栈

- **前端**：React 19 + TypeScript + Vite 8 + React Router（Hash 路由，兼容 GitHub Pages）
- **PWA**：vite-plugin-pwa（Workbox 预缓存应用壳与示例视频、图片运行时缓存）
- **后端**：Supabase（Postgres + RLS、Storage、Auth、Realtime），`@supabase/supabase-js`
- **样式**：原生 CSS 设计系统（无 UI 框架依赖），移动端优先、桌面端自适应
- **图标/示例视频**：`sharp` 生成 PWA 图标，`ffmpeg` 生成 4 段版块示范短片（已随仓库提交，构建时无需再生成）

---

## 三、目录结构

```
├─ .github/workflows/deploy.yml   # 自动构建并发布到 gh-pages 分支
├─ public/
│  ├─ config.js                   # 运行时配置（可填 Supabase URL / anon key）
│  ├─ icons/                      # PWA 图标（192 / 512 / maskable / apple-touch）
│  └─ samples/                    # 内置示例视频与封面帧
├─ scripts/
│  ├─ gen-icons.mjs               # 生成图标
│  ├─ gen-samples.mjs             # 用 ffmpeg 生成示例短视频
│  └─ gen-seed-sql.mjs            # 由示例内容生成 supabase/seed.sql
├─ src/
│  ├─ config.ts                   # 站点/后端配置
│  ├─ data/                       # 版块定义 sections.ts、示例内容 seed.json
│  ├─ lib/                        # 后端适配（云端/本机）、登录上下文、工具、Hooks
│  ├─ components/                 # 导航、卡片、封面、Markdown、灯箱、弹窗、Toast
│  ├─ pages/                      # 版块页、详情页、登录、管理后台、编辑器
│  └─ styles.css                  # 设计系统与全部样式
└─ supabase/
   ├─ schema.sql                  # 建表、RLS、存储桶、Realtime、管理员函数
   └─ seed.sql                    # 15 篇示例内容（可重复执行）
```

---

## 四、本地开发

环境要求：Node.js ≥ 20.19（推荐 22）。

```bash
npm install
npm run dev        # 本地开发：http://localhost:5173/
npm run build      # 类型检查 + 生产构建（输出 dist/）
npm run preview    # 预览构建产物：http://127.0.0.1:4173/
npm run typecheck  # 仅类型检查
```

> 构建到 GitHub Pages 子路径时指定 `VITE_BASE`，例如：`VITE_BASE=/store-learning-hub/ npm run build`（PowerShell：`$env:VITE_BASE="/store-learning-hub/"; npm run build`）。

---

## 五、两种运行模式

### 1. 本机演示模式（未配置 Supabase 时自动启用）

未配置 Supabase 时自动启用：

- 内容与上传的图片、视频保存在**当前浏览器**的 IndexedDB 中，刷新/重启不丢失；
- 同一浏览器的多个标签页之间通过 BroadcastChannel 实时同步；
- 进入管理端：`/#/login`，邮箱留空，口令 `888888`；
- 内置 15 篇示例内容（每版块 3 篇，其中 4 篇带示范视频），可直接体验完整流程；
- 局限：**不同设备 / 不同门店之间不同步**。需要多门店共享时请按下一节接入 Supabase。

### 2. 云端同步模式（Supabase，推荐正式使用）

配置后无需改动任何页面代码，重新部署即可切换。

#### 步骤 1：创建 Supabase 项目

1. 打开 https://supabase.com 注册并登录；
2. `New project` → 项目名任意（如 `store-learning`）→ Region 选 Singapore 或 Tokyo → Free 套餐 → 设置数据库密码 → 等待创建完成。

#### 步骤 2：初始化数据库与存储

进入项目 → 左侧 `SQL Editor` → `New query`，依次执行：

1. 粘贴并运行 [`supabase/schema.sql`](supabase/schema.sql) 全部内容（建表、权限、存储桶、Realtime、管理员函数，可重复执行）；
2. 新建查询，粘贴并运行 [`supabase/seed.sql`](supabase/seed.sql)（写入 15 篇示例内容，可重复执行；不需要示例内容可跳过）。

#### 步骤 3：创建管理员账号并加入白名单

1. 左侧 `Authentication` → `Users` → `Add user` → `Create new user`，填写管理员邮箱和密码，勾选 **Auto Confirm User**；
2. 回到 `SQL Editor` 执行（把邮箱换成你的管理员邮箱）：

```sql
select public.grant_admin('admin@example.com');
```

返回 `已设为管理员：admin@example.com` 即成功。可重复执行该语句添加多位管理员。

#### 步骤 4：填入项目配置

在 Supabase 项目 `Project Settings → API（Data API）` 复制 `Project URL` 与 `anon public` key，二选一配置：

- **方式 A（推荐）**：GitHub 仓库 `Settings → Secrets and variables → Actions → Variables` 新建两个变量：
  - `VITE_SUPABASE_URL`：`https://xxxx.supabase.co`
  - `VITE_SUPABASE_ANON_KEY`：`eyJhbGciOi...`（anon public key）
  然后重新运行部署工作流（推送任意提交或手动 `workflow_dispatch`）。
- **方式 B（免重新构建）**：直接编辑仓库里的 `public/config.js` 并提交：

```js
window.__APP_CONFIG__ = {
  supabaseUrl: 'https://xxxx.supabase.co',
  supabaseAnonKey: 'eyJhbGciOi...',
}
```

> `anon public` key 是公开信息，写入前端代码是 Supabase 的标准用法，数据安全由数据库的 RLS 权限规则保证；**切勿**把 `service_role` key 放进前端或仓库。

配置成功后，登录页与页脚会显示「云端同步模式 / 云端实时同步」。

#### 可选：调整上传大小

- 图片：前端会自动压缩到最长边 1920px（单张原图上限 15MB）。
- 视频：站点限制单个视频 ≤ 50MB（Supabase 免费套餐默认单文件 50MB）。如需更大视频，可在 `Project Settings → Storage` 调大全局文件大小上限，并同步修改 `src/config.ts` 中的 `MAX_VIDEO_MB`；更推荐压缩到 1080P、1 分钟内再上传，或使用「视频链接」。

---

## 六、部署到 GitHub Pages

仓库已包含 `.github/workflows/deploy.yml`，推送到 `main` 分支即自动构建并发布到 `gh-pages` 分支：

1. 新建公开仓库（本仓库名为 `store-learning-hub`），推送代码；
2. 仓库 `Settings → Pages` → Source 选择 `Deploy from a branch` → Branch 选择 `gh-pages` / `/ (root)` → Save；
3. 等待 Actions 完成，访问 `https://<用户名>.github.io/<仓库名>/`。

如果使用其他仓库名，工作流会自动把 `VITE_BASE` 设为 `/新仓库名/`，无需改动代码。

---

## 七、管理员使用指南

1. **登录**：点击右上角「管理员」→ 输入邮箱和密码（本机演示模式输入口令 `888888`）。
2. **发布内容**：管理后台点击「新建内容」或版块页右下角悬浮「发布」按钮：
   - 选择发布版块与内容类型（图文 / 视频）；
   - 填写标题（必填）、摘要、正文（支持 Markdown 语法，编辑器内有示例）；
   - 上传封面（可选，不上传自动生成版块主色封面）、图片（可多选，最多 12 张，显示上传进度）、视频文件（≤ 50MB）或粘贴 `.mp4` 直链；
   - 填写标签（最多 8 个），可设为「本版块精选」；
   - 点击「立即发布」或「存为草稿」。发布后门店端实时可见。
3. **管理内容**：管理后台可按版块、发布状态筛选，支持编辑、预览、删除。
4. **多管理员**：为每位管理员在 `Authentication → Users` 创建账号，并执行 `select public.grant_admin('邮箱')`。

## 八、门店同事使用指南

- 打开站点链接即可学习，**无需注册登录**，也看不到任何管理入口；
- 点击右上角「安装」（或浏览器菜单「安装应用 / 添加到主屏幕」）把「门店学习」装到桌面，像 App 一样使用；
- 已浏览过的页面、示例视频支持离线复习；内容更新后联网自动同步；
- 详情页右上角「分享 / 复制链接」可把内容发给同事或业主群。

---

## 九、常见问题

**Q：登录提示「该账号没有发布权限」？**
A：该邮箱尚未加入管理员白名单。在 SQL Editor 执行 `select public.grant_admin('邮箱')`。

**Q：登录提示「数据库尚未初始化」？**
A：尚未运行 `supabase/schema.sql`，或运行后等待几秒让 Schema 缓存刷新（脚本末尾已包含 `notify pgrst, 'reload schema'`）。

**Q：上传图片/视频提示 403 或「上传被拒绝」？**
A：确认已用管理员账号登录，且 `schema.sql` 已完整执行（含 Storage 的 4 条策略）。

**Q：上传视频提示「文件超过存储桶大小限制」？**
A：超过 Supabase 单文件上限（免费版默认 50MB）。压缩视频，或改用「视频链接」（需是 `.mp4/.webm` 等可直接播放的地址；抖音、视频号页面链接无法直接播放）。

**Q：发布后门店端没有自动出现？**
A：云端模式请确认 `schema.sql` 已把 `posts` 表加入 `supabase_realtime` 发布（脚本已处理）；极少数网络环境 WebSocket 受限时，刷新页面即可看到。

**Q：如何修改版块名称/主色/示例内容？**
A：版块配置在 `src/data/sections.ts`；示例内容在 `src/data/seed.json`，修改后执行 `npm run gen:sql` 重新生成 `supabase/seed.sql`。

**Q：本机演示模式的数据会丢吗？**
A：数据存在当前浏览器 IndexedDB，清除站点数据、使用无痕模式或更换设备后不可见。正式使用请配置 Supabase。

---

## 十、安全说明

- 所有写操作（新增/编辑/删除内容、上传/覆盖/删除文件）都由 Postgres RLS 与 Storage 策略限制为**仅管理员**；匿名与普通用户只能读取已发布内容与公开文件。
- `grant_admin()` 仅允许在数据库控制台（postgres / service_role）调用，已撤销 `public / anon / authenticated` 的执行权限，前端无法自行提权。
- 浏览计数通过 `increment_post_views` RPC 仅做自增，不会暴露写权限。
- 前端仅保存 `anon public` key；RLS 策略即安全边界。
- 建议定期在 Supabase `Table Editor / Storage` 导出备份，或使用 `pg_dump` 备份 `public.posts` 表。

---

## 十一、脚本

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 本地开发 |
| `npm run build` | 类型检查并构建生产包 |
| `npm run preview` | 预览 `dist/` |
| `npm run typecheck` | 仅 TypeScript 检查 |
| `npm run gen:sql` | 由 `src/data/seed.json` 生成 `supabase/seed.sql` |
| `npm run gen:icons` | 重新生成 PWA 图标（需 sharp） |
| `npm run gen:samples` | 重新生成示例视频（需本机 ffmpeg 与中文字体） |
