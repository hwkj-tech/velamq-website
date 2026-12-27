# Modbus ASCII

Read the first holding register of meter 1 in ASCII mode. Read-only lab feature. Use a newer development build with this driver. Snapshot `0421275` does not include it.

[Download modbus-ascii.json](./velaedge/protocols/modbus-ascii.json) · [Import and subscribe](protocol-lab.md) · [Manual setup](capabilities.md)

## Check framing and port

Choose Modbus ASCII and set both endpoint and serial port to `/dev/ttyUSB0`. Use 9600 baud, 7 data bits, even parity and 1 stop bit (7E1) for this example. Confirm ASCII mode on the meter. Frames start with a colon, end with CRLF and use LRC. For binary frames with CRC, see [Modbus RTU](modbus-rtu.md).

## Map one register

| Field | Example |
| --- | --- |
| Point ID / semantic ID | `voltage` / `lab.voltage` |
| Type / address | Holding register `holding_register` / `1:40001` |
| Type / register encoding | `int32` / `u16`, big-endian AB, scale 1, offset 0 |

Station IDs range from 1 to 247 and default to 1. Reads support FC01/02/03/04. Use `bool` for coil `1:1` and discrete input `1:10001`. Input registers start at `1:30001`.

## Verify delivery and troubleshoot

Bind the point set and [configure the flow](flows.md) to publish to `lab/{edge_id}/modbus-ascii`. For the sample, subscribe to `lab/edge-dev/modbus-ascii`.

- Request `:010300000001FB\r\n` and test response `:01030200E713\r\n` yield `voltage` of 231. Here `\r\n` denotes the two line terminators.
- If the port opens without a complete frame, check mode, data bits and line endings. For LRC errors check for truncation. Keep points read only.
