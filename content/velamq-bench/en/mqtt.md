# MQTT load testing

Check the broker connection, then run a subscriber and a publisher in the same parallel stage to measure throughput and delivery latency.

## Connect to a test broker

Use a broker that lets your test account publish and subscribe to `bench/demo/1`. The address `127.0.0.1:1883` assumes the broker runs on the Bench host. For a remote broker, enter an address reachable from that host.

1. Open Workbench and select MQTT. If your local broker accepts anonymous connections, choose Enter address. Set the host to `127.0.0.1`, port to `1883`, transport to MQTT and version to MQTT 3.1.1.
2. If the broker requires credentials or certificates, create a profile in Settings under Brokers. Return to Workbench and select that profile.
3. Click Test connection. Bench saves a directly entered broker so both workloads can reuse it. Once connected, verify publish and subscribe permissions with the test below.

| Transport | Prefilled port | What to check |
| --- | --- | --- |
| MQTT | 1883 | The broker has an MQTT TCP listener |
| MQTTS | 8883 | The certificate matches the hostname. Configure a CA or mTLS as needed. |
| MQTT over WebSocket | 8083 | The broker's WebSocket path, such as `/mqtt` |
| MQTT over WSS | 8084 | The WebSocket path and TLS certificate |

Use the ports configured on your broker. Keep MQTT selected for MQTT over WebSocket. The native WebSocket tab handles text exchanges. MQTT 5.0 adds session expiry, receive maximum and CONNECT user properties. Set Keepalive to at least 5 seconds for MQTT 5.0.

## Run a subscriber and a publisher together

Open Scenarios, click New Scenario and enter a name. Set Stage 1 to Parallel and click Add workload. Choose MQTT for both workloads, select the broker you tested and use these settings.

| Parameter | Workload 1 | Workload 2 |
| --- | --- | --- |
| Operation | Subscribe | Publish |
| Clients | 1 | 1 |
| Duration | 15 seconds | 15 seconds |
| Topic | `bench/demo/1` | `bench/demo/1` |
| QoS | 0 | 0 |
| Client ID | `demo-sub-{i}` | `demo-pub-{i}` |
| Connect profile | Flat, 10 conn/s | Flat, 10 conn/s |
| Message profile | Determined by incoming messages | Total rate, Flat, 5 msg/s |
| Payload | No setting needed | Default payload, Retain off |

Set the client ID under Client and network. `{i}` expands to the client number, starting at Start number. `{mode}` expands to `conn`, `pub` or `sub`. When you use `{i}` in a topic, check that the starting numbers and topics match on both sides.

Click Save & Run. Expect two connected clients during the run, publish and receive rates near five messages per second after startup, zero errors and latency samples on the subscriber. Published counts messages queued by the client. Messages sent before the subscription takes effect or still in flight at shutdown can cause a small difference between the totals.

## Change the message payload

Create a profile in Settings under Payloads, then select it in the publisher's Payload field.

- For delivery latency, choose Fixed bytes, enable With timestamp and set the size to at least 40 bytes. The default payload contains 256 bytes and a timestamp.
- Counter pads the sequence with zeros to the specified width. Each publisher starts at 1. With width 4, the first two messages are `0001` and `0002`.
- JSON templates support `client_id`, `now_ms`, `now_iso` and `counter`. Enclose string variables in double quotes. CSV replay is unavailable.

Enter `{"id":"client_id","ts":"now_ms"}` in Vars JSON and paste the following into Template.

```text
{"device":"{{id}}","time":{{ts}},"seq":{{counter}}}
```

The `time` field is application data. Bench measures subscriber latency using the timestamp embedded in a fixed-byte payload.

## Troubleshooting

- To test connections alone, choose Connection and set Clients and Connect profile. Allow time for startup. For example, when starting 100 clients at 10 conn/s, run for 20 seconds to see the connection count stabilize.
- The publisher sends messages but the subscriber receives none. Check that both workloads run in parallel on the same broker. Verify topics and access permissions. For repeated disconnects, check for duplicate client IDs.
- Received exceeds Published. Multiple subscribers on the same topic can receive separate copies of one publication. Check the subscriptions and retained message settings.
