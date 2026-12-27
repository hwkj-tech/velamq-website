# Siemens S7

从西门子 PLC 的 DB1 读取压力、运行位和转速。按字节偏移核对 REAL、BIT 和 DINT 三种类型。

[下载 siemens-s7.json](./velaedge/protocols/siemens-s7.json) · [导入与订阅步骤](protocol-lab.md) · [手工配置流程](capabilities.md)

## 设置 PLC 会话

选择 Siemens S7，设备端点填 `s7://127.0.0.1:11102`。连接实体 PLC 时换成实际主机与端口，例如 `s7://192.0.2.20:102`。模拟器使用 Rack 0、Slot 1、PDU 480 字节。连接超时 5000 ms，请求超时 10000 ms。现场用 PLC 工程中的机架、插槽及允许访问的绝对地址。

## 用结构化字段生成地址

| Point ID | 区域、DB 号与偏移 | PLC 类型 / 点位类型 | 生成的地址 |
| --- | --- | --- | --- |
| `pressure` | DB 1，字节 0 | REAL / `float32` | `DB1.REAL0` |
| `running` | DB 1，字节 4，位 0 | BIT / `bool` | `DB1.DBX4.0` |
| `speed` | DB 1，字节 6 | DINT / `int32` | `DB1.DINT6` |

选择 Siemens S7 地址 `s7_address`，通过区域、数据块号、字节偏移和位号生成地址。REAL 占字节 0–3，下一点从字节 4 起。M、I、Q 区使用对应的区域选项，I 区只读。

## 在本机运行模拟器

按[导入示例](protocol-lab.md)准备独立环境，在 VelaEdge 源码根目录执行。

```bash
cargo run --locked --manifest-path deploy/industrial-device-lab/simulator/Cargo.toml \
  --bin protocol-device-sim -- serve-s7 --bind 127.0.0.1:11102
```

## 核对上报与排障

绑定点位集，按[采集编排](flows.md)输出到 `lab/{edge_id}/siemens-s7`。导入示例后订阅 `lab/edge-dev/siemens-s7`。

- 合并三点，确认 `pressure` 为变化的浮点数、`running` 为布尔值、`speed` 为整数。可用 PLC 在线监视表比对同一时段的数值。
- TCP 可达但无法建立会话时核对 Rack、Slot 和 PDU。只有 DB 点异常时，检查 DB 号、绝对地址访问权限、字节偏移和有符号类型。
