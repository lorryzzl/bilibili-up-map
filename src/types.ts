export type Video = {
  title: string;
  url: string;
  bvid: string;
  publishedAt: string;
  cover?: string;
  duration?: number;
  views?: number;
  collection?: string;
};

export type Place = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  videos: Video[];
};

export type PlacesData = {
  source: {
    name: string;
    mid: string;
    fetchedAt: string;
    seasonsFetched: number;
    seasonVideos: number;
    sourceMode: string;
    totalVideos: number;
    mappedVideos: number;
    unresolvedVideos: number;
  };
  places: Place[];
};
