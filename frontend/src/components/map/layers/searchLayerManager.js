import { sanitizeHtml } from '../utils/sanitize.js';

export function createSearchLayerManager(options = {}) {
  const leaflet = options.leaflet;
  const state = {
    map: options.map || null,
    result: null,
    visible: false,
    layerGroup: null,
    layer: null
  };

  if (!leaflet || typeof leaflet.layerGroup !== 'function' || typeof leaflet.geoJSON !== 'function') {
    throw new Error('SearchLayerManager requires a valid leaflet instance');
  }

  state.layerGroup = leaflet.layerGroup();

  function syncGroup() {
    if (!state.map) return;

    if (state.visible) {
      if (!state.map.hasLayer(state.layerGroup)) {
        state.map.addLayer(state.layerGroup);
      }
      return;
    }

    if (state.map.hasLayer(state.layerGroup)) {
      state.map.removeLayer(state.layerGroup);
    }
  }

  function detach() {
    if (state.map && state.map.hasLayer(state.layerGroup)) {
      state.map.removeLayer(state.layerGroup);
    }
  }

  function render() {
    state.layerGroup.clearLayers();
    state.layer = null;

    if (!state.result) return;

    state.layer = leaflet.geoJSON(state.result, {
      style: {
        color: 'red',
        fillColor: '#ff0000',
        fillOpacity: 0.6,
        weight: 3
      },
      onEachFeature: (feature, layer) => {
        const name = feature?.properties?.name;
        if (name) {
          layer.bindPopup(sanitizeHtml(`<strong>${name}</strong>`));
        }
      }
    });

    state.layer.eachLayer((layer) => state.layerGroup.addLayer(layer));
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

  function setData(result = null) {
    state.result = result || null;
    render();
    syncGroup();
    return state.result;
  }

  function getData() {
    return state.result;
  }

  function setVisible(visible = true) {
    state.visible = Boolean(visible);
    syncGroup();
    return state.visible;
  }

  function isVisible() {
    return state.visible;
  }

  function getLayer() {
    return state.layer;
  }

  function clear() {
    detach();
    state.result = null;
    state.visible = false;
    state.layer = null;
    state.layerGroup.clearLayers();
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
    setVisible,
    getLayer,
    isVisible,
    clear,
    destroy
  };
}

export default createSearchLayerManager;
