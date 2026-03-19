# 成都理工 OSM GIS 替换设计

**日期：** 2026-03-16

**目标：** 用 OpenStreetMap 与 Overpass API 的真实校园数据替换当前占位 GIS 与郑州遗留数据，使成都理工大学页面上的 POI、建筑、道路、路径规划尽可能落到真实校园范围内。

## 背景

当前系统已经出现两类问题：

1. 前端页面与时光机已切到成都理工大学视角，但数据库中的 POI、公交、路网曾长期保留郑州数据，导致左侧勾选“像没反应”，本质上是图层被画在别的城市。
2. 现有 `tools/import_cdut_gis.py` 在 OSM 抓取失败时会自动退回“核心 POI + 网格路网 + 占位公交”的假数据，短期可演示，但会直接造成点位、线路、路径规划结果失真。

本次设计明确选择纯 OSM 路线，不再允许自动注入伪造 GIS。

## 设计目标

- 统一数据来源为 OpenStreetMap / Overpass API
- 替换以下 GIS 表：
  - `cdut_point`
  - `cdut_polygon`
  - `cdut_road`
  - `cdut_road_noded`
  - `cdut_road_noded_vertices_pgr`
  - `cdut_gongjiao`
- 保证前端地图上的点、面、线与成都理工主校区范围一致
- 若 OSM 没有真实公交线路，则允许公交为空，但禁止再写入假线

## 数据范围

继续以成都理工主校区附近边界框为抓取范围：

- `104.065, 30.655, 104.115, 30.695`

该范围覆盖成都理工大学主校区及周边关键校园道路，能满足校园导览演示需求。

## 数据抓取策略

### 1. 分层抓取

不再使用单个大查询一次性抓取全部数据，改为按类型拆分：

- `POI`
- `building`
- `road / footway / path / pedestrian`
- `bus / route / public_transport`

### 2. 分批请求

每类查询单独请求 Overpass API：

- 任一类失败，不会拖垮整个导入流程
- 每类请求单独记录成功/失败
- 后续 SQL 只基于真实抓到的数据生成

### 3. 禁止自动伪造

必须去掉当前脚本中的以下降级逻辑：

- 自动补 6 个核心 POI
- 自动补网格路网
- 自动保留虚假公交注释或演示线

新的兜底策略是：

- 抓不到就为空
- 日志里明确说明哪一类失败
- 最终导入 SQL 只含真实抓到的数据

## 表级落库设计

### `cdut_point`

- 来源：OSM 节点型 POI
- 坐标系：`4326`
- 字段：`gid`, `fid`, `name`, `geom`

### `cdut_polygon`

- 来源：OSM `building` 面要素
- 坐标系：`4326`
- 字段保留现有表结构兼容前端搜索与展示

### `cdut_road`

- 来源：校园步行道、道路、服务路等
- 坐标系：`3857`
- 用于路径规划

### `cdut_road_noded` / `cdut_road_noded_vertices_pgr`

- 导入 `cdut_road` 后重建
- 继续由 `pgr_createTopology` 生成

### `cdut_gongjiao`

- 来源：OSM 中真实存在的公交/接驳线
- 坐标系：`3857`
- 若抓不到则允许为空
- 不再人工补虚假线路

## 脚本输出

脚本继续生成：

- `sql/manual/cdut_gis_import.sql`
- `sql/manual/cdut_pgrouting_topology.sql`

其中 `cdut_gis_import.sql` 将负责：

- 清空 GIS 主表
- 插入 OSM 真实 POI、建筑、道路
- 若有公交，则插入公交

`cdut_pgrouting_topology.sql` 将负责：

- 重建 `cdut_road_noded`
- 重建 `cdut_road_noded_vertices_pgr`

## 验收标准

### 必须满足

- `pointmodel/all` 返回成都理工范围内的坐标
- `polygonmodel/search` 命中结果落在成都理工范围内
- `route/plan` 不再跨城，路径在校园范围附近生成
- 左侧勾选 POI 与建筑后，地图上能在当前成都视图内看到对应要素

### 可以接受为空

- `bus/all`

如果 OSM 中没有成都理工校园公交的真实线路数据，允许为空，但必须明确告知，不得伪造。

## 风险与边界

- OSM 数据可能不完整，尤其是公交与部分建筑命名
- Overpass API 可能限流或超时，因此脚本必须具备分批重试与清晰日志
- 路网质量会直接影响路径规划效果，若校园小路在 OSM 中缺失，路径规划可能只能走外部道路或简化路径

## 结论

本设计选择“真实性优先”：

- 接受 OSM 数据不完整
- 不接受继续使用占位假数据

这能确保系统至少在空间位置上是成都理工大学真实校园，而不是“能显示但不可信”的伪 GIS。
