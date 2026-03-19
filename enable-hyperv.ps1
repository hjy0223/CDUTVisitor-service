# 将 Docker Desktop 切换为 Hyper-V 后端（无需 WSL）
# 请以管理员身份运行 PowerShell，然后执行: .\enable-hyperv.ps1

$ErrorActionPreference = "Stop"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Docker 切换为 Hyper-V 后端" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 1. 启用 Hyper-V
Write-Host "[1/3] 检查并启用 Hyper-V..." -ForegroundColor Yellow
try {
    $hyperV = Get-WindowsOptionalFeature -Online -FeatureName Microsoft-Hyper-V -ErrorAction Stop
    if ($hyperV.State -eq "Enabled") {
        Write-Host "      Hyper-V 已启用" -ForegroundColor Green
    } else {
        Write-Host "      正在启用 Hyper-V..." -ForegroundColor Yellow
        Enable-WindowsOptionalFeature -Online -FeatureName Microsoft-Hyper-V -All -NoRestart | Out-Null
        Write-Host "      已启用，请稍后重启电脑" -ForegroundColor Green
    }
} catch {
    Write-Host "      失败: $_" -ForegroundColor Red
    Write-Host "      请手动: Win+R -> optionalfeatures -> 勾选 Hyper-V" -ForegroundColor Yellow
    exit 1
}

# 2. 关闭 Docker Desktop
Write-Host ""
Write-Host "[2/3] 关闭 Docker Desktop..." -ForegroundColor Yellow
Get-Process | Where-Object { $_.Name -match "Docker" } | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 3
Write-Host "      已关闭" -ForegroundColor Green

# 3. 修改 Docker 配置
Write-Host ""
Write-Host "[3/3] 修改 Docker 配置..." -ForegroundColor Yellow
$settingsStorePath = "$env:APPDATA\Docker\settings-store.json"
$settingsPath = "$env:APPDATA\Docker\settings.json"

if (Test-Path $settingsStorePath) {
    $json = Get-Content $settingsStorePath -Raw | ConvertFrom-Json
    $json | Add-Member -NotePropertyName "wslEngineEnabled" -NotePropertyValue $false -Force
    $json.wslEngineEnabled = $false
    $json | ConvertTo-Json -Depth 10 | Set-Content $settingsStorePath -Encoding UTF8 -NoNewline
    Write-Host '      已设置 wslEngineEnabled = false' -ForegroundColor Green
} else {
    Write-Host '      未找到 settings-store.json' -ForegroundColor Yellow
}

# 创建/更新 settings.json
$settingsObj = @{ wslEngineEnabled = $false }
if (Test-Path $settingsPath) {
    $settingsObj = Get-Content $settingsPath -Raw | ConvertFrom-Json
}
$settingsObj.wslEngineEnabled = $false
$settingsObj | ConvertTo-Json -Depth 10 | Set-Content $settingsPath -Encoding UTF8 -NoNewline
Write-Host '      已设置 settings.json' -ForegroundColor Green

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  完成！" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "下一步:" -ForegroundColor Cyan
Write-Host "  1. 若刚启用 Hyper-V，请重启电脑" -ForegroundColor White
Write-Host "  2. 启动 Docker Desktop" -ForegroundColor White
Write-Host "  3. 引擎就绪后，双击 start.bat" -ForegroundColor White
Write-Host ""
