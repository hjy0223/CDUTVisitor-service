@echo off
chcp 65001 >nul
echo ========================================
echo  启动数据库 + 后端（仅此两项，前端已用 npm run serve）
echo ========================================
echo.

set "DOCKER=C:\Program Files\Docker\Docker\resources\bin\docker.exe"
if not exist "%DOCKER%" (
    where docker >nul 2>nul && set "DOCKER=docker" || (
        echo [错误] 未检测到 Docker
        goto :fail
    )
)

echo [1/2] 启动数据库和后端...
"%DOCKER%" compose up -d db backend

if %errorlevel% neq 0 (
    echo.
    echo [错误] 启动失败。请确保 Docker Desktop 已启动（托盘图标为绿色）
    echo.
    echo 若提示 "Docker Desktop is unable to start"：
    echo   1. 重启电脑后重试
    echo   2. 或参考 docs\WSL_FAST_INSTALL.md 安装/更新 WSL2
    goto :fail
)

echo.
echo [2/2] 等待服务就绪（约 20 秒）...
timeout /t 20 /nobreak >nul

echo.
echo ========================================
echo  启动完成！
echo ========================================
echo  数据库: localhost:5433 (PostgreSQL)
echo  后端:   http://localhost:8081/cdutvisitor
echo  Swagger: http://localhost:8081/cdutvisitor/swagger-ui.html
echo ========================================
echo.
goto :eof

:fail
pause
exit /b 1
