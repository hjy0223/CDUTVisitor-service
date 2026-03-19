import { BASE_LAYER_TYPES } from './engine/baseLayers.js';
import { MAP_TOOL_TYPES } from './tools/toolState.js';

export const DEFAULT_MAP_LAYERS = Object.freeze({
  canteen: false,
  scenery: false,
  toilet: false,
  building: true,
  all: false
});

export const DEFAULT_BUS_LINES = Object.freeze({
  bus1: false,
  bus2: false,
  bus3: false,
  busAll: true
});

const THEME_PRESETS = Object.freeze({
  default: {
    currentTheme: 'default',
    menuBgColor: '#f0f7ff',
    menuTextColor: '#1a5fb4',
    menuActiveTextColor: '#3584e4',
    topMenuTextColor: '#fff',
    topMenuActiveTextColor: '#99c1f1',
    successMessage: '已切换至：成理蓝 (默认)'
  },
  'theme-blue': {
    currentTheme: 'theme-blue',
    menuBgColor: '#021132',
    menuTextColor: '#00e1ff',
    menuActiveTextColor: '#fff',
    topMenuTextColor: '#00e1ff',
    topMenuActiveTextColor: '#fff',
    successMessage: '已切换至：科技蓝 (大屏模式)'
  },
  'theme-dark': {
    currentTheme: 'theme-dark',
    menuBgColor: '#2b2b2b',
    menuTextColor: '#ccc',
    menuActiveTextColor: '#ffd04b',
    topMenuTextColor: '#ccc',
    topMenuActiveTextColor: '#ffd04b',
    successMessage: '已切换至：暗黑模式'
  }
});

function cloneState(state) {
  return { ...state };
}

export function normalizeLayerVisibility(input = {}) {
  return {
    canteen: Object.prototype.hasOwnProperty.call(input, 'canteen') ? Boolean(input.canteen) : DEFAULT_MAP_LAYERS.canteen,
    scenery: Object.prototype.hasOwnProperty.call(input, 'scenery') ? Boolean(input.scenery) : DEFAULT_MAP_LAYERS.scenery,
    toilet: Object.prototype.hasOwnProperty.call(input, 'toilet') ? Boolean(input.toilet) : DEFAULT_MAP_LAYERS.toilet,
    building: Object.prototype.hasOwnProperty.call(input, 'building') ? Boolean(input.building) : DEFAULT_MAP_LAYERS.building,
    all: Object.prototype.hasOwnProperty.call(input, 'all') ? Boolean(input.all) : DEFAULT_MAP_LAYERS.all
  };
}

export function normalizeBusLineVisibility(input = {}) {
  return {
    bus1: Object.prototype.hasOwnProperty.call(input, 'bus1') ? Boolean(input.bus1) : DEFAULT_BUS_LINES.bus1,
    bus2: Object.prototype.hasOwnProperty.call(input, 'bus2') ? Boolean(input.bus2) : DEFAULT_BUS_LINES.bus2,
    bus3: Object.prototype.hasOwnProperty.call(input, 'bus3') ? Boolean(input.bus3) : DEFAULT_BUS_LINES.bus3,
    busAll: Object.prototype.hasOwnProperty.call(input, 'busAll') ? Boolean(input.busAll) : DEFAULT_BUS_LINES.busAll
  };
}

export function normalizeActiveTool(tool) {
  return Object.values(MAP_TOOL_TYPES).includes(tool) ? tool : MAP_TOOL_TYPES.IDLE;
}

export function normalizeBaseMapType(type) {
  return Object.values(BASE_LAYER_TYPES).includes(type) ? type : BASE_LAYER_TYPES.DAY;
}

export function getThemePreset(theme = 'default') {
  const preset = THEME_PRESETS[theme] || THEME_PRESETS.default;
  return cloneState(preset);
}

export function createDefaultMapUiState() {
  const themePreset = getThemePreset('default');
  return {
    ...themePreset,
    baseMapType: BASE_LAYER_TYPES.DAY,
    layers: cloneState(DEFAULT_MAP_LAYERS),
    busLines: cloneState(DEFAULT_BUS_LINES),
    activeTool: MAP_TOOL_TYPES.IDLE
  };
}
