---
name: bilibili-up-map-ingest
description: Add a new Bilibili travel UP creator to this repository's static video map from only the creator name and uid. Use when the user asks to include another UP 主, refresh a creator snapshot, fetch collection videos, extract title or collection locations, geocode coordinates, update data/<UP主名>/ JSON files, wire the creator into the React map selector, validate the dataset, and commit the result.
---

# Bilibili UP Map Ingest

## Scope

Use this project-specific workflow to add or refresh one Bilibili travel creator. The expected user input is only:

- UP 主 display name.
- Bilibili uid / mid.

Create a one-time local snapshot. Do not build a browser-time API dependency and do not use Bilibili Open Platform creator APIs unless the user provides authorization; this project uses public collection endpoints to reduce request count and avoid risk controls.

## Workflow

1. Inspect the repo state:
   - Read `data/creators.json`, `package.json`, `src/App.tsx`, `README.md`, and `PIPELINE.md`.
   - Derive `dataDir` from the exact UP 主 display name unless an existing entry uses a different directory.
   - Derive an ASCII creator id and script suffix with this rule: use an obvious existing romanized or English handle when present; otherwise use `up-<uid>`. Use lowercase letters, digits, and hyphens only.

2. Fetch only collection videos once:
   - Run `scripts/fetch_bilibili.mjs --mid <uid> --name <UP主名> --dir <dataDir>`.
   - The script calls `x/polymer/web-space/seasons_series_list` and `x/polymer/web-space/seasons_archives_list`.
   - Do not loop aggressively. If network or risk-control errors occur, request the required sandbox/network approval once, retry conservatively, and preserve any partial result noted in `source.partialSeasons`.
   - If the fetch returns zero public collection videos, stop and report that this project currently only supports public合集 videos for that UP 主; do not create an empty frontend entry.

3. Build the first pass:
   - Run `scripts/build_places.mjs --dir <dataDir>`.
   - This creates `data/<dataDir>/location_overrides.json` if missing.
   - Confirm `videos_places.json` contains `source.totalVideos`, `source.mappedVideos`, `source.unresolvedVideos`, `places`, and `unresolved`.

4. Use a subagent for location extraction:
   - Ask the subagent to inspect `data/<dataDir>/videos_raw.json`, `data/<dataDir>/videos_places.json`, and the empty or current `location_overrides.json`.
   - Ask it to propose only concrete `aliases`, `coordinates`, and `titleOverrides`.
   - Tell it the extraction rule: title location wins; if title has no location, fallback to `source_collection.title`; if neither has a reliable location, leave the video unresolved.
   - Tell it to prefer the most-specific map point that appears in the title, such as city or landmark over country, and to flag overbroad aliases that would create false positives.
   - Do not ask the subagent to fetch Bilibili again.
   - If subagent tooling is unavailable, perform the same review directly and note the fallback in the final response.

5. Apply location overrides:
   - Add missing aliases for countries, provinces, states, cities, and landmarks that appear in the titles or collection names.
   - Add coordinates for any new place id introduced by an alias.
   - Add `titleOverrides` only for ambiguous full titles. Use `null`, `false`, or `"__skip__"` when a built-in alias would otherwise create a false-positive map point.
   - Remove or avoid broad aliases that match common idioms or non-location phrases.
   - Rerun `scripts/build_places.mjs --dir <dataDir>` until remaining unresolved videos are genuinely location-free or unsafe to infer.

6. Wire the creator into the app:
   - Add the creator to `data/creators.json`.
   - Import `data/<dataDir>/videos_places.json` in `src/App.tsx`.
   - Add the imported dataset to the creator selector data array.
   - Keep the map behavior: hover previews a popup beside the marker; clicking pins it; clicking the same marker unpins; one place can list multiple videos.

7. Update project commands and docs:
   - Add `fetch:<slug>` and include it in `fetch:data` / `build:data` in `package.json`.
   - Update `README.md` and `PIPELINE.md` whenever adding a creator changes commands, data layout, skill behavior, or user-visible workflow.
   - Keep data under `data/<UP主名>/videos_raw.json`, `videos_places.json`, and `location_overrides.json`.

8. Validate and commit:
   - Run `node scripts/validate_data.mjs`.
   - Run `pnpm run build`.
   - Inspect `git status --short`.
   - Stage all relevant changes and commit, following `AGENTS.md`.

## Data Rules

- Store raw Bilibili records unchanged enough for audit in `videos_raw.json`.
- Store frontend-ready grouped places in `videos_places.json`.
- Store all manual or inferred fixes in `location_overrides.json`; do not hide special cases in script code unless they are generally reusable.
- Accept unresolved videos when both title and collection name lack a real location.
- Prefer stable Bilibili video URLs: `https://www.bilibili.com/video/<bvid>`.
- Keep publish dates as `YYYY-MM-DD`.

## Useful Commands

```bash
node scripts/fetch_bilibili.mjs --mid <uid> --name <UP主名> --dir <UP主名>
node scripts/build_places.mjs --dir <UP主名>
node scripts/validate_data.mjs
pnpm run build
```
