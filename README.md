# OK哥环球探海记视频地图

一个静态前端地图，用来展示 B 站 UP 主“OK哥环球探海记”的合集视频地点分布。数据是一次性抓取快照，保存在 `data/` 目录，前端构建时直接读取本地 JSON。

## 使用

安装依赖：

```bash
pnpm install
```

抓取并生成数据：

```bash
pnpm run fetch:data
```

校验数据：

```bash
pnpm run validate:data
```

本地开发：

```bash
pnpm run dev
```

生产构建：

```bash
pnpm run build
```

## 数据文件

- `data/videos_raw.json`: B 站合集接口返回的视频原始记录。
- `data/videos_places.json`: 前端使用的地点聚合数据。
- `data/location_overrides.json`: 标题地点修正、别名和坐标补充。

地图中每个地点只保留一个最具体点位；同一地点的多条视频合并在同一个 marker 里。鼠标悬停会在地点旁边预览该地点的视频，点击 marker 会固定浮层，再点同一个 marker 取消固定，方便打开视频标题链接。地点抽取规则是先看标题，标题没有地点时 fallback 到合集名；如果两者都无法解析，该视频会被跳过，不展示在地图中。
