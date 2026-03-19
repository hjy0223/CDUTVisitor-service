import { sanitizeHtml } from '../utils/sanitize.js';

export const BUS_LAYER_KEYS = ['bus1', 'bus2', 'bus3', 'busAll'];

const DEFAULT_VISIBILITY = { bus1: false, bus2: false, bus3: false, busAll: true };

function normalizeVisibility(input = {}) {
  return {
    bus1: Object.prototype.hasOwnProperty.call(input, 'bus1') ? Boolean(input.bus1) : DEFAULT_VISIBILITY.bus1,
    bus2: Object.prototype.hasOwnProperty.call(input, 'bus2') ? Boolean(input.bus2) : DEFAULT_VISIBILITY.bus2,
    bus3: Object.prototype.hasOwnProperty.call(input, 'bus3') ? Boolean(input.bus3) : DEFAULT_VISIBILITY.bus3,
    busAll: Object.prototype.hasOwnProperty.call(input, 'busAll') ? Boolean(input.busAll) : DEFAULT_VISIBILITY.busAll
  };
}

function getStyle(_feature) {
  return { color: '#3388ff', weight: 4, opacity: 0.8 };
}

function matchRouteName(name, key) {
  const n = (name || '').toLowerCase();
  if (key === 'bus1') return /一号|1号|一号环线|k1线|k1\b/.test(n);
  if (key === 'bus2') return /二号|2号|二号环线|k2线|k2\b/.test(n);
  if (key === 'bus3') return /三号|3号|三号环线|教学区|k3线|k3\b/.test(n);
  return false;
}

function matchVisibility(feature, visibility) {
  if (visibility.busAll) return true;
  const name = feature?.properties?.name || '';
  return (visibility.bus1 && matchRouteName(name, 'bus1')) ||
    (visibility.bus2 && matchRouteName(name, 'bus2')) ||
    (visibility.bus3 && matchRouteName(name, 'bus3'));
}

export function createBusLayerManager(options = {}) {
  const leaflet = options.leaflet;
  const state = {
    map: options.map || null,
    data: null,
    visibility: normalizeVisibility(options.visibility),
    layerGroup: null
  };

  if (!leaflet || typeof leaflet.layerGroup !== 'function' || typeof leaflet.geoJSON !== 'function') {
    throw new Error('BusLayerManager requires a valid leaflet instance');
  }

  state.layerGroup = leaflet.layerGroup();

  function syncGroup() {
    if (!state.map) return;

    const hasVisibleTarget = state.visibility.bus1 || state.visibility.bus2 ||
      state.visibility.bus3 || state.visibility.busAll;

    if (hasVisibleTarget) {
      if (!state.map.hasLayer(state.layerGroup)) {
        state.map.addLayer(state.layerGroup);
      }
      return;
    }

    if (state.map.hasLayer(state.layerGroup)) {
      state.map.removeLayer(state.layerGroup);
    }
  }

  function render() {
    state.layerGroup.clearLayers();

    if (!state.data) return;

    leaflet.geoJSON(state.data, {
      filter: (feature) => matchVisibility(feature, state.visibility),
      style: (feature) => getStyle(feature),
      onEachFeature: (feature, layer) => {
        const properties = feature.properties || {};
        layer.bindPopup(
          sanitizeHtml(
            `<div style="font-size:14px; width:260px;"><h3 style="margin:0 0 5px 0; color:#8B0000;">🚌 ${properties.name}</h3><p><strong>运行时间：</strong><br>${properties.schedule}</p><p><strong>途经站点：</strong><br>${properties.stops}</p></div>`
          )
        );
      }
    }).eachLayer((layer) => state.layerGroup.addLayer(layer));
  }

  function detach() {
    if (state.map && state.map.hasLayer(state.layerGroup)) {
      state.map.removeLayer(state.layerGroup);
    }
  }

  function setMap(map) {
    detach();
    state.map = map || null;
    syncGroup();
    return state.map;
  }

  function getMap() {
    return state.map;
  }

  function setData(data = null) {
    state.data = data || null;
    render();
    syncGroup();
    return state.data;
  }

  function getData() {
    return state.data;
  }

  function updateVisibility(visibility = {}) {
    state.visibility = normalizeVisibility({
      ...state.visibility,
      ...(visibility || {})
    });

    render();
    syncGroup();
    return { ...state.visibility };
  }

  function getVisibility() {
    return { ...state.visibility };
  }

  function clear() {
    detach();
    state.layerGroup.clearLayers();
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

export default createBusLayerManager;
