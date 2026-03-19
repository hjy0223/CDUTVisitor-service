import Vue from 'vue'
import App from './App.vue'
import ElementUI from 'element-ui';
import 'element-ui/lib/theme-chalk/index.css';
import axios from 'axios'
import 'leaflet/dist/leaflet.css';

Vue.config.productionTip = false
Vue.use(ElementUI);

// 🔥 核心修正：本地运行必须用 localhost:8081
// 注意：后端 application.yml 里配置了 /cdutvisitor，所以这里也要带上
// 修改 axios 的默认地址
axios.defaults.baseURL = '/cdutvisitor';
axios.defaults.timeout = 10000;

// 管理员 token：登录成功后设置，用于 /suggestion/list、/lost/delete
let adminToken = sessionStorage.getItem('adminToken') || '';
export function setAdminToken(token) {
  adminToken = token || '';
  if (token) sessionStorage.setItem('adminToken', token);
  else sessionStorage.removeItem('adminToken');
}
export function getAdminToken() { return adminToken; }

axios.interceptors.request.use(config => {
  if (adminToken && (config.url.includes('/suggestion/list') || config.url.includes('/lost/delete'))) {
    config.headers['X-Admin-Token'] = adminToken;
  }
  return config;
});

axios.interceptors.response.use(
  res => res,
  err => {
    if (err.response && err.response.status === 401) {
      setAdminToken('');
    }
    return Promise.reject(err);
  }
);

Vue.prototype.$axios = axios;
Vue.prototype.$setAdminToken = setAdminToken;

new Vue({
  render: h => h(App),
}).$mount('#app')