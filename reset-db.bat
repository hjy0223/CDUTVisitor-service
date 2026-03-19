@echo off
chcp 65001 >nul
echo ========================================
echo  重置数据库（清空并重新加载数据）
echo ========================================
echo.
echo 将删除现有数据库卷并重新初始化，数据将恢复为初始状态。
echo.
pause

set "DOCKER=C:\Program Files\Docker\Docker\resources\bin\docker.exe"
cd /d "%~dp0"

echo [1/2] 停止并删除容器及数据库卷...
"%DOCKER%" compose down -v

echo.
echo [2/2] 重新启动（将自动执行 sql 初始化脚本）...
"%DOCKER%" compose up -d

echo.
echo 等待数据库初始化（约 30 秒）...
timeout /t 30 /nobreak >nul

echo.
echo ========================================
echo  重置完成！
echo  前端: http://localhost
echo  后端: http://localhost:8081
echo ========================================
pause
