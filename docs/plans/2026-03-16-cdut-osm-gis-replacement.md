# CDUT OSM GIS Replacement Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 用 OpenStreetMap 和 Overpass API 的真实数据替换当前成都理工大学占位 GIS，使 POI、建筑、路网、路径规划尽可能落到真实校园范围内，并让公交在无真实数据时安全为空。

**Architecture:** 保留现有前后端展示逻辑，重点重做数据导入链路：改造 `import_cdut_gis.py` 为分层抓取、分批重试、真实数据落库；再替换数据库中的 `cdut_point`、`cdut_polygon`、`cdut_road`、`cdut_gongjiao` 并重建 pgRouting 拓扑。前端无需再为“占位 GIS”做兼容。

**Tech Stack:** Python 3, Overpass API, PostgreSQL/PostGIS, pgRouting, Spring Boot, Vue 2

---

### Task 1: 清理导入脚本的占位降级逻辑

**Files:**
- Modify: `tools/import_cdut_gis.py`

**Step 1: 删除自动补核心 POI 的逻辑**

移除脚本中在 `len(points) < 5` 时自动注入 `图书馆`、`行政楼`、`教学楼` 等占位点的代码。

**Step 2: 删除自动补网格路网的逻辑**

移除脚本中在 `len(roads) < 3` 时自动生成规则网格道路的代码。

**Step 3: 明确公交为空的默认策略**

保留公交“若无则不写入”的策略，不允许再生成占位线路。

**Step 4: 构建最小验证**

Run: `python tools/import_cdut_gis.py`

Expected: 脚本仍能运行，并输出真实抓取数量，即使为 0 也不应注入假数据

### Task 2: 将 Overpass 查询拆成分层请求

**Files:**
- Modify: `tools/import_cdut_gis.py`

**Step 1: 拆分查询构造函数**

为以下四类分别生成独立查询：

- `build_poi_query()`
- `build_building_query()`
- `build_road_query()`
- `build_bus_query()`

**Step 2: 对每类独立请求**

每类数据单独调用 `fetch_overpass()`，避免一个查询失败影响全部结果。

**Step 3: 输出每类结果日志**

打印：

- 抓到多少 POI
- 抓到多少建筑
- 抓到多少道路
- 抓到多少公交

**Step 4: 运行脚本验证**

Run: `python tools/import_cdut_gis.py`

Expected: 控制台能看到分类统计，而不是一整坨混合统计

### Task 3: 为 Overpass 增加最小重试与超时处理

**Files:**
- Modify: `tools/import_cdut_gis.py`

**Step 1: 在 `fetch_overpass()` 中加入有限重试**

建议：

- 最多 2-3 次
- 失败后短暂等待再试
- 每次重试打印日志

**Step 2: 每类失败互不影响**

要求：

- POI 抓取失败时，building/road/bus 仍继续执行
- 失败类别返回空集合，而不是触发占位降级

**Step 3: 运行脚本验证**

Run: `python tools/import_cdut_gis.py`

Expected: 即使某类 504，也能继续生成其余类别 SQL

### Task 4: 修正 SQL 生成逻辑，确保只写真实数据

**Files:**
- Modify: `tools/import_cdut_gis.py`
- Modify: `sql/manual/cdut_gis_import.sql` (由脚本生成)

**Step 1: 更新 `cdut_gis_import.sql` 生成内容**

要求：

- `TRUNCATE cdut_point, cdut_polygon, cdut_road CASCADE;`
- 若要重做公交，也加入 `TRUNCATE cdut_gongjiao;`
- 只写真实抓取结果

**Step 2: 若公交为空，不写假 INSERT**

要求：

- 允许 `cdut_gongjiao` 最终为空表
- 不再生成“公交占位”注释误导

**Step 3: 重新生成 SQL**

Run: `python tools/import_cdut_gis.py`

Expected: `sql/manual/cdut_gis_import.sql` 只含真实 OSM 数据

### Task 5: 导入成都理工真实 GIS 数据到数据库

**Files:**
- Use: `sql/manual/cdut_gis_import.sql`

**Step 1: 先记录当前数据量**

Run:
```bash
docker exec cdut_db psql -U postgres -d postgres -c "SELECT COUNT(*) FROM cdut_point; SELECT COUNT(*) FROM cdut_gongjiao; SELECT COUNT(*) FROM cdut_road;"
```

**Step 2: 执行导入 SQL**

Run:
```bash
docker exec cdut_db psql -U postgres -d postgres -f /docker-entrypoint-initdb.d/manual/cdut_gis_import.sql
```

**Step 3: 验证新数据量**

Run:
```bash
docker exec cdut_db psql -U postgres -d postgres -c "SELECT COUNT(*) FROM cdut_point; SELECT COUNT(*) FROM cdut_polygon; SELECT COUNT(*) FROM cdut_road; SELECT COUNT(*) FROM cdut_gongjiao;"
```

Expected: 点、面、路为成都理工真实抓取数量；公交可为 0

### Task 6: 重建 pgRouting 拓扑

**Files:**
- Use: `sql/manual/cdut_pgrouting_topology.sql`

**Step 1: 执行拓扑 SQL**

Run:
```bash
docker exec cdut_db psql -U postgres -d postgres -f /docker-entrypoint-initdb.d/manual/cdut_pgrouting_topology.sql
```

**Step 2: 验证拓扑表**

Run:
```bash
docker exec cdut_db psql -U postgres -d postgres -c "SELECT COUNT(*) FROM cdut_road_noded; SELECT COUNT(*) FROM cdut_road_noded_vertices_pgr;"
```

Expected: 两张表都有真实数据，不为空

### Task 7: 重启后端并验证接口坐标范围

**Files:**
- None

**Step 1: 重启后端**

Run:
```bash
docker restart cdut_backend
```

**Step 2: 验证 POI 接口**

Run:
```bash
curl http://localhost/cdutvisitor/pointmodel/all
```

Expected: 坐标范围在 `104.08x / 30.67x`

**Step 3: 验证公交接口**

Run:
```bash
curl http://localhost/cdutvisitor/bus/all
```

Expected: 若 OSM 有公交则返回真实线路；若没有则返回空集合

**Step 4: 验证路径规划接口**

用校园内两点调用 `/route/plan`，确认不再跨城。

### Task 8: 前端联调与结果判定

**Files:**
- Modify only if needed after validation: `frontend/src/components/CampusMap.vue`

**Step 1: 刷新前端**

访问：

- `http://localhost`
- 或 `http://127.0.0.1:8090`

**Step 2: 检查以下功能**

- 勾选 `教学楼` 后，点位/建筑应落在成都理工视野内
- 勾选 `食堂/餐厅` 后，点位应落在成都理工视野内
- 路径规划不再出现跨城区路线
- 公交若为空，应是“无数据”，而不是远离校园的乱线

**Step 3: 若 OSM 公交为空，明确记录**

不要伪造线路；在结果说明中告诉用户公交源数据为空。
