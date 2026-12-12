# 安装与启动

用包含 Web 控制台的多协议预览包启动本机服务。服务默认监听 127.0.0.1 的 8088 端口，场景、配置和历史记录保存在本机 SQLite 数据库。

## 确认版本和文件

[GitHub Releases](https://github.com/hwkj-tech/velamq-bench/releases) 列出了已公开的安装包。多协议预览版尚未作为正式版本发布。若已有预览包，请选择适合操作系统和 CPU 架构的文件，解压后进入包含以下文件的目录。

| 文件或目录 | 用途 |
| --- | --- |
| `velamq-bench` 或 `velamq-bench.exe` | 启动控制台、API 和压测引擎 |
| `web/dist/index.html` 与 `web/dist/assets/` | 控制台页面和静态资源，保持目录结构不变 |
| `velamq-connbench` | 独立的连接压测命令行工具，使用控制台时无需启动 |

## Linux 与 macOS

在解压后的目录打开终端并执行以下命令。数据目录需要当前用户有写入权限。

```bash
export VELAMQ_BIND=127.0.0.1:8088
export VELAMQ_DATA_DIR="$PWD/data"
./velamq-bench
```

## Windows PowerShell

在解压后的目录打开 PowerShell 并执行以下命令。

```powershell
$env:VELAMQ_BIND = '127.0.0.1:8088'
$env:VELAMQ_DATA_DIR = "$PWD\data"
.\velamq-bench.exe
```

## 检查服务

保留终端窗口，在浏览器打开 `http://127.0.0.1:8088/api/v2/health`。看到 `{"status":"ok"}` 后，打开 `http://127.0.0.1:8088`，按[快速入门](overview.md)试跑。停止服务前先结束压测，再回到终端按 Ctrl+C。

| 环境变量 | 默认值 | 何时调整 |
| --- | --- | --- |
| `VELAMQ_BIND` | `127.0.0.1:8088` | 端口被占用时改为其他本机端口，并同步调整控制台和 API 地址 |
| `VELAMQ_DATA_DIR` | 可执行文件旁的 `data` | 指向持久化目录以保留历史数据 |
| `VELAMQ_WEB_ROOT` | 优先查找程序旁的 `web` | 自定义前端目录时，指向包含 `dist/index.html` 的上级目录 `web` |

## 备份和访问控制

首次试用建议使用独立数据目录。需要迁移时，先停止原服务，备份完整数据目录，在副本上启动新版本并核对场景和历史记录。还可以通过[数据包导入导出](reports.md)迁移选定的运行。

默认只允许本机访问。若团队需要远程使用，请通过带身份验证的 HTTPS 反向代理限制访问。请求头、查询参数、正文和 Broker 凭据可能写入数据库和导出包，请使用测试账号并妥善保存这些文件。
