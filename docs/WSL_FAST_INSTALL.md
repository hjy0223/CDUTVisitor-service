# WSL 快速安装（解决下载慢）

若 `wsl --update` 下载太慢，可手动下载安装包：

## 方式一：GitHub 直接下载（推荐）

**x64 系统**（大多数电脑）下载：
- 直链：https://github.com/microsoft/WSL/releases/download/2.6.3/wsl.2.6.3.0.x64.msi
- 大小：约 236 MB

**国内加速镜像**（若 GitHub 慢）：
- https://ghproxy.com/https://github.com/microsoft/WSL/releases/download/2.6.3/wsl.2.6.3.0.x64.msi

下载完成后**双击 MSI 文件**安装，按提示完成即可。

---

## 方式二：使用下载工具加速

用 **IDM**、**迅雷**、**Free Download Manager** 等工具下载上述链接，通常比浏览器更快。

---

## 安装后

1. **重启电脑**（若提示）
2. 打开 **Docker Desktop**，等待引擎就绪
3. 双击 **start.bat** 启动项目
