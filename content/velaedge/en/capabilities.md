# Industrial protocol guides

Select a protocol to find connection settings, example points, expected readings and troubleshooting steps. VelaEdge Runtime reads the equipment and publishes MQTT messages to VelaMQ. To start without hardware, try a [simulated device](simulated.md).

This matrix covers the full Runtime. Lite and Micro plans read one Modbus block. Transport support depends on architecture and firmware. See [deployment and package selection](components.md).

## Choose a field protocol

| Protocol | Example port | First point | Access | Discovery |
| --- | --- | --- | --- | --- |
| [Modbus TCP](modbus-tcp.md) | TCP 502 | `1:40011` pressure | Read/write | — |
| [Modbus RTU](modbus-rtu.md) | Serial 9600 8N1 | `1:40001` voltage | Read/write | Yes |
| [OPC UA](opc-ua.md) | TCP 4840 | `i=2258` server time | Read/write | Yes |
| [DL/T 645-2007](dlt645.md) | Serial 2400 8E1 | `02010100` phase A voltage ID | Read only | — |
| [IEC 60870-5-101](iec101.md) | Serial 9600 8E1 | `1:2:1001` breaker status | Read/write | — |
| [IEC 60870-5-104](iec104.md) | TCP 2404 | `1:1001` pressure | Read/write | — |
| [BACnet/IP](bacnet-ip.md) | UDP 47808 | Analog input 1 on device 42 | Read/write | — |
| [Siemens S7](siemens-s7.md) | TCP 102 | `DB1.REAL0` pressure | Read/write | — |
| [Omron FINS](omron-fins.md) | TCP / UDP 9600 | `D100` counter | Read/write | — |
| [Custom serial frame DSL](custom-serial.md) | Serial 9600 8N1 | `AA 01 2C D7` temperature reply | Read only | — |

These ten entries are deployment candidates in the [v0.1.0 snapshot 0421275 catalog](https://github.com/hwkj-tech/velaedge/blob/04212753ea9e8a53acaf8ec2a438418c1ad33863/crates/edge-core/src/protocol_catalog.rs). A dash means the catalog does not declare automatic discovery. Confirm ports, addresses, data formats and permissions against the device manual. All sample downloads use read-only points and contain no command flows.

## Configure the first point in Cloud

1. Go to Resources → Point management → New point set. Select a test project and protocol. Copy the point ID, address type, address and data type from the protocol guide. Use `lab.` plus the point ID for the semantic ID, for example `lab.pressure`. Set read-only access and a `3000` ms interval, then save. Use the [offline preview](point-sets.md) to check conversions.
2. Open a test product in the same project. Go to Connections → Manage → Parameters → Edit parameters. Select the same protocol and enter an endpoint reachable from the Runtime host. Confirm which device owns a serial port before using it. If the protocol is locked, add a connection.
3. Under Bind points, bind the saved set. Open Collection flows. Connect one point directly to the MQTT output or feed several through Merge points. Keep the point IDs as output keys, choose Payload only, turn off timestamp and quality fields and select QoS 1. Start with a `3000` ms period, `2500` ms timeout and zero retries. Adjust for the device response time.
4. Set the topic from the guide and [save and sync the flow](flows.md). Check that the product version is published. [Enroll a test edge](enrollment.md) and verify the broker and credentials for `velamq-main`.
5. Check the applied version and successful reads in [Runtime diagnostics](runtime.md). Subscribe to the expanded topic with a separate client ID. Wait for two cycles and compare the types and values with the guide. If no new messages arrive, [trace collection and delivery](troubleshooting.md).

If the product editor lacks OPC UA, BACnet/IP or time zone settings, see the full configuration in each JSON download. Follow [Import and verify a sample](protocol-lab.md) with a fresh demo database. The script publishes a version and rebinds `edge-dev`. Keep it away from existing environments.

## Lab protocols and board interfaces

Snapshot `0421275` includes simulation. The other five entries require a newer development build of Cloud, the console and Runtime with the corresponding drivers. Run `cargo run --locked -q -p edge-runtime --bin protocol-catalog` from the source root to inspect the build catalog, then check the platform and interfaces on the edge host.

| Guide | Device | Runtime requirements |
| --- | --- | --- |
| [Modbus ASCII](modbus-ascii.md) | Meter in ASCII mode | Serial, read only |
| [I²C](i2c.md) | SHT3x / SHT4x sensors | Linux, read only |
| [SPI](spi.md) | MCP3008 / MCP3208 ADCs | Linux, read only |
| [1-Wire](one-wire.md) | DS18B20 probes | Linux, read only |
| [CAN (SocketCAN)](can.md) | Periodic Classical CAN frames | Linux, receive only |
| [Simulated protocol](simulated.md) | Flow and MQTT testing | Explicit test flag |

## Other capabilities

Runtime stores active configuration and pending messages in RocksDB. Cloud provides project filtering, product versions, alerts, audit and a bilingual UI. AI assistance generates drafts for review. The [monitoring wall](monitoring.md) separates live metrics from fault simulations.
