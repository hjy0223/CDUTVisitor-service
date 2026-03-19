import { sanitizeHtml } from '../utils/sanitize.js';

export const POI_LAYER_KEYS = ['canteen', 'scenery', 'toilet', 'building', 'all'];

const DEFAULT_VISIBILITY = {
  canteen: false,
  scenery: false,
  toilet: false,
  building: false,
  all: false
};

function normalizeVisibility(input = {}) {
  const nextVisibility = { ...DEFAULT_VISIBILITY };

  POI_LAYER_KEYS.forEach((type) => {
    if (Object.prototype.hasOwnProperty.call(input, type)) {
      nextVisibility[type] = Boolean(input[type]);
    }
  });

  return nextVisibility;
}

function matchPoiType(type, feature) {
  const name = (feature?.properties?.name || feature?.properties?.dn || '').toString().toLowerCase();

  if (type === 'canteen') return /餐厅|食堂|饭店|餐馆|咖啡|cafe|restaurant|火锅|面店|茶楼|茶坊|面馆|小吃|快餐/.test(name);
  if (type === 'toilet') return /厕所|卫生间|公厕|wc|toilet|restroom/.test(name);
  if (type === 'scenery') return /湖|山|草坪|园|亭|砚湖|阅南亭|樱花园|香樟园|芙蓉园|大草坪|公园|广场|景点|风景/.test(name);
  if (type === 'building') return /楼|馆|院|大厦|中心|实验室|实验楼|教学楼|图书馆|体育馆|舍|堂|行政|办公/.test(name);
  if (type === 'all') return true;

  return false;
}

export function createPoiLayerManager(options = {}) {
  const leaflet = options.leaflet;
  const state = {
    map: options.map || null,
    data: null,
    visibility: normalizeVisibility(options.visibility),
    layerGroups: {}
  };

  if (!leaflet || typeof leaflet.layerGroup !== 'function' || typeof leaflet.geoJSON !== 'function') {
    throw new Error('PoiLayerManager requires a valid leaflet instance');
  }

  POI_LAYER_KEYS.forEach((type) => {
    state.layerGroups[type] = leaflet.layerGroup();
  });

  function syncGroup(type) {
    const group = state.layerGroups[type];

    if (!state.map) return;

    if (state.visibility[type]) {
      if (!state.map.hasLayer(group)) {
        state.map.addLayer(group);
      }
      return;
    }

    if (state.map.hasLayer(group)) {
      state.map.removeLayer(group);
    }
  }

  function renderType(type) {
    const group = state.layerGroups[type];
    group.clearLayers();

    if (!state.data) return;

    const pointStyle = {
      radius: 6,
      fillColor: '#3388ff',
      color: '#fff',
      weight: 2,
      fillOpacity: 0.8
    };
    const polygonStyle = {
      color: '#3388ff',
      fillColor: '#3388ff',
      fillOpacity: 0.2,
      weight: 2
    };

    leaflet.geoJSON(state.data, {
      filter: (feature) => matchPoiType(type, feature),
      pointToLayer: (feature, latlng) => leaflet.circleMarker(latlng, pointStyle),
      style: (feature) => {
        const geom = feature?.geometry;
        if (geom && (geom.type === 'Polygon' || geom.type === 'MultiPolygon')) {
          return polygonStyle;
        }
        return null;
      },
      onEachFeature: (feature, layer) => {
        const name = feature?.properties?.name || '未命名';
        layer.bindPopup(sanitizeHtml(`<strong>${name}</strong>`));
      }
    }).eachLayer((layer) => group.addLayer(layer));
  }

  function rerender() {
    POI_LAYER_KEYS.forEach((type) => {
      renderType(type);
      syncGroup(type);
    });
  }

  function detachAll() {
    if (!state.map) return;

    POI_LAYER_KEYS.forEach((type) => {
      const group = state.layerGroups[type];
      if (state.map.hasLayer(group)) {
        state.map.removeLayer(group);
      }
    });
  }

  function setMap(map) {
    detachAll();
    state.map = map || null;
    POI_LAYER_KEYS.forEach((type) => syncGroup(type));
    return state.map;
  }

  function getMap() {
    return state.map;
  }

  function setData(data = null) {
    state.data = data || null;
    rerender();
    return state.data;
  }

  function getData() {
    return state.data;
  }

  function updateVisibility(visibility = {}) {
    const nextVisibility = normalizeVisibility({
      ...state.visibility,
      ...(visibility || {})
    });

    state.visibility = nextVisibility;
    rerender();
    return { ...state.visibility };
  }

  function getVisibility() {
    return { ...state.visibility };
  }

  function clear() {
    detachAll();
    POI_LAYER_KEYS.forEach((type) => state.layerGroups[type].clearLayers());
    state.data = null;
  }

  function destroy() {
    clear();
    state.map = null;
  }

  return {
    setMap,
    getMap,
    setData,
    getData,
    updateVisibility,
    getVisibility,
    clear,
    destroy
  };
}

export default createPoiLayerManager;
