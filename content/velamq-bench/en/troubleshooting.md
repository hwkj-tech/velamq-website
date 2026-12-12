# Troubleshooting

Check the local health endpoint first. Reproduce the issue with a single request or client, then increase concurrency and rate in small steps.

## The console is missing or only shows MQTT

Open `http://127.0.0.1:8088/api/v2/health`. If the connection fails, check the terminal for startup errors and confirm the address and port. If JSON loads but the console fails, check `web/dist/index.html`, the assets directory and the [environment variables](install.md).

If HTTP and WebSocket are missing from Workbench, confirm that the binary and Web files came from the same multi-protocol preview package. MQTT over WebSocket in older builds connects to MQTT brokers.

## Another test cannot start

Each instance runs one test at a time. Open the active run from the top bar. Wait for it to finish or select Stop if it can end early. Scripts can check `active_run_id` with `GET /api/v2/runtime/state`. To run multiple workloads together, use a [parallel stage](scenarios.md).

## Requests fail or time out

| Symptom | What to check |
| --- | --- |
| HTTP returns 3xx | Redirects are disabled. Use the destination URL or specify the expected redirect status. |
| HTTPS or WSS handshake fails | Verify the hostname, certificate dates and the trust chain on the service host. |
| WebSocket connects but has no successful replies | Confirm the server returns a data frame after receiving text. Ping and Pong do not complete an exchange. |
| MQTT disconnects immediately | Check for duplicate client IDs and a version mismatch. Review the broker logs. |
| MQTT publishes are counted but no messages arrive | Check topic expansion, subscription timing and permissions for each client. |

Try the smallest examples for [HTTP](http.md), [WebSocket](websocket.md) and [MQTT](mqtt.md) with the same target and test credentials.

## Throughput falls below the target

Check Total rate versus Per client, then compare target and measured rates over the same interval. Each HTTP or native WebSocket user handles one exchange at a time. With an average duration of 0.2 seconds, ten concurrent users could finish roughly 50 exchanges per second under ideal conditions. Check available resources on both hosts before adding clients.

## MQTT latency is missing or P95 values differ

A subscriber needs messages with recognizable timestamps to record delivery latency. Test a publisher and subscriber together with a timestamped 256-byte fixed payload. Charts show the measured percentile for each window. The report estimates it across the whole run using merged histograms. See [Results and comparisons](reports.md).

## History is missing after a restart

Check the effective `VELAMQ_DATA_DIR` and executable location. The default is `data` beside the executable. If an upgrade changed directories, back up the original data and verify a copy first. Only the latest run's logs are kept in memory. Save important observations in notes.
