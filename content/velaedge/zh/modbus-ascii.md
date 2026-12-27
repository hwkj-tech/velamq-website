# Modbus ASCII

以 ASCII 模式读取 1 号仪表的首个保持寄存器。实验室只读。需要支持该协议的后续开发版，`0421275` 不含此驱动。

[下载 modbus-ascii.json](./velaedge/protocols/modbus-ascii.json) · [导入与订阅步骤](protocol-lab.md) · [手工配置流程](capabilities.md)

## 确认串口和帧格式

选择 Modbus ASCII，端点和串口都填 `/dev/ttyUSB0`。本例为 9600 波特、7 位数据、偶校验、1 位停止位（7E1）。先确认仪表设为 ASCII 模式。ASCII 帧以冒号开头，以 CRLF 结束，使用 LRC。使用二进制 RTU 和 CRC 的仪表请看[Modbus RTU](modbus-rtu.md)。

## 配置一个寄存器

| 字段 | 示例 |
| --- | --- |
| Point ID / 语义 ID | `voltage` / `lab.voltage` |
| 地址类型 / 地址 | 保持寄存器 `holding_register` / `1:40001` |
| 类型 / 寄存器编码 | `int32` / `u16`，大端 AB，缩放 1，偏移 0 |

站号为 1–247，默认 1。支持 FC01/02/03/04 读取。线圈 `1:1` 和离散输入 `1:10001` 选 `bool`，输入寄存器从 `1:30001` 开始。

## 核对上报与排障

绑定点位集，按[采集编排](flows.md)输出到 `lab/{edge_id}/modbus-ascii`。导入示例后订阅 `lab/edge-dev/modbus-ascii`。

- 示例请求为 `:010300000001FB\r\n`。测试响应 `:01030200E713\r\n` 解出 `voltage` 为 231。这里的 `\r\n` 表示两个行结束字符。
- 串口打开但收不到完整帧时核对模式、数据位和行尾。LRC 错误先检查传输是否截断。不要配置写点。
