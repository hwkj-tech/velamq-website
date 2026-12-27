# Siemens S7

Read pressure, run state and speed from DB1 on a Siemens PLC. Check byte offsets for REAL, BIT and DINT.

[Download siemens-s7.json](./velaedge/protocols/siemens-s7.json) · [Import and subscribe](protocol-lab.md) · [Manual setup](capabilities.md)

## Set up the PLC session

Select Siemens S7 with endpoint `s7://127.0.0.1:11102`. For a PLC enter its host and port, for example `s7://192.0.2.20:102`. The simulator uses rack 0, slot 1, a 480-byte PDU, 5000 ms connect timeout and 10000 ms request timeout. Use the rack, slot and accessible absolute addresses from the PLC project.

## Build addresses from fields

| Point ID | Area, DB and offset | PLC / point type | Generated address |
| --- | --- | --- | --- |
| `pressure` | DB 1, byte 0 | REAL / `float32` | `DB1.REAL0` |
| `running` | DB 1, byte 4, bit 0 | BIT / `bool` | `DB1.DBX4.0` |
| `speed` | DB 1, byte 6 | DINT / `int32` | `DB1.DINT6` |

Choose Siemens S7 address `s7_address`. Set area, data block, byte offset and bit position as applicable. The REAL occupies bytes 0–3. The next point begins at byte 4. Select M, I or Q for other areas. Inputs in area I are read only.

## Run the local simulator

Follow the [sample lab](protocol-lab.md) and run this command from the VelaEdge source root.

```bash
cargo run --locked --manifest-path deploy/industrial-device-lab/simulator/Cargo.toml \
  --bin protocol-device-sim -- serve-s7 --bind 127.0.0.1:11102
```

## Verify delivery and troubleshoot

Bind the point set and [configure the flow](flows.md) to publish to `lab/{edge_id}/siemens-s7`. For the sample, subscribe to `lab/edge-dev/siemens-s7`.

- Merge all three points and expect changing numeric `pressure`, boolean `running` and integer `speed`. Compare with the PLC watch table over the same period.
- If TCP connects but the session fails, verify rack, slot and PDU. For DB-specific errors check the DB number, permission to read absolute addresses, byte offset and signed type.
