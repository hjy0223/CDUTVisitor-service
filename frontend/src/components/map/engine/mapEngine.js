import { BASE_LAYER_TYPES, createBaseLayer } from './baseLayers';

const DEFAULT_CENTER = [30.674, 104.089];
const DEFAULT_ZOOM = 16;

export function createMapEngine(container, options = {}) {
  const leaflet = options.leaflet;
  if (!leaflet) {
    throw new Error('Leaflet instance is required to create the map engine.');
  }

  const state = {
    map: null,
    center: options.center || DEFAULT_CENTER,
    zoom: typeof options.zoom === 'number' ? options.zoom : DEFAULT_ZOOM,
    baseLayerType: null,
    baseLayer: null
  };

  state.map = leaflet.map(container, {
    attributionControl: false,
    ...(options.mapOptions || {})
  }).setView(state.center, state.zoom);

  if (options.zoomControl !== false) {
    leaflet.control.zoom({
      position: options.zoomControlPosition || 'bottomright'
    }).addTo(state.map);
  }

  function getMap() {
    return state.map;
  }

  function setBaseLayer(type) {
    if (!type) {
      throw new Error('Base layer type is required.');
    }

    const nextLayer = createBaseLayer(type, leaflet);

    if (state.baseLayer && state.map && state.map.hasLayer(state.baseLayer)) {
      state.map.removeLayer(state.baseLayer);
    }
    nextLayer.addTo(state.map);
    if (typeof nextLayer.bringToBack === 'function') {
      nextLayer.bringToBack();
    }

    state.baseLayer = nextLayer;
    state.baseLayerType = type;
    return state.baseLayer;
  }

  function getBaseLayer() {
    return state.baseLayer;
  }

  function getBaseLayerType() {
    return state.baseLayerType;
  }

  function clearBaseLayer() {
    if (state.baseLayer && state.map && state.map.hasLayer(state.baseLayer)) {
      state.map.removeLayer(state.baseLayer);
    }

    state.baseLayer = null;
    state.baseLayerType = null;
    return null;
  }

  function setView(center = state.center, zoom = state.zoom) {
    state.center = center;
    state.zoom = zoom;

    state.map.setView(state.center, state.zoom);
    return state.map;
  }

  function fitBounds(bounds, options = {}) {
    state.map.fitBounds(bounds, options);
    return state.map;
  }

  function destroy() {
    clearBaseLayer();
    if (state.map) {
      state.map.remove();
    }
    state.map = null;
  }

  if (options.baseLayerType || options.defaultBaseLayerType) {
    setBaseLayer(options.baseLayerType || options.defaultBaseLayerType);
  }

  return {
    getMap,
    getBaseLayer,
    getBaseLayerType,
    clearBaseLayer,
    setBaseLayer,
    setView,
    fitBounds,
    destroy,
    BASE_LAYER_TYPES
  };
}

export default createMapEngine;
