# Current Capabilities

Use the v0.1.0 development snapshot’s Runtime catalog to check transport and read/write capabilities before mapping device points.

## Protocols and uplink

| Industrial protocol | Transport | Operations | Discovery |
| --- | --- | --- | --- |
| Modbus TCP | TCP | Read, write | — |
| Modbus RTU | Serial | Read, write | Yes |
| OPC UA | TCP | Read, write | Yes |
| DL/T 645-2007 | Serial | Read only | — |
| IEC 60870-5-101 | Serial | Read, write | — |
| IEC 60870-5-104 | TCP | Read, write | — |
| BACnet/IP | UDP | Read, write | — |
| Siemens S7 | TCP | Read, write | — |
| Omron FINS | TCP / UDP | Read, write | — |
| Custom serial frame DSL | Serial | Read only | — |

A dash means the catalog does not declare automatic discovery. These are deployment candidates. Check the device model, address type, permissions and field acceptance results before use. The built-in simulated protocol is for lab tests and is not listed above. See the [protocol catalog](https://github.com/hwkj-tech/velaedge/blob/04212753ea9e8a53acaf8ec2a438418c1ad33863/crates/edge-core/src/protocol_catalog.rs).

## Edge Runtime

- [Batch generation](point-sets.md) covers Modbus TCP/RTU and IEC 101/104. Use the appropriate address format for other protocols.
- [Collection flows](flows.md) support windows, change reporting, deadbands, expressions, merges, conditional routing and multiple MQTT outputs.
- Runtime stores applied configuration and the outbound queue in RocksDB. See [local diagnostics](runtime.md) to check delivery after reconnection.

## Cloud control and AI assistance

Cloud provides project filtering, product versions, alerts, audit and a bilingual UI. AI assistance produces reviewable suggestions and drafts. The [monitoring wall](monitoring.md) separates live metrics from simulated fault scenarios.
