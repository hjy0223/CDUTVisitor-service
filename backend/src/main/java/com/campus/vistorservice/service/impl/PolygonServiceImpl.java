package com.campus.vistorservice.service.impl;

import com.campus.vistorservice.dao.PolygonMapper;
import com.campus.vistorservice.model.PolygonModel;
import com.campus.vistorservice.service.PolygonService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class PolygonServiceImpl implements PolygonService {

    @Autowired
    private PolygonMapper polygonMapper;

    @Override
    public PolygonModel getPolygonByGid(Integer gid) {
        return polygonMapper.selectPolygonByGid(gid);
    }

    @Override
    @Cacheable(value = "polygons", key = "'all'", unless = "#result == null || #result.isEmpty()")
    public List<PolygonModel> getAllPolygons() {
        return polygonMapper.selectAllPolygons();
    }

    @Override
    @Cacheable(value = "polygons", key = "#name", unless = "#result == null || #result.isEmpty()")
    public List<PolygonModel> searchByName(String name) {
        return polygonMapper.searchPolygonsByName(name);
    }

}