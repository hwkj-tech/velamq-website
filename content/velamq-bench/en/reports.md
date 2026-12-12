# Results and comparisons

Review throughput, latency and errors, compare runs against a baseline, then export charts, raw samples or an importable bundle.

## Start with the overview

The console opens the run details when you start a test. To review a previous result, open Runs. Search by name, tag or ID, or filter by protocol and status. Select a run name or Details to open the record.

![Local HTTP health check showing requests, successful replies, estimated P95, errors and the workload breakdown](/velamq-bench/results-en.png)

The local health check shown here ran for about five seconds. It started 363 requests, received 363 successful replies and recorded zero errors. It averaged 72.5 requests per second, with higher rates in the second half. To check whether the run met its target, compare measured and planned rates over the same time interval.

A completed run finished on schedule. It can still show this status if every response had an unexpected status code. Check the error count before interpreting throughput and latency. Select Stop to end a run early and keep the measurements already collected.

## Check metrics by protocol

For a run with several workloads, choose one from All workloads. In Throughput, switch to Per workload to see which endpoint or message stream changed. This is especially useful when a scenario mixes protocols.

| Protocol | Sends and receives | Latency samples |
| --- | --- | --- |
| HTTP | Each attempt counts as a request. A complete response with the expected status counts as a successful reply. | Time from starting the request until the full response arrives or an error occurs |
| WebSocket | Each attempt sends text and waits for one reply. A text or binary data frame counts as success. | One message round trip, including the handshake on the first exchange |
| MQTT | The client counts a publication when it queues a message. Subscribers count the deliveries they receive. | Time from the publisher writing the timestamp until the subscriber receives the message |

- HTTP and WebSocket latency includes failed attempts with a measured duration. A deadline or manual stop can cancel outstanding requests, so attempts may exceed the sum of successes and errors.
- One MQTT publication can reach multiple subscribers. A connection-only test or messages without a recognizable timestamp may show a dash for latency.
- Clients or Connections shows active clients or open connections. This count usually drops to zero at the end. Check Peak clients to see how many were active at once.
- An error rate of 2/s means two errors per second. Open Errors to inspect trends and recent warnings, then filter Logs by level or keyword. The service keeps only the most recent run's logs in memory. Use Add note to save important events.

## Read window and run percentiles

P95 is the 95th percentile. A P95 of 20 ms in a sampling window means roughly 95% of the observations in that window took at most 20 ms. In Latency, switch between Lines, Histogram and Heatmap. The heatmap shows up to 80 recent windows with latency samples.

In the screenshot, Peak window P95 is 1.696 ms, the highest measured P95 across all windows. Estimated P95 is 2.048 ms for the whole run. The report merges the histograms and uses the upper bound of the bucket containing the percentile, capped at the observed maximum latency. This estimate can exceed the highest window P95. For historical runs without histograms, the report uses the highest recorded window value for each percentile.

## Compare runs against a baseline

1. In Runs, choose Select to compare and select two to four runs. Prefer runs with the same target, concurrency, load profile and duration.
2. Choose the reference run in Baseline. Review Metric comparison and the overlaid charts below it. Check the configuration snapshot in Config for differences in test conditions.
3. In Settings, open Preferences, adjust Regression thresholds and save. The console stores thresholds in the current browser and flags regressions that meet or exceed them.

By default, the table flags an increase of at least 10% in P95 or P99, a drop of at least 10% in average send rate, or an increase of at least 0.05 errors per second. For example, a P95 increase from 20 to 24 ms is +20%. An increase from 0.02 to 0.08 errors per second is +0.06 errors per second. Both trigger a warning.

To keep a reference for a scenario, open a completed or stopped run launched from that saved scenario and select Mark baseline. A flag appears in the scenario's Run timeline. Choosing a baseline in the comparison table affects only the current comparison.

## Export reports and bundles

After the run ends, choose a format at the top of the run details and select Export. Exports cover the whole run. Filtering by workload changes only the view.

| Format | Use |
| --- | --- |
| PDF report | Save summary metrics and charts for review. |
| SVG chart | Insert vector graphics into documents or slides. |
| CSV data | Analyze summary values and raw samples grouped by `run_workload_id`. |
| ZIP bundle | Transfer the run, snapshots, notes and any referenced scenarios and profiles still available. |

For CSV analysis, take the final cumulative count from each workload and sum those counts. Adding cumulative values across every row of the same workload would count earlier observations more than once.

Bundles can contain request headers, query parameters, bodies and broker credentials. Config hides some fields by default, but the exported file can still contain their original values. Use test credentials and review files before sharing.

## Import run history

Open Settings and select Import. Choose a ZIP bundle or a JSON bundle exported through the API. The ZIP must contain `bundle.json` at its root. The page previews JSON bundles. The server validates ZIP bundles during import. The upload limit is 64 MiB, and the uncompressed `bundle.json` inside a ZIP can be up to 256 MiB.

- “Skip existing ids” keeps local objects with matching IDs. This is the default.
- “Import as copies” generates new IDs so you can keep both sets of records on the same instance.
- “Overwrite existing ids” replaces matching objects, including existing runs and their samples. Export any records you need to keep first.

Choose the conflict strategy and select Import. Check the displayed counts for runs, snapshots, scenarios and profiles, then open the imported results in Runs.
