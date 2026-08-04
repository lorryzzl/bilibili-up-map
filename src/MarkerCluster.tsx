import type { PropsWithChildren } from "react";
import L from "leaflet";
import { createLayerComponent, type LayerProps } from "@react-leaflet/core";
import "leaflet.markercluster";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";

type ClusterGroupProps = PropsWithChildren<L.MarkerClusterGroupOptions & LayerProps>;

const MarkerClusterGroup = createLayerComponent<L.MarkerClusterGroup, ClusterGroupProps>(
  function createMarkerClusterGroup({ children: _children, ...props }, context) {
    const instance = L.markerClusterGroup(props);
    return {
      instance,
      context: { ...context, layerContainer: instance },
    };
  },
);

export default MarkerClusterGroup;
