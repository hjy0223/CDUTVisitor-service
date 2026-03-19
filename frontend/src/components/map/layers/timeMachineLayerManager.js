export function createTimeMachineLayerManager(options = {}) {
  const leaflet = options.leaflet;
  const state = {
    map: options.map || null,
    active: false,
    year: options.initialYear || options.year || null,
    historyLayer: null,
    currentLayer: null,
    control: null
  };

  if (
    !leaflet ||
    typeof leaflet.tileLayer !== 'function' ||
    !leaflet.control ||
    typeof leaflet.control.sideBySide !== 'function'
  ) {
    throw new Error('TimeMachineLayerManager requires leaflet tile layers and sideBySide control');
  }

  function replaceYear(template, year) {
    return String(template || '').replace(/\{year\}/g, String(year));
  }

  function getHistoryTileOptions() {
    return options.historyTileOptions || {
      minZoom: 12,
      maxZoom: 18,
      tms: false
    };
  }

  function getCurrentTileOptions() {
    return options.currentTileOptions || {
      attribution: 'Tiles &copy; Esri',
      minZoom: 12,
      maxZoom: 18
    };
  }

  function detachManagedObjects() {
    if (!state.map) return;

    if (state.control) {
      state.map.removeControl(state.control);
    }

    if (state.historyLayer && state.map.hasLayer(state.historyLayer)) {
      state.map.removeLayer(state.historyLayer);
    }

    if (state.currentLayer && state.map.hasLayer(state.currentLayer)) {
      state.map.removeLayer(state.currentLayer);
    }
  }

  function resolveHistoryUrl(year) {
    return replaceYear(
      options.historyUrlTemplate || 'http://localhost:8081/cdutvisitor/history_tiles/{year}/{z}/{x}/{y}.png',
      year
    );
  }

  function resolveCurrentUrl() {
    return options.currentUrlTemplate || 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
  }

  function createHistoryLayer(year) {
    return leaflet.tileLayer(resolveHistoryUrl(year), getHistoryTileOptions());
  }

  function createCurrentLayer() {
    return leaflet.tileLayer(resolveCurrentUrl(), getCurrentTileOptions());
  }

  function getStandardLayerManagers() {
    return Array.isArray(options.standardLayerManagers) ? options.standardLayerManagers : [];
  }

  function disableStandardLayers() {
    const mapEngine = options.mapEngine;
    if (mapEngine && typeof mapEngine.clearBaseLayer === 'function') {
      mapEngine.clearBaseLayer();
    }

    getStandardLayerManagers().forEach((manager) => {
      if (manager && typeof manager.setMap === 'function') {
        manager.setMap(null);
      }
    });
  }

  function restoreStandardLayers() {
    const mapEngine = options.mapEngine;
    const baseLayerType = options.restoreBaseLayerType;

    if (mapEngine && baseLayerType && typeof mapEngine.setBaseLayer === 'function') {
      mapEngine.setBaseLayer(baseLayerType);
    }

    getStandardLayerManagers().forEach((manager) => {
      if (manager && typeof manager.setMap === 'function') {
        manager.setMap(state.map);
      }
    });
  }

  function attachManagedObjects() {
    if (!state.map || !state.historyLayer || !state.currentLayer || !state.control) return;

    state.historyLayer.addTo(state.map);
    state.currentLayer.addTo(state.map);
    state.control.addTo(state.map);
  }

  function setMap(map) {
    detachManagedObjects();
    state.map = map || null;
    attachManagedObjects();
    return state.map;
  }

  function getMap() {
    return state.map;
  }

  function enter(year) {
    if (!state.map) {
      throw new Error('TimeMachineLayerManager requires a map before entering time machine mode');
    }

    if (state.active) {
      exit();
    }

    state.active = true;
    state.year = year || state.year;
    disableStandardLayers();
    state.historyLayer = createHistoryLayer(state.year);
    state.currentLayer = createCurrentLayer();
    state.control = leaflet.control.sideBySide(state.historyLayer, state.currentLayer);
    attachManagedObjects();

    return {
      active: state.active,
      year: state.year,
      historyLayer: state.historyLayer,
      currentLayer: state.currentLayer,
      control: state.control
    };
  }

  function changeYear(year) {
    if (!state.active || !state.map) {
      state.year = year || null;
      return state.year;
    }

    if (state.historyLayer && state.map.hasLayer(state.historyLayer)) {
      state.map.removeLayer(state.historyLayer);
    }

    state.year = year || null;
    state.historyLayer = createHistoryLayer(state.year);
    state.historyLayer.addTo(state.map);
    state.control.setLeftLayers(state.historyLayer);

    return state.year;
  }

  function exit() {
    detachManagedObjects();
    restoreStandardLayers();
    state.active = false;
    state.historyLayer = null;
    state.currentLayer = null;
    state.control = null;
    return state.active;
  }

  function isActive() {
    return state.active;
  }

  function getYear() {
    return state.year;
  }

  function getHistoryLayer() {
    return state.historyLayer;
  }

  function getCurrentLayer() {
    return state.currentLayer;
  }

  function getControl() {
    return state.control;
  }

  function destroy() {
    exit();
    state.year = null;
    state.map = null;
  }

  return {
    setMap,
    getMap,
    enter,
    changeYear,
    exit,
    isActive,
    getYear,
    getHistoryLayer,
    getCurrentLayer,
    getControl,
    destroy
  };
}

export default createTimeMachineLayerManager;
