# 数据管线

## 目标

管线只为本仓库生成一次性静态快照。前端不会在浏览器里请求 B 站接口，避免跨域和风控问题。当前只抓取 UP 主公开合集中的视频，不再抓取全部投稿列表。每个 UP 主的数据保存在 `data/<UP主名>/` 目录。

新增 UP 主时优先使用项目级 Codex skill：`.codex/skills/bilibili-up-map-ingest`。输入只需要 UP 主名字和 uid；skill 会按本文件约定完成抓取、地点抽取、坐标补充、前端接入、校验和提交。

## 抓取

`scripts/fetch_bilibili.mjs` 使用 B 站公开接口：

- `https://api.bilibili.com/x/polymer/web-space/seasons_series_list` 获取合集列表。
- `https://api.bilibili.com/x/polymer/web-space/seasons_archives_list` 获取每个合集的视频列表。

脚本按合集拉取指定 `mid` 的公开视频，输出写入 `data/<UP主名>/videos_raw.json`。这个方案请求数少，避免投稿分页接口的风控。部分合集详情接口偶发风控时，脚本会保留合集列表接口自带的视频，并在 `source.partialSeasons` 里记录未补全的合集。

## 转换

`scripts/build_places.mjs` 读取原始视频并生成 `data/<UP主名>/videos_places.json`：

1. 将每条视频标准化为标题、BVID、URL 和发布日期，并附带封面、时长、播放量和所属合集。
2. 用地点别名表做最长匹配，选择标题中最具体的地点。
3. 按地点聚合视频并写入经纬度。
4. 标题没有地点时 fallback 到合集名。
5. 标题和合集名都无法识别时，把视频写入 `unresolved` 并跳过地图展示。

`data/<UP主名>/location_overrides.json` 用于修正歧义：

- `titleOverrides`: 以完整标题指定地点 id 或地点名；值为 `null`、`false` 或 `"__skip__"` 时表示该标题应保留为未解析，不使用内置别名 fallback。
- `aliases`: 增加地点别名，必要时可同时提供新地点坐标。
- `coordinates`: 覆盖或补充地点坐标。

## 校验

`scripts/validate_data.mjs` 会检查：

- 每个地点有 id、名称、经纬度和视频列表。
- 每条视频有标题、B 站 URL、BVID 和 `YYYY-MM-DD` 发布时间。
- `mappedVideos` 不超过 `totalVideos`。
- 未解析视频允许存在，但不会展示在地图中。

运行顺序：

```bash
pnpm run fetch:data
pnpm run validate:data
pnpm run build
```

单独刷新某个 UP 主：

```bash
pnpm run fetch:ok
pnpm run fetch:leer-josh
pnpm run fetch:up-3537104881584977
pnpm run fetch:up-267083972
```
