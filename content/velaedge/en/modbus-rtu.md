# Modbus RTU

Read voltage from meter 1 on RS-485. Check one 16-bit integer before adding other stations and registers on the bus.

[Download modbus-rtu.json](./velaedge/protocols/modbus-rtu.json) · [Import and subscribe](protocol-lab.md) · [Manual setup](capabilities.md)

## Match the serial port and station

Choose Modbus RTU and enter the port on the Runtime host, here `/dev/ttyUSB0`. Set 9600 baud, 8 data bits, no parity and 1 stop bit (8N1). Match the meter and check that Runtime can open the port. Use distinct station numbers on the same bus.

## Map voltage

| Field | Example |
| --- | --- |
| Point ID / semantic ID | `voltage` / `lab.voltage` |
| Type / address | Holding register / `1:40001`, station 1 at wire offset 0 |
| Data type / encoding | `int32` / `u16`, big-endian AB, scale 1, offset 0, V |

Use `station:address`. Stations range from 1 to 247 and default to 1. The second meter could use `2:40001`. Input registers start at `30001`, coils at `00001` and discrete inputs at `10001`. Choose `bool` for the latter two. For floats, check register width and stride in the [seven-point example](point-sets.md).

## Verify delivery and troubleshoot

Bind the point set and [configure the flow](flows.md) to publish to `lab/{edge_id}/modbus-rtu`. For the sample, subscribe to `lab/edge-dev/modbus-rtu`.

- With response bytes `00 DC`, expect an integer `voltage` of 220. If the meter reports tenths of a volt, apply the conversion only once.
- For total timeouts, check port ownership, station and 8N1. For CRC errors verify parity, baud rate and the serial link. For a single bad point check the register area, address base and encoding.
- Limit control to writable coils or holding registers. Extracted register bits and input areas are read only.
