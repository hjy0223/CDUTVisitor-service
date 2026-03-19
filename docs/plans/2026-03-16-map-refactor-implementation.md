# Map Refactor Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 重构前端地图模块，恢复左侧面板、搜索、路径规划、时光机与地图实例之间的稳定联动。

**Architecture:** 保留 Leaflet，但将地图逻辑拆成地图引擎、图层管理器和工具状态机三层。`App.vue` 只维护声明式状态，`CampusMap.vue` 作为编排层驱动各子模块，避免继续在单文件里混杂底图、图层、交互和异步请求。

**Tech Stack:** Vue 2, Element UI, Leaflet, Axios

---

### Task 1: 建立地图模块目录与骨架

**Files:**
- Create: `frontend/src/components/map/engine/mapEngine.js`
- Create: `frontend/src/components/map/engine/baseLayers.js`
- Create: `frontend/src/components/map/layers/poiLayerManager.js`
- Create: `frontend/src/components/map/layers/busLayerManager.js`
- Create: `frontend/src/components/map/layers/searchLayerManager.js`
- Create: `frontend/src/components/map/layers/lostFoundLayerManager.js`
- Create: `frontend/src/components/map/layers/routeLayerManager.js`
- Create: `frontend/src/components/map/layers/timeMachineLayerManager.js`
- Create: `frontend/src/components/map/tools/toolState.js`

**Step 1: 创建空骨架文件**

每个文件先导出最小结构，例如：

```js
export function createPoiLayerManager() {
  return {
    setData() {},
    setVisible() {},
    clear() {}
  };
}
```

**Step 2: 运行构建确认骨架可被解析**

Run: `npm run build`

Expected: 构建成功，无模块路径错误

**Step 3: 提交当前阶段**

```bash
git add frontend/src/components/map
git commit -m "refactor: scaffold map module structure"
```

### Task 2: 抽离地图引擎

**Files:**
- Create: `frontend/src/components/map/engine/mapEngine.js`
- Create: `frontend/src/components/map/engine/baseLayers.js`
- Modify: `frontend/src/components/CampusMap.vue`

**Step 1: 在 `baseLayers.js` 定义底图工厂**

要求：

- 提供 `createBaseLayer(type)` 或等效接口
- 支持 `day`、`night`、`satellite`、`hybrid`
- 不直接依赖 Vue 实例

**Step 2: 在 `mapEngine.js` 封装地图实例生命周期**

要求：

- `createMapEngine(container)`
- `setBaseLayer(type)`
- `setView(center, zoom)`
- `fitBounds(bounds, options)`
- `destroy()`

**Step 3: 修改 `CampusMap.vue`，只通过地图引擎初始化 Leaflet**

要求：

- 删除底图创建细节
- 保留最少的地图容器和协调逻辑

**Step 4: 运行构建验证**

Run: `npm run build`

Expected: 构建成功，底图仍可显示

**Step 5: 提交**

```bash
git add frontend/src/components/CampusMap.vue frontend/src/components/map/engine
git commit -m "refactor: extract leaflet map engine"
```

### Task 3: 重构 POI 与公交图层管理

**Files:**
- Create: `frontend/src/components/map/layers/poiLayerManager.js`
- Create: `frontend/src/components/map/layers/busLayerManager.js`
- Modify: `frontend/src/components/CampusMap.vue`

**Step 1: 在 `poiLayerManager.js` 实现 POI 缓存与分类显隐**

要求：

- 接收 GeoJSON 数据
- 内部维护 `canteen`、`scenery`、`toilet`、`building`、`all` 五类图层
- 提供 `setData(data)`、`updateVisibility(state)`、`clear()`

**Step 2: 在 `busLayerManager.js` 实现公交线路缓存与显隐**

要求：

- 接收 GeoJSON 数据
- 支持 `line1`、`line2`、`houde`
- 独立维护样式与 popup

**Step 3: 在 `CampusMap.vue` 中移除当前 `layerGroups` 和 `busLayerGroup` 的直接拼装**

要求：

- 请求成功后调用 manager 的 `setData`
- props 变化后调用 manager 的 `updateVisibility`

**Step 4: 验证交互**

Run: `npm run build`

Expected: 构建成功，切换 POI 与公交时不报错

**Step 5: 提交**

```bash
git add frontend/src/components/CampusMap.vue frontend/src/components/map/layers
git commit -m "refactor: isolate poi and bus layer managers"
```

### Task 4: 重构搜索与失物招领图层

**Files:**
- Create: `frontend/src/components/map/layers/searchLayerManager.js`
- Create: `frontend/src/components/map/layers/lostFoundLayerManager.js`
- Modify: `frontend/src/components/CampusMap.vue`

**Step 1: 抽离搜索结果图层**

要求：

- 搜索结果图层单独维护
- 每次搜索时替换旧图层
- 提供 `show(data)` 和 `clear()`

**Step 2: 抽离失物招领图层**

要求：

- 接收 GeoJSON 数据
- 安全渲染 popup 内容
- 不影响其他业务图层

**Step 3: 构建验证**

Run: `npm run build`

Expected: 搜索和失物招领逻辑仍可编译通过

**Step 4: 提交**

```bash
git add frontend/src/components/CampusMap.vue frontend/src/components/map/layers
git commit -m "refactor: separate search and lost-found overlays"
```

### Task 5: 引入工具状态机

**Files:**
- Create: `frontend/src/components/map/tools/toolState.js`
- Modify: `frontend/src/components/CampusMap.vue`

**Step 1: 在 `toolState.js` 定义互斥工具状态模型**

要求：

- 支持 `idle`、`measure`、`route`、`pick-location`、`timemachine`
- 提供显式 `activate(tool)`、`reset()`

**Step 2: 将 `CampusMap.vue` 中的 `currentTool`、`measurePoints`、`routeStart/routeEnd` 的分支逻辑迁移到工具状态机附近**

要求：

- 明确工具切换时的清理规则
- 避免一个工具的残留状态影响另一个工具

**Step 3: 构建验证**

Run: `npm run build`

Expected: 地图点击事件逻辑能通过编译，工具切换更清晰

**Step 4: 提交**

```bash
git add frontend/src/components/CampusMap.vue frontend/src/components/map/tools
git commit -m "refactor: add map tool state machine"
```

### Task 6: 重构路径规划和时光机

**Files:**
- Create: `frontend/src/components/map/layers/routeLayerManager.js`
- Create: `frontend/src/components/map/layers/timeMachineLayerManager.js`
- Modify: `frontend/src/components/CampusMap.vue`

**Step 1: 抽离路径规划结果图层**

要求：

- 路径结果单独维护
- 请求成功后只更新路径图层
- 失败时清理中间状态

**Step 2: 抽离时光机图层控制**

要求：

- 封装历史图层、当前影像图层、卷帘控件
- 提供 `enter(year)`、`changeYear(year)`、`exit()`
- 退出后恢复默认底图和业务图层

**Step 3: 构建验证**

Run: `npm run build`

Expected: 时光机和路径规划相关代码通过编译

**Step 4: 提交**

```bash
git add frontend/src/components/CampusMap.vue frontend/src/components/map/layers
git commit -m "refactor: isolate route planning and time machine"
```

### Task 7: 将 `App.vue` 改为纯声明式驱动

**Files:**
- Modify: `frontend/src/App.vue`
- Modify: `frontend/src/components/MapLayerControl.vue`
- Modify: `frontend/src/components/CampusMap.vue`

**Step 1: 统一地图 UI 状态**

要求：

- `App.vue` 维护 `baseMapType`、`layers`、`busLines`、`activeTool`、`timeMachineState`
- 左侧面板只发状态变化事件

**Step 2: 减少命令式 `$refs` 调用**

要求：

- 除复位地图、必要的外部动作外，尽量避免直接调用地图内部细节方法
- 由 props 驱动地图反应

**Step 3: 构建验证**

Run: `npm run build`

Expected: 页面结构稳定，地图状态变化来自统一入口

**Step 4: 提交**

```bash
git add frontend/src/App.vue frontend/src/components/MapLayerControl.vue frontend/src/components/CampusMap.vue
git commit -m "refactor: make map interactions prop-driven"
```

### Task 8: 手工联调与回归验证

**Files:**
- Modify: `frontend/src/components/CampusMap.vue`
- Modify: `frontend/src/App.vue`
- Modify: `frontend/src/components/MapLayerControl.vue`

**Step 1: 启动前端与后端**

Run: `docker compose up -d`

Expected: `frontend`、`backend`、`db` 容器都在运行

**Step 2: 手工验证以下流程**

验证项：

- 勾选 POI 后地图即时出现或消失
- 勾选公交线路后地图即时出现或消失
- 底图切换立即生效
- 搜索可高亮并定位
- 路径规划可选起终点并出线
- 时光机进入、切换年份、退出都正常
- 失物招领拾点功能正常

**Step 3: 修复联调发现的问题**

Run: `npm run build`

Expected: 构建成功，回归流程通过

**Step 4: 提交**

```bash
git add frontend/src
git commit -m "fix: complete map interaction refactor"
```
