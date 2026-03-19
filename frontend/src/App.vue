<template>
  <el-container class="app-wrapper" :class="currentTheme">
    <el-header height="100px" class="cdut-header">
      <div class="logo-area">
        <img src="@/assets/logo.png" alt="成都理工大学" class="logo" />
        <span class="system-title">成都理工大学游客服务系统</span>
      </div>

      <div class="header-right">
        <div class="weather-info" v-if="weatherText" @click="fetchWeather" :style="{ color: topMenuTextColor }" title="点击刷新天气">
          <i class="el-icon-sunny"></i> {{ weatherText }}
        </div>

        <el-menu
            class="top-menu"
            mode="horizontal"
            background-color="transparent"

            :text-color="topMenuTextColor"
            :active-text-color="topMenuActiveTextColor"
            @select="handleTopMenu">
          <el-menu-item index="1"><i class="el-icon-date"></i>入校预约</el-menu-item>
          <el-menu-item index="6"><i class="el-icon-bell"></i>公告查询</el-menu-item>
          <el-menu-item index="7"><i class="el-icon-truck"></i>校车/公交</el-menu-item>
          <el-menu-item index="11"><i class="el-icon-position"></i>失物招领发布</el-menu-item>
          <el-menu-item index="10"><i class="el-icon-chat-line-square"></i>提供建议</el-menu-item>
          <el-menu-item index="12"><i class="el-icon-picture-outline"></i>校园风光</el-menu-item>
          <el-menu-item index="9"><i class="el-icon-school"></i>学院官网</el-menu-item>
          <el-menu-item index="8"><i class="el-icon-s-custom"></i>管理员后台</el-menu-item>
        </el-menu>
      </div>
    </el-header>

    <el-container class="main-body">
      <el-aside width="240px" class="left-panel">
        <div class="left-panel-inner" :style="{ color: menuTextColor }">
          <div class="panel-item timemachine" @click="activateTool('timemachine')">
            <i class="el-icon-time"></i> 启动校园时光机
          </div>

          <div class="control-section">
            <div class="section-title"><i class="el-icon-brush"></i> 界面风格切换</div>
            <div class="section-content">
              <div class="option-row" @click="switchTheme('default')">🔵 成理蓝 (默认)</div>
              <div class="option-row" @click="switchTheme('theme-blue')">🌌 科技蓝 (大屏)</div>
              <div class="option-row" @click="switchTheme('theme-dark')">🌑 深夜黑模式</div>
            </div>
          </div>

          <MapLayerControl
              :layers="layers"
              :bus-lines="busLines"
              @layer-change="onLayerChange"
              @bus-change="onBusChange"
              @basemap="changeBaseMap"
              @tool="activateTool"
          />
        </div>
      </el-aside>

      <el-main class="map-wrapper">
        <CampusMap
            ref="campusMap"
            :layers="layers"
            :bus-lines="busLines"
            :base-map-type="baseMapType"
            :active-tool="activeTool"
            @location-picked="onLocationPicked"
            @active-tool-change="syncActiveToolFromMap"
            @base-map-change="syncBaseMapFromMap"
            @layers-change="syncLayersFromMap"
            @bus-lines-change="syncBusLinesFromMap"
        />
        <el-button circle icon="el-icon-aim" class="reset-btn" @click="resetMap" title="复位地图"></el-button>
      </el-main>

      <el-drawer
          :title="drawerTitle"
          :visible.sync="drawerVisible"
          direction="rtl"
          size="400px"
          custom-class="scrollable-drawer">
        <div class="drawer-content">
          <div v-if="currentDrawer === 'notice'">
            <div class="link-box-small">
              <a href="https://www.cdut.edu.cn" target="_blank" class="jump-link-small">
                <i class="el-icon-link"></i> 更多公告详情请看
              </a>
            </div>
            <el-collapse accordion>
              <el-collapse-item v-for="item in announcementList" :key="item.id" :name="item.id">
                <template slot="title">
                  <div class="notice-title-row">
                    <span class="notice-title" :title="item.title">{{ item.title }}</span>
                    <span class="notice-date">{{ item.date }}</span>
                  </div>
                </template>
                <div class="notice-body">
                  <div class="notice-meta">来源：{{ item.source }}</div>
                  <div class="notice-text">{{ item.content }}</div>
                </div>
              </el-collapse-item>
            </el-collapse>
          </div>

          <div v-if="currentDrawer === 'bus'">
            <el-alert
                title="实时查询提示"
                type="warning"
                description="具体公交运行情况请查询成都理工大学通知，微信小程序可以查询公交具体运行状况"
                show-icon
                :closable="false"
                style="margin-bottom: 20px;">
            </el-alert>

            <div class="bus-list">
              <el-card shadow="hover" class="bus-card">
                <div slot="header" class="clearfix"><span style="font-weight: bold; color: #ff0000;">🚌 一号环线（外环主干线）</span></div>
                <div class="text item"><p><strong>途经站点：</strong>正门→图书馆→明德楼→明理楼→体育场→宿舍区→食堂→正门</p><p><strong>运行时间：</strong>每日 7:30 — 21:00</p></div>
              </el-card>
              <el-card shadow="hover" class="bus-card">
                <div slot="header" class="clearfix"><span style="font-weight: bold; color: #00aa00;">🚌 二号环线（内环生活线）</span></div>
                <div class="text item"><p><strong>途经站点：</strong>正门→教学楼→实验楼→图书馆→食堂→宿舍→运动场→正门</p><p><strong>运行时间：</strong>每日 7:30 — 21:00</p></div>
              </el-card>
              <el-card shadow="hover" class="bus-card">
                <div slot="header" class="clearfix"><span style="font-weight: bold; color: #0000ff;">🚌 教学区专线</span></div>
                <div class="text item"><p><strong>途经站点：</strong>宿舍区→食堂→教学楼→实验楼→图书馆→办公楼→教学区</p><p><strong>运行时间：</strong>每日 7:30 — 21:00</p></div>
              </el-card>
            </div>
          </div>

          <div v-if="currentDrawer === 'scenery'" class="scenery-drawer">
            <el-carousel height="360px" indicator-position="outside">
              <el-carousel-item v-for="item in sceneryList" :key="item.id">
                <img :src="item.src" :alt="item.title" class="scenery-img" />
                <div class="scenery-caption">{{ item.title }}</div>
                <div class="scenery-desc">{{ item.desc }}</div>
              </el-carousel-item>
            </el-carousel>
          </div>
        </div>
      </el-drawer>

      <el-dialog title="访客入校预约指南" :visible.sync="appointmentVisible" width="600px" center>
        <div class="appointment-content">
          <div class="link-box">
            <a href="#" target="_blank" class="jump-link">
              <i class="el-icon-link"></i> 点击查询具体流程
            </a>
          </div>
          <p class="intro-text">
            为了加强校园安全管理，促进学校与社会各界开展交流与合作，满足社会公众到学校参访的需求，我校于即日起将社会公众（以下简称“参访人员”）预约进校参观纳入学校访客系统，预约办理方法如下：
          </p>
          <ol class="step-list">
            <li>参访人员用手机扫描识别“参访人员预约二维码”，登记实名认证信息，注册为参访人员身份（为便于快速通行，建议上传本人近期免冠照片），然后以手机号为账号，以身份证后八位作为密码可登录成都理工大学访客预约平台。</li>
            <li>点击〖访客自助预约进校〗，选择拟进校日期、拟参访校区，输入验证码，预约成功后系统会给本人手机发送一条短信。输入短信中的进校码（六位数字），即可生效完成预约。</li>
            <li>请在预约日期的 <strong>7:30-19:30</strong> 进校，入校时在大门口扫入校码获取到进校通行码，向安保人员出示即可。</li>
            <li>为了保证校园内的教学科研秩序，参访人员预约进校实行每日人数限额，满额后停止该日预约服务；在校园开放期间，如遇校内重大活动、极端天气，以及其他不宜开放的情况，将暂停校园参观。每位参访人员每个月最多只能预约 3 次。</li>
            <li>参访人员入校仅限行人和自行车，<strong>机动车不得入校</strong>。</li>
          </ol>
        </div>
        <span slot="footer" class="dialog-footer">
          <el-button type="primary" @click="appointmentVisible = false">知 晓</el-button>
        </span>
      </el-dialog>

      <el-dialog title="关于本站" :visible.sync="collegeInfoVisible" width="500px" center>
        <div style="text-align: center; font-size: 16px; line-height: 2;">
          <img src="@/assets/logo.png" alt="成都理工大学校徽" style="width: 100px; height: 100px; margin-bottom: 15px;" />
          <p>本 webgis 网站是由成都理工大学地理与规划学院的<br><strong>很厉害的</strong> 同学开发，感谢您的使用！</p>
          <div class="link-box" style="margin-top: 20px;">
            <a href="http://www.cdut.edu.cn" target="_blank" class="jump-link"><i class="el-icon-s-promotion"></i> 成都理工大学官网请点击</a>
          </div>
        </div>
        <span slot="footer" class="dialog-footer"><el-button type="primary" @click="collegeInfoVisible = false">确 定</el-button></span>
      </el-dialog>

      <el-dialog title="📝 提供建议" :visible.sync="suggestionVisible" width="500px">
        <el-form :model="suggestionForm" label-width="80px">
          <el-form-item label="您的称呼">
            <el-input v-model="suggestionForm.visitorName" placeholder="默认为“游客”"></el-input>
          </el-form-item>
          <el-form-item label="建议内容" required>
            <el-input type="textarea" :rows="5" placeholder="请填写您对本系统的改进建议..." v-model="suggestionForm.content"></el-input>
          </el-form-item>
        </el-form>
        <span slot="footer" class="dialog-footer">
          <el-button @click="suggestionVisible = false">取 消</el-button>
          <el-button type="primary" @click="submitSuggestion">提 交</el-button>
        </span>
      </el-dialog>

      <el-dialog title="🔐 管理员登录" :visible.sync="adminLoginVisible" width="400px" center>
        <el-input placeholder="请输入管理员密码" v-model="adminPassword" show-password @keyup.enter.native="handleAdminLogin">
          <template slot="prepend"><i class="el-icon-key"></i></template>
        </el-input>
        <div style="margin-top: 20px; text-align: center;">
          <el-button type="primary" @click="handleAdminLogin" style="width: 100%;">登 录</el-button>
        </div>
      </el-dialog>

      <el-dialog title="🛠️ 管理员控制台" :visible.sync="adminPanelVisible" width="900px">
        <el-tabs v-model="activeAdminTab">
          <el-tab-pane label="用户建议管理" name="suggestion">
            <el-table :data="suggestionList" border style="width: 100%" height="400">
              <el-table-column prop="visitorName" label="访客名称" width="120"></el-table-column>
              <el-table-column prop="content" label="建议内容"></el-table-column>
              <el-table-column prop="createTime" label="提交时间" width="180"></el-table-column>
            </el-table>
          </el-tab-pane>

          <el-tab-pane label="失物招领管理" name="lostfound">
            <el-table :data="adminLostFoundList" border style="width: 100%" height="400">
              <el-table-column prop="properties.itemName" label="物品名称" width="150"></el-table-column>
              <el-table-column prop="properties.contact" label="联系方式" width="150"></el-table-column>
              <el-table-column label="类型" width="100">
                <template slot-scope="scope">
                  <el-tag :type="scope.row.properties.lostType === 'lost' ? 'danger' : 'success'">
                    {{ scope.row.properties.lostType === 'lost' ? '丢失' : '招领' }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="properties.createTime" label="发布时间" width="180"></el-table-column>
              <el-table-column label="操作">
                <template slot-scope="scope">
                  <el-button size="mini" type="danger" icon="el-icon-delete" @click="deleteLostItem(scope.row.properties.id)">删除</el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>
        </el-tabs>
        <span slot="footer" class="dialog-footer">
          <el-button type="danger" plain @click="logoutAdmin">退出登录</el-button>
          <el-button type="primary" @click="adminPanelVisible = false">关 闭</el-button>
        </span>
      </el-dialog>

      <el-dialog title="📢 发布失物招领" :visible.sync="lostFoundVisible" width="500px">
        <el-form :model="lostFoundForm" label-width="80px">
          <el-form-item label="类型" required>
            <el-radio-group v-model="lostFoundForm.lostType">
              <el-radio label="lost" border>😓 我丢东西了</el-radio>
              <el-radio label="found" border>😃 我捡到了</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="物品名称" required>
            <el-input v-model="lostFoundForm.itemName" placeholder="例如：黑色保温杯"></el-input>
          </el-form-item>
          <el-form-item label="描述" required>
            <el-input type="textarea" v-model="lostFoundForm.description" placeholder="例如：在北操场看台捡到，有蓝色贴纸..."></el-input>
          </el-form-item>
          <el-form-item label="联系方式" required>
            <el-input v-model="lostFoundForm.contact" placeholder="QQ / 微信 / 电话"></el-input>
          </el-form-item>
          <el-form-item label="您的称呼">
            <el-input v-model="lostFoundForm.visitorName" placeholder="默认为“游客”"></el-input>
          </el-form-item>
        </el-form>
        <span slot="footer" class="dialog-footer">
          <el-button @click="lostFoundVisible = false">取 消</el-button>
          <el-button type="primary" @click="submitLostFound">发 布</el-button>
        </span>
      </el-dialog>

    </el-container>
  </el-container>
</template>

<script>
import axios from 'axios';
import CampusMap from './components/CampusMap.vue';
import MapLayerControl from './components/MapLayerControl.vue';
import announcementData from './data/announcements.js';
import sceneryData from './data/scenery.js';
import { BASE_LAYER_TYPES } from './components/map/engine/baseLayers';
import { MAP_TOOL_TYPES } from './components/map/tools/toolState';
import {
  DEFAULT_BUS_LINES,
  DEFAULT_MAP_LAYERS,
  getThemePreset,
  normalizeActiveTool,
  normalizeBaseMapType
} from './components/map/mapUiState';

export default {
  name: 'App',
  components: {
    CampusMap,
    MapLayerControl
  },
  data() {
    const defaultTheme = getThemePreset('default');

    return {
      mapToolTypes: MAP_TOOL_TYPES,
      topMenuTextColor: defaultTheme.topMenuTextColor,
      topMenuActiveTextColor: defaultTheme.topMenuActiveTextColor,
      currentTheme: defaultTheme.currentTheme,
      menuBgColor: defaultTheme.menuBgColor,
      menuTextColor: defaultTheme.menuTextColor,
      menuActiveTextColor: defaultTheme.menuActiveTextColor,
      layers: {
        ...DEFAULT_MAP_LAYERS,
        all: false
      },
      busLines: { ...DEFAULT_BUS_LINES },
      baseMapType: BASE_LAYER_TYPES.DAY,
      activeTool: MAP_TOOL_TYPES.IDLE,
      drawerVisible: false,
      drawerTitle: '',
      currentDrawer: '',
      appointmentVisible: false,
      collegeInfoVisible: false,
      announcementList: announcementData,
      sceneryList: sceneryData,
      suggestionVisible: false,
      suggestionForm: {
        visitorName: '',
        content: ''
      },
      adminLoginVisible: false,
      adminPanelVisible: false,
      activeAdminTab: 'suggestion',
      adminPassword: '',
      isAdminLoggedIn: false,
      suggestionList: [],
      adminLostFoundList: [],
      lostFoundVisible: false,
      lostFoundForm: {
        itemName: '',
        description: '',
        contact: '',
        lostType: 'lost',
        visitorName: '',
        longitude: null,
        latitude: null
      },
      weatherText: ''
    };
  },
  mounted() {
    this.fetchWeather();
    this.isAdminLoggedIn = !!sessionStorage.getItem('adminToken');
  },
  methods: {
    fetchWeather() {
      axios.get('https://wttr.in/Chengdu?format=j1&lang=zh-cn')
        .then((res) => {
          if (res.status !== 200) return;
          const data = res.data;
          const desc = data.current_condition[0].lang_zh
            ? data.current_condition[0].lang_zh[0].value
            : data.current_condition[0].weatherDesc[0].value;
          this.weatherText = `成都市：${desc}, 温度：${data.current_condition[0].temp_C}°C`;
        })
        .catch((err) => {
          console.error(err);
          this.weatherText = '成都：天气数据加载中...';
        });
    },
    handleTopMenu(key) {
      if (key === '1') {
        this.appointmentVisible = true;
      } else if (key === '6') {
        this.openDrawer('校园公告', 'notice');
      } else if (key === '7') {
        this.openDrawer('公交/校车查询', 'bus');
      } else if (key === '10') {
        this.suggestionForm = { visitorName: '', content: '' };
        this.suggestionVisible = true;
      } else if (key === '9') {
        this.collegeInfoVisible = true;
      } else if (key === '8') {
        if (this.isAdminLoggedIn) {
          this.openAdminPanel();
        } else {
          this.adminPassword = '';
          this.adminLoginVisible = true;
        }
      } else if (key === '11') {
        this.setActiveTool(MAP_TOOL_TYPES.PICK_LOCATION);
      } else if (key === '12') {
        this.openDrawer('成都理工大学校园风光', 'scenery');
      }
    },
    switchTheme(theme) {
      const preset = getThemePreset(theme);
      this.currentTheme = preset.currentTheme;
      this.menuBgColor = preset.menuBgColor;
      this.menuTextColor = preset.menuTextColor;
      this.menuActiveTextColor = preset.menuActiveTextColor;
      this.topMenuTextColor = preset.topMenuTextColor;
      this.topMenuActiveTextColor = preset.topMenuActiveTextColor;
      this.$message.success(
        theme === 'default'
          ? '已切换至：成理蓝 (默认)'
          : theme === 'theme-blue'
            ? '已切换至：科技蓝 (大屏模式)'
            : '已切换至：暗黑模式'
      );
    },
    updateLayerState(layerName, value) {
      this.layers = {
        ...this.layers,
        [layerName]: Boolean(value)
      };
    },
    updateBusLineState(lineName, value) {
      this.busLines = {
        ...this.busLines,
        [lineName]: Boolean(value)
      };
    },
    setBaseMap(type) {
      this.baseMapType = normalizeBaseMapType(type);
    },
    setActiveTool(toolName) {
      this.activeTool = normalizeActiveTool(toolName);
    },
    syncActiveToolFromMap(toolName) {
      const nextTool = normalizeActiveTool(toolName);
      if (this.activeTool !== nextTool) {
        this.activeTool = nextTool;
      }
    },
    syncBaseMapFromMap(type) {
      const nextType = normalizeBaseMapType(type);
      if (this.baseMapType !== nextType) {
        this.baseMapType = nextType;
      }
    },
    syncLayersFromMap(nextLayers) {
      if (!nextLayers) return;
      this.layers = {
        ...this.layers,
        ...nextLayers
      };
    },
    syncBusLinesFromMap(nextBusLines) {
      if (!nextBusLines) return;
      this.busLines = {
        ...this.busLines,
        ...nextBusLines
      };
    },
    onLocationPicked(coords) {
      this.lostFoundForm = {
        itemName: '',
        description: '',
        contact: '',
        lostType: 'lost',
        visitorName: '',
        longitude: coords.lng,
        latitude: coords.lat
      };
      this.lostFoundVisible = true;
    },
    submitLostFound() {
      if (!this.lostFoundForm.itemName || !this.lostFoundForm.contact) {
        this.$message.warning('请填写物品名称和联系方式');
        return;
      }
      this.$axios.post('/lost/add', this.lostFoundForm)
        .then(() => {
          this.$message.success('发布成功！');
          this.lostFoundVisible = false;
          if (this.$refs.campusMap) this.$refs.campusMap.loadLostFoundData();
        })
        .catch((err) => {
          console.error(err);
          this.$message.error('发布失败');
        });
    },
    deleteLostItem(id) {
      this.$confirm('确定要删除这条失物招领信息吗？', '提示', { type: 'warning' }).then(() => {
        this.$axios.post(`/lost/delete?id=${id}`).then(() => {
          this.$message.success('删除成功');
          this.openAdminPanel();
          if (this.$refs.campusMap) this.$refs.campusMap.loadLostFoundData();
        }).catch((err) => {
          if (err.response && err.response.status === 401) {
            this.$message.error('登录已过期，请重新登录');
            this.$setAdminToken('');
            this.isAdminLoggedIn = false;
            this.adminLoginVisible = true;
          } else {
            this.$message.error('删除失败');
          }
        });
      }).catch(() => {});
    },
    submitSuggestion() {
      if (!this.suggestionForm.content) {
        this.$message.warning('请填写建议内容');
        return;
      }
      const payload = {
        visitorName: this.suggestionForm.visitorName || '游客',
        content: this.suggestionForm.content
      };
      this.$axios.post('/suggestion/add', payload)
        .then(() => {
          this.$message.success('提交成功！');
          this.suggestionVisible = false;
        })
        .catch((err) => {
          console.error(err);
          this.$message.error('提交失败');
        });
    },
    handleAdminLogin() {
      this.$axios.post('/admin/login', { password: this.adminPassword }).then((res) => {
        if (res.data && res.data.success && res.data.token) {
          this.$setAdminToken(res.data.token);
          this.$message.success('管理员登录成功');
          this.isAdminLoggedIn = true;
          this.adminLoginVisible = false;
          this.adminPassword = '';
          this.openAdminPanel();
        } else {
          this.$message.error(res.data?.message || '密码错误');
        }
      }).catch(() => this.$message.error('登录失败，请检查网络'));
    },
    openAdminPanel() {
      this.adminPanelVisible = true;
      this.$axios.get('/suggestion/list').then((res) => {
        this.suggestionList = res.data;
      }).catch((err) => {
        if (err.response && err.response.status === 401) {
          this.$message.error('登录已过期，请重新登录');
          this.$setAdminToken('');
          this.isAdminLoggedIn = false;
          this.adminLoginVisible = true;
        }
      });
      this.$axios.get('/lost/list').then((res) => {
        this.adminLostFoundList = res.data.features || [];
      });
    },
    logoutAdmin() {
      this.$setAdminToken('');
      this.isAdminLoggedIn = false;
      this.adminPanelVisible = false;
      this.$message.info('已退出管理员模式');
    },
    openDrawer(title, type) {
      this.drawerTitle = title;
      this.currentDrawer = type;
      this.drawerVisible = true;
    },
    onLayerChange({ name, visible }) {
      this.updateLayerState(name, visible);
    },
    onBusChange({ key, visible }) {
      this.updateBusLineState(key, visible);
    },
    changeBaseMap(type) {
      this.setBaseMap(type);
    },
    activateTool(toolName) {
      this.setActiveTool(toolName === 'timemachine' ? MAP_TOOL_TYPES.TIMEMACHINE : toolName);
    },
    resetMap() {
      if (this.$refs.campusMap) {
        this.$refs.campusMap.resetMap();
      } else {
        this.$message.info('地图已复位');
      }
    }
  }
};
</script>

<style>

/* --- 👇 将这些代码追加到 <style> 的最后面 👇 --- */

/* 弹窗文字与链接样式 */
.appointment-content { line-height: 1.6; font-size: 14px; color: #333; }
.link-box { background-color: #f0f9eb; padding: 10px; border-radius: 4px; text-align: center; margin-bottom: 15px; border: 1px solid #e1f3d8; }
.jump-link { color: #409EFF; font-weight: bold; text-decoration: none; font-size: 16px; }
.jump-link:hover { text-decoration: underline; color: #66b1ff; }
.intro-text { text-indent: 2em; margin-bottom: 15px; }
.step-list { padding-left: 20px; }
.step-list li { margin-bottom: 10px; text-align: justify; }

/* 公告栏样式 */
.link-box-small { text-align: right; margin-bottom: 10px; font-size: 13px; }
.jump-link-small { color: #409EFF; text-decoration: none; }
.jump-link-small:hover { text-decoration: underline; }
.notice-title-row { display: flex; justify-content: space-between; width: 100%; padding-right: 10px; }
.notice-title { font-weight: bold; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 180px; }
.notice-date { font-size: 12px; color: #999; }
.notice-body { padding: 0 5px; }
.notice-meta { font-size: 12px; color: #888; margin-bottom: 8px; border-bottom: 1px dashed #eee; padding-bottom: 5px; }
.notice-text { font-size: 13px; line-height: 1.6; white-space: pre-wrap; color: #333; }

/* 公交卡片样式 */
.bus-card { margin-bottom: 15px; }
.bus-card .text { font-size: 13px; line-height: 1.6; }
.bus-card p { margin: 5px 0; }


/* 全局样式 */
html, body {
  margin: 0;
  padding: 0;
  height: 100%;
  font-family: "Helvetica Neue", Helvetica, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "微软雅黑", Arial, sans-serif;
}
.app-wrapper {
  height: 100vh;
  display: flex;
  flex-direction: column;
}

/* 顶部导航栏 */
.cdut-header {
  background-color:rgba(8, 52, 138, 0.55); /* 成都理工蓝色调 */
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  min-height: 100px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.2);
  z-index: 1000;
  position: relative;
}
.logo-area {
  display: flex;
  align-items: center;
  color: white;
  font-size: 20px;
  font-weight: bold;
}
.logo {
  height: 40px;
  margin-right: 15px;
}
.header-right {
  display: flex;
  align-items: center;
}
.weather-info {
  color: white;
  margin-right: 20px;
  font-size: 14px;
  cursor: pointer;
  display: flex;
  align-items: center;
}
.weather-info i {
  margin-right: 5px;
  font-size: 18px;
}
.weather-info:hover {
  color: #ffd04b;
}
.top-menu.el-menu {
  border-bottom: none;
}

/* 主体区域 */
.main-body {
  flex: 1;
  overflow: hidden;
}

/* 左侧面板 */
.left-panel {
  background-color: #f0f7ff;
  border-right: 1px solid #d1e3ff;
  box-shadow: 2px 0 5px rgba(0,0,0,0.05);
  z-index: 900;
  overflow-y: auto;
}
.left-panel-inner { padding: 10px 0; }
.panel-item {
  padding: 12px 20px;
  cursor: pointer;
  font-size: 14px;
  border-bottom: 1px solid #e6e6e6;
}
.panel-item:hover { background: rgba(0,0,0,0.04); }
.panel-item.timemachine { color: #E6A23C; font-weight: bold; }
.left-panel .control-section {
  margin: 0;
  padding: 0;
  border: none;
}
.left-panel .section-title {
  padding: 10px 20px;
  font-size: 14px;
  border-bottom: 1px solid #e6e6e6;
}
.left-panel .section-content { padding: 8px 20px 12px 24px; }
.left-panel .option-row {
  padding: 8px 0;
  cursor: pointer;
  font-size: 13px;
}
.left-panel .option-row:hover { color: #409EFF; }
.left-panel-inner, .left-panel .control-section, .left-panel .section-title, .left-panel .section-content, .left-panel .checkbox-row, .left-panel .option-row { pointer-events: auto; }

/* 地图容器 - 确保填满可用空间 */
.main-body .el-main { padding: 0; flex: 1; min-height: 0; display: flex; flex-direction: column; }
.map-wrapper {
  padding: 0;
  position: relative;
  flex: 1;
  min-height: 400px;
  overflow: hidden;
}

/* 抽屉内容 */
.drawer-content {
  padding: 20px;
  height: 100%;
  overflow-y: auto;
}

/* 悬浮按钮 */
.reset-btn {
  position: absolute;
  bottom: 30px;
  right: 30px;
  z-index: 800;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

/* 弹窗内容样式 */
.appointment-content {
  line-height: 1.6;
  font-size: 14px;
  color: #333;
}
.link-box {
  background-color: #f0f9eb;
  padding: 10px;
  border-radius: 4px;
  text-align: center;
  margin-bottom: 15px;
  border: 1px solid #e1f3d8;
}
.jump-link {
  color: #409EFF;
  font-weight: bold;
  text-decoration: none;
  font-size: 16px;
}
.jump-link:hover {
  text-decoration: underline;
  color: #66b1ff;
}
.intro-text {
  text-indent: 2em;
  margin-bottom: 15px;
}
.step-list {
  padding-left: 20px;
}
.step-list li {
  margin-bottom: 10px;
  text-align: justify;
}

/* 公告样式 */
.link-box-small {
  text-align: right;
  margin-bottom: 10px;
  font-size: 13px;
}
.jump-link-small {
  color: #409EFF;
  text-decoration: none;
}
.jump-link-small:hover {
  text-decoration: underline;
}
.notice-title-row {
  display: flex;
  justify-content: space-between;
  width: 100%;
  padding-right: 10px;
}
.notice-title {
  font-weight: bold;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 180px;
}
.notice-date {
  font-size: 12px;
  color: #999;
}
.notice-body {
  padding: 0 5px;
}
.notice-meta {
  font-size: 12px;
  color: #888;
  margin-bottom: 8px;
  border-bottom: 1px dashed #eee;
  padding-bottom: 5px;
}
.notice-text {
  font-size: 13px;
  line-height: 1.6;
  white-space: pre-wrap;
  color: #333;
}

/* 公交卡片样式 */
.bus-card {
  margin-bottom: 15px;
}
.bus-card .text {
  font-size: 13px;
  line-height: 1.6;
}
.bus-card p {
  margin: 5px 0;
}


/* --- 🔥 风格切换样式 --- */

/* 1. 默认过渡动画 (让切换丝滑一点) */
.cdut-header, .left-panel {
  transition: all 0.5s ease;
}

/* 2. 🌌 科技蓝主题 (theme-blue) */
/* 当顶层容器有 class="theme-blue" 时生效 */
.theme-blue .cdut-header {
  background: linear-gradient(90deg, #1a3a52 0%, #2c5f7a 100%) !important; /* 成都理工深蓝 */
  border-bottom: 2px solid #00e1ff; /* 荧光底边 */
  box-shadow: 0 2px 20px rgba(0, 225, 255, 0.2);
}
.theme-blue .system-title {
  color: #00e1ff !important;
  text-shadow: 0 0 10px rgba(0, 225, 255, 0.5); /* 文字发光效果 */
  font-family: 'Courier New', Courier, monospace; /* 科技字体 */
  letter-spacing: 2px;
}
.theme-blue .left-panel {
  background-color: #021132 !important; /* 深蓝侧边栏 */
  border-right: 1px solid #1e457a;
  box-shadow: 2px 0 15px rgba(0, 0, 0, 0.5);
}
/* 强行覆盖 ElementUI 的菜单悬停颜色 */
.theme-blue .el-submenu__title:hover,
.theme-blue .el-menu-item:hover,
.theme-blue .el-menu-item:focus {
  background-color: rgba(0, 225, 255, 0.15) !important;
}
.theme-blue .layer-check {
  color: #00e1ff !important; /* 复选框文字变蓝 */
}

/* 3. 🌑 暗黑模式 (theme-dark) */
.theme-dark .cdut-header {
  background-color: #1f1f1f !important;
  border-bottom: 1px solid #333;
}
.theme-dark .system-title {
  color: #ffd04b; /* 黄色标题 */
}
.theme-dark .left-panel {
  background-color: #2b2b2b !important;
  border-right: 1px solid #333;
}
.theme-dark .layer-check {
  color: #ccc !important;
}


/* 🔥 强制顶部菜单的图标颜色跟随文字颜色 */
.top-menu .el-menu-item i {
  color: inherit !important;
}

/* 科技蓝主题下的顶部菜单悬停效果 */
.theme-blue .top-menu .el-menu-item:hover,
.theme-blue .top-menu .el-menu-item:focus {
  background-color: rgba(0, 225, 255, 0.1) !important; /* 淡淡的蓝光背景 */
  color: #fff !important;
}

/* 修复天气图标的颜色继承 */
.weather-info i {
  color: inherit !important;
}

</style>