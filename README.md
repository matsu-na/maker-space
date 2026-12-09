# Maker Space

一个本地优先的黑白风格 React 工作台，内置 JSON 驱动的导航页、Supabase 存储配置与设置页面。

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

仓库已包含 `.github/workflows/deploy.yml`。只有提交信息末尾带版本号（如 `feat: 新增功能 [v0.0.6]`）时才会构建并部署；普通提交推送到 `main` 不会触发构建。手动运行 `Deploy GitHub Pages` workflow 时同样按此规则判断。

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
│   │   ├── app-layout.tsx    # 左右结构、页面过渡与移动端抽屉
│   │   └── app-sidebar.tsx   # 侧边栏（可折叠）、导航与主题切换
│   ├── tools/                # 工具箱组件
│   │   ├── tool-card.tsx     # 工具卡片与输出框等共用 UI
│   │   ├── text-tools.tsx    # 文本统计、命名转换、文本去重
│   │   ├── data-tools.tsx    # Base64、URL、JSON、时间戳、哈希
│   │   ├── generator-tools.tsx # 随机密码、UUID、颜色转换
│   │   └── idv-predictor.tsx # 第五人格排位预测（读取 Supabase 历史对局）
│   ├── ui/                   # shadcn/ui 基础组件
│   └── theme-toggle.tsx      # 明暗主题切换
├── hooks/
│   └── use-theme.ts          # 主题状态与 localStorage 持久化
├── lib/
│   ├── supabase.ts           # Supabase 客户端与连接测试
│   ├── supabase-config.ts    # 本机配置读写与变更通知
│   ├── checkin.ts            # 打卡记录读取与定位封装
│   ├── idv-data.ts           # 第五人格三张表的读取与写入
│   ├── idv-predict.ts        # 禁位/地图的分层回退概率模型
│   ├── amap-config.ts        # 高德 Key / 安全密钥的本机配置
│   ├── coords.ts             # WGS-84 转 GCJ-02 坐标转换
│   ├── errors.ts             # 统一错误信息提取
│   ├── navigation.ts         # 导航 JSON 加载、校验与搜索匹配
│   ├── navigation-icons.ts   # JSON 图标名到 Lucide 图标的映射
│   ├── live-client.ts        # 直播信息、观看地址与 WebSocket 地址
│   └── utils.ts              # cn() 类名合并工具
├── pages/
│   ├── checkin.tsx           # 打卡图页面（热力图、统计与地图）
│   ├── docs.tsx              # 文档时间线 / 详情页（md 加载、代码复制、上下篇）
│   ├── live.tsx              # 屏幕直播主播页（共享、二维码、画质）
│   ├── watch.tsx             # 手机观看页（全屏、自动重连）
│   ├── storage.tsx           # Supabase 存储配置页
│   ├── tools.tsx             # 工具箱页面（分类筛选）
│   ├── settings.tsx          # 主题、本地数据与存储设置
│   ├── welcome.tsx           # 导航页（JSON 配置 + 搜索）
│   └── placeholder.tsx       # 404 占位页
├── docs/                     # 内置 Markdown 文档（自动发现）
│   ├── 使用说明.md
│   ├── 局域网直播.md
│   ├── Markdown 示例.md
│   ├── Supabase 存储说明.md
│   └── 第五人格数据表.md
├── App.tsx                   # 路由配置
├── docs-meta.d.ts            # virtual:docs-meta 虚拟模块类型声明
├── index.css                 # Tailwind、主题变量与 Markdown 正文样式
└── main.tsx                  # 应用入口
live-plugin.ts                # Vite 插件：WebSocket 帧中转与局域网信息接口
public/
└── navigation.json           # 导航页的分类与页面配置（可独立修改）
```

## 布局

界面不设独立顶栏，也不显示全局页面标题：左侧为桌面端侧边栏，右侧为内容区；小屏幕下侧边栏改为抽屉，内容区顶部仅保留菜单按钮与主题切换。

侧边栏顶部为 Maker Space 品牌区（含折叠按钮，移动端抽屉为关闭按钮），底部放本地提示与主题切换按钮；打卡图是独立的二级页面，通过导航进入。侧边栏展开宽 256px、折叠宽 64px（仅显示图标，悬停显示名称），导航选中项带左侧指示条。折叠状态保存在 `localStorage` 的 `maker-space-sidebar-collapsed` 中。

## 添加页面

在 `src/pages` 中创建组件，然后到 `src/App.tsx` 添加路由：

```tsx
<Route path="about" element={<AboutPage />} />
```

页面会自动套用 `AppLayout`，并带有切换动画。若需要新的侧边栏导航项，请修改 `src/components/layout/app-sidebar.tsx` 中的 `workspaceNav` 或 `systemNav`，同时更新 `app-layout.tsx` 里的 `pageMeta`。若只需要在首页导航页展示入口，直接在 `public/navigation.json` 的对应分类下追加一条页面配置即可。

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
| `/` | 导航页 |
| `/checkin` | 打卡图 |
| `/live` | 屏幕直播（主播端） |
| `/watch` | 屏幕直播（手机观看端，全屏无侧边栏） |
| `/tools` | 工具箱 |
| `/docs` | 文档列表 |
| `/docs/:docId` | 文章详情 |
| `/storage` | Supabase 存储配置 |
| `/settings` | 设置 |
| `*` | 404 占位 |

## 导航页

`/` 是导航页，分类与页面全部来自 `public/navigation.json`，按分类展示紧凑小卡片（图标 + 标题 + 描述）。开发时修改 JSON 后刷新即可生效；静态部署时只需重新上传/构建该文件，无需改动代码。配置文件路径通过 `import.meta.env.BASE_URL` 拼接，兼容 GitHub Pages 子路径。

```json
{
  "title": "导航",
  "description": "常用页面与工具，一页直达。",
  "categories": [
    {
      "title": "工作台",
      "description": "站点内的常用页面",
      "icon": "LayoutGrid",
      "pages": [
        {
          "title": "打卡图",
          "description": "打卡热力图、统计与地图",
          "icon": "CalendarCheck",
          "url": "/checkin",
          "type": "internal"
        },
        {
          "title": "MDN Web Docs",
          "description": "Web 技术参考文档",
          "icon": "Globe",
          "url": "https://developer.mozilla.org/zh-CN/",
          "type": "external"
        }
      ]
    }
  ]
}
```

字段说明：

| 字段 | 说明 |
| --- | --- |
| `title` / `description` | 导航页标题与说明 |
| `categories[].title` / `description` | 分类名称与说明 |
| `categories[].icon` | 分类图标名 |
| `pages[].title` / `description` | 卡片标题与描述，描述为空时显示地址 |
| `pages[].icon` | 卡片图标名 |
| `pages[].url` | 站内路径（如 `/tools`）或完整站外地址 |
| `pages[].type` | `internal` 站内跳转 / `external` 站外跳转；省略时按地址是否以 `http(s)://` 开头自动判断 |
| `pages[].newTab` | 可选；默认站内当前页打开、站外新标签页打开 |
| `pages[].tags` | 可选，额外的搜索关键词 |

可用图标名见 `src/lib/navigation-icons.ts`（如 `LayoutGrid`、`Wrench`、`BookOpen`、`Globe`、`Gamepad2`），未匹配时显示 `Compass`。搜索支持标题、描述、地址、标签、分类名以及中文拼音全拼和首字母；按 `/` 聚焦搜索框，`Esc` 清空并失焦。

## 屏幕直播

`/live` 把整个屏幕实时投到手机上，手机扫描页面上的二维码打开 `/watch` 全屏观看。

- 电脑端用 `getDisplayMedia` 采集屏幕，开播后以固定 30fps 持续绘制到离屏 canvas，优先用 WebCodecs 的 H.264 硬件编码（`prefer-hardware`、每帧关键帧），不支持时回退 WebP/JPEG 软件编码。编码格式在开播时通过 `codec` 消息协商，服务端缓存后同步给新加入的观看端。不额外启动后端进程。
- 开发服务器监听所有网卡（`server.host` / `preview.host` 均为 `true`），`/api/live-info` 返回本机局域网 IP、端口和站点 base，用于生成二维码。
- 页面提供高清 / 均衡 / 省流三档画质（三档均为 30fps，默认 1440px，对应 12/7/3 Mbps 目标码率），支持多局域网 IP 切换和手动填写 IP，并显示实时观看人数、帧率、码率与当前编码格式。开播后持续编码，不做静止/无观众跳帧；观看端按协商结果用 `VideoDecoder` 硬解 H.264 或 `createImageBitmap` 解码图片帧，rAF 只绘制最新帧，服务端积压超过 512KB 自动丢帧。
- 观看页断线每 2 秒自动重连，点了画面可切换全屏，并尝试申请屏幕常亮锁。
- 仅支持画面、不支持声音；同一服务同时只允许一个主播。中转服务只存在于 `npm run dev` / `npm run preview`，静态部署后该页面会提示缺少直播服务。
- 使用前提：手机与电脑在同一局域网，电脑端通过 `localhost` 或 HTTPS 打开（屏幕共享需要安全上下文）。详细说明见文档页「局域网直播」。

## 工具箱

`/tools` 是工具列表页，支持名称/描述/标签多词搜索（`/` 聚焦）。工具统一在 `src/lib/tool-registry.ts` 注册，每个工具都有独立详情页 `/tools/:toolKey`；列表页展示已加入的工具卡片。工具页采用懒加载，不进入主包。

当前可用工具：

- **第五人格排位预测**（`/tools/idv-predict`）：选择监管禁位（第三个可选）和地图（必选），从 Supabase 历史对局推算各监管者出现的概率，展示匹配层级、命中记录，并可补录对局结果；禁位与监管者列表支持按角色名、拼音全拼或拼音首字母搜索，也可用 A-Z 首字母条筛选。数据表、RLS 策略与算法说明见文档页「第五人格数据表」。该工具需要先在 `/storage` 配置 Supabase；配置只保存在当前浏览器。

其余文本、编码、开发、生成类工具仍保留在注册表中，可直接通过对应的 `/tools/:toolKey` 访问。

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
3. 在**设置**页展开「高德地图」条目，填入 Key 与 jsCode 并保存；凭据只保存在当前浏览器（`maker-space-amap-config`），不会上传。打卡地图卡片右上角也提供了跳转设置的入口。

地图按[高德官方 React 接入指引](https://lbs.amap.com/api/javascript-api-v2/guide/abc/amap-react)使用 `@amap/amap-jsapi-loader` 加载 JS API 2.0，Loader 会等待 AMap 命名空间完整就绪后再创建地图；切换 Key 时先 `reset()` 再重新加载。地图默认定位到最近一次打卡位置，点击热力图中已打卡的日期（格子高亮）即可切换到当天的坐标并弹出该次打卡信息，点「查看最近一次」复位。

安全提醒：凭据以明文传给高德 SDK。个人使用请在高德控制台为 Key 配置 Referer 域名白名单；公开部署应改用服务端代理转发（官方文档推荐），避免 Key 被盗用。境内打卡坐标会从 WGS-84 转换为 GCJ-02 后落点，境外坐标原样显示。

使用前需要在 Supabase SQL Editor 中建表并授权。完整 SQL、RLS 策略与安全说明见文档页「Supabase 存储说明」（`/docs/Supabase 存储说明`）。

## 设置

`/settings` 采用逐条折叠列表（无卡片）：

- 切换浅色与深色主题，偏好保存在本机。
- 配置高德地图 Key 与安全密钥，查看 Supabase 状态并跳转到配置页。
- 查看版本信息，清除所有以 `maker-space-` 开头的浏览器本地数据。

## Supabase 存储

访问 `/storage` 只做两件事：保存项目的 Project URL 与 Publishable key（或旧版 anon key），以及测试连接。页面不再收集邮箱与密码等数据账号信息。

配置写入浏览器 `localStorage` 的 `maker-space-supabase-config`，刷新后仍会保留；点击「清除」可删除。获取 key 的方式、安全提示、建表 SQL 与代码用法统一整理在文档页「Supabase 存储说明」（`/docs/Supabase 存储说明`）。
