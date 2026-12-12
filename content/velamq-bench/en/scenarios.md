# Scenarios and workloads

Save requests, client counts and rate profiles as a scenario to repeat a test. This example uses the local health endpoint for a warm-up followed by parallel GET and POST requests.

## Create a scenario

Open Scenarios and select New Scenario. Enter a name and an optional description. You can also choose Save scenario in the Workbench or start from an HTTP, MQTT or WebSocket example in Templates and change its target and load.

Each workload has its own protocol, request settings, client count and duration. Give each one a recognizable name such as Warm-up, Read or Submit so you can filter charts by name later.

## Arrange stages

Stages run in the order shown. Use Add step to create the next stage and Add workload to add another workload to the current stage. Choose how the workloads in each stage run.

| Mode | Order | Two workloads lasting 10 and 30 seconds |
| --- | --- | --- |
| Parallel | Start together. The next stage waits for all workloads to finish. | About 30 seconds |
| Sequential | Start each workload after the previous one finishes. | About 40 seconds |

Each server instance executes one run at a time. To send HTTP, MQTT and WebSocket traffic to a system at the same time, put the workloads in one parallel stage. Workloads send requests independently. Stages control execution order only.

## Run a two-stage HTTP test

With VelaMQ Bench listening on its default address, use `http://127.0.0.1:8088/api/v2/health` for every workload. Adjust the address if you changed the listener. The loopback address refers to the machine running the benchmark service.

1. Create a scenario called Mixed HTTP requests. Keep one workload in Stage 1 and name it Warm-up.
2. Add Stage 2 and choose Parallel. Name its first workload Read. Select Add workload and name the new workload Submit.
3. Configure the workloads as shown below. Set the rate scope to Total rate and Expected status to `200` for all three. For Submit, add a `Content-Type` header with the value `application/json` and enter `{"message":"hello"}` in Body.
4. Check the load preview for each workload, then select Save & Run. When the run opens, go to Throughput and switch between Aggregate and Per workload.

| Stage and workload | Method | Concurrent users | Duration | Load pattern |
| --- | --- | --- | --- | --- |
| 1 · Warm-up | GET | 2 | 10 s | Flat at 5 RPS |
| 2 · Read | GET | 4 | 30 s | Ramp from 10 to 40 RPS over the first 10 s |
| 2 · Submit | POST | 2 | 30 s | Flat at 10 RPS |

The run takes about 40 seconds. Around the 10-second mark, the parallel stage starts. Its combined target rises from 20 to 50 RPS and stays at 50 RPS for about 20 seconds. Run totals include the warm-up. To inspect reads alone, select Read from All workloads in the run details.

## Set the rate and concurrency

With Total rate, all clients in a workload share one target. With Per client, each client has its own target. For 10 clients and a target of 5, Total rate aims for 5 operations per second across the workload. Per client aims for 50 once all clients have started. Each parallel workload has a separate target.

| Protocol or operation | Unit | What the rate controls |
| --- | --- | --- |
| HTTP | RPS | Requests started per second |
| WebSocket | msg/s | Message exchanges started per second |
| MQTT publish | msg/s, conn/s | Message profile sets the publish rate. Connect profile sets the client launch rate. |
| MQTT connection or subscribe | conn/s | Clients started per second. Subscriber traffic depends on publishing activity and topic matches. |

Duration includes client startup. For HTTP and WebSocket, open Advanced to adjust Client launches per second and Sample interval. Each user handles one request or exchange at a time. With a mean round trip of 200 ms, 10 busy users can complete about 50 exchanges per second at most. Network and load generator capacity also affect throughput.

## Choose a load pattern

Load preview shows the target curve. Estimated sends uses this curve and the workload duration to predict the number of attempts. Check measured throughput after the run.

| Pattern | Target behavior | When to use it |
| --- | --- | --- |
| Flat | Hold one rate throughout the workload. | Compare runs under a fixed load. |
| Ramp | Change linearly over the ramp time, then hold the target rate. | Find where latency starts rising sharply. |
| Step | Set a rate and duration for each step. Hold the last rate until the workload ends. | Compare throughput and errors at several levels. |
| Soak | Maintain the configured rate for the active time. | Check stability over time. Set Active time equal to Duration for a sustained load throughout. |
| Spike | Start each period at the peak rate, then return to the baseline rate. | Check recovery after short bursts. |

Inside the Step editor, Add step adds a rate level to the current curve. The workload still ends at its configured Duration. For a Spike, keep Peak time at or below Period.

## Combine MQTT publishers and subscribers

Add two MQTT workloads to one parallel stage and select the same test broker for both. Choose Subscribe for one and Publish for the other. Set both topics to `bench/demo`. In Client and network, use distinct client ID templates such as `sub-{i}` and `pub-{i}`.

To measure delivery latency, open Settings and select Payloads. Create a fixed-size payload with a timestamp, for example 256 bytes, and select it in the publishing workload. When both workloads start together, the first messages can arrive before subscriptions take effect. Account for startup timing and the number of subscribers when interpreting received counts.

## Save and reuse a scenario

- Save stores the scenario. Open its details to review the execution plan and run timeline.
- Run once uses the current form for an ad hoc run. The run appears in history and the saved scenario stays unchanged.
- Save & Run saves the scenario and starts a linked run. To mark a baseline for the scenario, use this option or choose Run on a saved scenario.
