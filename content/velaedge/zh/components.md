# 部署与选型

工控机只负责管理时，安装一套标准版 Cloud 即可。采集端按设备能力选择 Full Runtime、Lite 或 Micro，三者可以在同一项目中共存。

## 先看采集任务

| 部署位置 | 选择 | 适合的工作 |
| --- | --- | --- |
| 厂内工控机或服务器 | Cloud | 管理项目、设备、版本和运行状态。可在局域网部署，不要求公有云。 |
| 需要多协议或本地规则的 Linux 网关 | Full Runtime | 绑定产品版本，运行采集编排、计算和告警，断线时暂存消息并重试。 |
| 只读一个连续 Modbus 区间的 Linux 设备 | Lite | 解码寄存器并输出 JSON。需要在线调整点位和周期时选托管版。 |
| 无 Linux 的 MCU、裸机或 RTOS | Micro SDK | 将采集与计划校验库编入固件，板端提供外设驱动、计时、存储和数据上行。 |

例如，一台工控机可以同时管理负责泵站规则的 Full 网关、轮询电表的 Lite 网关和带温度探头的 Micro 板卡。只有工控机也要直接采集时，才在同机增加采集程序。VelaMQ 作为独立的 MQTT Broker 部署。

本页介绍 2026-12-28 的 v0.1.0 开发候选构建。四个交付包彼此独立，尚未签名；以下命令以已通过可信渠道核对过摘要的对应包为起点。本站提供配置示例，不提供这些候选二进制文件。

## 工控机：只装 Cloud

1. Linux x86-64 选 `bin/linux-amd64`，ARM64 选 `bin/linux-arm64`。把 `cloud-api` 安装到 `/opt/edgeops/bin/`，把控制台目录放到 `/opt/edgeops/console/`。不需要 Node.js 或 MCU 工具链。
2. 参考 `deploy/env/cloud.env.example`，选择 `EDGEOPS_CLOUD_PROFILE=standard` 和 `EDGEOPS_BOOTSTRAP_MODE=empty`。为服务账户设置持久化目录、数据库、认证和 EdgeLink 证书。仅在首次部署空环境时使用空项目引导。
3. 在服务环境中运行 `/opt/edgeops/bin/cloud-api --check-config`。配置通过后启动服务，再检查 `/health/ready` 和控制台登录。预检不会打开数据库或验证现场连通性。

管理入口示例为 HTTP 8080，跨网访问应使用受保护的 HTTPS 入口。由边端主动连接工控机上的 EdgeLink 服务，示例端口 18080，使用双向 TLS。不要把管理端口当成 MQTT 端口。详见[连接方向](architecture.md)。

## Linux 网关：Full 还是 Lite

需要多协议、跨点计算、可视化流程或持久化补发时，选择 AMD64 或 ARM64 版 `edge-runtime`。从[登记边端](enrollment.md)开始，按[泵站实验](lab.md)检查实际的订阅消息。若只需将一个区间的寄存器换算为 JSON，Lite 包内选一个程序即可。

| Lite 程序 | 计划来源 | 输出或用途 |
| --- | --- | --- |
| `edge-lite-managed` | Cloud 在线下发 | 本机保存最近有效计划，可选本机 MQTT；64 位版也可单独作为 Micro 串口桥。 |
| `edge-lite-tcp` | 本地文件 | 只读 TCP，逐行输出 JSON。 |
| `edge-lite` | 本地文件 | TCP 或 RTU，不含 MQTT。 |
| `edge-lite-mqtt` | 本地文件 | 可选本机回环 MQTT。 |

AMD64 和 ARM64 支持表中四种程序。ARMv7 硬浮点只有 managed、tcp、mqtt 三种，采集仅支持 TCP，不支持 RTU 或串口桥。

下载 [Lite 本机配置](./velaedge/examples/lite-meter.conf)，放到 Lite 包的解压目录。在 ARM64 Linux 上执行以下检查。示例指向回环地址 `127.0.0.1:15020`，检查配置本身不会发起采集。

```sh
./bin/linux-arm64/edge-lite-managed --version
./bin/linux-arm64/edge-lite-managed --check-config ./lite-meter.conf
```

需要在线配置时，在「边端管理」新增边端，选择 Lite 和所属项目。为每台设备使用独立的 Edge ID，按安全流程保存一次性展示的接入令牌。Lite 和 Micro 无需绑定完整 Runtime 的产品版本。

![Lite 接入 · 核对 Edge ID、缓存路径、离线预检和启动采集命令](velaedge/ve-lite-zh.png)

## MCU：直连或串口桥

Micro 是无外部 Cargo 依赖、不需要堆分配的 Rust `no_std` 库。它不是 Linux 程序，也不是开箱可刷的固件。可先在装有 Rust 的开发机上进入 Micro SDK 目录，离线验证示例。

```sh
cargo test --locked --offline
cargo run --locked --offline --example meter
```

- **板端可做双向 TLS**：固件通过 `control::request` 生成控制请求，板端负责网络、证书和密钥保护。使用 Micro 自己的身份直连 Cloud，无需 Lite。
- **板端没有网络栈**：在受信任的 64 位 Linux 网关上运行 `edge-lite-managed --micro-bridge /dev/ttyUSB0`。使用独立的 115200 8N1 控制串口，不要复用传感器总线。两端配置同一个 Micro Edge ID，令牌仅保存在网关，不再登记一个 Lite 身份。

![Micro 接入 · 上方是板端直连方式，下方展开了 Linux 串口桥的控制参数](velaedge/ve-micro-zh.png)

串口 CRC 只用于检错，不提供身份认证。串口桥同步计划与状态，不会代传业务 JSON。板端应用仍需实现数据上行。接入后按[在线配置与回执](read-plans.md)发布第一版计划，选型前可对照[资源实测与验证范围](validation.md)。
