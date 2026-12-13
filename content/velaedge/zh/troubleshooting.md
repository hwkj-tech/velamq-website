# 从边端离线到消息未达：故障定位

Cloud 显示离线，现场却仍在采集？采集成功率是 100%，订阅端却没有新消息？对比同一边端的两次读数，找到数据在哪一步停止了。

## 先确认是哪台边端、哪次上报

打开 Cloud「运维监控 → 运行状态」。如果有多台边端，先到「边端管理」，点击目标行的「监控」，确认右上角显示目标边端。全局的「最近上报」取所有可见边端中最新的时间，不能代表每一台。

![Cloud 运行状态：核对最近上报，再查看目标边端的 MQTT 传输、工业协议采集和运行事件](velaedge/ve-status-zh.png)

| 页面现象 | 如何判断 | 下一步 |
| --- | --- | --- |
| 尚未收到运行指标 | 当前范围内没有这台边端的快照。 | 核对项目和边端 ID，再查 Runtime 是否连上 EdgeLink 并完成首次上报。 |
| 离线，协议和 MQTT 同时断开 | Cloud 按快照时间计算心跳年龄。超过 30 秒（按整秒计）会将三者一并标为断开。 | 比对两台主机的时钟和 Runtime 本机状态，先别认定设备和 Broker 同时故障。 |
| 最近上报持续更新，没有新数据 | 页面每 5 秒刷新一次。新快照能证明指标在上报，不能证明有新的有效读数。 | 在「工业协议采集」找到目标连接，再按下文对比采样、入队和发布计数。 |

## 在各自主机上检查服务

以下命令只发起 GET 请求。地址取自[本机示例](quickstart.md)；若使用容器，请在能访问对应服务回环地址的环境执行。先在 **Cloud 主机**运行：

```bash
curl -sS --max-time 3 -o /dev/null -w 'Cloud live: HTTP %{http_code}\n' http://127.0.0.1:8080/health/live
curl -sS --max-time 3 -o /dev/null -w 'Cloud ready: HTTP %{http_code}\n' http://127.0.0.1:8080/health/ready
```

再在 **Runtime 主机**运行。若日志中的 `Runtime health page started` 显示其他端口，请同时替换下面和后续命令中的 `19090`。

```bash
curl -sS --max-time 3 -o /dev/null -w 'Runtime live: HTTP %{http_code}\n' http://127.0.0.1:19090/healthz
curl -sS --max-time 3 -o /dev/null -w 'Runtime ready: HTTP %{http_code}\n' http://127.0.0.1:19090/readyz
```

- **连接失败或 HTTP 000**：没有取得 HTTP 响应。先按 curl 的错误核对进程、监听地址和端口。
- **Cloud 存活 200、就绪 503**：查看 `/health/ready` 的响应体。如果 `checks.sqlite` 为 `unavailable`，先查 Cloud 存储日志。
- **Runtime 存活 200、就绪 503**：在[本机诊断](runtime.md)查看生效配置。尚无配置，或健康状态为 `Critical`、`Offline`，都会返回 503。
- **均为 200**：继续检查数据路径。降级的 Runtime 也可能就绪，探针并不测试订阅端。

## 两次取样，找出停在哪一步

在 Runtime 主机用 `curl` 和 `jq` 执行下面的命令。等目标流程至少经过两个采集周期再执行一次。如果配置了窗口聚合或变化上报，还要等到窗口结束或满足上报条件。

```bash
curl -fsS --max-time 3 http://127.0.0.1:19090/api/health | jq '{
  started_at, updated_at, health, mqtt_enabled,
  version: .config_summary.version,
  link: (.control_plane | {connected, last_success_at}),
  cycle: .collection_activity.last_cycle_at,
  samples: .collection_activity.samples_collected_total,
  queued: .collection_activity.mqtt_messages_routed_total,
  pending: .metrics.local_store.buffered_records,
  oldest_s: .metrics.local_store.oldest_buffer_age_seconds,
  generation: .mqtt.connection_generation,
  sinks: [.mqtt.sinks[] | {
    connected, sent: .publish_success_count, failed: .publish_failure_count
  }]
}'
```

先确认 `started_at`、`version` 和 `generation` 未变。若进程重启、配置或 MQTT 连接组变化，重新取一组读数。`updated_at` 是诊断状态的更新时间，`cycle` 才是最近一次执行采集的时间。`null` 表示相应信息尚不可用，不能当作零。

`samples`、`queued` 是整个进程累计采到的样本数和采集消息入队数；`pending` 是当前队列长度。多个流程共享这些计数时，在本机按协议连接和 MQTT 输出分别复核，不能把总量算到一个点位上。

| 两次读数之间的变化 | 到哪里查 |
| --- | --- |
| `link.connected` 为 false，`cycle` 和 `samples` 仍向前推进 | 本机仍在采集。对照 `link.last_success_at` 与 Cloud 最近上报，检查 EdgeLink 网关地址和控制连接错误。 |
| `cycle` 没变 | 核对生效版本、流程是否启用及采集周期。若其他流程在运行，改看目标连接的采集次数。 |
| `samples` 在增，数值却不可信 | 查看「工业协议采集 → 数据质量」的最近质量码，比较 G（正常）、U（不确定）、B（异常）的增量。「沿用旧值」不是新读数；「解码失败」时核对[点位地址、类型和解码样本](point-sets.md)。 |
| `samples` 在增，`queued` 没变 | 先看 `mqtt_enabled` 和 `sinks` 是否有可用配置，再查[采集编排](flows.md)的输出连线、阈值和计算节点错误。 |
| `queued` 在增，`sent` 不动，`pending` 和 `oldest_s` 同时增加 | 消息已入队，最早的一条仍未发完。查看对应输出的会话、最后错误和 `failed` 增量。若刚改过连接，核对队首消息原来的输出是否仍可用。 |
| `sent` 在增，订阅端没有新消息 | QoS 0 只计本地发送成功；QoS 1、2 需要 Broker 确认。两者均不证明订阅端收到。用独立 Client ID 连接同一 VelaMQ，核对订阅权限及「最后 Topic」，先订阅再等下一次上报。 |

## 实例：已重连，为什么仍有积压

假设只有一个采集流程和一个 MQTT 输出，将七个压力点合成一条消息。下表是三次示意读数，不是现场实测值。

| 读数 | samples | queued | sent | failed | pending |
| --- | --- | --- | --- | --- | --- |
| A | 700 | 100 | 96 | 2 | 4 |
| B | 714 | 102 | 96 | 3 | 6 |
| C | 728 | 104 | 103 | 3 | 1 |

A 到 B 采到 14 个样本，合成 2 条消息，未新增成功发布。B 到 C 新入队 2 条，成功发布 7 条，积压净减少 5 条。此时正在消化积压；`failed` 仍为 3，但这段时间没有新增失败。

当前常驻 Runtime 的「本地缓冲」和「待同步」都取自同一 MQTT 发件队列，C 时刻只剩 1 条。继续观察队列是否清空，并让订阅端核对一条新消息的主题和字段。

## 交接时保留什么

记录时间范围及时区、边端代号、配置版本、两次读数、目标连接的质量码和脱敏后的错误摘要。需要复盘时，离开页面前先记下[监控大屏](monitoring.md)中的关键帧时间。不要附上完整配置、访问令牌、真实地址或原始业务报文。
