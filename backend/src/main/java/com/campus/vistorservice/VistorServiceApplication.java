package com.campus.vistorservice;

import org.mybatis.spring.annotation.MapperScan;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cache.annotation.EnableCaching;

@MapperScan("com.campus.vistorservice.dao")
@SpringBootApplication
@EnableCaching
public class VistorServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(VistorServiceApplication.class, args);
    }

}
