# Troubleshoot offline edges and missing messages

Cloud shows an offline edge that is still collecting data, or a subscriber sees no messages despite a 100% collection success rate. Compare two readings from the same edge to find where the data stops.

## Identify the edge and the last report

In Cloud, open Operations → Runtime status. If you have multiple edges, go to Edge nodes, click Monitor on the target row and check the edge ID at the top right. In the fleet view, Last report is the newest timestamp across all visible edges. It can hide a stale report from one edge.

![Cloud Runtime status: check the last report, MQTT transport, protocol collection and runtime events for the target edge](velaedge/ve-status-en.png)

| What you see | What it means | Next check |
| --- | --- | --- |
| No metrics received yet | No snapshot for this edge is visible in the current scope. | Verify the project and edge ID, then check whether Runtime established an EdgeLink session and sent its first report. |
| Edge offline, protocols and MQTT disconnected together | Cloud calculates heartbeat age from the snapshot timestamp. When the age in whole seconds exceeds 30, Cloud marks all three as disconnected. | Compare the two host clocks and check Runtime locally before treating this as simultaneous device and broker failures. |
| Last report keeps advancing but no new data arrives | The page refreshes every 5 seconds. New reports show that metrics are arriving, but do not prove that the device returned fresh values. | Find the connection in Protocol collection, then compare samples, queued messages and publishes below. |

## Check each service on its own host

These are read-only GET requests using the [local quickstart](quickstart.md) addresses. With containers, run each check where the corresponding loopback listener is reachable. Start on the **Cloud host**:

```bash
curl -sS --max-time 3 -o /dev/null -w 'Cloud live: HTTP %{http_code}\n' http://127.0.0.1:8080/health/live
curl -sS --max-time 3 -o /dev/null -w 'Cloud ready: HTTP %{http_code}\n' http://127.0.0.1:8080/health/ready
```

On the **Runtime host**, check the port in the `Runtime health page started` log entry. If different, replace `19090` here and in the next example.

```bash
curl -sS --max-time 3 -o /dev/null -w 'Runtime live: HTTP %{http_code}\n' http://127.0.0.1:19090/healthz
curl -sS --max-time 3 -o /dev/null -w 'Runtime ready: HTTP %{http_code}\n' http://127.0.0.1:19090/readyz
```

- **Connection error or HTTP 000**: There was no HTTP response. Use the curl error to check the process, listener and port.
- **Cloud live 200, ready 503**: Inspect the response body of `/health/ready`. If `checks.sqlite` is `unavailable`, check the Cloud storage logs.
- **Runtime live 200, ready 503**: Check Active config in [local diagnostics](runtime.md). No active configuration or a health state of `Critical` or `Offline` causes this response.
- **All probes return 200**: Continue down the data path. A degraded Runtime may still be ready. These probes do not test subscriber delivery.

## Take two readings and find the gap

Run this command with `curl` and `jq` on the Runtime host. Repeat after at least two polling intervals of the target flow. For windowed or change-based reporting, allow the window to close or the reporting condition to occur.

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

Check that `started_at`, `version` and `generation` match. Take a fresh pair after a restart, configuration change or replacement of the MQTT connection group. `updated_at` tracks diagnostic updates; `cycle` is the time of the last collection cycle. A `null` value means the information is unavailable, not zero.

`samples` and `queued` count all samples collected and collection messages enqueued by this process. `pending` is the current queue depth. When several flows share these counts, inspect the individual protocol connection and MQTT output locally before drawing conclusions about a single point.

| Change between readings | Where to look |
| --- | --- |
| `link.connected` is false but `cycle` and `samples` advance | Collection continues locally. Compare `link.last_success_at` with the last Cloud report. Check the EdgeLink gateway address and control link errors. |
| `cycle` does not advance | Check the active version, whether the flow is enabled and its polling interval. If other flows are active, watch the target connection's read count. |
| `samples` rises but the values look wrong | In Protocol collection → Data quality, check the latest code and changes in G (good), U (uncertain) and B (bad). Last known value is not a fresh reading. For Decode error, check the [point address, type and decoding sample](point-sets.md). |
| `samples` rises but `queued` stays flat | Check `mqtt_enabled` and whether `sinks` has any entries. Then check [flow connections](flows.md), thresholds and processor errors. |
| `queued` rises, `sent` stays flat and both `pending` and `oldest_s` rise | Messages are entering the queue and the oldest record is aging. Check the output session, last error and change in `failed`. After a connection change, verify that the original route for the first queued record is still available. |
| `sent` rises but the subscriber sees nothing | QoS 0 counts a successful local send. QoS 1 and 2 require broker confirmation. Neither proves subscriber receipt. Use a separate client ID on the same VelaMQ broker, verify subscribe permissions and Last topic, then subscribe before the next report. |

## Example: a backlog after reconnection

Assume one flow combines seven pressure points into a single message for one MQTT output. These three readings are illustrative, not field measurements.

| Reading | samples | queued | sent | failed | pending |
| --- | --- | --- | --- | --- | --- |
| A | 700 | 100 | 96 | 2 | 4 |
| B | 714 | 102 | 96 | 3 | 6 |
| C | 728 | 104 | 103 | 3 | 1 |

From A to B, 14 samples produced two messages and no new publish succeeded. From B to C, two new messages entered the queue and seven publishes succeeded. The backlog fell by five. The queue is draining even though `failed` still reads 3: there were no new failures in that interval.

In the current Runtime daemon, Local buffer and Pending sync both reflect the same MQTT outbox. Only one record remains at C. Watch for the queue to empty and check the topic and fields of a fresh message at the subscriber.

## Hand off the evidence

Record the time range and time zone, an edge alias, configuration version, both readings, the connection's quality code and a redacted error summary. For a replay, note the relevant frame times before leaving the [monitoring wall](monitoring.md). Omit full configurations, tokens, real addresses and raw business payloads.
