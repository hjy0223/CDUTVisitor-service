#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
成都理工大学 GIS 数据导入工具
从 OpenStreetMap 提取校园数据，生成 PostgreSQL/PostGIS 导入脚本

使用前请安装: pip install requests
运行: python import_cdut_gis.py
"""

import json
import math
import os
import sys
import time
import urllib.request
import urllib.parse

OVERPASS_MAX_RETRIES = 3
OVERPASS_RETRY_DELAY = 5

# 成都理工大学主校区边界框 (二仙桥东三路1号附近)
# 中心约 30.674°N, 104.089°E
CDUT_BBOX = (104.065, 30.655, 104.115, 30.695)  # minlon, minlat, maxlon, maxlat

OVERPASS_URL = "https://overpass-api.de/api/interpreter"


def wgs84_to_web_mercator(lon, lat):
    """WGS84 转 Web Mercator (EPSG:3857)"""
    x = lon * 20037508.34 / 180
    y = math.log(math.tan((90 + lat) * math.pi / 360)) / (math.pi / 180) * 20037508.34 / 180
    return x, y


def point_to_ewkt_4326(lon, lat):
    return f"SRID=4326;POINT({lon} {lat})"


def point_to_ewkt_3857(lon, lat):
    x, y = wgs84_to_web_mercator(lon, lat)
    return f"SRID=3857;POINT({x} {y})"


def line_to_ewkt_3857(coords):
    """单条线坐标列表转 MultiLineString 3857 EWKT（用于 cdut_road）"""
    pts = ", ".join(f"{wgs84_to_web_mercator(lon, lat)[0]} {wgs84_to_web_mercator(lon, lat)[1]}" for lon, lat in coords)
    return f"SRID=3857;MULTILINESTRING(({pts}))"


def multiline_to_ewkt_3857(lines):
    """多条线坐标列表转 MultiLineString 3857 EWKT（用于 cdut_gongjiao）"""
    parts = []
    for coords in lines:
        pts = ", ".join(f"{wgs84_to_web_mercator(lon, lat)[0]} {wgs84_to_web_mercator(lon, lat)[1]}" for lon, lat in coords)
        parts.append(f"({pts})")
    return f"SRID=3857;MULTILINESTRING({','.join(parts)})"


def polygon_to_ewkt_4326(ring):
    """闭合环转 MultiPolygon 4326 EWKT"""
    pts = ", ".join(f"{lon} {lat}" for lon, lat in ring)
    return f"SRID=4326;MULTIPOLYGON((({pts})))"


def fetch_overpass(query, label=""):
    """请求 Overpass API，失败时重试最多 OVERPASS_MAX_RETRIES 次，仍失败则返回空数据"""
    last_error = None
    for attempt in range(1, OVERPASS_MAX_RETRIES + 1):
        data = urllib.parse.urlencode({"data": query}).encode()
        req = urllib.request.Request(OVERPASS_URL, data=data, method="POST")
        req.add_header("Content-Type", "application/x-www-form-urlencoded")
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                return json.loads(resp.read().decode())
        except Exception as e:
            last_error = e
            if attempt < OVERPASS_MAX_RETRIES:
                prefix = f"[{label}] " if label else ""
                print(f"      {prefix}第 {attempt} 次失败: {e}，{OVERPASS_RETRY_DELAY}s 后重试...")
                time.sleep(OVERPASS_RETRY_DELAY)
            else:
                prefix = f"[{label}] " if label else ""
                print(f"      {prefix}重试 {OVERPASS_MAX_RETRIES} 次后仍失败: {last_error}")
                print("      返回空数据，不注入占位数据")
                return {"elements": []}


def build_poi_query(bbox):
    """POI 点：amenity, building, shop, tourism 节点"""
    minlon, minlat, maxlon, maxlat = bbox
    return f"""
[out:json][timeout:90];
(
  node["amenity"]({minlat},{minlon},{maxlat},{maxlon});
  node["building"]({minlat},{minlon},{maxlat},{maxlon});
  node["shop"]({minlat},{minlon},{maxlat},{maxlon});
  node["tourism"]({minlat},{minlon},{maxlat},{maxlon});
);
out body;
"""


def build_building_query(bbox):
    """建筑：building way"""
    minlon, minlat, maxlon, maxlat = bbox
    return f"""
[out:json][timeout:90];
way["building"]({minlat},{minlon},{maxlat},{maxlon});
out body;
>;
out skel qt;
"""


def build_road_query(bbox):
    """道路：highway way"""
    minlon, minlat, maxlon, maxlat = bbox
    return f"""
[out:json][timeout:90];
way["highway"~"^(primary|secondary|tertiary|residential|unclassified|service|footway|path|pedestrian)$"]({minlat},{minlon},{maxlat},{maxlon});
out body;
>;
out skel qt;
"""


def build_bus_query(bbox):
    """公交：route=bus 的 relation"""
    minlon, minlat, maxlon, maxlat = bbox
    return f"""
[out:json][timeout:90];
relation["route"="bus"]({minlat},{minlon},{maxlat},{maxlon});
out body;
>;
out skel qt;
"""


def extract_points(elements, nodes_dict):
    """从 OSM 元素提取 POI 点"""
    points = []
    for elem in elements:
        if elem.get("type") != "node":
            continue
        lat = elem.get("lat")
        lon = elem.get("lon")
        tags = elem.get("tags", {})
        if not tags or not lat or not lon:
            continue
        name = tags.get("name:zh") or tags.get("name") or ""
        if not name:
            amenity = tags.get("amenity", "")
            building = tags.get("building", "")
            shop = tags.get("shop", "")
            tourism = tags.get("tourism", "")
            name = amenity or building or shop or tourism or "未命名"
        # 过滤明显非校园的
        if "银行" in name or "超市" in name and "校园" not in name:
            continue
        points.append((name[:20], lon, lat))
        nodes_dict[elem["id"]] = (lon, lat)
    return points


def extract_buildings(elements, nodes_dict):
    """从 OSM way 提取建筑多边形"""
    buildings = []
    for elem in elements:
        if elem.get("type") != "way":
            continue
        tags = elem.get("tags", {})
        if tags.get("building") in ("no", "false", "0") or "building" not in tags:
            continue
        nds = elem.get("nodes", [])
        if len(nds) < 3:
            continue
        coords = []
        for nid in nds:
            if nid in nodes_dict:
                coords.append(nodes_dict[nid])
            else:
                break
        if len(coords) < 3:
            continue
        if coords[0] != coords[-1]:
            coords.append(coords[0])
        name = tags.get("name:zh") or tags.get("name") or "建筑"
        buildings.append((name[:21], coords))
    return buildings


def extract_roads(elements, nodes_dict):
    """从 OSM way 提取道路"""
    roads = []
    for elem in elements:
        if elem.get("type") != "way":
            continue
        tags = elem.get("tags", {})
        highway = tags.get("highway")
        if not highway:
            continue
        nds = elem.get("nodes", [])
        if len(nds) < 2:
            continue
        coords = []
        for nid in nds:
            if nid in nodes_dict:
                coords.append(nodes_dict[nid])
            else:
                break
        if len(coords) < 2:
            continue
        roads.append(coords)
    return roads


def extract_bus(elements, nodes_dict):
    """从 OSM relation[route=bus] 提取公交线路几何（MultiLineString 坐标列表）"""
    bus_lines = []
    elem_by_id = {e["id"]: e for e in elements}
    for elem in elements:
        if elem.get("type") != "relation":
            continue
        tags = elem.get("tags", {})
        if tags.get("route") != "bus":
            continue
        name = tags.get("name:zh") or tags.get("name") or "公交线路"
        members = elem.get("members", [])
        way_ids = [m["ref"] for m in members if m.get("type") == "way"]
        all_coords = []
        for wid in way_ids:
            way_elem = elem_by_id.get(wid)
            if not way_elem or way_elem.get("type") != "way":
                continue
            nds = way_elem.get("nodes", [])
            coords = []
            for nid in nds:
                if nid in nodes_dict:
                    coords.append(nodes_dict[nid])
            if len(coords) >= 2:
                all_coords.append(coords)
        if all_coords:
            bus_lines.append((name[:80], all_coords))
    return bus_lines


def _build_nodes_dict(elements):
    """从 OSM 元素列表构建节点 ID -> (lon, lat) 映射"""
    nodes_dict = {}
    for elem in elements:
        if elem.get("type") == "node" and "lat" in elem and "lon" in elem:
            nodes_dict[elem["id"]] = (elem["lon"], elem["lat"])
    return nodes_dict


def main():
    print("=" * 50)
    print("成都理工大学 GIS 数据导入工具")
    print("=" * 50)
    print(f"提取范围: {CDUT_BBOX}")
    print("分层请求 OpenStreetMap Overpass API...")

    # POI
    print("\n[1/4] 请求 POI...")
    poi_data = fetch_overpass(build_poi_query(CDUT_BBOX), label="POI")
    poi_nodes = _build_nodes_dict(poi_data.get("elements", []))
    points = extract_points(poi_data.get("elements", []), poi_nodes)
    print(f"      抓到 {len(points)} 个 POI")

    # 建筑
    print("\n[2/4] 请求建筑...")
    building_data = fetch_overpass(build_building_query(CDUT_BBOX), label="建筑")
    building_nodes = _build_nodes_dict(building_data.get("elements", []))
    buildings = extract_buildings(building_data.get("elements", []), building_nodes)
    print(f"      抓到 {len(buildings)} 栋建筑")

    # 道路
    print("\n[3/4] 请求道路...")
    road_data = fetch_overpass(build_road_query(CDUT_BBOX), label="道路")
    road_nodes = _build_nodes_dict(road_data.get("elements", []))
    roads = extract_roads(road_data.get("elements", []), road_nodes)
    print(f"      抓到 {len(roads)} 条道路")

    # 公交
    print("\n[4/4] 请求公交...")
    bus_data = fetch_overpass(build_bus_query(CDUT_BBOX), label="公交")
    bus_nodes = _build_nodes_dict(bus_data.get("elements", []))
    bus_lines = extract_bus(bus_data.get("elements", []), bus_nodes)
    print(f"      抓到 {len(bus_lines)} 条公交")

    print(f"\n汇总: {len(points)} 个 POI, {len(buildings)} 栋建筑, {len(roads)} 条道路, {len(bus_lines)} 条公交")

    # 生成 SQL（放入 manual 目录，避免 Docker 初始化时自动执行）
    sql_dir = os.path.join(os.path.dirname(__file__), "..", "sql", "manual")
    os.makedirs(sql_dir, exist_ok=True)
    out_path = os.path.join(sql_dir, "cdut_gis_import.sql")

    with open(out_path, "w", encoding="utf-8") as f:
        f.write("-- 成都理工大学 GIS 数据 (由 import_cdut_gis.py 从 OSM 生成)\n")
        f.write("-- 请先执行 01_schema.sql，再执行本文件，最后执行 pgrouting 拓扑脚本\n\n")

        f.write("-- 清空 GIS 表（拓扑表由 cdut_pgrouting_topology.sql 重建）\n")
        f.write("TRUNCATE cdut_point, cdut_polygon, cdut_road, cdut_gongjiao CASCADE;\n\n")

        f.write("-- cdut_point (POI)\n")
        for i, (name, lon, lat) in enumerate(points, 1):
            name_esc = name.replace("'", "''")
            ewkt = point_to_ewkt_4326(lon, lat)
            f.write(f"INSERT INTO cdut_point (gid, fid, name, geom) VALUES ({i}, {100 + i}, '{name_esc}', ST_GeomFromEWKT('{ewkt}'));\n")

        f.write("\n-- cdut_polygon (建筑)\n")
        for i, (name, ring) in enumerate(buildings, 1):
            name_esc = name.replace("'", "''")
            ewkt = polygon_to_ewkt_4326(ring)
            f.write(f"INSERT INTO cdut_polygon (gid, fid, dn, name, layer, path, geom) VALUES ({i}, {i}, 1, '{name_esc}', 'cdutbuilding', 'cdutshp/cdutbuilding.shp', ST_GeomFromEWKT('{ewkt}'));\n")

        f.write("\n-- cdut_road (路网, 3857)\n")
        for i, coords in enumerate(roads, 1):
            ewkt = line_to_ewkt_3857(coords)
            f.write(f"INSERT INTO cdut_road (gid, fid, geom) VALUES ({i}, {i}, ST_GeomFromEWKT('{ewkt}'));\n")

        f.write("\n-- cdut_gongjiao (公交)\n")
        if bus_lines:
            for i, (name, lines) in enumerate(bus_lines, 1):
                name_esc = name.replace("'", "''")
                ewkt = multiline_to_ewkt_3857(lines)
                f.write(f"INSERT INTO cdut_gongjiao (id, name, geom) VALUES ({i}, '{name_esc}', ST_GeomFromEWKT('{ewkt}'));\n")
        else:
            f.write("-- OSM 无公交数据，表为空\n")

    print(f"\n已生成: {out_path}")

    # 生成 pgrouting 拓扑脚本
    topo_path = os.path.join(sql_dir, "cdut_pgrouting_topology.sql")
    with open(topo_path, "w", encoding="utf-8") as f:
        f.write("-- pgRouting 拓扑创建 (路径规划依赖)\n")
        f.write("-- 在导入 cdut_gis_import.sql 后执行本文件\n\n")
        f.write("DROP TABLE IF EXISTS cdut_road_noded CASCADE;\n")
        f.write("DROP TABLE IF EXISTS cdut_road_noded_vertices_pgr CASCADE;\n\n")
        f.write("-- 将 cdut_road 的 MultiLineString 拆成单段，创建 noded 表\n")
        f.write("CREATE TABLE cdut_road_noded AS\n")
        f.write("SELECT\n")
        f.write("  row_number() over () as id,\n")
        f.write("  geom,\n")
        f.write("  0::int as source,\n")
        f.write("  0::int as target,\n")
        f.write("  ST_Length(geom)::double precision as length\n")
        f.write("FROM (\n")
        f.write("  SELECT (ST_Dump(ST_LineMerge(geom))).geom as geom FROM cdut_road\n")
        f.write(") sub;\n\n")
        f.write("-- 创建拓扑（填充 source/target，生成 cdut_road_noded_vertices_pgr）\n")
        f.write("SELECT pgr_createTopology('cdut_road_noded', 0.001, 'geom', 'id');\n")


    print(f"已生成: {topo_path}")
    print("\n使用步骤:")
    print("  1. 执行 sql/01_schema.sql (若尚未执行)")
    print("  2. 执行 sql/manual/cdut_gis_import.sql")
    print("  3. 执行 sql/manual/cdut_pgrouting_topology.sql")
    print("  4. 重启后端服务")
    print("\n若您有成都理工大学官方 Shapefile，可使用 ogr2ogr 导入:")
    print("  ogr2ogr -f PostgreSQL PG:dbname=cdut_db -nln cdut_point -append point.shp")
    print("  ogr2ogr -f PostgreSQL PG:dbname=cdut_db -nln cdut_polygon -append building.shp")
    print("  ogr2ogr -f PostgreSQL PG:dbname=cdut_db -nln cdut_road -append road.shp")


if __name__ == "__main__":
    main()
