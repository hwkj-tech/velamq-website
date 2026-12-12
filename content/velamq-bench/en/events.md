# Monitoring and reports

Use a run ID to track progress, subscribe to live events, interpret protocol metrics and save reports or portable data bundles through API v2.

## Check run status

Replace `run_id` with the ID returned when you started the run. The examples use the default listening address and reuse these two shell variables.

```bash
api=http://127.0.0.1:8088/api/v2
run_id=REPLACE_WITH_RUN_ID
curl -sS "$api/runtime/state"
curl -sS "$api/runs/$run_id"
```

`GET /runtime/state` returns the service's `active_run_id` and current runtime `state`. For a particular run, read `status` from `GET /runs/{id}`. The response also contains a `workloads` array. Parse each workload's `config_snapshot_json` string as JSON to inspect its definition at startup.

| Run status | Meaning |
| --- | --- |
| `pending`, `running` | The run is waiting to start or still collecting measurements. |
| `completed` | The run finished on schedule. Check the error counters for failed operations. |
| `stopped` | The engine processed a stop request and retained the samples collected before shutdown. |
| `failed` | Execution failed. Check the runtime logs for details. |

To end a run early, call `POST /runs/{id}/stop`. The runtime can briefly show `stopping` while it releases clients. Continue checking the run record until its status is `stopped`, `completed` or `failed`.

```bash
curl -sS -X POST "$api/runs/$run_id/stop"
```

## Read snapshots

`GET /runs/{id}/snapshots` returns samples in insertion order. To select one workload, take its `id` from the run's `workloads` array and pass it as `run_workload_id`. The separate `workload_id` field identifies the original workload in the scenario.

```bash
curl -sS "$api/runs/$run_id/snapshots?since_ms=0&limit=1000"

rw_id=REPLACE_WITH_RUN_WORKLOAD_ID
curl -sS "$api/runs/$run_id/snapshots?run_workload_id=$rw_id&since_ms=0"
```

- `since_ms` is an inclusive offset from the beginning of the run. Each sample has a timestamp in `ts` and an elapsed time in `elapsed_ms`.
- `limit` defaults to 1,000 and accepts up to 20,000 samples. To retrieve all measurements from a long run, read `snapshots` in its final JSON report.
- Multiple samples can share an elapsed millisecond, especially around client shutdown. Resume from the last millisecond you processed and deduplicate records using `run_workload_id` and the full `ts` timestamp.

## Subscribe to SSE events

Use `curl -N` to disable output buffering. Press `Ctrl+C` to close the subscription. The benchmark continues to run.

```bash
curl -sS -N "$api/runs/$run_id/events?since_ms=0&limit=1000"
```

The server replays saved metrics before streaming live events for the run. The `run_workload_id`, `since_ms` and `limit` query parameters apply only to replay. To follow one workload, continue filtering live events by ID in your client.

| Event name | JSON fields in data |
| --- | --- |
| `run_state` | `run` contains runtime state, including `run.status`. |
| `workload_metric` | `run_workload_id` and `snapshot` |
| `workload_log` | `log` and a nullable `run_workload_id` |
| `annotation` | `annotation` contains the new note. |
| `lagged` | `skipped` gives the number of skipped events. |

After a `lagged` event or lost connection, query snapshots from your last recorded `elapsed_ms` and remove duplicates. If workloads sample at different intervals, track progress separately for each workload. Resume replay from the earliest of those offsets. Fetch saved notes using `GET /runs/{id}/annotations`.

## Interpret protocol metrics

Each workload maintains its own counters. For mixed scenarios, inspect each workload first, then use the report to assess total throughput.

| Snapshot field | HTTP and native WebSocket | MQTT |
| --- | --- | --- |
| `connected` | Active HTTP workers or open WebSocket connections | Online MQTT clients |
| `published` | Requests or exchanges started | Publications queued by the client |
| `received` | Successful responses | Messages delivered to subscribers |
| `errors` | Timeouts, network or protocol failures, unexpected HTTP status codes | Client or connection errors |
| `latency_count` | Finished attempts with measured latency, including failed attempts | Received messages carrying valid send timestamps |

`connected` is an instantaneous measurement. The other fields in the table are cumulative for each workload. `publish_rate`, `receive_rate`, `connect_rate` and `error_rate` express the rate per second over the current sampling window. For example, an `error_rate` of 2 means two errors per second. A deadline or manual stop can cancel requests in flight, leaving `published` higher than the sum of `received` and `errors`.

Latency uses milliseconds. `latency_p50_ms`, `latency_p95_ms` and `latency_p99_ms` describe the median, 95th percentile and 99th percentile for the current sampling window. MQTT delivery counts also depend on subscription patterns. One publication may reach several subscribers.

## Download and verify reports

Wait for a terminal status to get final statistics. These commands write the reports to the current directory, using the run ID in each filename.

```bash
curl -fsS "$api/runs/$run_id/report" -o "$run_id.json"
curl -fsS "$api/runs/$run_id/report.csv" -o "$run_id.csv"
curl -fsS "$api/runs/$run_id/report.svg?lang=en" -o "$run_id.svg"
curl -fsS "$api/runs/$run_id/report.pdf?lang=en" -o "$run_id.pdf"
```

The JSON report contains `run`, `stats` and the full set of `snapshots`. A run spanning protocol families has `run.mode` set to `mixed`. The `run.config` field summarizes one workload. Use the run details endpoint to inspect all configurations. CSV reports include summary metrics and raw samples that you can group by `run_workload_id`. SVG and PDF reports include throughput and latency charts. Labels default to English. Use `?lang=zh-CN` for Chinese.

- For totals, sum the final counter of each workload. Adding every cumulative reading from a workload would count the same operations multiple times.
- Average send and receive rates divide the corresponding totals by the full run duration. Peak rates combine workloads only across overlapping sampling intervals.
- The report weights average latency by the sample count in each window. For multi-window percentiles, it uses the upper bounds of merged histogram buckets, capped at the observed maximum latency. Historical runs without histograms use the highest window value for each percentile.

## Manage history and notes

| Request | Purpose |
| --- | --- |
| `GET /runs?limit=50` | List runs, optionally filtering by `scenario_id` or `status`. |
| `PATCH /runs/{id}` | Edit the run's `name`, `description` or `tags`. |
| `GET /runs/{id}/annotations` | List saved notes. |
| `POST /runs/{id}/annotations` | Record an event during a test, such as a configuration change. |
| `DELETE /runs/{id}` | Delete the run and its measurements. Save any needed data first. |

## Export and import bundles

A bundle can carry runs, referenced scenarios and profiles, annotations and metric snapshots to another environment. Configurations may contain request headers, bodies, query parameters and broker credentials. Use test credentials and review bundle contents before sharing.

```bash
curl -fsS "$api/bundles/export" \
  -H 'Content-Type: application/json' \
  --data "{\"run_ids\":[\"$run_id\"],\"include_snapshots\":true,\"format\":\"zip\"}" \
  -o "$run_id.zip"
```

The `run_ids` array accepts multiple IDs. Set `include_snapshots` to `false` to omit measurements. To export JSON, change `format` to `json` and adjust the output filename.

Check the target server address before importing. This example uses `rename` to assign new IDs and keep existing records.

```bash
curl -fsS "$api/bundles/import?conflict=rename" \
  -H 'Content-Type: application/zip' \
  --data-binary "@$run_id.zip"
```

The import endpoint accepts a ZIP containing `bundle.json`, a raw JSON export or a JSON wrapper with `bundle` and `conflict` fields. Uploads are limited to 64 MiB. The uncompressed `bundle.json` inside a ZIP can be up to 256 MiB. The response lists how many objects were imported in each category.

| Conflict policy | Behavior |
| --- | --- |
| `skip` | Default. Skip objects that already exist. |
| `rename` | Generate new IDs to keep a separate copy. |
| `overwrite` | Replace objects with matching IDs. This can replace existing runs and their samples. |
