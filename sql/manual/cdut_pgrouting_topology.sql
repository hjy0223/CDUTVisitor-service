-- pgRouting 拓扑创建 (路径规划依赖)
-- 在导入 cdut_gis_import.sql 后执行本文件

DROP TABLE IF EXISTS cdut_road_noded CASCADE;
DROP TABLE IF EXISTS cdut_road_noded_vertices_pgr CASCADE;

-- 将 cdut_road 的 MultiLineString 拆成单段，创建 noded 表
CREATE TABLE cdut_road_noded AS
SELECT
  row_number() over () as id,
  geom,
  0::int as source,
  0::int as target,
  ST_Length(geom)::double precision as length
FROM (
  SELECT (ST_Dump(ST_LineMerge(geom))).geom as geom FROM cdut_road
) sub;

-- 创建拓扑（填充 source/target，生成 cdut_road_noded_vertices_pgr）
SELECT pgr_createTopology('cdut_road_noded', 0.001, 'geom', 'id');
