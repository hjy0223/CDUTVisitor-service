# 成都理工大学智慧校园导览系统 - 部署与运维指南

## 一、部署方式概览

| 方式 | 适用场景 | 复杂度 |
|------|----------|--------|
| Docker Compose | 生产/演示，一键部署 | ⭐ |
| 本地源码 | 开发调试 | ⭐⭐⭐ |
| 传统服务器 | 无 Docker 环境 | ⭐⭐⭐⭐ |

---

## 二、Docker Compose 部署（推荐）

### 2.1 前置要求

- Docker 20.10+
- Docker Compose v2+
- 至少 2GB 可用内存

### 2.2 生产环境配置

创建 `.env` 文件（与 docker-compose.yml 同目录）：

```env
# 数据库密码（必改）
DB_PASSWORD=your_secure_db_password

# 管理员后台密码（必改）
ADMIN_PASSWORD=your_admin_password

# 可选：CORS 允许的前端域名
# CORS_ALLOWED_ORIGINS=https://your-domain.com,https://www.your-domain.com
```

### 2.3 启动

```bash
docker compose up -d
```

### 2.4 访问地址

| 服务 | 地址 |
|------|------|
| 前端 | http://localhost |
| 后端 API | http://localhost:8081/cdutvisitor |
| Swagger 文档 | http://localhost:8081/cdutvisitor/swagger-ui.html |

### 2.5 端口说明

| 端口 | 服务 |
|------|------|
| 80 | Nginx（前端） |
| 8081 | Spring Boot 后端 |
| 5433 | PostgreSQL（映射自容器 5432） |

---

## 三、本地源码部署

### 3.1 环境要求

- JDK 21+
- Node.js 16+（建议 LTS）
- PostgreSQL 16 + PostGIS + pgRouting
- Maven 3.8+

### 3.2 数据库初始化

```bash
# 创建数据库
createdb cdut_db

# 执行脚本（按顺序）
psql -d cdut_db -f sql/01_schema.sql
psql -d cdut_db -f sql/02_data.sql
```

### 3.3 后端启动

```bash
cd backend

# 开发模式（含 SQL 日志）
mvn spring-boot:run -Dspring-boot.run.profiles=dev

# 生产模式
mvn spring-boot:run
```

环境变量示例：

```bash
export DB_URL=jdbc:postgresql://localhost:5432/cdut_db
export DB_USERNAME=postgres
export DB_PASSWORD=your_password
export ADMIN_PASSWORD=your_admin_password
```

### 3.4 前端启动

```bash
cd frontend
npm install
npm run serve
```

开发时前端会代理 `/cdutvisitor` 到 `http://localhost:8081`。

---

## 四、生产环境 Nginx 配置

若前端与后端分离部署，Nginx 需反向代理后端：

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # 前端静态资源
    location / {
        root /usr/share/nginx/html;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # 后端 API 与 Swagger
    location /cdutvisitor/ {
        proxy_pass http://backend:8081/cdutvisitor/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

---

## 五、运维操作

### 5.1 查看日志

```bash
# 后端日志
docker compose logs -f backend

# 数据库日志
docker compose logs -f db

# 前端 Nginx 日志
docker compose logs -f frontend
```

### 5.2 重启服务

```bash
# 重启全部
docker compose restart

# 仅重启后端
docker compose restart backend
```

### 5.3 重置数据库（慎用）

```bash
docker compose down -v
docker compose up -d
```

### 5.4 清理缓存

POI、公交等接口使用内存缓存。重启后端即可清空缓存。

---

## 六、API 文档（Swagger）

启动后端后访问：

- **Swagger UI**：`http://localhost:8081/cdutvisitor/swagger-ui.html`
- **OpenAPI JSON**：`http://localhost:8081/cdutvisitor/v3/api-docs`

管理员接口（`/lost/delete`、`/suggestion/list`）需在请求头携带 `X-Admin-Token`。

---

## 七、监控与健康检查

### 7.1 健康检查（可选扩展）

可添加 Spring Boot Actuator 依赖，暴露 `/actuator/health` 供负载均衡或监控使用。

### 7.2 常见问题

| 问题 | 排查 |
|------|------|
| 地图空白 | 检查后端是否启动、数据库是否就绪 |
| 路径规划失败 | 确认 pgRouting 已安装，`cdut_road_noded` 有数据 |
| 401 未授权 | 管理员接口需先调用 `/admin/login` 获取 token |
| CORS 错误 | 检查 `CORS_ALLOWED_ORIGINS` 是否包含前端域名 |

---

## 八、安全清单（生产部署前）

- [ ] 修改 `DB_PASSWORD`
- [ ] 修改 `ADMIN_PASSWORD`
- [ ] 配置 `CORS_ALLOWED_ORIGINS` 为实际前端域名
- [ ] 使用 HTTPS（配置 SSL 证书）
- [ ] 定期备份数据库
