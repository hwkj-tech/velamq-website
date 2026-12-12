# API v2 guide

Start a local HTTP benchmark with curl, then combine HTTP requests, WebSocket messages and MQTT clients in reusable scenarios.

[Download the full API v2 reference (Markdown)](./velamq-bench/api.md)

## Run a local health check

Start VelaMQ Bench and run the commands below in a shell. Two clients share a target of ten requests per second for five seconds against the built-in health endpoint. If you changed the listening address, update both `api` and `request.url`.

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

The health check returns `{"status":"ok"}`. The second request, `POST /runs`, runs the scenario immediately. A successful start returns HTTP 201. Keep the `run_id` from the response to check progress, subscribe to events or download reports. The server executes one local run at a time and returns HTTP 400 if you try to start a second one.

All paths on this page are relative to `/api/v2`. The machine running VelaMQ Bench generates the traffic, so `127.0.0.1` in a target URL points to that machine. Only benchmark services you have permission to test.

## Arrange stages and workloads

A scenario can include a `name`, `description`, `tags` and an ordered array of `stages`. Include at least one workload in the scenario. The server generates missing IDs and replaces duplicate workload IDs.

- A `parallel.workloads` array starts its workloads together. For example, run HTTP requests alongside MQTT publishing to observe how the service handles both traffic types.
- A `sequential.workloads` array runs its workloads in order. A short warm-up can precede a sustained test.
- Each stage waits for all workloads in the previous stage to finish.

Set these fields on each workload. Specify `kind`, `clients` and a duration appropriate for the target.

| Field | Meaning | Default |
| --- | --- | --- |
| `kind` | `http`, `websocket` or one of the MQTT operations `conn`, `pub`, `sub` | `pub` |
| `clients` | Maximum concurrent workers, 1–100,000 | 100 |
| `sample_interval_ms` | Time between samples, 1–60,000 ms | 1,000 |
| `load.total_duration_ms` | Duration including client startup. HTTP and WebSocket require a positive value. | 60,000 |
| `load.connect_shape` | Target number of new clients per second | 100 per second |
| `load.message_shape` | Target HTTP requests, WebSocket exchanges or MQTT publishes per second | 1 per second |
| `load.message_rate_scope` | `per_client` gives each client the target rate. `cluster_total` shares it across all local clients in this workload. | `per_client` |

## Choose a load curve

Both `connect_shape` and `message_shape` accept a JSON object. Rates use operations per second and durations use milliseconds.

| Curve | Example |
| --- | --- |
| Constant rate | `{"shape":"flat","rate":20}` |
| Linear ramp followed by the final rate | `{"shape":"ramp","from":1,"to":20,"duration_ms":5000}` |
| Steps followed by the last rate | `{"shape":"step","stages":[{"rate":5,"duration_ms":5000},{"rate":20,"duration_ms":5000}]}` |
| Sustained rate for a specified interval | `{"shape":"soak","rate":10,"duration_ms":60000}` |
| Peak at the start of each period | `{"shape":"spike","baseline":2,"peak":20,"peak_duration_ms":1000,"period_ms":5000}` |

For HTTP and WebSocket, use finite, nonnegative rates with at least one positive rate per curve. Durations must be positive and the peak duration must fit within the period. Each client handles one request or exchange at a time. Response time and local resources affect the throughput you can achieve.

## HTTP and native WebSocket

Both workload types use an inline `request` object. To try the following example, start a WebSocket service that replies to messages at the given address. Replace the object in the first example's `workloads` array with this one.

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

| Request field | Accepted values |
| --- | --- |
| `url` | Use `http://` or `https://` for HTTP and `ws://` or `wss://` for native WebSocket. Include a host and omit credentials, fragments and port zero. HTTPS and WSS use system trust roots. |
| `method` | HTTP defaults to `GET` and also supports `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD` and `OPTIONS`. |
| `expected_status` | For HTTP, omit this field or set it to `null` to accept all 2xx responses. An integer from 100 to 599 requires an exact match. |
| `headers` | Up to 128 headers with unique case-insensitive names and string values. WebSocket clients send these during the handshake. |
| `body` | A UTF-8 string up to 1 MiB, empty by default. Encode a JSON body as a string. |
| `timeout_ms` | Timeout for one complete exchange, 1–300,000 ms. Default 5,000. |

Leave `Host`, `Connection`, `Content-Length`, `Transfer-Encoding`, `Upgrade`, `Sec-WebSocket-Key` and `Sec-WebSocket-Version` out of custom headers. The client manages them.

HTTP clients reuse connections, read the full response before checking its status and disable redirects. Each native WebSocket client reuses one connection. After sending text, it waits for the next text or binary message. Any data message counts as success regardless of its contents. Ping and Pong frames do not count as replies. The first exchange includes the handshake. After a failed exchange, the next attempt opens a fresh connection.

## Create an MQTT broker profile

Use the `api` variable from the health check. Set the host and port to those of your test broker.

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

Set `broker_id` to the returned `id`. Check the `ok` field in the connection test response. The other fields include the duration in `elapsed_ms` and the failure reason in `error`.

```bash
broker_id=REPLACE_WITH_BROKER_ID
curl -sS -X POST "$api/broker-profiles/$broker_id/test-connection"
```

Choose `v3_1_1` or `v5_0` for `mqtt_version`. Broker transports include `mqtt`, `mqtts`, `ws` and `wss`. For MQTT over WebSocket, set `websocket_path` in the broker profile and select an MQTT connection, publish or subscribe workload.

This example publishes MQTT messages. Replace `broker_profile_id` with your broker profile ID, then add the object to the scenario's `workloads` array.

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

- `conn` establishes connections, `pub` publishes and `sub` subscribes. Use matching topics and distinct client IDs for publishers and subscribers.
- `{i}` expands to the client number starting at `start_number`. `{mode}` expands to the workload kind. Accepted `qos` values are `qos0`, `qos1` and `qos2`.
- List local interfaces with `GET /network-interfaces`. When `network_bind_mode` is `manual_random` or `manual_round_robin`, supply interface names in `bind_interfaces`.

## Set an MQTT payload

Send this object to `POST /payload-profiles` and use the returned `id` as the workload's `payload_profile_id`. Fixed-size payloads can carry a timestamp to measure subscriber latency. Allow at least 40 bytes when timestamps are enabled.

```json
{
  "name": "Timed payload",
  "kind": {"kind": "fixed_bytes", "size": 256, "with_timestamp": true}
}
```

Use a JSON template to generate device events. The `vars` object maps custom names to `client_id`, `now_ms`, `now_iso` or `counter`. Set it to `{}` if you use the built-in names directly. Quote string variables in the template.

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

For a decimal sequence, use `{"name":"Sequence","kind":{"kind":"counter","width":8}}`. Each publisher starts at 1 and pads shorter values on the left with zeros.

## Save and reuse a scenario

In the same shell, save the `scenario` from the first example. Set `scenario_id` to the returned `id`. Wait for any active run to finish before starting the saved scenario. Each start produces a new `run_id`.

```bash
curl -sS "$api/scenarios" -H 'Content-Type: application/json' --data "$scenario"
scenario_id=REPLACE_WITH_SCENARIO_ID
curl -sS -X POST "$api/scenarios/$scenario_id/run"
```

The same operations apply to `/scenarios`, `/broker-profiles` and `/payload-profiles`. Replace `{resource}` with the corresponding resource name.

| Request | Purpose |
| --- | --- |
| `GET /{resource}`, `POST /{resource}` | List or save definitions |
| `GET /{resource}/{id}` | Retrieve one definition |
| `PATCH /{resource}/{id}` | Update a definition. Read the existing object first and submit the full edited object. Omitted fields receive defaults. |
| `DELETE /{resource}/{id}` | Delete a definition. Check for scenarios that still reference a broker or payload profile before removing it. |

`GET /templates?limit=80` lists read-only MQTT presets. To set a baseline for a saved scenario, send `{"run_id":"YOUR_RUN_ID"}` to `POST /scenarios/{id}/baseline`. Send `{"run_id":null}` to clear it.

With the run ID, continue to [live events, metrics and report downloads](events.md).
