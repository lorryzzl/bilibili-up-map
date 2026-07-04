import fs from "node:fs/promises";
import path from "node:path";

function getArg(name, fallback = null) {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : fallback;
}

const DATA_SUBDIR = getArg("dir");

async function getDataDirs() {
  if (DATA_SUBDIR) return [DATA_SUBDIR];
  const entries = await fs.readdir(path.resolve("data"), { withFileTypes: true });
  return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
}

const allErrors = [];

for (const dir of await getDataDirs()) {
  const dataPath = path.resolve("data", dir, "videos_places.json");
  const data = JSON.parse(await fs.readFile(dataPath, "utf8"));
  const errors = [];

  if (!Array.isArray(data.places) || data.places.length === 0) {
    errors.push("places must be a non-empty array");
  }

  for (const place of data.places ?? []) {
    if (!place.id || !place.name) errors.push(`place is missing id/name: ${JSON.stringify(place)}`);
    if (typeof place.lat !== "number" || typeof place.lng !== "number") {
      errors.push(`${place.name} is missing numeric coordinates`);
    }
    if (!Array.isArray(place.videos) || place.videos.length === 0) {
      errors.push(`${place.name} has no videos`);
    }
    for (const video of place.videos ?? []) {
      if (!video.title) errors.push(`${place.name} has a video without title`);
      if (!/^https:\/\/www\.bilibili\.com\/video\/BV/.test(video.url)) {
        errors.push(`${place.name} has an invalid video URL: ${video.url}`);
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(video.publishedAt)) {
        errors.push(`${place.name} has an invalid publishedAt: ${video.publishedAt}`);
      }
    }
  }

  if (data.source?.mappedVideos > data.source?.totalVideos) {
    errors.push(`mappedVideos ${data.source?.mappedVideos} exceeds totalVideos ${data.source?.totalVideos}`);
  }

  if (errors.length > 0) {
    allErrors.push(...errors.map((error) => `${dir}: ${error}`));
    continue;
  }

  console.log(
    `Validated ${dir}: ${data.source.mappedVideos}/${data.source.totalVideos} mapped videos across ${data.places.length} places`,
  );

  if ((data.unresolved ?? []).length > 0) {
    console.log(`${dir}: skipped ${data.unresolved.length} videos without a resolvable title or collection location`);
  }
}

if (allErrors.length > 0) {
  console.error(allErrors.join("\n"));
  process.exit(1);
}
