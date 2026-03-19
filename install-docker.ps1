# Docker Desktop 安装脚本
# 请以管理员身份运行 PowerShell，然后执行: .\install-docker.ps1

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Docker Desktop 安装" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 检查是否已安装
if (Test-Path "C:\Program Files\Docker\Docker\Docker Desktop.exe") {
    Write-Host "[已安装] Docker Desktop 已存在" -ForegroundColor Green
    Write-Host "请从开始菜单启动 Docker Desktop，等待引擎就绪后运行 start.bat" -ForegroundColor Yellow
    exit 0
}

Write-Host "[1/2] 正在通过 winget 安装 Docker Desktop (约 594 MB)..." -ForegroundColor Yellow
Write-Host "      请耐心等待，下载完成后会自动安装" -ForegroundColor Gray
Write-Host ""

winget install Docker.DockerDesktop --accept-package-agreements --accept-source-agreements

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "[2/2] 安装完成！" -ForegroundColor Green
    Write-Host ""
    Write-Host "下一步:" -ForegroundColor Cyan
    Write-Host "  1. 从开始菜单启动 Docker Desktop" -ForegroundColor White
    Write-Host "  2. 首次启动需接受服务协议 (Accept)" -ForegroundColor White
    Write-Host "  3. 等待 Docker 引擎就绪 (托盘图标变绿)" -ForegroundColor White
    Write-Host "  4. 双击 start.bat 启动项目" -ForegroundColor White
    Write-Host ""
    Write-Host "若提示需要重启，请重启电脑后再启动 Docker Desktop" -ForegroundColor Yellow
} else {
    Write-Host ""
    Write-Host "[失败] 安装未成功" -ForegroundColor Red
    Write-Host "可尝试手动下载: https://www.docker.com/products/docker-desktop/" -ForegroundColor Yellow
}
