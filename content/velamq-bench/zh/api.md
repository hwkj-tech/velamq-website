# API v2 压测指南

用 curl 在本机发起一次 HTTP 压测，再把请求、WebSocket 消息或 MQTT 客户端组合成可以重复执行的场景。

[下载 API v2 完整参考（英文 Markdown）](./velamq-bench/api.md)

## 用健康检查接口试跑

启动 VelaMQ Bench 后，在终端执行以下命令。示例使用内置健康检查接口，两个客户端共享每秒 10 次请求的目标速率，持续 5 秒。若修改过监听地址，同时调整 `api` 和 `request.url`。

```bash
api=http://127.0.0.1:8088/api/v2
curl -sS "$api/health"

scenario='{
  "name": "Local HTTP check",
  "stages": [{
    "parallel": {
      "workloads": [{
        "name": "Health check",
        "kind": "http",
        "clients": 2,
        "request": {
          "url": "http://127.0.0.1:8088/api/v2/health",
          "method": "GET",
          "expected_status": 200,
          "timeout_ms": 1000
        },
        "load": {
          "total_duration_ms": 5000,
          "message_shape": {"shape": "flat", "rate": 10},
          "message_rate_scope": "cluster_total"
        }
      }]
    }
  }]
}'
curl -sS "$api/runs" -H 'Content-Type: application/json' --data "$scenario"
```

健康检查返回 `{"status":"ok"}`。`POST /runs` 直接运行这份场景，成功时返回 HTTP 201。记录响应中的 `run_id`，后续可用它查询状态、订阅事件或下载报告。一次只能执行一个本机运行，已有任务运行时再次启动会返回 HTTP 400。

本页路径均相对于 `/api/v2`。压测请求由运行 VelaMQ Bench 的机器发出，目标地址中的 `127.0.0.1` 指向这台机器。请只对有权测试的服务发起压测。

## 组织场景和工作负载

场景可包含 `name`、`description`、`tags` 和按顺序执行的 `stages`。整个场景至少需要一个工作负载。服务会为缺少 ID 的对象生成 ID，也会替换场景内重复的工作负载 ID。

- `parallel.workloads` 中的工作负载同时启动。例如，将 HTTP 请求和 MQTT 发布放在同一阶段，观察两种流量并存时的表现。
- `sequential.workloads` 中的工作负载按数组顺序运行。例如，先做短时预热，再执行持续压测。
- 当前阶段的所有工作负载结束后，服务才启动下一个阶段。

下表中的字段都位于单个工作负载内。请显式填写 `kind` 和 `clients`，并为每个负载设置合适的持续时间。

| 字段 | 含义 | 默认值 |
| --- | --- | --- |
| `kind` | `http`、`websocket` 或 MQTT 的 `conn`、`pub`、`sub` | `pub` |
| `clients` | 客户端并发上限，1 至 100,000 | 100 |
| `sample_interval_ms` | 采样间隔，1 至 60,000 毫秒 | 1,000 |
| `load.total_duration_ms` | 含启动客户端在内的总时长，HTTP 和 WebSocket 要求大于 0 | 60,000 |
| `load.connect_shape` | 每秒启动的客户端数 | 每秒 100 个 |
| `load.message_shape` | 每秒发起的 HTTP 请求、WebSocket 消息往返或 MQTT 发布次数 | 每秒 1 次 |
| `load.message_rate_scope` | `per_client` 表示每个客户端各自使用目标速率，`cluster_total` 表示本工作负载的所有客户端共享目标速率 | `per_client` |

## 设置负载曲线

`connect_shape` 和 `message_shape` 都接收 JSON 对象。以下示例中速率单位为次每秒，时间单位为毫秒。

| 曲线 | 示例 |
| --- | --- |
| 恒定速率 | `{"shape":"flat","rate":20}` |
| 线性爬坡后维持终值 | `{"shape":"ramp","from":1,"to":20,"duration_ms":5000}` |
| 阶梯变化后维持末档 | `{"shape":"step","stages":[{"rate":5,"duration_ms":5000},{"rate":20,"duration_ms":5000}]}` |
| 在指定时段保持恒定速率 | `{"shape":"soak","rate":10,"duration_ms":60000}` |
| 每个周期开始时进入峰值 | `{"shape":"spike","baseline":2,"peak":20,"peak_duration_ms":1000,"period_ms":5000}` |

HTTP 和 WebSocket 的曲线速率必须是非负有限数，每条曲线至少有一个正速率。各段时长应大于 0，尖峰时长不能超过周期。每个客户端同时只处理一次请求或消息往返，实际吞吐量还取决于目标服务的响应时间和本机资源。

## HTTP 和原生 WebSocket

这两种工作负载直接填写 `request`。下面的对象可以替换试跑示例中 `workloads` 数组里的对象。使用前需在目标地址启动能回复消息的 WebSocket 服务。

```json
{
  "kind": "websocket",
  "clients": 2,
  "request": {
    "url": "ws://127.0.0.1:9001/echo",
    "headers": {"X-Test": "echo"},
    "body": "hello",
    "timeout_ms": 2000
  },
  "load": {"total_duration_ms": 10000}
}
```

| 请求字段 | 填写规则 |
| --- | --- |
| `url` | HTTP 使用 `http://` 或 `https://`，原生 WebSocket 使用 `ws://` 或 `wss://`。地址必须有主机，不能带用户密码、片段或端口 0。HTTPS 和 WSS 使用系统信任的根证书。 |
| `method` | HTTP 默认 `GET`，还支持 `POST`、`PUT`、`PATCH`、`DELETE`、`HEAD`、`OPTIONS`。 |
| `expected_status` | HTTP 省略该字段或传 `null` 时接受所有 2xx 响应。传入 100 至 599 的整数时要求精确匹配。 |
| `headers` | 最多 128 个请求头，名称忽略大小写且不能重复，值为字符串。WebSocket 在握手时发送这些请求头。 |
| `body` | UTF-8 字符串，默认空串，最多 1 MiB。JSON 请求体也要写成字符串。 |
| `timeout_ms` | 一次完整往返的超时时间，1 至 300,000 毫秒，默认 5,000。 |

客户端负责设置 `Host`、`Connection`、`Content-Length`、`Transfer-Encoding`、`Upgrade`、`Sec-WebSocket-Key` 和 `Sec-WebSocket-Version`。请在自定义请求头中省略这些字段。

HTTP 客户端复用连接，读完整个响应后判断状态码，不自动跟随重定向。原生 WebSocket 每个客户端复用一条连接，发送文本后等待下一条文本或二进制消息。收到数据帧就计为成功，不校验回复内容。Ping 和 Pong 不计入回复。首次往返包括握手，连接失败后下次尝试会重连。

## 创建 MQTT 连接配置

先为测试 Broker 建立配置。以下命令沿用试跑时设置的 `api` 变量，请将主机和端口改成实际目标。

```bash
curl -sS "$api/broker-profiles" -H 'Content-Type: application/json' --data '{
  "name": "Local MQTT",
  "protocol": "mqtt",
  "mqtt_version": "v3_1_1",
  "host": "127.0.0.1",
  "port": 1883,
  "keepalive_secs": 30,
  "connection_timeout_secs": 5
}'
```

把响应中的 `id` 填入下方的 `broker_id`。测试结果中的 `ok` 表示连接是否成功，`elapsed_ms` 和 `error` 分别给出耗时和失败原因。

```bash
broker_id=REPLACE_WITH_BROKER_ID
curl -sS -X POST "$api/broker-profiles/$broker_id/test-connection"
```

`mqtt_version` 可选 `v3_1_1` 或 `v5_0`。Broker 的 `protocol` 可选 `mqtt`、`mqtts`、`ws` 或 `wss`。通过 WebSocket 传输 MQTT 时，在 Broker 配置中指定 `websocket_path`，工作负载仍使用 MQTT 的连接、发布或订阅类型。

下面是一条 MQTT 发布工作负载。将 `broker_profile_id` 替换为刚才返回的配置 ID，再放入场景的 `workloads` 数组。

```json
{
  "kind": "pub",
  "broker_profile_id": "REPLACE_WITH_BROKER_ID",
  "clients": 2,
  "start_number": 1,
  "client_id_template": "bench-{mode}-{i}",
  "topics": {"topic_template": "devices/{i}/events"},
  "qos": "qos1",
  "retain": false,
  "load": {"total_duration_ms": 10000}
}
```

- `conn` 建立连接，`pub` 发布消息，`sub` 订阅消息。发布端和订阅端应使用匹配的主题及各自独立的客户端 ID。
- `{i}` 展开为从 `start_number` 开始的客户端编号，`{mode}` 展开为工作负载类型。`qos` 可取 `qos0`、`qos1` 或 `qos2`。
- 通过 `GET /network-interfaces` 查询本机网卡。使用 `manual_random` 或 `manual_round_robin` 作为 `network_bind_mode` 时，需要在 `bind_interfaces` 中指定网卡名称。

## 配置 MQTT 消息体

将下面的对象提交给 `POST /payload-profiles`，再把响应中的 `id` 赋给工作负载的 `payload_profile_id`。固定字节消息可携带时间戳，方便订阅端计算延迟。启用时间戳时建议至少预留 40 字节。

```json
{
  "name": "Timed payload",
  "kind": {"kind": "fixed_bytes", "size": 256, "with_timestamp": true}
}
```

如需模拟设备上报，可以用 JSON 模板。`vars` 将自定义变量名映射到 `client_id`、`now_ms`、`now_iso` 或 `counter`，直接使用内置变量时传 `{}`。字符串变量在模板中要加双引号。

```json
{
  "name": "Device events",
  "kind": {
    "kind": "json_template",
    "template": "{\"device\":\"{{id}}\",\"time\":{{now_ms}},\"seq\":{{counter}}}",
    "vars": {"id": "client_id"}
  }
}
```

如需纯数字序列，使用 `{"name":"Sequence","kind":{"kind":"counter","width":8}}`。每个发布客户端独立从 1 开始计数，不足指定位数时在左侧补零。

## 保存和复用场景

在同一个终端中，把最初的 `scenario` 保存下来。将返回的 `id` 填入 `scenario_id`，等待前一次运行结束后再执行启动命令。每次启动都会返回新的 `run_id`。

```bash
curl -sS "$api/scenarios" -H 'Content-Type: application/json' --data "$scenario"
scenario_id=REPLACE_WITH_SCENARIO_ID
curl -sS -X POST "$api/scenarios/$scenario_id/run"
```

`/scenarios`、`/broker-profiles` 和 `/payload-profiles` 使用相同的管理方式。将下表中的 `{resource}` 替换为对应的资源名。

| 请求 | 用途 |
| --- | --- |
| `GET /{resource}`、`POST /{resource}` | 列出或保存定义 |
| `GET /{resource}/{id}` | 获取单项定义 |
| `PATCH /{resource}/{id}` | 更新定义。先读取原对象，再提交修改后的完整对象，遗漏字段会恢复默认值。 |
| `DELETE /{resource}/{id}` | 删除定义。删除 Broker 或消息体配置前，先检查仍引用它的场景。 |

`GET /templates?limit=80` 返回只读 MQTT 预设。要给已保存的场景设置基线，向 `POST /scenarios/{id}/baseline` 提交 `{"run_id":"运行 ID"}`。提交 `{"run_id":null}` 可以清除基线。

拿到运行 ID 后，继续查看[实时事件、指标与报告下载](events.md)。
