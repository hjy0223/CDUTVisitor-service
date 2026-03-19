# 成都理工大学 GIS 数据导入指南

本指南说明如何将成都理工大学校园 GIS 数据导入系统，替换默认演示数据。

---

## 方式一：使用 OpenStreetMap 数据（推荐快速开始）

### 1. 运行导入脚本

```bash
cd tools
python import_cdut_gis.py
```

脚本会：
- 从 OpenStreetMap 提取成都理工大学主校区（二仙桥东三路1号）范围内的 POI、建筑、路网
- 生成 `sql/manual/cdut_gis_import.sql`
- 生成 `sql/manual/cdut_pgrouting_topology.sql`

### 2. 执行 SQL

**Docker 环境：**
```bash
docker exec -i cdut_db psql -U postgres -d cdut_db < sql/manual/cdut_gis_import.sql
docker exec -i cdut_db psql -U postgres -d cdut_db < sql/manual/cdut_pgrouting_topology.sql
```

**本地 PostgreSQL：**
```bash
psql -U postgres -d cdut_db -f sql/manual/cdut_gis_import.sql
psql -U postgres -d cdut_db -f sql/manual/cdut_pgrouting_topology.sql
```

### 3. 重启后端

```bash
docker restart cdut_backend
# 或本地运行: mvn spring-boot:run
```

---

## 方式二：使用学校官方 Shapefile

若您有成都理工大学地理信息中心或相关部门提供的校园 GIS 数据（Shapefile），可按以下步骤导入。

### 数据要求

| 表名 | 几何类型 | 坐标系 | 必需字段 |
|------|----------|--------|----------|
| cdut_point | Point | WGS84 (4326) | name, geom |
| cdut_polygon | MultiPolygon | WGS84 (4326) | name, geom |
| cdut_road | MultiLineString | Web Mercator (3857) | geom |

### 使用 ogr2ogr 导入

```bash
# 1. POI 点
ogr2ogr -f PostgreSQL "PG:dbname=cdut_db user=postgres password=你的密码" \
  -nln cdut_point -append -progress \
  -sql "SELECT name, geom FROM poi" \
  point.shp

# 2. 建筑面
ogr2ogr -f PostgreSQL "PG:dbname=cdut_db user=postgres password=你的密码" \
  -nln cdut_polygon -append -progress \
  -sql "SELECT name, geom FROM building" \
  building.shp

# 3. 路网（需为 3857，若为 4326 请先转换）
ogr2ogr -f PostgreSQL "PG:dbname=cdut_db user=postgres password=你的密码" \
  -nln cdut_road -append -progress \
  -t_srs EPSG:3857 \
  road.shp
```

### 导入后创建路径规划拓扑

```bash
psql -U postgres -d cdut_db -f sql/cdut_pgrouting_topology.sql
```

---

## 方式三：使用 GeoJSON

若有 GeoJSON 格式数据，可先转换为 SQL 或使用 `ogr2ogr`：

```bash
ogr2ogr -f PostgreSQL "PG:dbname=cdut_db" -nln cdut_point -append points.geojson
```

---

## 公交线路 (cdut_gongjiao)

公交线路需单独准备，几何为 **MultiLineString 3857**。可联系学校后勤或交通管理部门获取校园巴士路线矢量数据。

表结构：
- `id`, `geom` (MultiLineString 3857), `name`, `stops`, `schedule`

---

## 常见问题

**Q: 路径规划不工作？**  
A: 确认已执行 `cdut_pgrouting_topology.sql`，且 `cdut_road_noded` 表有数据。

**Q: 地图上 POI 位置偏移？**  
A: 检查坐标系是否为 WGS84 (EPSG:4326)。若为 GCJ-02（高德/腾讯），需先转换。

**Q: OSM 数据不完整？**  
A: 可到 [OpenStreetMap](https://www.openstreetmap.org) 编辑补充成都理工大学校园数据，或使用学校官方数据。
