import fs from "node:fs/promises";
import path from "node:path";

function getArg(name, fallback = null) {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : fallback;
}

const DATA_SUBDIR = getArg("dir");

if (!DATA_SUBDIR) {
  throw new Error("Usage: node scripts/build_places.mjs --dir <data子目录>");
}

const DATA_DIR = path.resolve("data", DATA_SUBDIR);
const RAW_PATH = path.join(DATA_DIR, "videos_raw.json");
const OVERRIDES_PATH = path.join(DATA_DIR, "location_overrides.json");
const OUTPUT_PATH = path.join(DATA_DIR, "videos_places.json");
const SKIP_PLACE = Symbol("skip-place");

const BUILTIN_PLACES = [
  { id: "florida", name: "佛罗里达", aliases: ["佛罗里达", "Florida"], lat: 27.6648, lng: -81.5158 },
  { id: "los-angeles", name: "洛杉矶", aliases: ["洛杉矶", "LA", "Los Angeles"], lat: 34.0522, lng: -118.2437 },
  { id: "california", name: "加州", aliases: ["加州", "California"], lat: 36.7783, lng: -119.4179 },
  { id: "hawaii", name: "夏威夷", aliases: ["夏威夷", "Hawaii"], lat: 19.8968, lng: -155.5828 },
  { id: "alaska", name: "阿拉斯加", aliases: ["阿拉斯加", "Alaska"], lat: 64.2008, lng: -149.4937 },
  { id: "united-states", name: "美国", aliases: ["美国", "美帝", "USA"], lat: 39.8283, lng: -98.5795 },
  { id: "caribbean", name: "加勒比海", aliases: ["加勒比海", "加勒比"], lat: 15.3266, lng: -76.1572 },
  { id: "mexico", name: "墨西哥", aliases: ["墨西哥", "Mexico"], lat: 23.6345, lng: -102.5528 },
  { id: "bahamas", name: "巴哈马", aliases: ["巴哈马", "Bahamas"], lat: 25.0343, lng: -77.3963 },
  { id: "jamaica", name: "牙买加", aliases: ["牙买加", "Jamaica"], lat: 18.1096, lng: -77.2975 },
  { id: "cuba", name: "古巴", aliases: ["古巴", "Cuba"], lat: 21.5218, lng: -77.7812 },
  { id: "brazil", name: "巴西", aliases: ["巴西", "Brazil"], lat: -14.235, lng: -51.9253 },
  { id: "argentina", name: "阿根廷", aliases: ["阿根廷", "Argentina"], lat: -38.4161, lng: -63.6167 },
  { id: "chile", name: "智利", aliases: ["智利", "Chile"], lat: -35.6751, lng: -71.543 },
  { id: "peru", name: "秘鲁", aliases: ["秘鲁", "Peru"], lat: -9.19, lng: -75.0152 },
  { id: "ecuador", name: "厄瓜多尔", aliases: ["厄瓜多尔", "Ecuador"], lat: -1.8312, lng: -78.1834 },
  { id: "colombia", name: "哥伦比亚", aliases: ["哥伦比亚", "Colombia"], lat: 4.5709, lng: -74.2973 },
  { id: "venezuela", name: "委内瑞拉", aliases: ["委内瑞拉", "Venezuela"], lat: 6.4238, lng: -66.5897 },
  { id: "panama", name: "巴拿马", aliases: ["巴拿马", "Panama"], lat: 8.538, lng: -80.7821 },
  { id: "costa-rica", name: "哥斯达黎加", aliases: ["哥斯达黎加", "Costa Rica"], lat: 9.7489, lng: -83.7534 },
  { id: "africa", name: "非洲", aliases: ["非洲", "Africa"], lat: 1.6508, lng: 17.6791 },
  { id: "south-africa", name: "南非", aliases: ["南非", "South Africa"], lat: -30.5595, lng: 22.9375 },
  { id: "kenya", name: "肯尼亚", aliases: ["肯尼亚", "Kenya"], lat: -0.0236, lng: 37.9062 },
  { id: "tanzania", name: "坦桑尼亚", aliases: ["坦桑尼亚", "Tanzania"], lat: -6.369, lng: 34.8888 },
  { id: "madagascar", name: "马达加斯加", aliases: ["马达加斯加", "Madagascar"], lat: -18.7669, lng: 46.8691 },
  { id: "morocco", name: "摩洛哥", aliases: ["摩洛哥", "Morocco"], lat: 31.7917, lng: -7.0926 },
  { id: "egypt", name: "埃及", aliases: ["埃及", "Egypt"], lat: 26.8206, lng: 30.8025 },
  { id: "mozambique", name: "莫桑比克", aliases: ["莫桑比克", "Mozambique"], lat: -18.6657, lng: 35.5296 },
  { id: "mauritius", name: "毛里求斯", aliases: ["毛里求斯", "Mauritius"], lat: -20.3484, lng: 57.5522 },
  { id: "seychelles", name: "塞舌尔", aliases: ["塞舌尔", "Seychelles"], lat: -4.6796, lng: 55.492 },
  { id: "australia", name: "澳大利亚", aliases: ["澳大利亚", "澳洲", "Australia"], lat: -25.2744, lng: 133.7751 },
  { id: "new-zealand", name: "新西兰", aliases: ["新西兰", "New Zealand"], lat: -40.9006, lng: 174.886 },
  { id: "japan", name: "日本", aliases: ["日本", "Japan"], lat: 36.2048, lng: 138.2529 },
  { id: "tokyo", name: "东京", aliases: ["东京", "Tokyo"], lat: 35.6762, lng: 139.6503 },
  { id: "okinawa", name: "冲绳", aliases: ["冲绳", "Okinawa"], lat: 26.2124, lng: 127.6809 },
  { id: "korea", name: "韩国", aliases: ["韩国", "Korea"], lat: 35.9078, lng: 127.7669 },
  { id: "thailand", name: "泰国", aliases: ["泰国", "Thailand"], lat: 15.87, lng: 100.9925 },
  { id: "philippines", name: "菲律宾", aliases: ["菲律宾", "Philippines"], lat: 12.8797, lng: 121.774 },
  { id: "indonesia", name: "印度尼西亚", aliases: ["印度尼西亚", "印尼", "Indonesia"], lat: -0.7893, lng: 113.9213 },
  { id: "bali", name: "巴厘岛", aliases: ["巴厘岛", "Bali"], lat: -8.3405, lng: 115.092 },
  { id: "malaysia", name: "马来西亚", aliases: ["马来西亚", "Malaysia"], lat: 4.2105, lng: 101.9758 },
  { id: "singapore", name: "新加坡", aliases: ["新加坡", "Singapore"], lat: 1.3521, lng: 103.8198 },
  { id: "vietnam", name: "越南", aliases: ["越南", "Vietnam"], lat: 14.0583, lng: 108.2772 },
  { id: "myanmar", name: "缅甸", aliases: ["缅甸", "Myanmar"], lat: 21.9162, lng: 95.956 },
  { id: "india", name: "印度", aliases: ["印度", "India"], lat: 20.5937, lng: 78.9629 },
  { id: "sri-lanka", name: "斯里兰卡", aliases: ["斯里兰卡", "Sri Lanka"], lat: 7.8731, lng: 80.7718 },
  { id: "maldives", name: "马尔代夫", aliases: ["马尔代夫", "Maldives"], lat: 3.2028, lng: 73.2207 },
  { id: "dubai", name: "迪拜", aliases: ["迪拜", "Dubai"], lat: 25.2048, lng: 55.2708 },
  { id: "uae", name: "阿联酋", aliases: ["阿联酋", "UAE"], lat: 23.4241, lng: 53.8478 },
  { id: "oman", name: "阿曼", aliases: ["阿曼", "Oman"], lat: 21.4735, lng: 55.9754 },
  { id: "europe", name: "欧洲", aliases: ["欧洲", "Europe"], lat: 54.526, lng: 15.2551 },
  { id: "france", name: "法国", aliases: ["法国", "France"], lat: 46.2276, lng: 2.2137 },
  { id: "spain", name: "西班牙", aliases: ["西班牙", "Spain"], lat: 40.4637, lng: -3.7492 },
  { id: "portugal", name: "葡萄牙", aliases: ["葡萄牙", "Portugal"], lat: 39.3999, lng: -8.2245 },
  { id: "italy", name: "意大利", aliases: ["意大利", "Italy"], lat: 41.8719, lng: 12.5674 },
  { id: "greece", name: "希腊", aliases: ["希腊", "Greece"], lat: 39.0742, lng: 21.8243 },
  { id: "norway", name: "挪威", aliases: ["挪威", "Norway"], lat: 60.472, lng: 8.4689 },
  { id: "iceland", name: "冰岛", aliases: ["冰岛", "Iceland"], lat: 64.9631, lng: -19.0208 },
  { id: "china", name: "中国", aliases: ["中国", "国内"], lat: 35.8617, lng: 104.1954 },
  { id: "hainan", name: "海南", aliases: ["海南", "三亚"], lat: 18.2528, lng: 109.5119 },
  { id: "guangdong", name: "广东", aliases: ["广东"], lat: 23.379, lng: 113.7633 },
  { id: "shenzhen", name: "深圳", aliases: ["深圳"], lat: 22.5431, lng: 114.0579 },
  { id: "hong-kong", name: "香港", aliases: ["香港"], lat: 22.3193, lng: 114.1694 },
  { id: "macau", name: "澳门", aliases: ["澳门"], lat: 22.1987, lng: 113.5439 },
  { id: "taiwan", name: "台湾", aliases: ["台湾"], lat: 23.6978, lng: 120.9605 },
  { id: "fujian", name: "福建", aliases: ["福建"], lat: 26.0789, lng: 117.9874 },
  { id: "zhejiang", name: "浙江", aliases: ["浙江"], lat: 29.1832, lng: 120.0934 },
  { id: "shanghai", name: "上海", aliases: ["上海"], lat: 31.2304, lng: 121.4737 },
];

function normalizePlaces(overrides) {
  const placeById = new Map();
  for (const place of BUILTIN_PLACES) {
    placeById.set(place.id, { ...place, aliases: [...place.aliases] });
  }

  for (const [alias, value] of Object.entries(overrides.aliases ?? {})) {
    const id = typeof value === "string" ? value : value.id;
    const name = typeof value === "string" ? value : value.name;
    const coordinates = typeof value === "string" ? overrides.coordinates?.[id] : value;
    if (!placeById.has(id)) {
      if (!coordinates || typeof coordinates.lat !== "number" || typeof coordinates.lng !== "number") {
        throw new Error(`Alias ${alias} points to ${id}, but no coordinates were provided`);
      }
      placeById.set(id, {
        id,
        name,
        aliases: [],
        lat: coordinates.lat,
        lng: coordinates.lng,
      });
    }
    placeById.get(id).aliases.push(alias);
  }

  for (const [id, coordinates] of Object.entries(overrides.coordinates ?? {})) {
    if (placeById.has(id)) {
      placeById.get(id).lat = coordinates.lat;
      placeById.get(id).lng = coordinates.lng;
    }
  }

  return [...placeById.values()];
}

function findPlace(title, places, titleOverrides) {
  const hasOverride = Object.prototype.hasOwnProperty.call(titleOverrides ?? {}, title);
  if (hasOverride) {
    const override = titleOverrides[title];
    if (override === null || override === false || override === "__skip__") {
      return SKIP_PLACE;
    }
    const place = places.find((candidate) => candidate.id === override || candidate.name === override);
    if (!place) throw new Error(`Title override for "${title}" points to unknown place: ${override}`);
    return place;
  }

  const matches = [];
  for (const place of places) {
    for (const alias of place.aliases) {
      const index = alias ? title.indexOf(alias) : -1;
      if (index >= 0) {
        matches.push({ place, alias, index });
      }
    }
  }

  matches.sort(
    (a, b) =>
      b.alias.length - a.alias.length ||
      a.index - b.index ||
      b.place.name.length - a.place.name.length,
  );
  return matches[0]?.place ?? null;
}

function toDateString(epochSeconds) {
  return new Date(epochSeconds * 1000).toISOString().slice(0, 10);
}

async function main() {
  const rawText = await fs.readFile(RAW_PATH, "utf8");
  let overridesText = "";
  try {
    overridesText = await fs.readFile(OVERRIDES_PATH, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    overridesText = JSON.stringify({ titleOverrides: {}, aliases: {}, coordinates: {} });
    await fs.writeFile(OVERRIDES_PATH, `${JSON.stringify(JSON.parse(overridesText), null, 2)}\n`);
  }
  const raw = JSON.parse(rawText);
  const overrides = JSON.parse(overridesText);
  const places = normalizePlaces(overrides);
  const grouped = new Map();
  const unresolved = [];

  for (const video of raw.videos) {
    const titlePlace = findPlace(video.title, places, overrides.titleOverrides);
    const place =
      titlePlace === SKIP_PLACE
        ? null
        : titlePlace ?? findPlace(video.source_collection?.title ?? "", places, overrides.titleOverrides);
    if (!place) {
      unresolved.push({ title: video.title, bvid: video.bvid });
      continue;
    }

    if (!grouped.has(place.id)) {
      grouped.set(place.id, {
        id: place.id,
        name: place.name,
        lat: place.lat,
        lng: place.lng,
        videos: [],
      });
    }

    grouped.get(place.id).videos.push({
      title: video.title,
      url: `https://www.bilibili.com/video/${video.bvid}`,
      bvid: video.bvid,
      publishedAt: toDateString(video.created ?? video.pubdate ?? video.ctime),
      ...(video.pic ? { cover: video.pic.replace(/^http:\/\//, "https://") } : {}),
      ...(video.duration ? { duration: video.duration } : {}),
      ...(video.stat?.view != null ? { views: video.stat.view } : {}),
      ...(video.source_collection?.title ? { collection: video.source_collection.title } : {}),
    });
  }

  const output = {
    source: {
      ...raw.source,
      transformedAt: new Date().toISOString(),
      totalVideos: raw.videos.length,
      mappedVideos: raw.videos.length - unresolved.length,
      unresolvedVideos: unresolved.length,
    },
    places: [...grouped.values()]
      .map((place) => ({
        ...place,
        videos: place.videos.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
      }))
      .sort((a, b) => b.videos.length - a.videos.length || a.name.localeCompare(b.name, "zh-Hans-CN")),
    unresolved,
  };

  await fs.writeFile(OUTPUT_PATH, `${JSON.stringify(output, null, 2)}\n`);
  console.log(
    `Mapped ${output.source.mappedVideos}/${output.source.totalVideos} videos to ${output.places.length} places`,
  );

  if (unresolved.length > 0) {
    console.warn(`Unresolved videos: ${unresolved.length}. See ${OUTPUT_PATH}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
