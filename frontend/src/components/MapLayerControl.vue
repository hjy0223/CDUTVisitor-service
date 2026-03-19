<template>
  <div class="layer-control">
    <div class="control-section">
      <div class="section-title" @click="poiOpen = !poiOpen">
        <i class="el-icon-location"></i> 兴趣点(POI)展示
        <i :class="poiOpen ? 'el-icon-arrow-up' : 'el-icon-arrow-down'" class="toggle-icon"></i>
      </div>
      <div v-show="poiOpen" class="section-content">
        <div class="checkbox-row" @click.stop="toggle('canteen')">
          <span class="check-icon" :class="{ checked: layers.canteen }">✓</span>
          <span>食堂/餐厅</span>
        </div>
        <div class="checkbox-row" @click.stop="toggle('scenery')">
          <span class="check-icon" :class="{ checked: layers.scenery }">✓</span>
          <span>景点(阅南亭等)</span>
        </div>
        <div class="checkbox-row" @click.stop="toggle('toilet')">
          <span class="check-icon" :class="{ checked: layers.toilet }">✓</span>
          <span>公共卫生间</span>
        </div>
        <div class="checkbox-row" @click.stop="toggle('building')">
          <span class="check-icon" :class="{ checked: layers.building }">✓</span>
          <span>教学楼</span>
        </div>
        <div class="checkbox-row" @click.stop="toggle('all')">
          <span class="check-icon" :class="{ checked: layers.all }">✓</span>
          <span>全部兴趣点</span>
        </div>
      </div>
    </div>

    <div class="control-section">
      <div class="section-title" @click="busOpen = !busOpen">
        <i class="el-icon-truck"></i> 校车/公交线路
        <i :class="busOpen ? 'el-icon-arrow-up' : 'el-icon-arrow-down'" class="toggle-icon"></i>
      </div>
      <div v-show="busOpen" class="section-content">
        <div class="checkbox-row" @click.stop="toggleBus('bus1')">
          <span class="check-icon" :class="{ checked: busLines.bus1 }">✓</span>
          <span>一号环线</span>
        </div>
        <div class="checkbox-row" @click.stop="toggleBus('bus2')">
          <span class="check-icon" :class="{ checked: busLines.bus2 }">✓</span>
          <span>二号环线</span>
        </div>
        <div class="checkbox-row" @click.stop="toggleBus('bus3')">
          <span class="check-icon" :class="{ checked: busLines.bus3 }">✓</span>
          <span>三号环线/教学区</span>
        </div>
        <div class="checkbox-row" @click.stop="toggleBus('busAll')">
          <span class="check-icon" :class="{ checked: busLines.busAll }">✓</span>
          <span>全部公交</span>
        </div>
      </div>
    </div>

    <div class="control-section">
      <div class="section-title" @click="basemapOpen = !basemapOpen">
        <i class="el-icon-picture-outline"></i> 底图切换
        <i :class="basemapOpen ? 'el-icon-arrow-up' : 'el-icon-arrow-down'" class="toggle-icon"></i>
      </div>
      <div v-show="basemapOpen" class="section-content">
        <div class="option-row" @click.stop="$emit('basemap', 'day')">
          <i class="el-icon-sunny"></i> 标准地图
        </div>
        <div class="option-row" @click.stop="$emit('basemap', 'night')">
          <i class="el-icon-moon"></i> 夜间模式
        </div>
        <div class="option-row" @click.stop="$emit('basemap', 'satellite')">
          <i class="el-icon-picture"></i> 卫星影像
        </div>
        <div class="option-row" @click.stop="$emit('basemap', 'hybrid')">
          <i class="el-icon-map-location"></i> 混合路网
        </div>
      </div>
    </div>

    <div class="control-section">
      <div class="section-title" @click="toolsOpen = !toolsOpen">
        <i class="el-icon-s-tools"></i> 地图工具箱
        <i :class="toolsOpen ? 'el-icon-arrow-up' : 'el-icon-arrow-down'" class="toggle-icon"></i>
      </div>
      <div v-show="toolsOpen" class="section-content">
        <div class="option-row" @click.stop="$emit('tool', 'measure')">
          <i class="el-icon-ruler"></i> 距离测量
        </div>
        <div class="option-row" @click.stop="$emit('tool', 'route')">
          <i class="el-icon-guide"></i> 简单路径规划
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'MapLayerControl',
  props: {
    layers: { type: Object, required: true },
    busLines: { type: Object, required: true }
  },
  data() {
    return {
      poiOpen: true,
      busOpen: true,
      basemapOpen: true,
      toolsOpen: true
    };
  },
  methods: {
    toggle(name) {
      const next = !this.layers[name];
      this.$emit('layer-change', { name, visible: next });
    },
    toggleBus(key) {
      const next = !this.busLines[key];
      this.$emit('bus-change', { key, visible: next });
    }
  }
};
</script>

<style scoped>
.layer-control { padding: 0 5px; pointer-events: auto; }
.control-section { margin-bottom: 8px; border-bottom: 1px solid #e6e6e6; }
.control-section:last-child { border-bottom: none; }
.section-title {
  padding: 10px 8px;
  cursor: pointer;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  user-select: none;
}
.section-title:hover { background: rgba(0,0,0,0.03); }
.toggle-icon { font-size: 12px; color: #909399; }
.section-content { padding: 5px 8px 12px 20px; }
.checkbox-row, .option-row {
  display: flex;
  align-items: center;
  padding: 8px 0;
  cursor: pointer;
  font-size: 13px;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.check-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  margin-right: 10px;
  border: 2px solid #dcdfe6;
  border-radius: 3px;
  font-size: 12px;
  color: transparent;
  flex-shrink: 0;
}
.check-icon.checked {
  background: #409EFF;
  border-color: #409EFF;
  color: white;
}
.checkbox-row:hover .check-icon { border-color: #409EFF; }
.option-row:hover { color: #409EFF; }
</style>
