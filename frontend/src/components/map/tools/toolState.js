export const MAP_TOOL_TYPES = {
  IDLE: 'idle',
  MEASURE: 'measure',
  ROUTE: 'route',
  PICK_LOCATION: 'pick-location',
  TIMEMACHINE: 'timemachine'
};

const SUPPORTED_TOOLS = new Set(Object.values(MAP_TOOL_TYPES));

function isSupportedTool(tool) {
  return SUPPORTED_TOOLS.has(tool);
}

export function createToolState(initialTool = MAP_TOOL_TYPES.IDLE) {
  const normalizedInitialTool = isSupportedTool(initialTool) ? initialTool : MAP_TOOL_TYPES.IDLE;
  const state = {
    activeTool: normalizedInitialTool,
    previousTool: normalizedInitialTool,
    payload: null
  };

  function getState() {
    return {
      activeTool: state.activeTool,
      previousTool: state.previousTool,
      payload: state.payload
    };
  }

  function activate(tool, payload = null) {
    if (!isSupportedTool(tool)) {
      return {
        previousTool: state.activeTool,
        activeTool: state.activeTool,
        payload: state.payload,
        changed: false,
        accepted: false
      };
    }

    const previousTool = state.activeTool;

    state.previousTool = previousTool;
    state.activeTool = tool;
    state.payload = tool === MAP_TOOL_TYPES.IDLE ? null : payload;

    return {
      previousTool,
      activeTool: state.activeTool,
      payload: state.payload,
      changed: previousTool !== state.activeTool,
      accepted: true
    };
  }

  function reset() {
    return activate(MAP_TOOL_TYPES.IDLE);
  }

  function getActiveTool() {
    return state.activeTool;
  }

  function getPayload() {
    return state.payload;
  }

  function isActive(tool) {
    return isSupportedTool(tool) && state.activeTool === tool;
  }

  return {
    activate,
    reset,
    getState,
    getActiveTool,
    getPayload,
    isActive
  };
}

export default createToolState;
