package com.campus.vistorservice.service.impl;

import com.alibaba.fastjson.JSON;
import com.alibaba.fastjson.JSONObject;
import com.campus.vistorservice.dao.BusRouteMapper;
import com.campus.vistorservice.model.BusRoute;
import com.campus.vistorservice.service.BusRouteService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
public class BusRouteServiceImpl implements BusRouteService {

    @Autowired
    private BusRouteMapper busRouteMapper;

    @Override
    @Cacheable(value = "busRoutes", unless = "#result == null")
    public JSONObject getAllBusRoutesGeoJSON() {
        List<BusRoute> routes = busRouteMapper.findAll();
        JSONObject featureCollection = new JSONObject();
        featureCollection.put("type", "FeatureCollection");
        List<JSONObject> features = new ArrayList<>();
        for (BusRoute route : routes) {
            JSONObject feature = new JSONObject();
            feature.put("type", "Feature");
            JSONObject properties = new JSONObject();
            properties.put("id", route.getId());
            properties.put("name", route.getName());
            properties.put("stops", route.getStops());
            properties.put("schedule", route.getSchedule());
            feature.put("properties", properties);
            if (route.getGeometry() != null) {
                feature.put("geometry", JSON.parse(route.getGeometry()));
            }
            features.add(feature);
        }
        featureCollection.put("features", features);
        return featureCollection;
    }
}
