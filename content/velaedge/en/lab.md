# Local lab: Modbus TCP to VelaMQ

Reproduce the `edge-dev` setup shown in the screenshots using the pump simulator in the repository. A standalone Runtime reads pressure and running state, then publishes one status message to VelaMQ. A separate MQTT client verifies receipt. You need neither a serial port nor a physical device.

## Prepare an isolated environment

This lab uses Cloud's built-in demo. You do not need to create a product or enroll an edge. The [seven-point Modbus RTU flow](flows.md) is a different configuration. Do not use its point set or `/readable` topic here.

| Component | Lab settings |
| --- | --- |
| Edge / device | `edge-dev` / `pump-1` |
| Connection | `modbus-line-a`, Modbus TCP, reading only from the local simulator |
| Points | `pressure`: holding register `40001` in MPa; `running`: coil `00001`, Boolean |
| Collection flow | `pump_status`, 1000 ms interval, output to `velamq-main` |
| MQTT topic | `factory/edge-dev/pump-1/status` |

Use the [quickstart](quickstart.md) to get revision `0421275` and the build tools. Skip the regular startup commands. You also need Bash, `curl`, `jq` and a separate MQTT subscriber. Have a dedicated VelaMQ test broker already listening for MQTT/TCP on loopback only at `127.0.0.1:18992`. The example assumes anonymous access on this listener. Anonymous MQTT and disabled management authentication are for isolated tests only. Do not use a production broker or an existing edge database.

Open four Bash terminals at the repository root. Confirm that ports `18363`, `19363`, `15023` and `19090` are free. In terminal A, build Runtime using Cargo's default output directory:

```bash
cargo build --locked -p edge-runtime --bin edge-runtime
```

## Start a fresh Cloud instance and the simulator

**Terminal A**: Start Cloud with a temporary SQLite database. The HTTP port is `18363` and the EdgeLink gateway port is `19363`. Note the printed temporary directory and verify that both listeners in the log use `127.0.0.1`. If startup fails or a port is occupied, stop here to avoid sending configuration requests to a different service.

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

Open `http://127.0.0.1:18363/` and find `edge-dev` in Edge nodes. The demo database contains initial metrics, so a Healthy status alone does not establish that this test is working.

**Terminal B**: Start the simulator and leave it running. Resolve any bind error before continuing. Do not start Runtime yet: the initial demo connection does not point to the local simulator.

```bash
cargo run --locked -p edge-runtime --bin modbus-tcp-simulator -- \
  --bind 127.0.0.1:15023
```

## Subscribe to the status topic first

**Terminal C**: Connect to the same VelaMQ broker with a Client ID different from Runtime's. The example uses `mosquitto_sub` as a client. The `-v` flag prints the topic and payload, and `-R` skips retained messages delivered on subscription. A graphical MQTT client can use the same address and exact topic.

```bash
mosquitto_sub -h 127.0.0.1 -p 18992 -i lab-observer \
  -t 'factory/edge-dev/pump-1/status' -v -R
```

Keep the subscription open. If new messages arrive before Runtime starts, check for other publishers on that topic. If VelaMQ uses another loopback port, change both `-p` here and the port in `lab_broker` below. Keep the loopback host.

## Redirect both connections to loopback and start Runtime

**Terminal D**: Use this block only with the fresh demo database. It updates the protocol connection, fetches the MQTT settings and changes only `broker`, preserving the sink ID, Client ID and other fields. Both read-back checks must print `true` before Runtime starts. Run the entire block, not the final command alone.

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

Runtime uses a fresh temporary RocksDB database, so an old active configuration or pending queue cannot affect this run. Note the second temporary directory and the address printed next to `Runtime health page started`.

## Verify collection, publishing and receipt

Open `http://127.0.0.1:19090/#mqtt`, using the port from the startup log if it differs. Wait a few collection cycles, then check these three places:

1. Under Overview, inspect Collection metrics. A normal cycle shows 2 points per cycle and 1 MQTT message per cycle. Both points travel in one message.
2. In MQTT transport, check for `1 / 1` sessions online. The broker for `velamq-main` should be local, Successful publishes should increase across refreshes, and Last topic should match the subscription in terminal C. Cumulative totals will differ from the screenshot.
3. In terminal C, look for a fresh message on `factory/edge-dev/pump-1/status`. Check the JSON for `edge_id` set to `edge-dev`, `device_id` set to `pump-1` and `config_id` set to `pump_status`. Under `values`, look for a numeric `pressure` and a Boolean `running`. The simulator toggles the running coil every 15 seconds without manual writes.

![Runtime MQTT transport showing 1 / 1 sessions online, successful publishes and the last topic](velaedge/ve-mqtt-en.png)

This is an actual message captured by the independent subscriber. The timestamp and configuration version may differ in your run.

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

The subscriber received a numeric `pressure` of `0`, not a missing message. The simulator exposes its changing pressure values at other registers. Neither zero nor a `good` quality label verifies the calibration of a physical sensor. Stay subscribed for at least 30 seconds and compare messages with different `ts` values. Watch `running` toggle twice, for example `true → false → true`, to confirm that fresh data keeps arriving.

## Troubleshoot and stop the lab

| Symptom | Next check |
| --- | --- |
| Terminal D reports an HTTP error or prints `false` | Stop at the checks. Verify that terminal A uses the new demo database and port `18363`. Inspect the connection ID, protocol and addresses returned by the API. |
| EdgeLink is connected but no points arrive | In [Runtime diagnostics](runtime.md), check Active config for `127.0.0.1:15023`, then inspect successful reads and timeouts under Protocols. |
| Reads succeed but MQTT shows `0 / 1` | Check the VelaMQ listener port, transport and authentication requirements. Review Last error and Backlog. |
| Successful publishes increases but terminal C shows nothing | Compare the broker and exact topic. Confirm the subscriber uses a different Client ID from Runtime, then wait for a fresh cycle after subscribing. |

When finished, press `Ctrl+C` in terminal D to stop Runtime first. Then stop the subscriber in C, the simulator in B and Cloud in A. The two temporary directories retain this run's data. Use fresh directories for another run.
