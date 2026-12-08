# Maker Space

一个本地优先的黑白风格 React 工作台，内置首页、Supabase 存储配置与设置页面。

## 技术栈

- **React 19 + TypeScript** — 组件化开发与类型安全
- **Vite 8** — 开发服务器与生产构建
- **Tailwind CSS 4** — 基于 CSS 变量的设计系统
- **shadcn/ui** — Button、Badge、Card、Input、Separator 等基础组件
- **React Router 8** — 嵌套路由与共享 Layout
- **Motion** — 页面切换与微交互动画
- **react-markdown + remark-gfm** — 安全渲染 Markdown（含 GFM 表格与任务列表）
- **Lucide Icons** — 统一的线性图标
- **Supabase** — 可选的云端数据存储（在页面中配置）

## 开始使用

```bash
npm install
npm run dev
```

默认地址：<http://localhost:5173>

## 常用命令

```bash
npm run dev      # 启动开发服务器
npm run build    # 类型检查并构建生产版本
npm run preview  # 预览生产构建
npm run lint     # 运行 Oxlint
```

## 部署到 GitHub Pages

仓库已包含 `.github/workflows/deploy.yml`，推送到 `main` 或手动运行 `Deploy GitHub Pages` workflow 即可自动构建并部署。

- 部署地址：<https://matsu-na.github.io/maker-space/>
- 生产构建的 Vite `base` 为 `/maker-space/`，本地开发仍使用根路径 `/`。
- 工作流会生成 `404.html` 作为 SPA 路由回退，并写入 `.nojekyll`。
- 首次运行会尝试自动启用 Pages；如果仓库策略不允许，请在 **Settings → Pages** 中将 Source 设为 **GitHub Actions** 后重新运行。

## 项目结构

```text
src/
├── components/
│   ├── checkin-map.tsx       # 高德地图卡片（Key 配置在设置页）
│   ├── layout/
│   │   ├── app-layout.tsx    # 左右结构、页面标题、页面过渡与移动端抽屉
│   │   └── app-sidebar.tsx   # 侧边栏（可折叠）、导航与主题切换
│   ├── tools/                # 工具箱组件（文本/编码/开发/生成）
│   │   ├── tool-card.tsx     # 工具卡片与输出框等共用 UI
│   │   ├── text-tools.tsx    # 文本统计、命名转换、文本去重
│   │   ├── data-tools.tsx    # Base64、URL、JSON、时间戳、哈希
│   │   └── generator-tools.tsx # 随机密码、UUID、颜色转换
│   ├── ui/                   # shadcn/ui 基础组件
│   └── theme-toggle.tsx      # 明暗主题切换
├── hooks/
│   └── use-theme.ts          # 主题状态与 localStorage 持久化
├── lib/
│   ├── supabase.ts           # Supabase 客户端与连接测试
│   ├── supabase-config.ts    # 本机配置读写与变更通知
│   ├── checkin.ts            # 打卡记录读取与定位封装
│   ├── amap-config.ts        # 高德 Key / 安全密钥的本机配置
│   ├── coords.ts             # WGS-84 转 GCJ-02 坐标转换
│   ├── errors.ts             # 统一错误信息提取
│   └── utils.ts              # cn() 类名合并工具
├── pages/
│   ├── checkin.tsx           # 打卡图页面（热力图、统计与地图）
│   ├── docs.tsx              # 文档时间线 / 详情页（md 加载、代码复制、上下篇）
│   ├── storage.tsx           # Supabase 存储配置页
│   ├── tools.tsx             # 工具箱页面（分类筛选）
│   ├── settings.tsx          # 主题、本地数据与存储设置
│   ├── welcome.tsx           # 首页
│   └── placeholder.tsx       # 404 占位页
├── docs/                     # 内置 Markdown 文档（自动发现）
│   ├── 使用说明.md
│   └── Markdown 示例.md
├── App.tsx                   # 路由配置
├── docs-meta.d.ts            # virtual:docs-meta 虚拟模块类型声明
├── index.css                 # Tailwind、主题变量与 Markdown 正文样式
└── main.tsx                  # 应用入口
```

## 布局

界面不设独立顶栏：左侧为桌面端侧边栏，右侧为内容区；小屏幕下侧边栏改为抽屉。内容区顶部以图标 + 标题作为页面引导，文章详情页（`/docs/:docId`）例外，不显示这一行，正文直接从页面顶部开始。

侧边栏顶部为 Maker Space 品牌区（含折叠按钮，移动端抽屉为关闭按钮），底部放本地提示与主题切换按钮；打卡图是独立的二级页面，通过导航进入。侧边栏展开宽 256px、折叠宽 64px（仅显示图标，悬停显示名称），导航选中项带左侧指示条。折叠状态保存在 `localStorage` 的 `maker-space-sidebar-collapsed` 中。

## 添加页面

在 `src/pages` 中创建组件，然后到 `src/App.tsx` 添加路由：

```tsx
<Route path="about" element={<AboutPage />} />
```

页面会自动套用 `AppLayout`，并带有切换动画。若需要新的导航项，请修改 `src/components/layout/app-sidebar.tsx` 中的 `workspaceNav` 或 `systemNav`，同时更新 `app-layout.tsx` 里的 `pageMeta`。

## 添加 shadcn/ui 组件

项目已包含 `components.json` 和 `@` 路径别名，可以直接使用 CLI：

```bash
npx shadcn@latest add dialog
```

组件会生成在 `src/components/ui`，可以自由修改。

> 如果 CLI 网络不可用，也可以手动将 shadcn/ui 的组件源码复制到该目录。

## 主题

整体采用黑白（单色）视觉风格：浅色模式以近黑为强调色、近白为底色，深色模式则反转。主题色定义在 `src/index.css` 的 `:root` 与 `.dark` 中，使用 OKLCH 色彩空间且色度（chroma）为 0。修改 `--primary`、`--background` 等变量即可更换整体配色。

主题切换会持久化到 `localStorage`，键名为 `maker-space-theme`。`index.html` 中的内联脚本会在首屏渲染前应用主题，避免闪烁。

## 路由

| 路径 | 页面 |
| --- | --- |
| `/` | 首页 |
| `/checkin` | 打卡图 |
| `/tools` | 工具箱 |
| `/docs` | 文档列表 |
| `/docs/:docId` | 文章详情 |
| `/storage` | Supabase 存储配置 |
| `/settings` | 设置 |
| `*` | 404 占位 |

## 工具箱

`/tools` 提供 11 个本地运行的小工具，分为文本、编码、开发、生成四类，支持按分类筛选：

- **文本**：文本统计（字符、词、行、字节）、命名风格转换、按行去重。
- **编码**：Base64 与 URL 编解码（支持 UTF-8 中文）。
- **开发**：JSON 格式化与压缩、时间戳互转、SHA-1/256/384/512 哈希计算。
- **生成**：随机密码（加密安全随机数）、UUID v4、HEX/RGB 颜色转换。

所有计算都在浏览器内完成，不会上传任何数据。哈希功能依赖 Web Crypto API，需通过 HTTPS 或 localhost 访问。工具页采用懒加载，不进入主包。

## 文档

`/docs` 先按时间线展示全部文档，点击节点进入 `/docs/:docId` 文章详情。

- **时间线**：内置文档放在 `src/docs/**/*.md`，按日期倒序分组展示。日期来自 frontmatter 的 `date: 2026-12-08`，也支持文件名前缀 `2026-12-08-我的笔记.md`；没有日期的文档归入「未标注日期」。`vite.config.ts` 里的 `docsMetaPlugin` 会在构建时生成 `virtual:docs-meta`，因此无需手工维护目录。
- **文章详情**：仿 VitePress 文档风格，正文不加卡片边框，宽屏下右侧显示「本页内容」目录；顶部仅保留返回列表，正文直接从 Markdown 标题开始；末尾按时间线顺序显示「上一篇」「下一篇」按钮，首篇/末篇对应按钮为禁用态。
- **代码复制**：围栏代码块左上角显示语言标签，右上角提供复制按钮，点击复制整段代码，2 秒内显示「已复制」；非安全上下文会降级用 `execCommand` 复制。
- **渲染能力**：由 `react-markdown` + `remark-gfm` 提供，支持标题、列表、引用、代码块、表格、任务列表与链接；标题带锚点与悬停 `#`，正文样式在 `src/index.css` 的 `.markdown-body` 中统一定义；文档强调色沿用整体黑白配色，浅色为近黑、深色为近白，随主题反转，原始 HTML 默认不执行。
- **分享定位**：每篇内置文档有独立地址，例如 `/docs/使用说明`，可以直接把地址分享给别人。

文档页采用懒加载，Markdown 渲染依赖不会进入主包。

## 打卡图

`/checkin` 是独立的打卡数据查看页（只读）：最近 26 周的打卡热力图（只标记「当天是否打卡」，同一天多次记录只算一次）、今日状态、近 26 周打卡天数、最后打卡时间，以及展示打卡位置的**高德地图**。页面不提供打卡写入功能，记录由打卡脚本写入 Supabase 的 `fuck_timer` 表（含经纬度与坐标文本）。未配置 Supabase 时页面会引导前往存储页。

### 打卡地图配置

地图使用高德 JS API 2.0，Key 与安全密钥需要自行申请，代码中只保留占位符、不内置任何可用凭据：

1. 打开[高德开放平台控制台](https://console.amap.com/dev/key/app)，创建应用。
2. 添加 Key，服务平台选择 **Web端(JS API)**，同时获取对应的**安全密钥 jsCode**。
3. 在**设置**页的「地图服务」卡片填入 Key 与 jsCode 并保存；凭据只保存在当前浏览器（`maker-space-amap-config`），不会上传。打卡地图卡片右上角也提供了跳转设置的入口。

地图按[高德官方 React 接入指引](https://lbs.amap.com/api/javascript-api-v2/guide/abc/amap-react)使用 `@amap/amap-jsapi-loader` 加载 JS API 2.0，Loader 会等待 AMap 命名空间完整就绪后再创建地图；切换 Key 时先 `reset()` 再重新加载。地图默认定位到最近一次打卡位置，点击热力图中已打卡的日期（格子高亮）即可切换到当天的坐标并弹出该次打卡信息，点「查看最近一次」复位。

安全提醒：凭据以明文传给高德 SDK。个人使用请在高德控制台为 Key 配置 Referer 域名白名单；公开部署应改用服务端代理转发（官方文档推荐），避免 Key 被盗用。境内打卡坐标会从 WGS-84 转换为 GCJ-02 后落点，境外坐标原样显示。

使用前先在 Supabase SQL Editor 中创建表：

```sql
create table fuck_timer
(
  id          bigint generated always as identity primary key,
  recorded_at timestamp with time zone default now() not null,
  location    text                                   not null,
  latitude    double precision                       not null,
  longitude   double precision                       not null
);

grant select, insert on public.fuck_timer to anon;
```

`grant` 不能省略：SQL 新建的表默认不授予 anon 角色任何权限，缺少它会在连接测试时得到 `permission denied`。

若启用了行级安全（RLS），需要为 anon 角色开放读取与插入：

```sql
alter table fuck_timer enable row level security;

create policy "anon read check-ins" on fuck_timer
  for select to anon using (true);

create policy "anon insert check-ins" on fuck_timer
  for insert to anon with check (true);
```

> 以上是便于个人使用的宽松策略：任何持有 anon key 的人都能读写表中数据。若部署到公开站点，请改为按用户鉴权的策略，避免泄露位置数据。

## 设置

`/settings` 可以：

- 切换浅色与深色主题，偏好保存在本机。
- 查看 Supabase 配置状态并跳转到配置页。
- 清除所有以 `maker-space-` 开头的浏览器本地数据。

## Supabase 存储

访问 `/storage` 可以配置 Supabase 项目：

1. 在 Supabase 控制台的 **Project Settings → API Keys**（或项目 **Connect** 面板）复制 Project URL 与 Publishable key；旧项目的 anon public key 同样可用。
2. 可选填写数据账号（邮箱与密码），用于验证登录权限。
3. 保存配置后，页面会写入浏览器 `localStorage`，键名为 `maker-space-supabase-config`。
4. 点击「测试连接」会请求 Supabase REST 接口；填写账号时会额外验证一次登录。

业务代码中可以直接读取本机配置：

```ts
import { createSupabaseClient } from '@/lib/supabase'

const supabase = createSupabaseClient()
const { data, error } = await supabase.from('your_table').select()
```

> **安全提示**：配置只保存在当前浏览器，密码为明文存储。请使用 Publishable key（或旧版 anon key），绝不要填入 secret key 或 service_role key，也不要在公共设备上保存密码。若关闭「在本设备保存邮箱与密码」，密码不会写入 localStorage。
