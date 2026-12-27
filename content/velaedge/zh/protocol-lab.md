# 导入示例与验证消息

每个协议页都提供一份完整的只读采集示例。这里用 Modbus TCP 演示从下载 JSON 到订阅 VelaMQ 消息的过程。要手工建点，请看[工业协议配置指南](capabilities.md)。

## 选择样例和测试环境

从 [Modbus TCP](modbus-tcp.md) 下载 `modbus-tcp.json`。按[快速入门](quickstart.md)准备源码和工具，另需 Bash、curl、jq 和 MQTT 客户端。每个终端都从 VelaEdge 仓库根目录开始。准备一个只在 `127.0.0.1:18992` 监听、允许匿名 MQTT/TCP 的本机测试 Broker。

**仅限全新的本机实验环境。** 脚本会创建或更新项目、点位集和产品，发布版本并改变 `edge-dev` 的产品绑定。不要对已有的 Cloud 运行。示例不含写指令，但串口轮询会发送请求。启动 Runtime 前必须核对目标设备及命令。

## 1. 启动独立 Cloud

终端 A 执行以下命令。确认日志显示新建的 SQLite 库及两个回环地址，浏览器打开 `http://127.0.0.1:18363/`，检查演示边端 `edge-dev`。如果端口冲突或启动失败，停止实验。

```bash
(
  set -eu
  lab=$(mktemp -d)
  echo "$lab"
  EDGEOPS_HTTP_ADDR=127.0.0.1:18363 \
  EDGEOPS_GATEWAY_ADDR=127.0.0.1:19363 \
  EDGEOPS_BOOTSTRAP_MODE=demo \
  EDGEOPS_API_AUTH_MODE=disabled \
  EDGEOPS_CLOUD_DB="sqlite://$lab/cloud.sqlite?mode=rwc" \
  cargo run --locked -p cloud-api
)
```

## 2. 导入并核对配置

终端 B 填写下载路径。导入文件是 `bootstrap-industrial-demo.sh` 使用的清单，包含点位集、产品版本和边端绑定。请保留 `configs/edge.sample.toml` 作为进程启动配置。

```bash
(
  set -eu
  sample="$HOME/Downloads/modbus-tcp.json"
  test -s "$sample"
  jq '.version.protocolConnections, .pointSets[].points, .version.mqttUplinks' "$sample"
  VELAEDGE_API_BASE=http://127.0.0.1:18363 \
  VELAEDGE_DEMO_MANIFEST="$sample" \
  bash scripts/bootstrap-industrial-demo.sh
)
```

预期输出 `status` 为 `ready`，`protocolConnections`、`dataFlows` 和 `mqttOutputs` 都为 1，`commandFlows` 为 0。Modbus TCP 的 `pointMappings` 为 2。此时脚本只检查了 Cloud 期望配置，还没有读取设备。返回产品版本记录，核对 `modbus-tcp-v1`。

## 3. 启动数据源与订阅端

在终端 B 启动协议页中指定的模拟器，或确认测试设备已经就绪。终端 C 先订阅，保持运行。

```bash
mosquitto_sub -h 127.0.0.1 -p 18992 -i guide-reader -v -R -t 'lab/edge-dev/modbus-tcp'
```

其他协议请把上面的文件名和主题末段同时改成对应协议页给出的值。改用自己的点表时，保持 `pointSets[].points` 和 `version.dataConfigs[].points` 的地址、类型及 ID 一致。改串口还需同时改 `endpoint` 和 `serial.port`。四种板载接口要求 Linux Runtime。

## 4. 验证实际采集

终端 D 使用临时存储启动 Runtime。仅测试内置[模拟协议](simulated.md)时，在最后的 `--mqtt-uplink` 同一行追加 `--allow-simulated`。

```bash
(
  set -eu
  lab=$(mktemp -d)
  echo "$lab"
  cargo run --locked -p edge-runtime --bin edge-runtime -- \
    --config configs/edge.sample.toml \
    --cloud-gateway-addr 127.0.0.1:19363 \
    --health-listen 127.0.0.1:19090 \
    --storage "$lab/telemetry.jsonl" \
    --runtime-db "$lab/edge.rocksdb" \
    --mqtt-uplink
)
```

打开 `http://127.0.0.1:19090/`，检查[生效版本和协议诊断](runtime.md)。终端 C 每约 3 秒应收到一条包含 `pressure` 数字和 `running` 布尔值的业务 JSON。示例关闭了时间戳和质量字段，直接读取顶层字段。若没有新消息，按[采集与上报排障](troubleshooting.md)逐项检查。

结束时先停止 Runtime，再停止订阅端、模拟器和 Cloud。复测不同协议或修改后的同名版本，请重新创建临时环境。脚本会复用已发布的同名版本。

## 无设备时可以验证什么

| 协议 | 验证方式 |
| --- | --- |
| [模拟协议](simulated.md) | 无需外部设备，验证从 Runtime 到订阅端的完整路径。 |
| [Modbus TCP](modbus-tcp.md) | 使用源码内置的泵站模拟器。原[双点实验](lab.md)使用另一套点位和主题。 |
| [S7](siemens-s7.md)、[FINS](omron-fins.md)、[IEC 104](iec104.md)、[BACnet/IP](bacnet-ip.md) | 在相应协议页选择本机模拟器。每次只启动需要的服务。 |
| 串口和板载接口 | 先验证导入和点位试算。没有对应接口或设备响应时，无法通过实物读数核对。 |

## 离线核对五种只读接入

在包含嵌入式采集示例的后续开发版中，执行下列命令。程序使用内置固定响应，只打印结果，不打开设备或连接 Broker。它使用源码内的独立配置，字段位于 `messages[].payload.values`。

```bash
cargo run --locked -q -p edge-runtime --example embedded-acquisition
```

检查 `samplesCollected` 为 8，消息数为 5。示例中 Modbus ASCII 电压为 231，I²C 温度为 25 °C，SPI 电压为 1.65 V，1-Wire 温度为 −10.125 °C，CAN 转速为 4660。
