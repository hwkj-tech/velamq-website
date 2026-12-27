# Simulated protocol

Generate pressure and run state in Runtime to check configuration delivery, collection flows and MQTT reception without equipment. This tests the software path only.

[Download simulated.json](./velaedge/protocols/simulated.json) · [Import and subscribe](protocol-lab.md) · [Manual setup](capabilities.md)

## Enable test mode

Choose Simulated device or Simulated protocol (`Simulated`) in an isolated lab. No serial or network device endpoint is required. Follow the [sample import](protocol-lab.md) using the simulation manifest. Append `--allow-simulated` to the Runtime command or set `allow_simulated` to `true` under `[features]` in a test configuration. Restore it to `false` after the test.

## Map simulated points

| Point ID | Semantic ID | Simulated address | Type |
| --- | --- | --- | --- |
| `pressure` | `lab.pressure` | `pressure` | `float32` |
| `running` | `lab.running` | `running` | `bool` |

Select `simulated` as the address type. Keep `pressure` in the semantic ID to generate values around 2.22–2.58. Run state toggles every 30 seconds.

## Verify delivery and troubleshoot

Bind the point set and [configure the flow](flows.md) to publish to `lab/{edge_id}/simulated`. For the sample, subscribe to `lab/edge-dev/simulated`.

- Merge both points and subscribe for a minute. Check pressure changes and state transitions. To exercise a device protocol next, try the [Modbus TCP simulator](modbus-tcp.md).
- If import succeeds but Runtime rejects the configuration, check the test flag and active version. The [monitoring wall fault lab](monitoring.md) generates display frames and does not publish for this connection.
