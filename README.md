# B 站视频地点地图

把 B 站 UP 主的视频标题拆成一张地图：他们去过哪里、拍过哪里、哪些城市和国家出现得最多，都可以在一个静态前端里直接看。

这个项目现在支持多个 UP 主。页面顶部可以通过搜索下拉框切换 UP 主，地图会只展示当前 UP 主的数据。每个地点只放一个 marker；如果同一个地点有多条视频，鼠标悬停会在地点旁边展开列表，点击 marker 可以固定浮层，方便点开 B 站视频标题。

## 现在有什么

- `OK哥环球探海记`: 环球旅行和探海内容，地点跨度大。
- `蕾儿乔什看世界`: 百国旅行、城市和边境路线较多。
- `解锁之旅`: 足球相关的视频地点，包括城市、球场、俱乐部所在地和明确赛事地点。
- `野原新之助天下第一`: 环球穷游和物价挑战，地点集中在中国周边、东南亚、中亚和中东。

## 地图功能

- 搜索框下拉选择 UP 主，支持按名称或 uid 搜索，顶部统计条实时更新。
- 地点较多时自动聚合，放大后展开为单个 marker。
- 左侧地点列表，点击即可飞行定位并打开该地点的视频卡片。
- 按年份筛选，只看某一年去过的地点。
- 视频卡片展示封面、时长、播放量、所属合集和发布时间。
- 地图瓦片使用高德地图，国内加载更快，街道级细节可正常显示。

数据不是实时请求 B 站。每个 UP 主都会先抓一次公开合集视频，保存成本地快照，然后前端只读取仓库里的 JSON。这样页面更稳定，也避免在浏览器里触发跨域或风控问题。

## 本地部署

### 环境要求

- [Node.js](https://nodejs.org/) 18 及以上（Vite 5 要求）
- [pnpm](https://pnpm.io/)（项目使用 pnpm 管理依赖）
- [git](https://git-scm.com/)

### 获取代码

```bash
git clone https://github.com/lorryzzl/bilibili-up-map.git
cd bilibili-up-map
```

### 安装依赖

```bash
pnpm install
```

### 本地开发

```bash
pnpm run dev
```

启动 Vite 开发服务器，默认地址为 `http://localhost:5173`，代码修改会热更新。

### 生产构建与本地预览

```bash
pnpm run build
pnpm run preview
```

`build` 会把生产产物输出到 `dist/`；`preview` 会在 `http://127.0.0.1:4173` 本地预览生产版本。

### 刷新数据（可选）

仓库已内置每个 UP 主的数据快照，安装依赖后直接构建即可运行；需要重新抓取或重建数据时：

```bash
# 重新抓取全部 UP 主的公开合集视频快照
pnpm run fetch:data

# 重新生成地点聚合数据（videos_places.json）
pnpm run build:data

# 校验所有数据
pnpm run validate:data
```

也可以单独刷新某个 UP 主，例如：

```bash
pnpm run fetch:ok
pnpm run fetch:leer-josh
pnpm run fetch:up-3537104881584977
pnpm run fetch:up-267083972
```

注意：页面运行需要联网加载高德地图瓦片和 B 站视频封面；抓取数据需要能访问 B 站接口的网络环境。

### 发布到 GitHub

```bash
git init
git add .
git commit -m "init"
git remote add origin https://github.com/<你的用户名>/bilibili-up-map.git
git push -u origin main
```

`node_modules/`、`dist/` 等目录已在 `.gitignore` 中，不会被提交。

## 地点怎么抽出来

核心规则很朴素：

1. 先看视频标题里的地点。
2. 标题没有地点时，再 fallback 到合集名。
3. 如果两边都没有可靠地点，就不把这条视频画到地图上。

项目会优先选择更具体的地点。比如标题里同时出现国家和城市时，城市优先；能定位到球场或景点时，不退回到省份或国家。

有些词看起来像地点，但实际是队名、赛事名或泛指。比如“中国女足”“欧洲杯”“中日世预赛”这类标题不一定能代表一个可落点的位置，所以会通过 `location_overrides.json` 显式跳过，避免地图误导。

## 数据文件

- `data/creators.json`: 前端选择器使用的 UP 主列表。
- `data/<UP主名>/videos_raw.json`: B 站合集接口返回的视频原始记录，保留给审计和重建。
- `data/<UP主名>/videos_places.json`: 前端直接读取的地点聚合数据，每条视频含封面、时长、播放量、所属合集和发布时间。
- `data/<UP主名>/location_overrides.json`: 标题修正、地点别名、坐标补充和显式跳过规则。

`videos_places.json` 会按地点聚合视频。一个地点可以对应多条视频，每条视频包含标题、BVID、B 站 URL 和发布时间。

## 新增 UP 主

本仓库包含项目级 Codex skill：`.codex/skills/bilibili-up-map-ingest`。

以后只需要提供 UP 主名字和 uid，就可以按固定流程完成：

1. 抓取该 UP 主的公开合集视频快照。
2. 生成 `data/<UP主名>/` 下的 raw、places 和 overrides 文件。
3. 让 subagent 审标题地点、补别名和坐标。
4. 接入前端 UP 主选择器。
5. 跑数据校验和前端构建。
6. 更新文档并提交。

这套流程刻意只抓公开合集，不抓全量投稿分页，也不依赖需要授权的 B 站开放平台接口。
