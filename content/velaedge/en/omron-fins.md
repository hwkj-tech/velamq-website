# Omron FINS

Read a counter, temperature and run state from an Omron PLC over FINS/TCP. For FINS/UDP, configure node numbers from the network plan.

[Download omron-fins.json](./velaedge/protocols/omron-fins.json) · [Import and subscribe](protocol-lab.md) · [Manual setup](capabilities.md)

## Select transport and routing

| Setting | Sample |
| --- | --- |
| Endpoint / transport | `fins://127.0.0.1:19600` / TCP. Field port is often 9600. |
| Source network / node / unit | `0 / 0 / 0`, node assigned during TCP handshake |
| Destination network / node / unit | `0 / 0 / 0`, use the node returned by the handshake |
| Request timeout / word order | 2000 ms / `low_word_first` |

Choose Omron FINS. When switching to UDP, replace automatic TCP node 0 with a valid source node from 1 to 254. For the local simulator try source node 1 and destination node 42. Match network and unit numbers to the route.

## Distinguish words from bits

| Point ID | `fins_address` | Type and width |
| --- | --- | --- |
| `counter` | `D100` | `int32`, one unsigned 16-bit word |
| `temperature` | `D102` | `float32`, D102 and D103 |
| `running` | `CIO0.0` | `bool`, bit 0 of CIO word 0 |

Select the area, word and optional bit. W, H and A are also available. Bit numbers range from 0 to 15. DM supports word access only. Start the next point after the float at `D104`.

## Run the local simulator

Follow the [sample lab](protocol-lab.md) and run this command from the VelaEdge source root.

```bash
cargo run --locked --manifest-path deploy/industrial-device-lab/simulator/Cargo.toml \
  --bin protocol-device-sim -- serve-fins --bind 127.0.0.1:19600
```

## Verify delivery and troubleshoot

Bind the point set and [configure the flow](flows.md) to publish to `lab/{edge_id}/omron-fins`. For the sample, subscribe to `lab/edge-dev/omron-fins`.

- Merge the three points and compare two cycles. Expect `counter` to increase, a numeric `temperature` and a boolean `running`.
- If only the temperature is wrong, check word order and overlapping addresses. For timeouts affecting every point, check transport, port and node routing.
