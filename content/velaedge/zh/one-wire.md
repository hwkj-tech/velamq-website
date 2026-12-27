# 1-Wire

通过 Linux w1_therm 接口读取 DS18B20 探头。每支探头按内核列出的目录名建点。实验室只读。需要支持该协议的后续开发版，`0421275` 不含此驱动。

[下载 one-wire.json](./velaedge/protocols/one-wire.json) · [导入与订阅步骤](protocol-lab.md) · [手工配置流程](capabilities.md)

## 确认探头目录

在 Linux 边端确认 1-Wire 及温度驱动已启用。执行下列命令，记录以 `28-` 开头的探头目录名。目录为空时，先检查系统是否识别探头。

```bash
ls /sys/bus/w1/devices
```

## 配置温度点

| 字段 | 示例 |
| --- | --- |
| 1-Wire 设备端点 | 固定为 `/sys/bus/w1/devices` |
| Point ID / 类型 / 单位 | `probe_temp` / `float32` / °C |
| DS18B20 地址 `w1_temperature` | `28-00000abc1234`，替换为实际目录名 |

地址为 `28-` 加 12 位十六进制字符，省略父目录和 `w1_slave` 文件名。每支探头创建一个点。多个不同探头按顺序读取，超时要覆盖总耗时。

## 核对上报与排障

绑定点位集，按[采集编排](flows.md)输出到 `lab/{edge_id}/one-wire`。导入示例后订阅 `lab/edge-dev/one-wire`。

- 当 `w1_slave` 中 CRC 通过且 `t=-10125` 时，`probe_temp` 应为 `-10.125` °C。Runtime 已把毫摄氏度换成摄氏度。
- 无读数时先检查目录和访问权限，再查 CRC 标志及 `t=` 字段。缺少字段、CRC 失败或超出 −55 至 125 °C 的结果会被丢弃。
