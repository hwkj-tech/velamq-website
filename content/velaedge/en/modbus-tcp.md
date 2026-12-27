# Modbus TCP

Read a pump's pressure and running coil over Ethernet. The sample uses holding register 40011 for changing pressure so you can check the address and float decoding across consecutive messages.

[Download modbus-tcp.json](./velaedge/protocols/modbus-tcp.json) · [Import and subscribe](protocol-lab.md) · [Manual setup](capabilities.md)

## Set the endpoint

Choose Modbus TCP in the product connection and enter `tcp://127.0.0.1:15023` for the local simulator. For a PLC or gateway, enter the host and port reachable from Runtime, for example `tcp://192.0.2.10:502`. Prefix each address with its Unit ID. The default is 1.

## Map pressure and run state

| Point ID | Address type and value | Data type and decoding |
| --- | --- | --- |
| `pressure` | Holding register `1:40011` | `float32`, `f32`, big-endian AB, high word first ABCD, MPa |
| `running` | Coil `1:00001` | `bool`, read only |

Holding register `40001` maps to wire offset 0. Register `40011` maps to offset 10. A float occupies two registers, so the next starts at `40013`. Set scale to 1 and offset to 0. Input register `1:30001` also returns 36 on this simulator. Choose `int32` with `u16`. The first discrete input is `1:10001`.

## Run the local simulator

Follow the [sample lab](protocol-lab.md) and run this command from the VelaEdge source root.

```bash
cargo run --locked -p edge-runtime --bin modbus-tcp-simulator -- \
  --bind 127.0.0.1:15023
```

## Verify delivery and troubleshoot

Bind the point set and [configure the flow](flows.md) to publish to `lab/{edge_id}/modbus-tcp`. For the sample, subscribe to `lab/edge-dev/modbus-tcp`.

- Connect both points to Merge points. Check `pressure` about every three seconds for variation around 2.4. Subscribe for at least 30 seconds to observe `running` toggle every 15 seconds.
- For constant zero, check for `40001` from the [two-point lab](lab.md). For implausible magnitudes check byte and word order before scaling. If the gateway connects but never responds, verify the forwarded Unit ID.
- Only writable coils and holding registers support commands. Keep input areas and extracted register bits read only.
