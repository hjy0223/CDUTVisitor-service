-- ==========================================
-- 1. 初始化插件 (必须最先执行)
-- ==========================================
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgrouting;

-- ==========================================
-- 2. 清理旧表 (防止冲突)
-- ==========================================
DROP TABLE IF EXISTS public.sys_suggestion CASCADE;
DROP TABLE IF EXISTS public.sys_lost_found CASCADE;
DROP TABLE IF EXISTS public.cdut_gongjiao CASCADE;
DROP TABLE IF EXISTS public.cdut_point CASCADE;
DROP TABLE IF EXISTS public.cdut_polygon CASCADE;
DROP TABLE IF EXISTS public.cdut_road CASCADE;
DROP TABLE IF EXISTS public.cdut_road_noded CASCADE;
DROP TABLE IF EXISTS public.cdut_road_noded_vertices_pgr CASCADE;

-- ==========================================
-- 3. 创建业务表：建议反馈 (sys_suggestion)
-- 🔥 修复：显式创建序列，确保 ID 自增
-- ==========================================
DROP SEQUENCE IF EXISTS sys_suggestion_id_seq;
CREATE SEQUENCE sys_suggestion_id_seq;

CREATE TABLE public.sys_suggestion (
                                       id integer NOT NULL DEFAULT nextval('sys_suggestion_id_seq'),
                                       visitor_name character varying(255) DEFAULT '游客',
                                       content text,
                                       create_time timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
                                       CONSTRAINT sys_suggestion_pkey PRIMARY KEY (id)
);

-- ==========================================
-- 4. 创建业务表：失物招领 (sys_lost_found)
-- 🔥 修复：显式创建序列，坐标系为 3857
-- ==========================================
DROP SEQUENCE IF EXISTS sys_lost_found_id_seq;
CREATE SEQUENCE sys_lost_found_id_seq;

CREATE TABLE public.sys_lost_found (
                                       id integer NOT NULL DEFAULT nextval('sys_lost_found_id_seq'),
                                       item_name character varying(255),
                                       description text,
                                       contact character varying(255),
                                       lost_type character varying(50),
                                       status integer DEFAULT 0,
                                       visitor_name character varying(255) DEFAULT '游客',
                                       create_time timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
                                       geom geometry(Point, 3857), -- 注意：这里是米坐标
                                       CONSTRAINT sys_lost_found_pkey PRIMARY KEY (id)
);
CREATE INDEX sys_lost_found_geom_idx ON public.sys_lost_found USING gist (geom);

-- ==========================================
-- 5. GIS 表：公交路线 (cdut_gongjiao)
-- ==========================================
CREATE TABLE public.cdut_gongjiao (
                                     id bigint NOT NULL,
                                     geom geometry(MultiLineString, 3857),
                                     name character varying(80),
                                     stops character varying(254),
                                     schedule character varying(100),
                                     CONSTRAINT cdut_gongjiao_pkey PRIMARY KEY (id)
);
CREATE INDEX sidx_cdut_gongjiao_geom ON public.cdut_gongjiao USING gist (geom);

-- ==========================================
-- 6. GIS 表：兴趣点 (cdut_point)
-- ==========================================
DROP SEQUENCE IF EXISTS cdut_point_gid_seq;
CREATE SEQUENCE cdut_point_gid_seq;

CREATE TABLE public.cdut_point (
                                  gid integer NOT NULL DEFAULT nextval('cdut_point_gid_seq'),
                                  fid numeric,
                                  name character varying(20),
                                  geom geometry(Point, 4326), -- 注意：这里是经纬度
                                  CONSTRAINT cdut_point_pkey PRIMARY KEY (gid)
);
CREATE INDEX cdut_point_geom_idx ON public.cdut_point USING gist (geom);

-- ==========================================
-- 7. GIS 表：建筑物/区域 (cdut_polygon)
-- ==========================================
DROP SEQUENCE IF EXISTS cdut_polygon_gid_seq;
CREATE SEQUENCE cdut_polygon_gid_seq;

CREATE TABLE public.cdut_polygon (
                                    gid integer NOT NULL DEFAULT nextval('cdut_polygon_gid_seq'),
                                    fid numeric,
                                    dn numeric,
                                    name character varying(21),
                                    layer character varying(254),
                                    path character varying(254),
                                    geom geometry(MultiPolygon, 4326), -- 注意：这里是经纬度
                                    CONSTRAINT cdut_polygon_pkey PRIMARY KEY (gid)
);
CREATE INDEX cdut_polygon_geom_idx ON public.cdut_polygon USING gist (geom);

-- ==========================================
-- 8. GIS 表：原始路网 (cdut_road)
-- ==========================================
DROP SEQUENCE IF EXISTS cdut_road_gid_seq;
CREATE SEQUENCE cdut_road_gid_seq;

CREATE TABLE public.cdut_road (
                                 gid integer NOT NULL DEFAULT nextval('cdut_road_gid_seq'),
                                 fid numeric,
                                 geom geometry(MultiLineString, 3857),
                                 CONSTRAINT cdut_road_pkey PRIMARY KEY (gid)
);
CREATE INDEX cdut_road_geom_idx ON public.cdut_road USING gist (geom);

-- ==========================================
-- 9. 核心表：路径规划拓扑路网 (cdut_road_noded)
-- 🔥 这是路径规划的核心表，必须包含 source/target/length
-- ==========================================
DROP SEQUENCE IF EXISTS cdut_road_noded_id_seq;
CREATE SEQUENCE cdut_road_noded_id_seq;

CREATE TABLE public.cdut_road_noded (
                                       id integer NOT NULL DEFAULT nextval('cdut_road_noded_id_seq'),
                                       geom geometry,
                                       source integer,
                                       target integer,
                                       length double precision,
                                       CONSTRAINT cdut_road_noded_pkey PRIMARY KEY (id)
);
CREATE INDEX cdut_road_noded_geom_idx ON public.cdut_road_noded USING gist (geom);

-- ==========================================
-- 10. 核心表：路径规划顶点 (cdut_road_noded_vertices_pgr)
-- ==========================================
CREATE TABLE public.cdut_road_noded_vertices_pgr (
                                                    id bigint NOT NULL,
                                                    geom geometry,
                                                    CONSTRAINT cdut_road_noded_vertices_pgr_pkey PRIMARY KEY (id)
);
CREATE INDEX cdut_road_noded_vertices_pgr_geom_idx ON public.cdut_road_noded_vertices_pgr USING gist (geom);