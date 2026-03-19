package com.campus.vistorservice.controller;

import com.alibaba.fastjson.JSONObject;
import com.campus.vistorservice.dao.RouteMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/route")
public class RouteController {

    private static final Logger log = LoggerFactory.getLogger(RouteController.class);

    @Autowired
    private RouteMapper routeMapper;

    @GetMapping("/plan")
    public JSONObject planRoute(@RequestParam double startLat, @RequestParam double startLng,
                                @RequestParam double endLat, @RequestParam double endLng) {
        try {
            log.debug("收到规划请求: Start({},{}) End({},{})", startLat, startLng, endLat, endLng);

            Integer startNode = routeMapper.findNearestNode(startLng, startLat);
            Integer endNode = routeMapper.findNearestNode(endLng, endLat);

            log.debug("找到的节点ID: StartNode={}, EndNode={}", startNode, endNode);

            if (startNode == null || endNode == null) {
                log.debug("找不到附近的道路节点");
                return null;
            }

            if (startNode.equals(endNode)) {
                log.debug("起点和终点吸附到了同一个路口");
                return null;
            }

            String geoJsonStr = routeMapper.shortestPath(startNode, endNode);

            if (geoJsonStr == null) return null;

            JSONObject geometry = JSONObject.parseObject(geoJsonStr);
            JSONObject feature = new JSONObject();
            feature.put("type", "Feature");
            feature.put("properties", new JSONObject());
            feature.put("geometry", geometry);

            return feature;

        } catch (Exception e) {
            log.error("路径规划异常", e);
            return null;
        }
    }
}