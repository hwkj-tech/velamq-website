# 模拟协议

没有设备时，用 Runtime 生成压力和运行状态，验证配置下发、采集编排与 MQTT 接收。此测试仅覆盖软件链路。

[下载 simulated.json](./velaedge/protocols/simulated.json) · [导入与订阅步骤](protocol-lab.md) · [手工配置流程](capabilities.md)

## 启用测试模式

在独立实验环境选择「模拟设备」或「模拟协议」（`Simulated`），无需串口或网络设备端点。按[导入示例](protocol-lab.md)使用模拟协议清单，在 Runtime 启动命令末尾加入 `--allow-simulated`。使用配置文件时也可将 `[features]` 下的 `allow_simulated` 设为 `true`。测试完成后恢复为 `false`。

## 配置模拟点

| Point ID | 语义 ID | 模拟点位地址 | 数据类型 |
| --- | --- | --- | --- |
| `pressure` | `lab.pressure` | `pressure` | `float32` |
| `running` | `lab.running` | `running` | `bool` |

地址类型选 `simulated`。压力点的语义 ID 保留 `pressure`，Runtime 据此生成约 2.22–2.58 的波动值。运行状态每 30 秒翻转一次。

## 核对上报与排障

绑定点位集，按[采集编排](flows.md)输出到 `lab/{edge_id}/simulated`。导入示例后订阅 `lab/edge-dev/simulated`。

- 合并两个点，持续订阅一分钟。检查压力变化和运行位翻转。要验证真实协议读数，可再试[Modbus TCP 模拟器](modbus-tcp.md)。
- 导入成功但 Runtime 拒绝配置，先核对测试开关和生效版本。[监控大屏故障演练](monitoring.md)只生成展示帧，不会替此连接发布 MQTT 消息。
