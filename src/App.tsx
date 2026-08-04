import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Map as LeafletMap } from "leaflet";
import { divIcon, LatLngBoundsExpression } from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import MarkerClusterGroup from "./MarkerCluster";
import CreatorSelect from "./CreatorSelect";
import { wgs84ToGcj02 } from "./geo";
import creatorsJson from "../data/creators.json";
import okPlacesJson from "../data/OK哥环球探海记/videos_places.json";
import leerJoshPlacesJson from "../data/蕾儿乔什看世界/videos_places.json";
import unlockJourneyPlacesJson from "../data/解锁之旅/videos_places.json";
import noharaPlacesJson from "../data/野原新之助天下第一/videos_places.json";
import type { Place, PlacesData } from "./types";

const creatorData = [
  {
    ...creatorsJson[0],
    data: okPlacesJson as PlacesData,
  },
  {
    ...creatorsJson[1],
    data: leerJoshPlacesJson as PlacesData,
  },
  {
    ...creatorsJson[2],
    data: unlockJourneyPlacesJson as PlacesData,
  },
  {
    ...creatorsJson[3],
    data: noharaPlacesJson as PlacesData,
  },
];

function getBounds(places: Place[]): LatLngBoundsExpression {
  if (places.length === 0) {
    return [
      [-85, -180],
      [85, 180],
    ];
  }
  return places.map((place) => {
    const point = wgs84ToGcj02(place.lat, place.lng);
    return [point.lat, point.lng];
  });
}

function markerIcon(place: Place, isActive: boolean, isPinned: boolean) {
  const size = Math.max(32, Math.min(58, 28 + Math.sqrt(place.videos.length) * 7));
  return divIcon({
    className: `video-marker${isActive ? " is-active" : ""}${isPinned ? " is-pinned" : ""}`,
    html: `<span style="width:${size}px;height:${size}px">${place.videos.length}</span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function toMapCoords(place: Place): [number, number] {
  const point = wgs84ToGcj02(place.lat, place.lng);
  return [point.lat, point.lng];
}

function formatDuration(seconds?: number): string {
  if (!seconds || seconds <= 0) return "";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(secs).padStart(2, "0");
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${minutes}:${ss}`;
}

function formatViews(views?: number): string {
  if (views == null) return "";
  return views >= 10000 ? `${(views / 10000).toFixed(1)}万` : String(views);
}

function MapReady({ onReady }: { onReady: (map: LeafletMap) => void }) {
  const map = useMap();
  useEffect(() => {
    onReady(map);
  }, [map, onReady]);
  return null;
}

function App() {
  const [selectedCreatorId, setSelectedCreatorId] = useState(creatorData[0].id);
  const [hoveredPlaceId, setHoveredPlaceId] = useState<string | null>(null);
  const [pinnedPlaceId, setPinnedPlaceId] = useState<string | null>(null);
  const [activePlaceId, setActivePlaceId] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState<string>("all");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const mapRef = useRef<LeafletMap | null>(null);
  const markerRefs = useRef<Record<string, { openPopup: () => void }>>({});

  const selectedCreator = creatorData.find((creator) => creator.id === selectedCreatorId) ?? creatorData[0];
  const data = selectedCreator.data;

  const creatorOptions = useMemo(
    () =>
      creatorData.map((creator) => ({
        id: creator.id,
        name: creator.name,
        mid: creator.mid,
        videoCount: creator.data.source.totalVideos,
        placeCount: creator.data.places.length,
      })),
    [],
  );

  const years = useMemo(() => {
    const set = new Set<string>();
    for (const place of data.places) {
      for (const video of place.videos) {
        set.add(video.publishedAt.slice(0, 4));
      }
    }
    return [...set].sort().reverse();
  }, [data]);

  const places = useMemo(() => {
    if (selectedYear === "all") return data.places;
    return data.places
      .map((place) => ({
        ...place,
        videos: place.videos.filter((video) => video.publishedAt.startsWith(selectedYear)),
      }))
      .filter((place) => place.videos.length > 0);
  }, [data, selectedYear]);

  const totalVideos = places.reduce((sum, place) => sum + place.videos.length, 0);
  const bounds = getBounds(places);

  const handleMapReady = useCallback((map: LeafletMap) => {
    mapRef.current = map;
  }, []);

  function resetViewState() {
    setHoveredPlaceId(null);
    setPinnedPlaceId(null);
    setActivePlaceId(null);
  }

  function selectCreator(id: string) {
    if (id === selectedCreatorId) return;
    setSelectedCreatorId(id);
    setSelectedYear("all");
    markerRefs.current = {};
    resetViewState();
  }

  function selectYear(year: string) {
    setSelectedYear(year);
    resetViewState();
  }

  function focusPlace(place: Place) {
    const map = mapRef.current;
    if (map) {
      const [focusLat, focusLng] = toMapCoords(place);
      map.flyTo([focusLat, focusLng], Math.max(map.getZoom(), 8), { duration: 0.7 });
    }
    setHoveredPlaceId(null);
    setPinnedPlaceId(place.id);
    setActivePlaceId(place.id);
    window.setTimeout(() => markerRefs.current[place.id]?.openPopup(), 500);
  }

  return (
    <main className="app-shell">
      <section className="map-stage" aria-label={`${selectedCreator.name} 视频地图`}>
        <header className="map-heading">
          <div className="map-heading-row">
            <div className="map-title">
              <p className="eyebrow">Bilibili / {selectedCreator.name}</p>
              <h1>B站UP主们的世界地图</h1>
            </div>
            <CreatorSelect creators={creatorOptions} selectedId={selectedCreatorId} onSelect={selectCreator} />
            <div className="stats" aria-label="数据统计">
              <span>{totalVideos} 条视频</span>
              <span>{places.length} 个地点</span>
              <span>快照 {data.source.fetchedAt.slice(0, 10)}</span>
            </div>
          </div>
          <div className="year-filter" aria-label="按年份筛选">
            <span className="year-label">年份</span>
            <button
              type="button"
              className={selectedYear === "all" ? "is-selected" : ""}
              onClick={() => selectYear("all")}
            >
              全部
            </button>
            {years.map((year) => (
              <button
                key={year}
                type="button"
                className={selectedYear === year ? "is-selected" : ""}
                onClick={() => selectYear(year)}
              >
                {year}
              </button>
            ))}
          </div>
        </header>
        <div className="map-wrap">
          {!sidebarOpen && (
            <button
              type="button"
              className="sidebar-toggle"
              onClick={() => setSidebarOpen(true)}
            >
              地点列表
            </button>
          )}
          <aside className={`place-sidebar${sidebarOpen ? "" : " is-collapsed"}`} aria-label="地点列表">
            <div className="sidebar-head">
              <div>
                <h2>地点列表</h2>
                <p>{places.length} 个地点 · {totalVideos} 条视频</p>
              </div>
              <button type="button" className="sidebar-close" onClick={() => setSidebarOpen(false)} aria-label="收起地点列表">
                ×
              </button>
            </div>
            <ol className="sidebar-list">
              {places.map((place) => (
                <li key={place.id}>
                  <button
                    type="button"
                    className={activePlaceId === place.id ? "is-active" : ""}
                    onClick={() => focusPlace(place)}
                  >
                    <span className="place-count">{place.videos.length}</span>
                    <span className="place-name">{place.name}</span>
                  </button>
                </li>
              ))}
            </ol>
          </aside>
          <MapContainer
            key={selectedCreator.id}
            className="map"
            bounds={bounds}
            maxBounds={[
              [-85, -180],
              [85, 180],
            ]}
            minZoom={2}
            maxZoom={18}
            zoomControl={false}
            scrollWheelZoom
          >
            <TileLayer
              attribution='&copy; <a href="https://www.amap.com/">高德地图</a>'
              url="https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}"
              subdomains="1234"
              maxNativeZoom={18}
            />
            <MapReady onReady={handleMapReady} />
            <MarkerClusterGroup
              showCoverageOnHover={false}
              spiderfyOnMaxZoom
              maxClusterRadius={44}
              disableClusteringAtZoom={7}
            >
              {places.map((place) => {
                const placeIsPinned = pinnedPlaceId === place.id;
                const placeIsActive = placeIsPinned || hoveredPlaceId === place.id;
                return (
                  <Marker
                    key={place.id}
                    position={toMapCoords(place)}
                    icon={markerIcon(place, placeIsActive, placeIsPinned)}
                    ref={(marker) => {
                      if (marker) {
                        markerRefs.current[place.id] = marker;
                      } else {
                        delete markerRefs.current[place.id];
                      }
                    }}
                    eventHandlers={{
                      mouseover: (event) => {
                        if (!pinnedPlaceId) {
                          setHoveredPlaceId(place.id);
                          setActivePlaceId(place.id);
                          event.target.openPopup();
                        }
                      },
                      mouseout: (event) => {
                        if (pinnedPlaceId !== place.id) {
                          setHoveredPlaceId(null);
                          setActivePlaceId(null);
                          event.target.closePopup();
                        }
                      },
                      click: (event) => {
                        event.originalEvent.stopPropagation();
                        if (pinnedPlaceId === place.id) {
                          setPinnedPlaceId(null);
                          setHoveredPlaceId(null);
                          setActivePlaceId(null);
                          event.target.closePopup();
                          return;
                        }

                        setHoveredPlaceId(null);
                        setPinnedPlaceId(place.id);
                        setActivePlaceId(place.id);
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
                              <a className="video-row" href={video.url} target="_blank" rel="noreferrer">
                                {video.cover ? (
                                  <img className="video-cover" src={video.cover} alt="" referrerPolicy="no-referrer" />
                                ) : (
                                  <span className="video-cover video-cover-placeholder">▶</span>
                                )}
                                <span className="video-main">
                                  <span className="video-title">{video.title}</span>
                                  <span className="video-meta">
                                    {video.collection ? <em className="video-tag">{video.collection}</em> : null}
                                    {video.duration ? <span>{formatDuration(video.duration)}</span> : null}
                                    {video.views != null ? <span>{formatViews(video.views)} 播放</span> : null}
                                    <time dateTime={video.publishedAt}>{video.publishedAt}</time>
                                  </span>
                                </span>
                              </a>
                            </li>
                          ))}
                        </ol>
                      </article>
                    </Popup>
                  </Marker>
                );
              })}
            </MarkerClusterGroup>
          </MapContainer>
        </div>
      </section>
    </main>
  );
}

export default App;
