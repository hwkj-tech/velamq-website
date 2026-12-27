# Omron FINS

通过 FINS/TCP 读取欧姆龙 PLC 的计数、温度和运行状态。改用 FINS/UDP 时，需按设备网络配置填写节点号。

[下载 omron-fins.json](./velaedge/protocols/omron-fins.json) · [导入与订阅步骤](protocol-lab.md) · [手工配置流程](capabilities.md)

## 选择传输和路由

| 参数 | 示例设置 |
| --- | --- |
| 设备端点 / 传输 | `fins://127.0.0.1:19600` / TCP，现场常用端口 9600 |
| 源网络 / 节点 / 单元 | `0 / 0 / 0`，TCP 握手分配节点 |
| 目标网络 / 节点 / 单元 | `0 / 0 / 0`，本机示例使用握手返回的节点 |
| 请求超时 / 双字字序 | 2000 ms / 低字在前 `low_word_first` |

选择 Omron FINS。若切换 UDP，源节点须为 1–254 的有效节点号，不能沿用 TCP 的自动分配值 0。使用本机模拟器时可用源节点 1、目标节点 42。网络号和单元号按现场路由表填写。

## 区分字和位

| Point ID | `fins_address` | 类型与占用 |
| --- | --- | --- |
| `counter` | `D100` | `int32`，一个无符号 16 位字 |
| `temperature` | `D102` | `float32`，占 D102 和 D103 |
| `running` | `CIO0.0` | `bool`，CIO 第 0 字第 0 位 |

通过存储区、字地址和位号生成地址。还可选 W、H 和 A 区。位号为 0–15，DM 区只按字访问。浮点数后的新点从 `D104` 起。

## 在本机运行模拟器

按[导入示例](protocol-lab.md)准备独立环境，在 VelaEdge 源码根目录执行。

```bash
cargo run --locked --manifest-path deploy/industrial-device-lab/simulator/Cargo.toml \
  --bin protocol-device-sim -- serve-fins --bind 127.0.0.1:19600
```

## 核对上报与排障

绑定点位集，按[采集编排](flows.md)输出到 `lab/{edge_id}/omron-fins`。导入示例后订阅 `lab/edge-dev/omron-fins`。

- 合并三个点，比较两轮数据。`counter` 应增加，`temperature` 为数值，`running` 为布尔值。
- 计数正常而温度异常时先查双字字序，再检查是否与相邻点重叠。全部超时时核对传输方式、端口和节点路由。
