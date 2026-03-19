package com.campus.vistorservice.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 管理员认证接口（密码由环境变量 ADMIN_PASSWORD 配置，生产环境必须修改）
 */
@RestController
@RequestMapping("/admin")
public class AdminAuthController {

    @Value("${admin.password:123456}")
    private String adminPassword;

    /** 简单内存 token 存储，生产环境建议用 Redis */
    private static final Map<String, Long> TOKEN_STORE = new ConcurrentHashMap<>();
    private static final long TOKEN_EXPIRE_MS = 24 * 60 * 60 * 1000; // 24 小时

    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody Map<String, String> body) {
        String password = body != null ? body.get("password") : null;
        if (adminPassword != null && adminPassword.equals(password)) {
            String token = UUID.randomUUID().toString();
            TOKEN_STORE.put(token, System.currentTimeMillis());
            return Map.of("success", true, "token", token);
        }
        return Map.of("success", false, "message", "密码错误");
    }

    public static boolean validateToken(String token) {
        if (token == null || token.isEmpty()) return false;
        Long ts = TOKEN_STORE.get(token);
        if (ts == null) return false;
        if (System.currentTimeMillis() - ts > TOKEN_EXPIRE_MS) {
            TOKEN_STORE.remove(token);
            return false;
        }
        return true;
    }
}
