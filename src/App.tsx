import { useState } from "react";
import { divIcon, LatLngBoundsExpression } from "leaflet";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import placesJson from "../data/videos_places.json";
import type { Place, PlacesData } from "./types";

const data = placesJson as PlacesData;
const places = data.places;
const totalVideos = places.reduce((sum, place) => sum + place.videos.length, 0);

const bounds: LatLngBoundsExpression = places.map((place) => [place.lat, place.lng]);

function markerIcon(place: Place, isActive: boolean, isPinned: boolean) {
  const size = Math.max(32, Math.min(58, 28 + Math.sqrt(place.videos.length) * 7));
  return divIcon({
    className: `video-marker${isActive ? " is-active" : ""}${isPinned ? " is-pinned" : ""}`,
    html: `<span style="width:${size}px;height:${size}px">${place.videos.length}</span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function App() {
  const [hoveredPlaceId, setHoveredPlaceId] = useState<string | null>(null);
  const [pinnedPlaceId, setPinnedPlaceId] = useState<string | null>(null);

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
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {places.map((place) => {
              const placeIsPinned = pinnedPlaceId === place.id;
              const placeIsActive = placeIsPinned || hoveredPlaceId === place.id;
              return (
                <Marker
                  key={place.id}
                  position={[place.lat, place.lng]}
                  icon={markerIcon(place, placeIsActive, placeIsPinned)}
                  eventHandlers={{
                    mouseover: (event) => {
                      if (!pinnedPlaceId) {
                        setHoveredPlaceId(place.id);
                        event.target.openPopup();
                      }
                    },
                    mouseout: (event) => {
                      if (pinnedPlaceId !== place.id) {
                        setHoveredPlaceId(null);
                        event.target.closePopup();
                      }
                    },
                    click: (event) => {
                      event.originalEvent.stopPropagation();
                      if (pinnedPlaceId === place.id) {
                        setPinnedPlaceId(null);
                        setHoveredPlaceId(null);
                        event.target.closePopup();
                        return;
                      }

                      setHoveredPlaceId(null);
                      setPinnedPlaceId(place.id);
                      event.target.openPopup();
                    },
                  }}
                >
                  <Popup className="video-popup" closeButton={false} autoPan={false}>
                    <article>
                      <header>
                        <div>
                          <p>{placeIsPinned ? "已固定" : "预览"}</p>
                          <h2>{place.name}</h2>
                        </div>
                        <strong>{place.videos.length}</strong>
                      </header>
                      <ol>
                        {place.videos.map((video) => (
                          <li key={video.bvid}>
                            <a href={video.url} target="_blank" rel="noreferrer">
                              {video.title}
                            </a>
                            <time dateTime={video.publishedAt}>{video.publishedAt}</time>
                          </li>
                        ))}
                      </ol>
                    </article>
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>
        </div>
      </section>
    </main>
  );
}

export default App;
