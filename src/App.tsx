import { divIcon, LatLngBoundsExpression } from "leaflet";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import placesJson from "../data/videos_places.json";
import type { Place, PlacesData } from "./types";

const data = placesJson as PlacesData;
const places = data.places;
const totalVideos = places.reduce((sum, place) => sum + place.videos.length, 0);

const bounds: LatLngBoundsExpression = places.map((place) => [place.lat, place.lng]);

function markerIcon(place: Place) {
  const size = Math.max(32, Math.min(58, 28 + Math.sqrt(place.videos.length) * 7));
  return divIcon({
    className: "video-marker",
    html: `<span style="width:${size}px;height:${size}px">${place.videos.length}</span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

function App() {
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
        <MapContainer
          className="map"
          bounds={bounds}
          maxBounds={[
            [-85, -180],
            [85, 180],
          ]}
          minZoom={2}
          scrollWheelZoom
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {places.map((place) => (
            <Marker
              key={place.id}
              position={[place.lat, place.lng]}
              icon={markerIcon(place)}
              eventHandlers={{
                mouseover: (event) => event.target.openPopup(),
                mouseout: (event) => event.target.closePopup(),
              }}
            >
              <Popup className="video-popup" closeButton={false} autoPan={false}>
                <article>
                  <header>
                    <h2>{place.name}</h2>
                    <span>{place.videos.length} 条</span>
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
          ))}
        </MapContainer>
      </section>
    </main>
  );
}

export default App;
