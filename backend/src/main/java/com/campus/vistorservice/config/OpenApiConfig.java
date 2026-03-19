package com.campus.vistorservice.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI customOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("成都理工大学智慧校园导览系统 API")
                        .version("1.0")
                        .description("校园地图、POI 查询、路径规划、失物招领等接口文档")
                        .contact(new Contact()
                                .name("CDUTVisitor-Service")
                                .url("https://www.cdut.edu.cn")));
    }
}
