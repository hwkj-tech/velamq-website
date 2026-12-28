# Local Runtime diagnostics

Use the console on the edge host to distinguish device read failures from Cloud connectivity issues and MQTT delivery problems.

This local UI belongs to the full Runtime. Check managed Lite and Micro plan status and version acknowledgements in [Cloud](read-plans.md).

## Start the daemon

**Trying this on one machine?** Use the start commands in the [simulator lab](lab.md) instead. The commands below assume a configured test environment. The initial demo device and broker addresses are not loopback addresses. Verify both destinations in Cloud before starting Runtime.

Start the local Cloud demo as described in the [quickstart](quickstart.md). If Runtime is already running, open the address below instead of launching another process against the same RocksDB directory. Otherwise, open another terminal at the root of the VelaEdge source tree and run:

```bash
cargo run -p edge-runtime --bin edge-runtime -- --config configs/edge.sample.toml --check-config
cargo run -p edge-runtime --bin edge-runtime -- --config configs/edge.sample.toml
```

The first command validates startup settings and referenced credentials and certificate files, then exits. It does not test device connectivity. The second starts the sample daemon. Edge `edge-dev` connects to the local EdgeLink gateway at `127.0.0.1:18080`. The standalone `--allow-simulated` example runs one collection cycle and exits, so it cannot keep the diagnostics page open.

On the Runtime host, open `http://127.0.0.1:19090/`. If the loopback port is busy, Runtime chooses a temporary port. Use the URL in the `Runtime health page started` log entry. The read-only console is embedded in Runtime and needs no separate web server. The diagnostic endpoints have no sign-in requirement. Keep the listener on loopback and off the public internet.

![Runtime on the edge host · Check identity and EdgeLink at the top left, counters in the middle and the active version below](velaedge/ve-runtime-en.png)

## Verify the active configuration

**For a newly enrolled edge**, copy the sample to a new file in the same directory, such as `configs/edge.local.toml`, and use that path in both commands above. Set `runtime.edge_id` to the enrolled ID. Adjust `runtime.runtime_id`, `runtime.device_id`, dedicated data paths and `cloud.gateway_address`. For token-based enrollment, set `access_token_env = "EDGEOPS_EDGE_TOKEN"` under `[cloud]` and supply that edge's token through the process environment. Do not put the token in the file or use a Cloud admin token.

The startup file sets the edge identity, data paths, health listener, Cloud gateway and MQTT feature switch. Relative paths resolve from the TOML file's directory. Cloud supplies the device connections, points, [collection flows and MQTT outputs](flows.md). Runtime validates the package and stores the active configuration in RocksDB.

On first startup, the page can open before the first configuration arrives, but there are no collection tasks yet. Once a configuration is active, the daemon can continue collecting locally during an EdgeLink outage. Check the version in Active config to confirm that an edit in Cloud has reached the device.

## Choose a view

| View | What to check |
| --- | --- |
| Overview | Compare cycle success rate, points per cycle, queued messages and the control link to distinguish read failures from EdgeLink outages. |
| Protocols | Inspect data quality, timeouts, reconnects and the circuit breaker by connection. The capabilities table lists supported operations, not connected devices. |
| MQTT transport | Check each output's session state, last topic, last ACK, last error and the local backlog. |
| Active config | Verify the edge ID and version against the redacted configuration JSON. |
| Diagnostics | Refresh a snapshot of the endpoint responses to inspect HTTP status codes and bodies. |

The other views refresh about every two seconds while visible. Pausing refresh does not stop collection. Switch languages at the top right or open `http://127.0.0.1:19090/?lang=en#mqtt` to go directly to MQTT transport in English.

## Match protocol reads to MQTT delivery

![Protocols · Find modbus-line-a in the connections table, then compare the connection and circuit breaker states](velaedge/ve-protocol-en.png)

A closed circuit breaker allows requests through. It does not mean the connection is closed. Match the protocol and connection ID, then compare successful reads, timeouts and quality over two refreshes. If reads do not advance, check the active endpoint and task interval. The capability list below does not count connected devices.

![MQTT transport · Follow velamq-main to its broker, client ID, last topic and publish results](velaedge/ve-mqtt-en.png)

In the [local lab](lab.md), `modbus-line-a` reads the device and `velamq-main` publishes messages. The names do not need to match. Subscribe to the resolved last topic, not a template containing `{edge_id}`. If the two views disagree, [compare report times and queue counters](troubleshooting.md).

## Check probes and read-only endpoints

| GET path | How to interpret the response |
| --- | --- |
| `/healthz` | HTTP 200 means the local service is alive, not that devices are connected. |
| `/readyz` | Returns 200 if a configuration is active and health is neither Critical nor Offline. Otherwise it returns 503. A degraded edge can still be ready. |
| `/api/health` | Inspect current metrics. Compare local `collection_activity` with Cloud connectivity under `control_plane`. |
| `/api/history` | Up to 120 local trend samples in process memory. They reset on restart and do not contain raw device messages. |
| `/api/config` | Returns the active configuration, or 404 before one is available. |

The configuration copy masks MQTT and OPC UA password environment variable references and the OPC UA user private key path. Review device addresses, identifiers and topics before sharing the response.

## Collection works but VelaMQ receives no messages

1. In Overview, compare Points per cycle with MQTT messages per cycle. A successful read does not always trigger a publish. If no messages were generated, check reporting conditions and output nodes.
2. Open MQTT transport. If MQTT is disabled, check `features.mqtt_uplink` in the startup file. If no outputs are configured, inspect Active config. For an existing session, verify the broker, client ID, last topic and last error.
3. Watch successful publishes, backlog and the age of the oldest queued record over several refreshes. A rising success count and falling backlog indicate replay. If the queue is empty but the subscriber receives nothing, verify the subscriber's broker, topic filter and permissions.

In daemon mode, Runtime writes pending messages to RocksDB and replays them in the background in FIFO order. QoS 0 counts a successful local send; QoS 1 and 2 require broker confirmation. An interruption before confirmation can result in duplicate delivery. Consumers should deduplicate messages. Monitor disk space during extended outages, as the queue has no automatic capacity limit.

Queued messages retain their original routes. Drain the queue before changing the output ID, broker address or client ID. Otherwise an old message may block subsequent deliveries. Neither snapshot playback nor the fault lab on the [monitoring wall](monitoring.md) triggers actual MQTT replay.
