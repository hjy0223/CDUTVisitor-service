<template>
  <div class="container">
    <div id="map-container"></div>

    <div class="search-box" v-if="!isTimeMachineActive">
      <el-input placeholder="请输入地点名称" v-model="searchKeyword" @keyup.enter.native="handleSearch" clearable>
        <el-button slot="append" icon="el-icon-search" @click="handleSearch"></el-button>
      </el-input>
    </div>

    <div v-if="currentTool === mapToolTypes.PICK_LOCATION" class="tip-box">
      <i class="el-icon-location-information"></i> 请在地图上点击 <b>丢失</b> 或 <b>捡到</b> 物品的位置
      <el-button type="text" @click="clearTools" style="margin-left: 10px; color: #f56c6c;">取消</el-button>
    </div>

    <div v-if="isTimeMachineActive" class="time-machine-panel">
      <div class="panel-header">
        <span class="title">📷 成都理工校园时光机 ({{ Number.isFinite(currentYear) ? currentYear : 2010 }})</span>
        <el-button type="danger" size="mini" circle icon="el-icon-close" @click="exitTimeMachine" title="退出时光机"></el-button>
      </div>
      <div class="slider-container">
        <span class="year-label left">{{ years[0] ?? 2010 }}</span>
        <el-slider
          v-model="sliderIndex"
          :min="0"
          :max="years.length - 1"
          :step="1"
          :format-tooltip="formatTooltip"
          @change="handleYearChange"
          style="flex: 1; margin: 0 15px;"
        />
        <span class="year-label right">{{ years[years.length - 1] ?? 2010 }}</span>
      </div>
      <div class="panel-tip">
        <i class="el-icon-info"></i> 拖动中间的垂直分割线对比，下方滑块切换年份
      </div>
    </div>
  </div>
</template>

<script>
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-side-by-side';
import createMapEngine from './map/engine/mapEngine';
import { BASE_LAYER_TYPES } from './map/engine/baseLayers';
import createPoiLayerManager from './map/layers/poiLayerManager';
import createBusLayerManager from './map/layers/busLayerManager';
import createSearchLayerManager from './map/layers/searchLayerManager';
import createLostFoundLayerManager from './map/layers/lostFoundLayerManager';
import createRouteLayerManager from './map/layers/routeLayerManager';
import createTimeMachineLayerManager from './map/layers/timeMachineLayerManager';
import createToolState, { MAP_TOOL_TYPES } from './map/tools/toolState';
import { sanitizeHtml } from './map/utils/sanitize';
import {
  DEFAULT_BUS_LINES,
  DEFAULT_MAP_LAYERS,
  normalizeActiveTool,
  normalizeBaseMapType,
  normalizeBusLineVisibility,
  normalizeLayerVisibility
} from './map/mapUiState';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

export default {
  name: 'CampusMap',
  props: {
    layers: {
      type: Object,
      default: () => ({ ...DEFAULT_MAP_LAYERS })
    },
    busLines: {
      type: Object,
      default: () => ({ ...DEFAULT_BUS_LINES })
    },
    baseMapType: {
      type: String,
      default: BASE_LAYER_TYPES.DAY
    },
    activeTool: {
      type: String,
      default: MAP_TOOL_TYPES.IDLE
    }
  },
  data() {
    const toolState = createToolState();

    return {
      map: null,
      mapEngine: null,
      poiLayerManager: null,
      busLayerManager: null,
      searchLayerManager: null,
      lostFoundLayerManager: null,
      routeLayerManager: null,
      timeMachineLayerManager: null,
      searchKeyword: '',
      lostFoundData: null,
      mapToolTypes: MAP_TOOL_TYPES,
      toolState,
      toolStateVersion: 0,
      measurePoints: [],
      measureMarkers: [],
      measurePolyline: null,
      routeStart: null,
      routeEnd: null,
      isReady: false,
      years: [2010],
      sliderIndex: 0,
      currentYear: 2010
    };
  },
  computed: {
    currentTool() {
      void this.toolStateVersion;
      return this.toolState.getActiveTool();
    },
    isTimeMachineActive() {
      return this.currentTool === MAP_TOOL_TYPES.TIMEMACHINE;
    }
  },
  watch: {
    layers: {
      deep: true,
      handler(nextLayers) {
        this.applyLayerVisibility(nextLayers);
      }
    },
    busLines: {
      deep: true,
      handler(nextBusLines) {
        this.applyBusLineVisibility(nextBusLines);
      }
    },
    baseMapType(nextBaseMapType) {
      this.applyBaseMapState(nextBaseMapType, { silent: !this.isReady });
    },
    activeTool(nextTool) {
      this.applyActiveTool(nextTool, { silent: !this.isReady });
    }
  },
  mounted() {
    this.initMap();
    this.loadData();
    this.loadBusData();
    this.loadLostFoundData();
    this.applyDeclarativeState({ silent: true, force: true });
    this.isReady = true;
    setTimeout(() => {
      if (this.map) this.map.invalidateSize();
    }, 200);
  },
  beforeDestroy() {
    if (this.poiLayerManager) this.poiLayerManager.destroy();
    if (this.busLayerManager) this.busLayerManager.destroy();
    if (this.searchLayerManager) this.searchLayerManager.destroy();
    if (this.lostFoundLayerManager) this.lostFoundLayerManager.destroy();
    if (this.routeLayerManager) this.routeLayerManager.destroy();
    if (this.timeMachineLayerManager) this.timeMachineLayerManager.destroy();
    if (this.mapEngine) this.mapEngine.destroy();
    this.map = null;
  },
  methods: {
    emitActiveToolChange(toolType = this.currentTool) {
      this.$emit('active-tool-change', normalizeActiveTool(toolType));
    },
    syncToolState() {
      this.toolStateVersion += 1;
    },
    activateToolState(toolType, payload = null) {
      const transition = this.toolState.activate(toolType, payload);
      this.syncToolState();
      return transition;
    },
    resetToolState() {
      const transition = this.toolState.reset();
      this.syncToolState();
      return transition;
    },
    usesCrosshair(toolType = this.currentTool) {
      return [
        MAP_TOOL_TYPES.MEASURE,
        MAP_TOOL_TYPES.ROUTE,
        MAP_TOOL_TYPES.PICK_LOCATION
      ].includes(toolType);
    },
    updateToolCursor() {
      if (!this.map) return;
      if (this.usesCrosshair()) {
        L.DomUtil.addClass(this.map._container, 'crosshair-cursor-enabled');
      } else {
        L.DomUtil.removeClass(this.map._container, 'crosshair-cursor-enabled');
      }
    },
    clearMeasureArtifacts() {
      this.measurePoints = [];
      this.measureMarkers.forEach((marker) => {
        if (this.map && marker) this.map.removeLayer(marker);
      });
      this.measureMarkers = [];
      if (this.measurePolyline && this.map) this.map.removeLayer(this.measurePolyline);
      this.measurePolyline = null;
    },
    clearRouteArtifacts() {
      if (this.routeStart && this.map) this.map.removeLayer(this.routeStart);
      if (this.routeEnd && this.map) this.map.removeLayer(this.routeEnd);
      if (this.routeLayerManager) this.routeLayerManager.clear();
      this.routeStart = null;
      this.routeEnd = null;
    },
    clearInteractiveToolArtifacts() {
      this.clearMeasureArtifacts();
      this.clearRouteArtifacts();
      if (this.map) this.map.closePopup();
    },
    applyDeclarativeState(options = {}) {
      this.applyLayerVisibility(this.layers);
      this.applyBusLineVisibility(this.busLines);
      this.applyBaseMapState(this.baseMapType, options);
      this.applyActiveTool(this.activeTool, options);
    },
    applyLayerVisibility(visibility = this.layers) {
      if (!this.poiLayerManager) return;
      this.poiLayerManager.updateVisibility(normalizeLayerVisibility(visibility));
    },
    applyBusLineVisibility(visibility = this.busLines) {
      if (!this.busLayerManager) return;
      this.busLayerManager.updateVisibility(normalizeBusLineVisibility(visibility));
    },
    applyBaseMapState(type = this.baseMapType, options = {}) {
      const nextType = normalizeBaseMapType(type);
      if (!this.mapEngine || !nextType) return;
      if (this.currentTool === MAP_TOOL_TYPES.TIMEMACHINE && !options.force) return;

      const currentBaseMapType = this.mapEngine.getBaseLayerType();
      if (!options.force && currentBaseMapType === nextType) return;

      this.mapEngine.setBaseLayer(nextType);

      if (options.silent) return;
      if (nextType === BASE_LAYER_TYPES.DAY) this.$message.success('已切换至：标准地图');
      else if (nextType === BASE_LAYER_TYPES.NIGHT) this.$message.success('已切换至：夜间模式');
      else if (nextType === BASE_LAYER_TYPES.SATELLITE) this.$message.success('已切换至：卫星影像');
      else if (nextType === BASE_LAYER_TYPES.HYBRID) this.$message.success('已切换至：混合路网');
    },
    applyActiveTool(toolType = this.activeTool, options = {}) {
      const nextTool = normalizeActiveTool(toolType);

      if (nextTool === MAP_TOOL_TYPES.TIMEMACHINE) {
        if (this.currentTool === MAP_TOOL_TYPES.TIMEMACHINE && !options.force) return;
        this.activateTimeMachine(options);
        return;
      }

      if (this.currentTool === MAP_TOOL_TYPES.TIMEMACHINE) {
        this.exitTimeMachine({ silent: true });
      }

      if (nextTool === MAP_TOOL_TYPES.IDLE) {
        if (this.currentTool === MAP_TOOL_TYPES.IDLE && !options.force) return;
        this.clearInteractiveToolArtifacts();
        this.resetToolState();
        this.updateToolCursor();
        this.emitActiveToolChange(MAP_TOOL_TYPES.IDLE);
        return;
      }

      const transition = this.activateToolState(nextTool);
      if (!transition.accepted || (!transition.changed && !options.force)) return;

      this.clearInteractiveToolArtifacts();
      this.updateToolCursor();
      this.emitActiveToolChange(transition.activeTool);

      if (options.silent) return;
      if (transition.activeTool === MAP_TOOL_TYPES.MEASURE) this.$message.info('【距离测量】请单击选点，双击结束');
      else if (transition.activeTool === MAP_TOOL_TYPES.ROUTE) this.$message.info('【路径规划】请点击起点，再点击终点');
      else if (transition.activeTool === MAP_TOOL_TYPES.PICK_LOCATION) this.$message.success('请在地图上点击 丢失/捡到 的位置');
    },
    initMap() {
      this.mapEngine = createMapEngine('map-container', {
        leaflet: L,
        center: [30.674, 104.089],
        zoom: 16
      });
      this.map = this.mapEngine.getMap();
      this.poiLayerManager = createPoiLayerManager({ leaflet: L, map: this.map });
      this.busLayerManager = createBusLayerManager({ leaflet: L, map: this.map });
      this.searchLayerManager = createSearchLayerManager({ leaflet: L, map: this.map });
      this.lostFoundLayerManager = createLostFoundLayerManager({ leaflet: L, map: this.map });
      this.routeLayerManager = createRouteLayerManager({ leaflet: L, map: this.map });
      this.timeMachineLayerManager = createTimeMachineLayerManager({
        leaflet: L,
        map: this.map,
        initialYear: this.currentYear,
        mapEngine: this.mapEngine,
        restoreBaseLayerType: null,
        historyUrlTemplate: 'http://localhost:8081/cdutvisitor/history_tiles/{year}/{z}/{x}/{y}.png',
        standardLayerManagers: [
          this.poiLayerManager,
          this.busLayerManager,
          this.lostFoundLayerManager
        ]
      });

      this.map.on('click', this.handleMapClick);
      this.map.on('dblclick', this.finishMeasure);
    },
    loadData() {
      Promise.all([
        this.$axios.get('/pointmodel/all').catch(() => ({ data: { features: [] } })),
        this.$axios.get('/polygonmodel').catch(() => ({ data: { features: [] } }))
      ]).then(([pointRes, polygonRes]) => {
        const points = pointRes?.data?.features || [];
        const polygons = polygonRes?.data?.features || [];
        const merged = { type: 'FeatureCollection', features: [...points, ...polygons] };
        const convertedData = this.convertGeoJSONToGCJ02(merged);
        if (this.poiLayerManager) this.poiLayerManager.setData(convertedData);
        this.applyLayerVisibility(this.layers);
      }).catch((e) => console.error(e));
    },
    loadBusData() {
      this.$axios.get('/bus/all').then((res) => {
        const convertedData = this.convertGeoJSONToGCJ02(res.data);
        if (this.busLayerManager) this.busLayerManager.setData(convertedData);
        this.applyBusLineVisibility(this.busLines);
      }).catch((e) => console.error(e));
    },
    loadLostFoundData() {
      this.$axios.get('/lost/list').then((res) => {
        this.lostFoundData = this.convertGeoJSONToGCJ02(res.data);
        this.renderLostFound();
      }).catch((e) => console.error('加载失物招领失败', e));
    },
    renderLostFound() {
      if (!this.lostFoundLayerManager) return;
      this.lostFoundLayerManager.setData(this.lostFoundData);
      this.lostFoundLayerManager.setVisible(true);
    },
    activateTool(toolType) {
      this.applyActiveTool(toolType, { force: true });
    },
    handleMapClick(e) {
      if (this.currentTool === MAP_TOOL_TYPES.IDLE || this.currentTool === MAP_TOOL_TYPES.TIMEMACHINE) return;
      const latlng = e.latlng;

      if (this.currentTool === MAP_TOOL_TYPES.PICK_LOCATION) {
        const wgs84 = this.gcj02towgs84(latlng.lng, latlng.lat);
        this.$emit('location-picked', { lat: wgs84[1], lng: wgs84[0] });
        this.resetToolState();
        this.updateToolCursor();
        this.emitActiveToolChange(MAP_TOOL_TYPES.IDLE);
        return;
      }

      if (this.currentTool === MAP_TOOL_TYPES.MEASURE) {
        this.measurePoints.push(latlng);
        const marker = L.circleMarker(latlng, { radius: 4, color: 'red', fillColor: '#f03', fillOpacity: 1 }).addTo(this.map);
        this.measureMarkers.push(marker);
        if (this.measurePolyline) this.measurePolyline.setLatLngs(this.measurePoints);
        else this.measurePolyline = L.polyline(this.measurePoints, { color: 'red' }).addTo(this.map);
      } else if (this.currentTool === MAP_TOOL_TYPES.ROUTE) {
        if (!this.routeStart) {
          this.routeStart = L.marker(latlng)
            .addTo(this.map)
            .bindPopup(sanitizeHtml('起点'))
            .openPopup();
          this.$message.success('起点已定，请选择终点');
        } else if (!this.routeEnd) {
          this.routeEnd = L.marker(latlng)
            .addTo(this.map)
            .bindPopup(sanitizeHtml('终点'))
            .openPopup();
          this.calculateRealRoute();
          this.resetToolState();
          this.updateToolCursor();
          this.emitActiveToolChange(MAP_TOOL_TYPES.IDLE);
        }
      }
    },
    activateTimeMachine(options = {}) {
      this.clearInteractiveToolArtifacts();
      const transition = this.activateToolState(MAP_TOOL_TYPES.TIMEMACHINE);
      if (!transition.accepted || (!transition.changed && !options.force)) return;

      this.updateToolCursor();
      this.currentYear = this.years[0];
      this.sliderIndex = 0;
      if (this.timeMachineLayerManager) this.timeMachineLayerManager.changeYear(this.currentYear);
      if (this.timeMachineLayerManager) this.timeMachineLayerManager.enter(this.currentYear);
      this.emitActiveToolChange(MAP_TOOL_TYPES.TIMEMACHINE);
      if (!options.silent) this.$message.success('欢迎进入时光机！');
    },
    handleYearChange(val) {
      const y = this.years[val] ?? this.years[0] ?? 2010;
      this.currentYear = Number.isFinite(y) ? y : 2010;
      if (this.timeMachineLayerManager) this.timeMachineLayerManager.changeYear(this.currentYear);
      this.$message.info(`切换至 ${this.currentYear} 年`);
    },
    exitTimeMachine(options = {}) {
      if (this.timeMachineLayerManager) this.timeMachineLayerManager.exit();
      if (this.toolState.isActive(MAP_TOOL_TYPES.TIMEMACHINE)) this.resetToolState();
      this.updateToolCursor();
      this.applyBaseMapState(this.baseMapType, { silent: true, force: true });
      this.applyLayerVisibility(this.layers);
      this.applyBusLineVisibility(this.busLines);
      this.emitActiveToolChange(MAP_TOOL_TYPES.IDLE);

      if (!options.silent) this.$message.success('已退出时光机模式');
    },
    formatTooltip(val) {
      const y = this.years[val] ?? this.years[0] ?? 2010;
      return (Number.isFinite(y) ? y : 2010) + '年';
    },
    switchBaseMap(type) {
      this.$emit('base-map-change', type);
    },
    updateLayer(type, isVisible) {
      this.$emit('layers-change', {
        ...normalizeLayerVisibility(this.layers),
        [type]: Boolean(isVisible)
      });
    },
    updateBusLayer(targets) {
      const hasTarget = Array.isArray(targets) && targets.length > 0;
      this.$emit('bus-lines-change', hasTarget ? { busAll: true } : {});
    },
    calculateRealRoute() {
      const p1Gcj = this.routeStart.getLatLng();
      const p2Gcj = this.routeEnd.getLatLng();
      const p1Wgs = this.gcj02towgs84(p1Gcj.lng, p1Gcj.lat);
      const p2Wgs = this.gcj02towgs84(p2Gcj.lng, p2Gcj.lat);
      const loading = this.$loading({
        lock: true,
        text: '正在规划路线...',
        spinner: 'el-icon-loading',
        background: 'rgba(0, 0, 0, 0.7)'
      });
      this.$axios.get('/route/plan', {
        params: {
          startLat: p1Wgs[1],
          startLng: p1Wgs[0],
          endLat: p2Wgs[1],
          endLng: p2Wgs[0]
        }
      }).then((res) => {
        loading.close();
        if (!res.data || !res.data.geometry) {
          this.clearRouteArtifacts();
          this.$message.warning('无法规划路径，请尝试选择离道路更近的点');
          return;
        }
        const convertedRoute = this.convertGeoJSONToGCJ02(res.data);
        const routeLayer = this.routeLayerManager ? this.routeLayerManager.showRoute(convertedRoute) : null;
        if (routeLayer) this.mapEngine.fitBounds(routeLayer.getBounds(), { padding: [50, 50] });
        this.$message.success('路径规划成功！');
      }).catch((err) => {
        loading.close();
        this.clearRouteArtifacts();
        console.error(err);
        this.$message.error('路径规划服务异常');
      });
    },
    finishMeasure() {
      if (!this.toolState.isActive(MAP_TOOL_TYPES.MEASURE)) return;
      if (this.measurePoints.length < 2) return;
      let totalDistance = 0;
      for (let i = 0; i < this.measurePoints.length - 1; i += 1) {
        totalDistance += this.map.distance(this.measurePoints[i], this.measurePoints[i + 1]);
      }
      L.popup()
        .setLatLng(this.measurePoints[this.measurePoints.length - 1])
        .setContent(`<b>总距离：${totalDistance.toFixed(2)} 米</b>`)
        .openOn(this.map);
      this.resetToolState();
      this.updateToolCursor();
      this.emitActiveToolChange(MAP_TOOL_TYPES.IDLE);
    },
    clearTools() {
      if (this.currentTool === MAP_TOOL_TYPES.TIMEMACHINE) {
        this.exitTimeMachine();
        return;
      }

      this.clearInteractiveToolArtifacts();
      this.resetToolState();
      this.updateToolCursor();
      this.emitActiveToolChange(MAP_TOOL_TYPES.IDLE);
    },
    handleSearch() {
      if (!this.searchKeyword) {
        this.$message.warning('请输入关键词');
        return;
      }
      this.$axios.get('/polygonmodel/search', { params: { name: this.searchKeyword } }).then((res) => {
        const data = res.data;
        if (!data.features || data.features.length === 0) {
          if (this.searchLayerManager) this.searchLayerManager.clear();
          this.$message.info('未找到相关地点');
          return;
        }
        this.$message.success(`找到 ${data.features.length} 个结果`);
        const convertedData = this.convertGeoJSONToGCJ02(data);
        let searchLayer = null;
        if (this.searchLayerManager) {
          this.searchLayerManager.setData(convertedData);
          this.searchLayerManager.setVisible(true);
          searchLayer = this.searchLayerManager.getLayer();
        }
        if (searchLayer) {
          this.mapEngine.fitBounds(searchLayer.getBounds(), { padding: [50, 50] });
        }
      }).catch((err) => {
        console.error(err);
        this.$message.error('搜索出错');
      });
    },
    resetMap() {
      if (this.mapEngine) {
        this.mapEngine.setView([30.674, 104.089], 16);
        this.$message.success('地图视角已复位');
      }
    },
    convertGeoJSONToGCJ02(geojson) {
      if (!geojson) return null;
      const data = JSON.parse(JSON.stringify(geojson));
      const processGeometry = (geometry) => {
        if (!geometry || !geometry.coordinates) return;
        if (geometry.type === 'Point') geometry.coordinates = this.wgs84togcj02(geometry.coordinates[0], geometry.coordinates[1]);
        else if (geometry.type === 'LineString' || geometry.type === 'MultiPoint') geometry.coordinates = geometry.coordinates.map((c) => this.wgs84togcj02(c[0], c[1]));
        else if (geometry.type === 'Polygon' || geometry.type === 'MultiLineString') geometry.coordinates = geometry.coordinates.map((ring) => ring.map((c) => this.wgs84togcj02(c[0], c[1])));
        else if (geometry.type === 'MultiPolygon') geometry.coordinates = geometry.coordinates.map((poly) => poly.map((ring) => ring.map((c) => this.wgs84togcj02(c[0], c[1]))));
      };
      if (data.type === 'FeatureCollection') data.features.forEach((f) => processGeometry(f.geometry));
      else if (data.type === 'Feature') processGeometry(data.geometry);
      else processGeometry(data);
      return data;
    },
    wgs84togcj02(lng, lat) {
      if (this.out_of_china(lng, lat)) return [lng, lat];
      let dlat = this.transformlat(lng - 105.0, lat - 35.0);
      let dlng = this.transformlng(lng - 105.0, lat - 35.0);
      const radlat = lat / 180.0 * Math.PI;
      let magic = Math.sin(radlat);
      magic = 1 - 0.00669342162296594323 * magic * magic;
      const sqrtmagic = Math.sqrt(magic);
      dlat = (dlat * 180.0) / ((6378245.0 * (1 - 0.00669342162296594323)) / (magic * sqrtmagic) * Math.PI);
      dlng = (dlng * 180.0) / (6378245.0 / sqrtmagic * Math.cos(radlat) * Math.PI);
      return [lng + dlng, lat + dlat];
    },
    gcj02towgs84(lng, lat) {
      if (this.out_of_china(lng, lat)) return [lng, lat];
      let dlat = this.transformlat(lng - 105.0, lat - 35.0);
      let dlng = this.transformlng(lng - 105.0, lat - 35.0);
      const radlat = lat / 180.0 * Math.PI;
      let magic = Math.sin(radlat);
      magic = 1 - 0.00669342162296594323 * magic * magic;
      const sqrtmagic = Math.sqrt(magic);
      dlat = (dlat * 180.0) / ((6378245.0 * (1 - 0.00669342162296594323)) / (magic * sqrtmagic) * Math.PI);
      dlng = (dlng * 180.0) / (6378245.0 / sqrtmagic * Math.cos(radlat) * Math.PI);
      return [lng * 2 - (lng + dlng), lat * 2 - (lat + dlat)];
    },
    transformlat(lng, lat) {
      let ret = -100.0 + 2.0 * lng + 3.0 * lat + 0.2 * lat * lat + 0.1 * lng * lat + 0.2 * Math.sqrt(Math.abs(lng));
      ret += (20.0 * Math.sin(6.0 * lng * Math.PI) + 20.0 * Math.sin(2.0 * lng * Math.PI)) * 2.0 / 3.0;
      ret += (20.0 * Math.sin(lat * Math.PI) + 40.0 * Math.sin(lat / 3.0 * Math.PI)) * 2.0 / 3.0;
      ret += (160.0 * Math.sin(lat / 12.0 * Math.PI) + 320 * Math.sin(lat * Math.PI / 30.0)) * 2.0 / 3.0;
      return ret;
    },
    transformlng(lng, lat) {
      let ret = 300.0 + lng + 2.0 * lat + 0.1 * lng * lng + 0.1 * lng * lat + 0.1 * Math.sqrt(Math.abs(lng));
      ret += (20.0 * Math.sin(6.0 * lng * Math.PI) + 20.0 * Math.sin(2.0 * lng * Math.PI)) * 2.0 / 3.0;
      ret += (20.0 * Math.sin(lng * Math.PI) + 40.0 * Math.sin(lng / 3.0 * Math.PI)) * 2.0 / 3.0;
      ret += (150.0 * Math.sin(lng / 12.0 * Math.PI) + 300.0 * Math.sin(lng / 30.0 * Math.PI)) * 2.0 / 3.0;
      return ret;
    },
    out_of_china(lng, lat) {
      return (lng < 72.004 || lng > 137.8347) || (lat < 0.8293 || lat > 55.8271);
    }
  }
};
</script>

<style scoped>
.container >>> .crosshair-cursor-enabled { cursor: crosshair; }
.container { position: relative; width: 100%; height: 100%; }
#map-container { width: 100%; height: 100%; z-index: 1; background-color: #ddd; }
.search-box { position: absolute; top: 20px; left: 50px; z-index: 2000; width: 300px; background: white; border-radius: 4px; box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1); }
.tip-box { position: absolute; top: 80px; left: 50%; transform: translateX(-50%); z-index: 2000; background: rgba(255, 255, 255, 0.9); padding: 10px 20px; border-radius: 4px; box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1); font-size: 14px; color: #333; }
.container >>> .night-tiles {
  filter: invert(100%) hue-rotate(180deg) brightness(95%) contrast(90%) grayscale(20%);
  -webkit-filter: invert(100%) hue-rotate(180deg) brightness(95%) contrast(90%) grayscale(20%);
}

.time-machine-panel {
  position: absolute;
  bottom: 40px;
  left: 50%;
  transform: translateX(-50%);
  width: 600px;
  background: rgba(255, 255, 255, 0.95);
  padding: 15px 20px;
  border-radius: 8px;
  box-shadow: 0 4px 16px rgba(0,0,0,0.2);
  z-index: 3000;
  display: flex;
  flex-direction: column;
}
.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}
.panel-header .title {
  font-weight: bold;
  font-size: 16px;
  color: #333;
}
.slider-container {
  display: flex;
  align-items: center;
}
.year-label {
  font-weight: bold;
  color: #666;
  font-size: 14px;
}
.panel-tip {
  margin-top: 10px;
  text-align: center;
  font-size: 12px;
  color: #999;
}
</style>
