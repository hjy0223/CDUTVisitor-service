export function createRouteLayerManager(options = {}) {
  const leaflet = options.leaflet;
  const state = {
    map: options.map || null,
    routeFeature: null,
    layer: null
  };

  if (!leaflet || typeof leaflet.geoJSON !== 'function') {
    throw new Error('RouteLayerManager requires a valid leaflet instance');
  }

  function getRouteStyle() {
    return options.style || {
      color: 'blue',
      weight: 6,
      opacity: 0.8
    };
  }

  function detachLayer() {
    if (state.map && state.layer && state.map.hasLayer(state.layer)) {
      state.map.removeLayer(state.layer);
    }
  }

  function attachLayer() {
    if (!state.map || !state.layer) return;

    if (typeof state.layer.addTo === 'function') {
      state.layer.addTo(state.map);
      return;
    }

    if (!state.map.hasLayer(state.layer)) {
      state.map.addLayer(state.layer);
    }
  }

  function setMap(map) {
    detachLayer();
    state.map = map || null;
    attachLayer();
    return state.map;
  }

  function getMap() {
    return state.map;
  }

  function showRoute(routeFeature = null) {
    clear();
    state.routeFeature = routeFeature || null;

    if (!state.routeFeature) return null;

    state.layer = leaflet.geoJSON(state.routeFeature, {
      style: getRouteStyle()
    });

    attachLayer();
    return state.layer;
  }

  function getRoute() {
    return state.routeFeature;
  }

  function getLayer() {
    return state.layer;
  }

  function clear() {
    detachLayer();
    state.routeFeature = null;
    state.layer = null;
  }

  function destroy() {
    clear();
    state.map = null;
  }

  return {
    setMap,
    getMap,
    showRoute,
    getRoute,
    getLayer,
    clear,
    destroy
  };
}

export default createRouteLayerManager;
