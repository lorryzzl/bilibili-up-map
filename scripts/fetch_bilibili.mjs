import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

const MID = "1497330079";
const SEASONS_PAGE_SIZE = 20;
const SEASON_ARCHIVES_PAGE_SIZE = 100;
const DATA_DIR = path.resolve("data");
const OUTPUT = path.join(DATA_DIR, "videos_raw.json");
const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
const execFileAsync = promisify(execFile);

async function getJson(url, { referer = `https://space.bilibili.com/${MID}/` } = {}) {
  const { stdout } = await execFileAsync(
    "curl",
    ["-s", "-A", USER_AGENT, "-e", referer, url],
    { maxBuffer: 1024 * 1024 * 20 },
  );
  let json;
  try {
    json = JSON.parse(stdout);
  } catch (error) {
    throw new Error(`Non-JSON response for ${url}: ${stdout.slice(0, 120)}`, {
      cause: error,
    });
  }
  if (json.code !== 0) {
    throw new Error(`Bilibili API error ${json.code}: ${json.message} for ${url}`);
  }
  return json;
}

async function fetchSeasonsList() {
  const seasons = [];
  let pageNum = 1;
  let total = Infinity;

  while (seasons.length < total) {
    const url = `https://api.bilibili.com/x/polymer/web-space/seasons_series_list?mid=${MID}&page_num=${pageNum}&page_size=${SEASONS_PAGE_SIZE}`;
    const json = await getJson(url);
    const page = json.data.items_lists.page;
    const list = json.data.items_lists.seasons_list ?? [];
    total = page.total;
    seasons.push(...list);
    pageNum += 1;
    if (list.length === 0) break;
  }

  return seasons;
}

async function fetchSeasonArchives(season) {
  const seasonId = season.meta.season_id;
  const url = `https://api.bilibili.com/x/polymer/web-space/seasons_archives_list?mid=${MID}&season_id=${seasonId}&sort_reverse=false&page_num=1&page_size=${SEASON_ARCHIVES_PAGE_SIZE}`;
  const json = await getJson(url, {
    referer: `https://space.bilibili.com/${MID}/`,
  });
  return json.data.archives.map((archive) => ({
    ...archive,
    source_collection: {
      type: "season",
      season_id: seasonId,
      title: season.meta.title,
      name: season.meta.name,
    },
  }));
}

function addVideo(videoMap, video, source) {
  const key = video.bvid ?? String(video.aid);
  if (!videoMap.has(key)) {
    videoMap.set(key, {
      ...video,
      fetch_source: source,
    });
  }
}

async function main() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const seasons = await fetchSeasonsList();
  const videoMap = new Map();

  for (const season of seasons) {
    const archives = await fetchSeasonArchives(season);
    for (const archive of archives) {
      addVideo(videoMap, archive, "season");
    }
  }

  const videos = [...videoMap.values()].sort(
    (a, b) => (b.created ?? b.pubdate ?? b.ctime ?? 0) - (a.created ?? a.pubdate ?? a.ctime ?? 0),
  );

  const payload = {
    source: {
      name: "OK哥环球探海记",
      mid: MID,
      fetchedAt: new Date().toISOString(),
      seasonsFetched: seasons.length,
      seasonVideos: videos.length,
      sourceMode: "seasons_only",
    },
    videos,
  };

  await fs.writeFile(OUTPUT, `${JSON.stringify(payload, null, 2)}\n`);
  console.log(`Fetched ${videos.length} season videos from ${seasons.length} seasons into ${OUTPUT}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
