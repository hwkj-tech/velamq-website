# 本机实操：从 Modbus TCP 到 VelaMQ

用仓库自带的泵站模拟器复现截图中的 `edge-dev`。独立 Runtime 读取压力和运行状态，通过 VelaMQ 发布一条状态消息，最后由另一个 MQTT 客户端接收验证。全程不需要串口或现场设备。

## 准备隔离环境

本例使用 Cloud 的内置 demo，不需要新建产品或登记边端。它和[七个压力点的 Modbus RTU 编排](flows.md)是两套配置，请勿把那一章的点位集或 `/readable` 主题代入本例。

| 对象 | 本次实验的配置 |
| --- | --- |
| 边端 / 设备 | `edge-dev` / `pump-1` |
| 协议连接 | `modbus-line-a`，Modbus TCP，仅读取本机模拟器 |
| 点位 | `pressure`：保持寄存器 `40001`，单位 MPa；`running`：线圈 `00001`，布尔值 |
| 采集编排 | `pump_status`，周期 1000 ms，输出到 `velamq-main` |
| MQTT 主题 | `factory/edge-dev/pump-1/status` |

按[快速入门](quickstart.md)准备 `0421275` 源码和编译工具，先不要启动常规示例。另需 Bash、`curl`、`jq` 和独立 MQTT 订阅客户端。准备一台仅在本机回环地址 `127.0.0.1:18992` 监听 MQTT/TCP 的独立测试 VelaMQ。这里假设测试监听允许匿名访问；关闭管理鉴权和匿名 MQTT 都只适用于隔离实验。请勿使用生产 Broker 或已有边端的数据库。

打开四个 Bash 终端，均进入仓库根目录。确认 `18363`、`19363`、`15023` 和 `19090` 空闲。在终端 A 用默认 Cargo 输出目录编译 Runtime：

```bash
cargo build --locked -p edge-runtime --bin edge-runtime
```

## 启动全新的 Cloud 和模拟器

**终端 A**：用临时 SQLite 库启动独立 Cloud。其 HTTP 端口是 `18363`，EdgeLink 网关端口是 `19363`。记下命令输出的临时目录，确认日志中两个监听地址均为 `127.0.0.1`。若启动失败或端口冲突，先停止实验，避免后面的请求误改其他服务。

```bash
(
  set -eu
  lab_cloud=$(mktemp -d)
  echo "$lab_cloud"
  EDGEOPS_HTTP_ADDR=127.0.0.1:18363 \
  EDGEOPS_GATEWAY_ADDR=127.0.0.1:19363 \
  EDGEOPS_BOOTSTRAP_MODE=demo \
  EDGEOPS_API_AUTH_MODE=disabled \
  EDGEOPS_CLOUD_DB="sqlite://$lab_cloud/cloud.sqlite?mode=rwc" \
  cargo run --locked -p cloud-api
)
```

在 `http://127.0.0.1:18363/` 的「边端管理」中确认已有 `edge-dev`。demo 库带有初始运行指标，此时看到「健康」不代表本轮测试已经通过。

**终端 B**：启动模拟器，保持进程运行。如果绑定失败，先排查端口占用。此时不要启动 Runtime，demo 的初始连接地址并非本机模拟器。

```bash
cargo run --locked -p edge-runtime --bin modbus-tcp-simulator -- \
  --bind 127.0.0.1:15023
```

## 先订阅状态主题

**终端 C**：用与 Runtime 不同的 Client ID 连接同一台 VelaMQ。以下使用 `mosquitto_sub` 作为客户端，`-v` 打印主题和消息体，`-R` 跳过订阅时收到的保留消息。使用图形客户端时，填写同一个地址和完整主题即可。

```bash
mosquitto_sub -h 127.0.0.1 -p 18992 -i lab-observer \
  -t 'factory/edge-dev/pump-1/status' -v -R
```

保持订阅，启动 Runtime 前应没有新消息。如果已经有数据，请先排除同主题的其他发布者。如果 VelaMQ 使用其他回环端口，同时改这里的 `-p` 和下一步的 `lab_broker` 端口，不要更换主机。

## 将两个连接指向回环地址并启动 Runtime

**终端 D**：以下命令只适用于本次新建的 demo 库。先更新协议连接，再读出 MQTT 配置，只改 `broker` 字段后写回，保留输出 ID、Client ID 等配置。两个回读检查均输出 `true` 才会启动 Runtime。请整段执行，不要跳过检查单独运行最后一条命令。

```bash
(
  set -euo pipefail
  lab_edge=http://127.0.0.1:18363/api/edges/edge-dev
  lab_broker=mqtt://127.0.0.1:18992
  lab_runtime=$(mktemp -d)
  echo "$lab_runtime"
  lab_api() { curl --noproxy '*' -fsS -H 'Content-Type: application/json' "$@"; }

  lab_api -X PUT "$lab_edge/protocol-connections/modbus-line-a" \
    -d '{"protocolType":"ModbusTcp","endpoint":"127.0.0.1:15023"}' \
    -o /dev/null
  lab_api "$lab_edge/mqtt-uplink" |
    jq -e --arg broker "$lab_broker" '.broker = $broker' |
    lab_api -X PUT "$lab_edge/mqtt-uplink" --data-binary @- -o /dev/null

  lab_api "$lab_edge/protocol-connections" |
    jq -e 'length == 1 and .[0].connectionId == "modbus-line-a"
      and .[0].protocolType == "ModbusTcp"
      and .[0].endpoint == "127.0.0.1:15023"'
  lab_api "$lab_edge/mqtt-uplink" |
    jq -e --arg broker "$lab_broker" \
      '.sinkId == "velamq-main" and .broker == $broker'

  target/debug/edge-runtime --config configs/edge.sample.toml \
    --cloud-gateway-addr 127.0.0.1:19363 \
    --health-listen 127.0.0.1:19090 \
    --storage "$lab_runtime/telemetry.jsonl" \
    --runtime-db "$lab_runtime/edge.rocksdb" \
    --mqtt-uplink
)
```

Runtime 使用自己的临时 RocksDB 库，不会沿用旧的生效配置或待发队列。记下第二个临时目录和日志中 `Runtime health page started` 给出的本机地址。

## 核对采集、发布和接收

打开 `http://127.0.0.1:19090/#mqtt`，如果日志中的端口不同，以日志为准。等几个采集周期，依次核对以下三处：

1. 在「运行概览」查看采集数据。正常采集轮次中，「本轮点位」为 2，「本轮 MQTT 消息」为 1。两个点合并成一条消息，不是两个主题。
2. 在「MQTT 传输」确认 `1 / 1` 在线，`velamq-main` 的 Broker 指向本机，发布成功数随刷新增加，「最近 Topic」与终端 C 订阅的主题一致。下图的累计次数会随运行时间变化。
3. 回到终端 C，确认收到新的 `factory/edge-dev/pump-1/status` 消息。检查 JSON 的 `edge_id` 为 `edge-dev`、`device_id` 为 `pump-1`、`config_id` 为 `pump_status`，并在 `values` 中找到数值型 `pressure` 和布尔型 `running`。模拟器的运行线圈每 15 秒切换一次，不需要手动写入。

![Runtime 的 MQTT 传输页：1 / 1 会话在线、发布成功次数和最近 Topic](velaedge/ve-mqtt-zh.png)

下面是独立订阅端实际收到的一条消息。时间戳和配置版本以本次运行结果为准。

```json
{
  "config_id": "pump_status",
  "config_version": "2026.06.26-003",
  "device_id": "pump-1",
  "edge_id": "edge-dev",
  "quality": { "pressure": "good", "running": "good" },
  "quality_code": { "pressure": "good", "running": "good" },
  "ts": "2026-12-13T04:10:42.654698Z",
  "values": { "pressure": 0, "running": true }
}
```

这里的 `pressure: 0` 是收到的数值，并非缺少消息。模拟器的动态压力值位于其他寄存器，不能用这个零值或 `good` 质量标记证明现场压力已经校准。保持订阅至少 30 秒，对比不同 `ts` 的消息，观察 `running` 连续翻转两次，例如 `true → false → true`，即可确认持续收到新数据。

## 定位问题与结束实验

| 现象 | 下一步 |
| --- | --- |
| 终端 D 报 HTTP 错误或打印 `false` | 停在检查阶段。确认终端 A 使用的是新建 demo 库和 `18363` 端口，检查接口返回的连接 ID、协议与地址。 |
| EdgeLink 已连接，但采集不到点 | 在[Runtime 本机诊断](runtime.md)的「生效配置」核对 `127.0.0.1:15023`，再看「协议诊断」的成功次数和超时。 |
| 能读点但 MQTT 显示 `0 / 1` | 核对 VelaMQ 的实际监听端口、传输方式和认证要求，查看「最近错误」与本地积压。 |
| 发布成功数增加，但终端 C 没消息 | 比较 Broker、完整主题和 Client ID。确认订阅端没有占用 Runtime 的 Client ID，并在订阅后等待新一轮数据。 |

结束时先在终端 D 按 `Ctrl+C` 停止 Runtime，再停止终端 C 的订阅、B 的模拟器和 A 的 Cloud。两个临时目录保留本次实验数据，复测时重新创建即可。
