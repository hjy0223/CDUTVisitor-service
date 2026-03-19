@echo off
chcp 65001 >nul
echo ========================================
echo  成都理工大学智慧校园导览系统 - Docker 一键启动
echo ========================================
echo.

set "DOCKER=C:\Program Files\Docker\Docker\resources\bin\docker.exe"
if not exist "%DOCKER%" (
    where docker >nul 2>nul && set "DOCKER=docker" || (
        echo [错误] 未检测到 Docker，请先安装 Docker Desktop
        echo   https://www.docker.com/products/docker-desktop/
        pause
        exit /b 1
    )
)

echo [检查] 请确保 Docker Desktop 已启动且引擎就绪（托盘图标为绿色）
echo.
cd /d "%~dp0"
echo [1/2] 启动容器...
"%DOCKER%" compose up -d

if %errorlevel% neq 0 (
    echo.
    echo [错误] 启动失败。请检查：
    echo   1. Docker Desktop 是否已完全启动（托盘图标为绿色）
    echo   2. 若提示 "Docker Desktop is unable to start"，请重启电脑后重试
    pause
    exit /b 1
)

echo.
echo [2/2] 等待服务就绪...
timeout /t 15 /nobreak >nul

echo.
echo ========================================
echo  启动完成！
echo ========================================
echo  前端: http://localhost
echo  后端: http://localhost:8081
echo ========================================
echo.
pause
