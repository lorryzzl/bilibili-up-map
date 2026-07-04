import fs from "node:fs/promises";
import path from "node:path";

const DATA_PATH = path.resolve("data/videos_places.json");
const data = JSON.parse(await fs.readFile(DATA_PATH, "utf8"));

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
  console.error(errors.join("\n"));
  process.exit(1);
}

console.log(
  `Validated ${data.source.mappedVideos}/${data.source.totalVideos} mapped videos across ${data.places.length} places from ${DATA_PATH}`,
);

if ((data.unresolved ?? []).length > 0) {
  console.log(`Skipped ${data.unresolved.length} videos without a resolvable title or collection location`);
}
