# CAN (SocketCAN)

Extract speed and an alarm from one periodic Classical CAN frame. Confirm format, ID, byte position and encoding against the device signal list. Read-only lab feature. Use a newer development build with this driver. Snapshot `0421275` does not include it.

[Download can.json](./velaedge/protocols/can.json) · [Import and subscribe](protocol-lab.md) · [Manual setup](capabilities.md)

## Choose a Linux interface

Select CAN (SocketCAN) and enter an active virtual interface such as `vcan0` or a test bus interface such as `can0`. Configure the interface and bus parameters in Linux and arrange a periodic test source. Runtime leaves the bitrate unchanged. The application only receives frames. This driver supports Classical CAN and excludes CAN FD, DBC import and CANopen object dictionaries.

## Split one frame into two signals

Choose CAN signal `can_signal`. Select the format, hexadecimal frame ID, zero-based start byte and encoding. Both points use standard frame `0x123`.

| Point ID | Address | Decoding |
| --- | --- | --- |
| `rpm` | `std:0x123:0:u16le` | `int32`, unsigned little-endian bytes 0 and 1 |
| `warning` | `std:0x123:2:bit7` | `bool`, highest bit of byte 2 |

For data bytes `34 12 80`, the first two bytes yield `0x1234`, or 4660. Bit 7 of the third byte is set. Use `ext` for extended frames, for example `ext:0x18FF50E5:4:bit0`. Keep signals within the actual payload and the eight-byte Classical CAN limit.

## Verify delivery and troubleshoot

Bind the point set and [configure the flow](flows.md) to publish to `lab/{edge_id}/can`. For the sample, subscribe to `lab/edge-dev/can`.

- Merge both points. The sample bytes yield `rpm` of 4660 and `warning` of `true`. If speed bytes appear swapped, check `le` and `be`.
- Each cycle takes the first frame for each required ID. The maximum receive window is five seconds, limited here by the 2500 ms collection timeout. A missing ID fails the batch. Check format, interface, frame interval and length. Sporadic events can fall outside the window.
