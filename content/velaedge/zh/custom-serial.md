# 自定义串口帧 DSL

已知厂商请求帧和响应格式时，用 DSL v2 解码温度。以下字节来自软件测试，只能用于匹配该报文的测试设备。

[下载 custom-serial.json](./velaedge/protocols/custom-serial.json) · [导入与订阅步骤](protocol-lab.md) · [手工配置流程](capabilities.md)

## 配置串口和请求

选择「自定义串口」，设置 `/dev/ttyUSB0`、9600、8 位数据、无校验、1 位停止位。创建只读点 `temperature`，数据类型 `float32`，单位 °C。点位编辑器将帧参数保存到 `custom_serial_frame` 地址。

| 帧字段 | 填写值 |
| --- | --- |
| DSL 版本 / 成帧方式 | v2 / Raw 原始帧 |
| 请求 HEX / 请求校验 | `10 02` / SUM8，Runtime 自动追加 `12` |
| 响应前缀 / 响应校验 | `AA` / SUM8 |
| 数值起始偏移 / 编码 | `1` / `u16_be`，无符号 16 位大端 |
| 缩放系数 / 偏移量 | `0.1` / `0` |

## 拆解测试响应

收到 `AA 01 2C D7` 时，最后的 `D7` 是前三字节和的低 8 位。数值偏移从帧头按 0 计数，跳过一个字节的 `AA` 后取 `01 2C`，得到 300。乘以 0.1 后应为 30 °C。无需再次添加线性换算。

## 核对上报与排障

绑定点位集，按[采集编排](flows.md)输出到 `lab/{edge_id}/custom-serial`。导入示例后订阅 `lab/edge-dev/custom-serial`。

- 对上述响应，`temperature` 应为数值 30。若校验失败，核对有没有把请求校验字节重复填入 HEX、成帧格式是否一致以及响应是否完整。
- v1 只支持 Raw。设备使用 SLIP 或 COBS 时选择 v2 和相应成帧方式。文本字段选择 UTF-8 并填写长度。此适配器只支持采集。
