# I²C

Read temperature and humidity from an SHT3x or SHT4x through Linux I2C. Both points share one measurement. Read-only lab feature. Use a newer development build with this driver. Snapshot `0421275` does not include it.

[Download i2c.json](./velaedge/protocols/i2c.json) · [Import and subscribe](protocol-lab.md) · [Manual setup](capabilities.md)

## Select the bus and sensor

On the Linux edge host check that I²C is enabled and that Runtime can access `/dev/i2c-1`. Select I²C in the product and enter the bus device path. In the point editor select the temperature and humidity sensor, SHT3x model and address `0x44`. Select each measurement separately.

## Configure two measurements

| Point ID | `i2c_sensor` address | Type and unit |
| --- | --- | --- |
| `temperature` | `sht3x:0x44:temperature` | `float32`, °C |
| `humidity` | `sht3x:0x44:humidity` | `float32`, %RH |

The editor builds `model:address:measurement`. Match `0x44` or `0x45` to the part. Some SHT4x parts support `0x46`. Use one model per bus address. Runtime issues fixed measurement commands without scanning the bus.

## Verify delivery and troubleshoot

Bind the point set and [configure the flow](flows.md) to publish to `lab/{edge_id}/i2c`. For the sample, subscribe to `lab/edge-dev/i2c`.

- Merge the two points. Check for numeric `temperature` and `humidity` in one message. The [offline example](protocol-lab.md) yields 25 °C and about 50% relative humidity for its fixed input.
- If both points fail, check the device path, permissions, model and address. Runtime validates the CRC of both data words even for a single measurement. Either failure discards that reading.
