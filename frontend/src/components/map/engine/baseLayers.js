export const BASE_LAYER_TYPES = {
  DAY: 'day',
  NIGHT: 'night',
  SATELLITE: 'satellite',
  HYBRID: 'hybrid'
};

const GAODE_VECTOR_URL = 'https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}';
const GAODE_SATELLITE_URL = 'https://webst0{s}.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}';
const GAODE_LABEL_URL = 'https://webst0{s}.is.autonavi.com/appmaptile?style=8&x={x}&y={y}&z={z}';
const DEFAULT_TILE_OPTIONS = {
  subdomains: ['1', '2', '3', '4'],
  minZoom: 1,
  maxZoom: 18
};

function createGaodeTileLayer(leaflet, url, options = {}) {
  return leaflet.tileLayer(url, {
    ...DEFAULT_TILE_OPTIONS,
    ...options
  });
}

export function createBaseLayer(type, leaflet) {
  if (!leaflet) {
    throw new Error('Leaflet instance is required to create base layers.');
  }

  switch (type) {
    case BASE_LAYER_TYPES.DAY:
      return createGaodeTileLayer(leaflet, GAODE_VECTOR_URL);
    case BASE_LAYER_TYPES.NIGHT:
      return createGaodeTileLayer(leaflet, GAODE_VECTOR_URL, {
        className: 'night-tiles'
      });
    case BASE_LAYER_TYPES.SATELLITE:
      return createGaodeTileLayer(leaflet, GAODE_SATELLITE_URL);
    case BASE_LAYER_TYPES.HYBRID:
      return leaflet.layerGroup([
        createGaodeTileLayer(leaflet, GAODE_SATELLITE_URL),
        createGaodeTileLayer(leaflet, GAODE_LABEL_URL)
      ]);
    default:
      throw new Error(`Unsupported base layer type: ${type}`);
  }
}

export default createBaseLayer;
