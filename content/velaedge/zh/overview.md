# VelaEdge 产品概览

工控机上一套标准 Cloud 可以管理完整 Runtime、Linux 轻量采集器 Lite 和 MCU 端 Micro。下面用一座泵站介绍完整 Runtime 的采集、计算和 MQTT 上报。点击截图可查看原图。

![Cloud 总览 · 1 台边端在线，协议通道、EdgeLink 和 MQTT 会话均为 1 / 1](velaedge/ve-cloud-zh.png)

先看左侧「边缘数据链路」。协议通道连接设备，EdgeLink 负责云边配置与状态同步，MQTT 会话连接消息服务。三个数字都正常时，还要看新消息是否真的到达了订阅端。

为新项目选设备？先看[部署与选型](components.md)，再用两个寄存器演练[在线配置与回执](read-plans.md)，或查看[资源实测与验证范围](validation.md)。

手边已有设备时，打开[工业协议配置指南](capabilities.md)，按协议查找连接参数、点位地址和可下载的采集示例。没有设备也可以用[模拟协议](simulated.md)检查上报链路。

## 从测点到 JSON

假设要把七个压力读数发给一块业务看板。先按[七个压力点的例子](point-sets.md)把第一个解码值 `76.52` 换算成 `7.65 MPa`，再把相同处理复制到其余六个点。打开[采集编排](flows.md)，把七个输入汇入「多点合并」，右侧只保留一个 MQTT 输出。

![采集编排 · 左侧是七个寄存器地址，中间是汇合路径，右侧是主题、QoS 和 JSON 预览](velaedge/ve-flow-zh.png)

在这张图中，`pressure_01` 到 `pressure_07` 都有输出字段，但值仍是 `null`。编排器只预览结构；想看带数值的消息，可以先试算，或在绑定测试设备后用独立客户端订阅。

## 在边端确认实际运行结果

下图是独立 Runtime 提供的本机页面，不在 Cloud 菜单里。这里运行的是另一套可以直接复现的 [Modbus TCP 双点实验](lab.md)：一次读取压力和运行状态，合成一条消息发往 `factory/edge-dev/pump-1/status`。

![Runtime 运行概览 · 在边端本机查看本轮点位、MQTT 确认、本地待发送和生效版本](velaedge/ve-runtime-zh.png)

读这张图时，先对照左上角的边端 ID，再看本轮是否读到两个点。等一两个周期，确认 MQTT 已确认数增加、本地待发送没有持续增长。最后在订阅端检查 `values.pressure` 和 `values.running`，这一步才能证明业务方收到了数据。

## 选择你的下一步

| 你要做什么 | 从哪里开始 | 完成标志 |
| --- | --- | --- |
| 没有设备，先看故障发生时会怎样 | [启动 Cloud](quickstart.md) → [监控大屏与故障演练](monitoring.md) | 能解释采集成功率为 100% 时为什么仍会积压 45 条消息。 |
| 本机跑通读数、发布、订阅 | [从 Modbus TCP 到 VelaMQ](lab.md) | 收到含压力和运行状态的新消息，观察到运行状态翻转。 |
| 接入一台测试设备 | [按协议配置点位](capabilities.md) → [登记边端](enrollment.md) | Cloud 的目标配置修订号与 Runtime 本机生效修订号一致。 |
| 现场没有新数据 | [Runtime 本机诊断](runtime.md) → [逐段排障](troubleshooting.md) | 对比两次读数，定位采集、云边同步、发布或订阅环节。 |

## 版本与环境

本机快速入门和完整 Runtime 泵站实验使用 [VelaEdge v0.1.0 开发快照 0421275](https://github.com/hwkj-tech/velaedge/tree/04212753ea9e8a53acaf8ec2a438418c1ad33863)。部署选型、Lite 与 Micro 在线计划和资源实测对应后续的 2026-12-28 开发候选构建，旧快照不包含这些新增功能。截图取自本机演示环境，现场监控接入的是协议模拟器，故障演练使用内置模拟帧。资源占用和计数是截图时的读数，不是性能指标或现场设备验收结果。部署前请先了解 [Cloud、Runtime 和 VelaMQ 的连接方向](architecture.md)。
