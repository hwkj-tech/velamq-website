# Runtime 本机诊断

在边端主机上查看采集、协议和 MQTT 状态，判断问题出在设备读取、云端连接，还是消息投递。

本机诊断页属于完整 Runtime。托管 Lite 和 Micro 的计划状态与版本回执请在 [Cloud 边端管理](read-plans.md)中查看。

## 启动常驻进程

**只想在本机体验？** 直接使用[模拟器实操](lab.md)中的启动命令。以下命令用于接入已经配置好的测试环境，内置 demo 的初始设备和 Broker 地址并非回环地址。启动前在 Cloud 核实两个目标均是可访问的测试服务。

按[快速入门](quickstart.md)启动本机 Cloud 演示环境。若已启动 Runtime，直接打开下方地址，不要让两个进程共用一个 RocksDB 目录。否则，在 VelaEdge 源码根目录另开终端，先检查配置，再启动进程：

```bash
cargo run -p edge-runtime --bin edge-runtime -- --config configs/edge.sample.toml --check-config
cargo run -p edge-runtime --bin edge-runtime -- --config configs/edge.sample.toml
```

第一条命令只校验启动参数和引用的凭据、证书文件，随后退出，不测试设备是否可达。第二条使用示例中的常驻模式，边端 `edge-dev` 主动连接本机 EdgeLink 网关 `127.0.0.1:18080`。单独使用 `--allow-simulated` 的本地示例只采集一轮，不能保持诊断页运行。

在运行 Runtime 的主机上打开 `http://127.0.0.1:19090/`。若回环端口已被占用，进程会改用临时端口，请以启动日志中 `Runtime health page started` 的 URL 为准。这个只读页面内嵌在 Runtime 中，无需另起前端服务。诊断接口没有独立登录验证，请保留回环监听，不要直接暴露到公网。

![Runtime 本机页面 · 左上核对边端身份和 EdgeLink，中间查看采集与投递，下面核对生效版本](velaedge/ve-runtime-zh.png)

## 确认当前生效的配置

**使用自己登记的边端时**，先把示例复制到同目录的新文件，例如 `configs/edge.local.toml`，再用该路径执行上面两条命令。将 `runtime.edge_id` 改成已登记的边端 ID，按实际情况设置 `runtime.runtime_id`、`runtime.device_id`、独立的数据路径和 `cloud.gateway_address`。如需接入令牌，在 `[cloud]` 中设置 `access_token_env = "EDGEOPS_EDGE_TOKEN"`，由进程环境提供该边端的令牌。不要将令牌明文写入文件或混用 Cloud 管理令牌。

启动文件控制边端身份、数据目录、诊断监听地址、云端网关和 MQTT 功能开关。相对路径以 TOML 文件所在目录为准。设备连接、点位、[采集编排与 MQTT 输出](flows.md)由 Cloud 下发，Runtime 校验后将生效配置保存到 RocksDB。

首次启动尚未收到配置时，页面可以打开，但没有采集任务。若已有生效配置，即使 EdgeLink 暂时断开，常驻进程仍可沿用本地配置采集。请在「生效配置」核对版本，不要仅凭 Cloud 中的编辑内容判断现场已切换。

## 选择诊断视图

| 视图 | 先看什么 |
| --- | --- |
| 运行概览 | 采集轮次成功率、本轮点位、本地待发送和控制连接，区分采集异常与 EdgeLink 中断。 |
| 协议诊断 | 按连接检查数据质量、超时、重连和熔断器状态。下方的协议能力表不代表已连接的设备。 |
| MQTT 传输 | 查看各输出的会话状态、最近 Topic、最近 ACK、最近错误和本地积压。 |
| 生效配置 | 对照边端 ID 和配置版本查看脱敏配置 JSON。 |
| 诊断接口 | 手动刷新同一时刻的接口响应，检查状态码与返回内容。 |

常规视图在前台约每 2 秒刷新，可暂停或手动刷新。暂停只影响页面，不会停止采集。右上角可切换语言，也可用 `http://127.0.0.1:19090/?lang=en#mqtt` 直接打开英文 MQTT 视图。

## 对照协议诊断和 MQTT 传输

![协议诊断 · 在上方连接表中找到 modbus-line-a，区分连接状态和熔断器状态](velaedge/ve-protocol-zh.png)

「已闭合」对应熔断器正常放行，不是连接关闭。先核对协议和连接 ID，再对比两次刷新后的采集成功数、超时和数据质量。若成功数未增加，回到生效配置核对连接地址和任务周期。不要用下方支持的协议数量判断现场是否接入。

![MQTT 传输 · 沿着 velamq-main 核对 Broker、Client ID、最近 Topic 和发布结果](velaedge/ve-mqtt-zh.png)

[本机实操](lab.md)里，`modbus-line-a` 是读取设备的连接，`velamq-main` 是发布消息的输出。两者名称无需相同。订阅时复制「最近 Topic」的具体值，不要复制包含 `{edge_id}` 的模板。若两端结论不一致，按[故障定位](troubleshooting.md)同时检查上报时间和队列。

## 检查探针与只读接口

| GET 路径 | 如何判断 |
| --- | --- |
| `/healthz` | HTTP 200 表示本机服务存活，不代表设备已连通。 |
| `/readyz` | 已有生效配置且状态不是 Critical 或 Offline 时返回 200，否则返回 503。降级时也可能就绪。 |
| `/api/health` | 查看当前指标；分别检查 `collection_activity` 的采集情况和 `control_plane` 的云端连接。 |
| `/api/history` | 最近 120 个本机趋势样本，保存在进程内存中，重启后清空。这里不保存原始测点报文。 |
| `/api/config` | 返回当前生效配置，尚无配置时返回 404。 |

配置副本会遮蔽 MQTT、OPC UA 的密码环境变量引用和 OPC UA 用户私钥路径。对外分享前，仍需检查设备地址、标识和主题等现场信息。

## 采集正常但 VelaMQ 收不到消息

1. 查看「运行概览」的本轮点位和本轮 MQTT 消息。采集到点位不等于本轮触发了发布；若未生成消息，检查上报条件和输出节点。
2. 打开「MQTT 传输」。若显示未启用，检查启动文件中的 `features.mqtt_uplink`；若未配置输出，核对生效配置。已有会话时，再检查 Broker、Client ID、最近 Topic 和最近错误。
3. 比较几次刷新后的发布成功数、本地积压和最早积压时长。如果发布成功数增加而积压下降，说明正在补传。若队列已空但订阅端仍未收到，核对订阅的 Broker、主题过滤器和权限。

常驻模式先将待发消息写入 RocksDB，再由后台按先入先出顺序补传。QoS 0 以本地发送成功为准，QoS 1 和 2 等待 Broker 确认。确认前中断可能导致重复投递，消费端应能去重。长期断网时请监控磁盘空间，队列没有自动容量上限。

积压消息保留原路由。更换输出 ID、Broker 地址或 Client ID 前，先确认旧队列已排空，否则旧消息可能阻塞后续投递。[监控大屏](monitoring.md)的快照回看和故障演练不会触发真实消息补传。
