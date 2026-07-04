import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

const SEASONS_PAGE_SIZE = 20;
const SEASON_ARCHIVES_PAGE_SIZE = 10;
const USER_AGENT = "Mozilla/5.0";
const execFileAsync = promisify(execFile);

function getArg(name, fallback = null) {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : fallback;
}

const MID = getArg("mid");
const CREATOR_NAME = getArg("name");
const DATA_SUBDIR = getArg("dir", CREATOR_NAME);

if (!MID || !CREATOR_NAME || !DATA_SUBDIR) {
  throw new Error("Usage: node scripts/fetch_bilibili.mjs --mid <uid> --name <up主名> --dir <data子目录>");
}

const DATA_DIR = path.resolve("data", DATA_SUBDIR);
const OUTPUT = path.join(DATA_DIR, "videos_raw.json");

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

function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function getJsonWithRetry(url, options = {}) {
  const maxAttempts = 4;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await getJson(url, options);
    } catch (error) {
      if (attempt === maxAttempts) throw error;
      const waitMs = 3000 * attempt * attempt;
      console.warn(`Request failed on attempt ${attempt}; retrying in ${waitMs}ms`);
      await sleep(waitMs);
    }
  }
}

async function fetchSeasonsList() {
  const seasons = [];
  let pageNum = 1;
  let total = Infinity;

  while (seasons.length < total) {
    const url = `https://api.bilibili.com/x/polymer/web-space/seasons_series_list?mid=${MID}&page_num=${pageNum}&page_size=${SEASONS_PAGE_SIZE}`;
    const json = await getJsonWithRetry(url);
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
  const archives = [];
  let pageNum = 1;

  while (archives.length < season.meta.total) {
    const url = `https://api.bilibili.com/x/polymer/web-space/seasons_archives_list?mid=${MID}&season_id=${seasonId}&sort_reverse=false&page_num=${pageNum}&page_size=${SEASON_ARCHIVES_PAGE_SIZE}`;
    const json = await getJsonWithRetry(url, {
      referer: `https://space.bilibili.com/${MID}/`,
    });
    const pageArchives = json.data.archives ?? [];
    archives.push(...pageArchives);
    pageNum += 1;
    if (pageArchives.length === 0) break;
    if (archives.length < season.meta.total) await sleep(500);
  }

  return archives.map((archive) => ({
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
  const partialSeasons = [];

  for (const season of seasons) {
    for (const archive of season.archives ?? []) {
      addVideo(
        videoMap,
        {
          ...archive,
          source_collection: {
            type: "season",
            season_id: season.meta.season_id,
            title: season.meta.title,
            name: season.meta.name,
          },
        },
        "season_list",
      );
    }

    if ((season.archives?.length ?? 0) >= season.meta.total) {
      continue;
    }

    try {
      await sleep(1000);
      const archives = await fetchSeasonArchives(season);
      for (const archive of archives) {
        addVideo(videoMap, archive, "season_detail");
      }
    } catch (error) {
      partialSeasons.push({
        season_id: season.meta.season_id,
        title: season.meta.title,
        total: season.meta.total,
        embedded: season.archives?.length ?? 0,
        error: error.message,
      });
      console.warn(`Skipped season detail for ${season.meta.title}: ${error.message}`);
    }
  }

  const videos = [...videoMap.values()].sort(
    (a, b) => (b.created ?? b.pubdate ?? b.ctime ?? 0) - (a.created ?? a.pubdate ?? a.ctime ?? 0),
  );

  const payload = {
    source: {
      name: CREATOR_NAME,
      mid: MID,
      fetchedAt: new Date().toISOString(),
      seasonsFetched: seasons.length,
      seasonVideos: videos.length,
      sourceMode: "seasons_only",
      partialSeasons,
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
