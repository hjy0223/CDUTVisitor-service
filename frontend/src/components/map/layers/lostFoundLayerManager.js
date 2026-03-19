import { sanitizeHtml } from '../utils/sanitize.js';

function buildPopupContent(properties = {}) {
  const titleColor = properties.lostType === 'lost' ? '#F56C6C' : '#67C23A';
  const typeText = properties.lostType === 'lost' ? '寻物启事' : '失物招领';

  return sanitizeHtml([
    '<div style="width: 200px;">',
    `<h4 style="margin:0 0 5px 0; color:${titleColor}; border-bottom:1px solid #eee; padding-bottom:5px;">${typeText}: ${properties.itemName ?? ''}</h4>`,
    `<p style="margin:5px 0; color:#666; font-size:13px;">${properties.description ?? ''}</p>`,
    `<p style="margin:5px 0; font-size:12px;"><b>联系人:</b> ${properties.visitorName ?? ''}</p>`,
    `<p style="margin:5px 0; font-size:12px;"><b>联系方式:</b> ${properties.contact ?? ''}</p>`,
    `<p style="margin:5px 0; color:#999; font-size:12px;">${properties.createTime ?? ''}</p>`,
    '</div>'
  ].join(''));
}

export function createLostFoundLayerManager(options = {}) {
  const leaflet = options.leaflet;
  const state = {
    map: options.map || null,
    data: null,
    visible: false,
    layerGroup: null,
    layer: null
  };

  if (!leaflet || typeof leaflet.layerGroup !== 'function' || typeof leaflet.geoJSON !== 'function') {
    throw new Error('LostFoundLayerManager requires a valid leaflet instance');
  }

  state.layerGroup = leaflet.layerGroup();

  function syncGroup() {
    if (!state.map) return;
    if (!state.visible) return;
    if (!state.map.hasLayer(state.layerGroup)) {
      state.map.addLayer(state.layerGroup);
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

    if (!state.data) return;

    state.layer = leaflet.geoJSON(state.data, {
      onEachFeature: (feature, layer) => {
        layer.bindPopup(buildPopupContent(feature?.properties || {}));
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

  function setData(data = null) {
    state.data = data || null;
    render();
    syncGroup();
    return state.data;
  }

  function getData() {
    return state.data;
  }

  function setVisible(visible = true) {
    state.visible = Boolean(visible);
    if (!state.visible) {
      detach();
      return state.visible;
    }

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
    state.data = null;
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
    isVisible,
    getLayer,
    clear,
    destroy
  };
}

export default createLostFoundLayerManager;
