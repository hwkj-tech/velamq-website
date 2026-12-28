# 工业协议配置指南

先按设备选协议，点击协议名查看连接参数、点位示例、预期读数和排障方法。VelaEdge Runtime 负责读取设备，VelaMQ 接收 MQTT 消息。第一次试用可以从[模拟设备](simulated.md)开始。

本章列出完整 Runtime 的协议能力。Lite 和 Micro 只支持单段只读 Modbus 计划，具体传输方式受架构和固件限制，详见[部署与选型](components.md)。

## 选择现场协议

| 协议 | 设备端口示例 | 首个点位示例 | 能力 | 自动发现 |
| --- | --- | --- | --- | --- |
| [Modbus TCP](modbus-tcp.md) | TCP 502 | `1:40011` 压力 | 读写 | — |
| [Modbus RTU](modbus-rtu.md) | 串口 9600 8N1 | `1:40001` 电压 | 读写 | 支持 |
| [OPC UA](opc-ua.md) | TCP 4840 | `i=2258` 服务器时间 | 读写 | 支持 |
| [DL/T 645-2007](dlt645.md) | 串口 2400 8E1 | `02010100` A 相电压标识 | 只读 | — |
| [IEC 60870-5-101](iec101.md) | 串口 9600 8E1 | `1:2:1001` 断路器状态 | 读写 | — |
| [IEC 60870-5-104](iec104.md) | TCP 2404 | `1:1001` 压力 | 读写 | — |
| [BACnet/IP](bacnet-ip.md) | UDP 47808 | 设备 42 的模拟输入 1 | 读写 | — |
| [Siemens S7](siemens-s7.md) | TCP 102 | `DB1.REAL0` 压力 | 读写 | — |
| [Omron FINS](omron-fins.md) | TCP / UDP 9600 | `D100` 计数 | 读写 | — |
| [自定义串口帧 DSL](custom-serial.md) | 串口 9600 8N1 | `AA 01 2C D7` 温度响应 | 只读 | — |

以上 10 项来自 [v0.1.0 快照 0421275 的协议目录](https://github.com/hwkj-tech/velaedge/blob/04212753ea9e8a53acaf8ec2a438418c1ad33863/crates/edge-core/src/protocol_catalog.rs)，均为部署候选。「—」表示目录未声明自动发现。请按设备手册确认端口、地址、数据格式和权限。各页下载的示例只读，未配置指令编排。

## 在 Cloud 配置第一个点

1. 在「资源管理 → 点位管理 → 新建点位集」选择测试项目和协议。按协议页填写 Point ID、地址类型、地址值和数据类型。语义 ID 可用 `lab.` 加 Point ID，例如 `lab.pressure`。选择只读，周期填 `3000` ms，保存。换算可先做[离线试算](point-sets.md)。
2. 在「产品管理」打开同项目的测试产品，进入「协议连接 → 管理 → 连接参数 → 修改参数」。选同一协议，填写 Runtime 主机能访问的设备端点。启用串口前先确认设备和端口归属。若协议类型已锁定，另建连接。
3. 在「绑定点位」绑定刚保存的点位集。进入「采集编排」，单点直连 MQTT 输出，多点先经过「多点合并」。保留 Point ID 作为输出字段，选业务 JSON，关闭附加时间戳和质量信息，QoS 选 1。示例周期 `3000` ms，超时 `2500` ms，重试 0 次，按设备响应时间调整。
4. 设置协议页给出的主题，按[采集编排与 VelaMQ 上报](flows.md)保存并同步。确认产品版本已发布，按[边端接入](enrollment.md)绑定测试边端，核对 `velamq-main` 的 Broker 和凭据。
5. 在 [Runtime 本机页面](runtime.md)确认生效版本和采集成功次数，用另一个 Client ID 订阅展开后的主题。等待两轮，按协议页核对字段类型和数值。若没有新消息，按[逐段排障](troubleshooting.md)检查采集、发布和接收。

产品表单缺少 OPC UA、BACnet/IP 或时区等参数时，可用各页的 JSON 查看完整配置。按[导入示例与验证消息](protocol-lab.md)在独立的 demo 库中试跑。该脚本会发布版本并重新绑定 `edge-dev`，不要在已有环境使用。

## 实验室协议与板载接口

`0421275` 包含模拟协议。其余五项需要包含相应驱动的后续开发版 Cloud、控制台和 Runtime。可在源码根目录执行 `cargo run --locked -q -p edge-runtime --bin protocol-catalog` 查看编译版本的协议目录，再核对边端实际平台和接口。

| 接入方式 | 适用设备 | Runtime 条件 |
| --- | --- | --- |
| [Modbus ASCII](modbus-ascii.md) | ASCII 模式仪表 | 串口，只读 |
| [I²C](i2c.md) | SHT3x / SHT4x 温湿度传感器 | Linux，只读 |
| [SPI](spi.md) | MCP3008 / MCP3208 模数转换器 | Linux，只读 |
| [1-Wire](one-wire.md) | DS18B20 温度探头 | Linux，只读 |
| [CAN（SocketCAN）](can.md) | 周期发送经典 CAN 帧的设备 | Linux，只接收 |
| [模拟协议](simulated.md) | 验证编排和 MQTT 链路 | 测试时显式启用 |

## 其他能力

Runtime 使用 RocksDB 保存生效配置和待发送队列。Cloud 提供项目筛选、产品版本、告警、审计和中英文界面。AI 辅助生成可审阅的建议和草稿。[监控大屏](monitoring.md)可以查看现场指标，也可以独立演练故障。
