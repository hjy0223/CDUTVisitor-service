package com.campus.vistorservice.controller;

import com.alibaba.fastjson.JSONObject;
import com.campus.vistorservice.service.BusRouteService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/bus")
public class BusRouteController {

    @Autowired
    private BusRouteService busRouteService;

    @GetMapping("/all")
    public JSONObject getAllBusRoutes() {
        return busRouteService.getAllBusRoutesGeoJSON();
    }
}