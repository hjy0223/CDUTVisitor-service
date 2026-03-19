package com.campus.vistorservice.config;

import com.campus.vistorservice.controller.AdminAuthController;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * 管理员接口权限校验：/lost/delete、/suggestion/list 需携带有效 token
 */
@Component
public class AdminAuthInterceptor implements HandlerInterceptor {

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        String token = request.getHeader("X-Admin-Token");
        if (token == null) token = request.getParameter("token");
        if (AdminAuthController.validateToken(token)) {
            return true;
        }
        response.setStatus(401);
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write("{\"success\":false,\"message\":\"未授权，请先登录\"}");
        return false;
    }
}
