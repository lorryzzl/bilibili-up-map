import { useMemo, useState } from "react";
import { divIcon, LatLngBoundsExpression } from "leaflet";
import { MapContainer, Marker, TileLayer, useMapEvents } from "react-leaflet";
import placesJson from "../data/videos_places.json";
import type { Place, PlacesData } from "./types";

const data = placesJson as PlacesData;
const places = data.places;
const totalVideos = places.reduce((sum, place) => sum + place.videos.length, 0);

const bounds: LatLngBoundsExpression = places.map((place) => [place.lat, place.lng]);
const defaultPlace = places[0];

function markerIcon(place: Place, isActive: boolean, isPinned: boolean) {
  const size = Math.max(32, Math.min(58, 28 + Math.sqrt(place.videos.length) * 7));
  return divIcon({
    className: `video-marker${isActive ? " is-active" : ""}${isPinned ? " is-pinned" : ""}`,
    html: `<span style="width:${size}px;height:${size}px">${place.videos.length}</span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function MapClickHandler({ onClearPinned }: { onClearPinned: () => void }) {
  useMapEvents({
    click: onClearPinned,
  });
  return null;
}

function App() {
  const [hoveredPlaceId, setHoveredPlaceId] = useState<string | null>(null);
  const [pinnedPlaceId, setPinnedPlaceId] = useState<string | null>(null);

  const placeById = useMemo(
    () => new Map(places.map((place) => [place.id, place])),
    [],
  );
  const activePlace =
    (hoveredPlaceId ? placeById.get(hoveredPlaceId) : undefined) ??
    (pinnedPlaceId ? placeById.get(pinnedPlaceId) : undefined) ??
    defaultPlace;
  const isPinned = Boolean(pinnedPlaceId && activePlace?.id === pinnedPlaceId && !hoveredPlaceId);
  const panelMode = hoveredPlaceId ? "悬停预览" : isPinned ? "已固定" : "视频最多";

  return (
    <main className="app-shell">
      <section className="map-stage" aria-label="OK哥环球探海记视频地图">
        <div className="map-heading">
          <div>
            <p className="eyebrow">Bilibili / OK哥环球探海记</p>
            <h1>视频地点地图</h1>
          </div>
          <div className="stats" aria-label="数据统计">
            <span>{totalVideos} 条视频</span>
            <span>{places.length} 个地点</span>
            <span>{data.source.fetchedAt.slice(0, 10)}</span>
          </div>
        </div>
        <div className="map-wrap">
          <MapContainer
            className="map"
            bounds={bounds}
            maxBounds={[
              [-85, -180],
              [85, 180],
            ]}
            minZoom={2}
            zoomControl={false}
            scrollWheelZoom
          >
            <MapClickHandler onClearPinned={() => setPinnedPlaceId(null)} />
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {places.map((place) => {
              const placeIsPinned = pinnedPlaceId === place.id;
              const placeIsActive = activePlace?.id === place.id;
              return (
                <Marker
                  key={place.id}
                  position={[place.lat, place.lng]}
                  icon={markerIcon(place, placeIsActive, placeIsPinned)}
                  eventHandlers={{
                    mouseover: () => setHoveredPlaceId(place.id),
                    mouseout: () => setHoveredPlaceId(null),
                    click: (event) => {
                      event.originalEvent.stopPropagation();
                      setPinnedPlaceId((current) => (current === place.id ? null : place.id));
                    },
                  }}
                />
              );
            })}
          </MapContainer>

          <aside className="place-panel" aria-live="polite">
            <div className="panel-status">
              <span>{panelMode}</span>
              {pinnedPlaceId ? (
                <button type="button" onClick={() => setPinnedPlaceId(null)} aria-label="取消固定">
                  ×
                </button>
              ) : null}
            </div>
            <header>
              <div>
                <p className="panel-kicker">Location</p>
                <h2>{activePlace.name}</h2>
              </div>
              <strong>{activePlace.videos.length}</strong>
            </header>
            <ol>
              {activePlace.videos.map((video) => (
                <li key={video.bvid}>
                  <a href={video.url} target="_blank" rel="noreferrer">
                    {video.title}
                  </a>
                  <time dateTime={video.publishedAt}>{video.publishedAt}</time>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      </section>
    </main>
  );
}

export default App;
