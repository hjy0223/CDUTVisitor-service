# Docker Desktop 安装指南（Windows）

## 方式一：官方下载（推荐）

1. **打开下载页**
   - 官网：https://www.docker.com/products/docker-desktop/
   - 或直接下载：https://desktop.docker.com/win/main/amd64/Docker%20Desktop%20Installer.exe

2. **运行安装程序**
   - 双击 `Docker Desktop Installer.exe`
   - 若提示 UAC，选择「是」
   - 安装向导中建议勾选 **Use WSL 2 instead of Hyper-V**

3. **完成安装**
   - 安装完成后点击「Close」
   - 按提示**重启电脑**（如需要）

4. **首次启动**
   - 从开始菜单打开「Docker Desktop」
   - 首次启动会显示服务协议，点击「Accept」继续
   - 等待 Docker 引擎启动完成（托盘图标变为绿色）

---

## 方式二：微软应用商店

1. 打开 **Microsoft Store**
2. 搜索「Docker Desktop」
3. 点击「获取」或「安装」

---

## 方式三：winget 命令行（需联网）

在 PowerShell 或 CMD 中执行：

```powershell
winget install Docker.DockerDesktop --accept-package-agreements --accept-source-agreements
```

---

## 安装前检查

| 项目 | 说明 |
|------|------|
| **系统** | Windows 10/11 64 位，版本 21H2 或更高 |
| **内存** | 至少 4GB |
| **虚拟化** | BIOS 中需启用硬件虚拟化（Intel VT-x / AMD-V） |
| **WSL 2** | 若使用 WSL 2 后端，需先安装 [WSL](https://learn.microsoft.com/zh-cn/windows/wsl/install) |

### 检查虚拟化是否启用

在 PowerShell 中运行：

```powershell
systeminfo | findstr /i "Hyper-V"
```

若显示「已检测到虚拟机监控程序」，说明虚拟化已启用。

---

## 安装后验证

打开 PowerShell 或 CMD，执行：

```powershell
docker --version
docker compose version
```

若显示版本号，说明安装成功。

---

## 常见问题

**Q: 安装后 `docker` 命令找不到？**  
A: 关闭并重新打开终端，或重启电脑，使 PATH 生效。

**Q: Docker Desktop 启动失败？**  
A: 检查 BIOS 中虚拟化是否已启用，以及 WSL 2 是否已正确安装。

**Q: 网络下载慢？**  
A: 可在 Docker Desktop 设置中配置国内镜像源，例如：
- https://registry.docker-cn.com
- https://docker.mirrors.ustc.edu.cn
