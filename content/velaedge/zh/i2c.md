# I²C

用 Linux I2C 接口读取 SHT3x 或 SHT4x 的温湿度。同一芯片上的两个点共用一次测量。实验室只读。需要支持该协议的后续开发版，`0421275` 不含此驱动。

[下载 i2c.json](./velaedge/protocols/i2c.json) · [导入与订阅步骤](protocol-lab.md) · [手工配置流程](capabilities.md)

## 选择总线和传感器

在 Linux 边端确认 I²C 总线已启用，Runtime 用户可以访问 `/dev/i2c-1`。产品协议选 I²C，设备端点填实际总线设备路径。点位管理中选温湿度传感器、SHT3x、从地址 `0x44`，再分别选温度和相对湿度。

## 配置两个测量项

| Point ID | `i2c_sensor` 地址 | 类型和单位 |
| --- | --- | --- |
| `temperature` | `sht3x:0x44:temperature` | `float32`，°C |
| `humidity` | `sht3x:0x44:humidity` | `float32`，%RH |

地址按 `型号:从地址:测量项` 生成。按器件确认 `0x44` 或 `0x45`，部分 SHT4x 支持 `0x46`。同一总线和从地址只能选一种型号。Runtime 发送固定测量命令，不扫描总线。

## 核对上报与排障

绑定点位集，按[采集编排](flows.md)输出到 `lab/{edge_id}/i2c`。导入示例后订阅 `lab/edge-dev/i2c`。

- 将两个点合并，核对同一条消息有 `temperature` 和 `humidity` 两个数值。用[离线示例](protocol-lab.md)的固定输入，温度为 25 °C，相对湿度约为 50%。
- 两点同时失败时先查设备路径、权限、型号与从地址。Runtime 会校验两个数据字的 CRC，即使仅读一个测量项，任一校验失败也会拒绝本次结果。
