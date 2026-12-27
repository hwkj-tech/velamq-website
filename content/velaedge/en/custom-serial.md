# Custom serial frame DSL

Use DSL v2 to decode a temperature from a documented request and reply. The bytes here come from a software test. Use them only with a matching test device.

[Download custom-serial.json](./velaedge/protocols/custom-serial.json) · [Import and subscribe](protocol-lab.md) · [Manual setup](capabilities.md)

## Set the serial port and request

Choose Custom serial and set `/dev/ttyUSB0`, 9600 baud, 8 data bits, no parity and 1 stop bit. Create a read-only `temperature` point of type `float32` in °C. The editor stores the frame definition in the `custom_serial_frame` address.

| Frame setting | Value |
| --- | --- |
| DSL version / framing | v2 / Raw |
| Request HEX / checksum | `10 02` / SUM8. Runtime appends `12`. |
| Response prefix / checksum | `AA` / SUM8 |
| Value offset / encoding | `1` / `u16_be`, unsigned 16-bit big-endian |
| Scale / offset | `0.1` / `0` |

## Decode a test reply

For `AA 01 2C D7`, the last byte `D7` is the low byte of the sum of the first three bytes. Offsets start at zero and include the prefix. Skip `AA` and read `01 2C` as 300. Apply 0.1 once for 30 °C.

## Verify delivery and troubleshoot

Bind the point set and [configure the flow](flows.md) to publish to `lab/{edge_id}/custom-serial`. For the sample, subscribe to `lab/edge-dev/custom-serial`.

- For this reply expect numeric `temperature` of 30. On checksum errors check for duplicate checksum bytes in the request, mismatched framing or a truncated reply.
- Version 1 supports Raw only. Choose version 2 for SLIP or COBS. For text, select UTF-8 and supply the value length. The adapter is read only.
