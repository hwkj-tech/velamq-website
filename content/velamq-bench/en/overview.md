# VelaMQ Bench quickstart

VelaMQ Bench generates HTTP, MQTT and WebSocket traffic from one host. Start with the built-in HTTP health check to see a complete run before switching to your service.

**Which build to use**　This guide covers the multi-protocol preview. Look for HTTP, MQTT and WebSocket under Request. The published [v0.3.0 release](https://github.com/hwkj-tech/velamq-bench/releases/tag/v0.3.0) focuses on MQTT and has a different interface and feature set.

## Run your first test

1. Follow [Installation and startup](install.md) and open `http://127.0.0.1:8088`. Check that the top bar says Engine online.
2. In Workbench, keep the default HTTP GET request. Confirm the URL is `http://127.0.0.1:8088/api/v2/health`. Bench provides this endpoint, so no broker is required.
3. Keep 10 concurrent users and a 60-second duration. With Total rate selected, the target rises from 10 to 100 requests per second over 30 seconds and then stays at 100.
4. Select Start test. Watch requests and successful replies in the run details, then check the error count. You can stop early and review saved samples in Runs.

![The workbench shows the request on the left and the shared target rate on the right](/velamq-bench/workbench-en.png)

The preview estimates 4,650 sends from the target curve. Client startup, network conditions and response times affect the actual count. This example checks the workflow. Measure application capacity separately in an environment you have permission to test.

## Choose what to test

| Goal | Guide |
| --- | --- |
| Check throughput, timeouts or response status | [HTTP and HTTPS](http.md) |
| Establish broker connections, publish and subscribe | [MQTT 3.1.1 and 5.0](mqtt.md) |
| Send text and wait for a reply on an open connection | [Native WebSocket](websocket.md) |
| Warm up before starting parallel workloads | [Scenarios and load](scenarios.md) |
| Compare latency and throughput across releases | [Results and comparisons](reports.md) |
| Start runs from scripts and stream live events | [API v2](api.md) and [Monitoring](events.md) |

## Before testing your service

Each Bench instance runs one test at a time. A single test can combine multiple protocols. Traffic originates from the service host, so `127.0.0.1` refers to that host. Start with a low rate and test credentials. Check the destination, rate and duration before starting.

For connection errors, missing latency measurements or low throughput, see [Troubleshooting](troubleshooting.md).
