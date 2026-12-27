# SPI

Read channel 7 on an MCP3008 over Linux SPI and convert the ADC code to volts. MCP3208 is also supported. Read-only lab feature. Use a newer development build with this driver. Snapshot `0421275` does not include it.

[Download spi.json](./velaedge/protocols/spi.json) · [Import and subscribe](protocol-lab.md) · [Manual setup](capabilities.md)

## Select the bus and chip select

Select SPI and enter `/dev/spidev0.0`. Check Runtime access to the correct bus and chip select. The driver uses mode 0, 500 kHz, 8-bit words, MSB first and single-ended inputs. Configure only one ADC model per chip select.

## Convert a code to volts

1. Add `battery`, choose ADC channel `spi_adc`, MCP3008 and CH7. Check the address `mcp3008:7`. Set type `float32` and unit V.
2. Add a linear read transform. With a 3.3 V reference and no divider, enter `0.00322265625` (3.3 / 1024) as the factor and 0 as the offset. Round to three decimal places.
3. In Check & preview enter raw code `512` and expect `1.65` V. For raw codes, use an integer type and remove the transforms.

| ADC | Channels and codes | Factor |
| --- | --- | --- |
| MCP3008 | 0–7, codes 0–1023 | Actual reference voltage / 1024 |
| MCP3208 | 0–7, codes 0–4095 | Actual reference voltage / 4096 |

## Verify delivery and troubleshoot

Bind the point set and [configure the flow](flows.md) to publish to `lab/{edge_id}/spi`. For the sample, subscribe to `lab/edge-dev/spi`.

- Check `battery` against the reference, divider ratio and calibration. For a fixed zero or full-scale reading, verify the channel and chip select.
- A fourfold error suggests a mismatch between the 10-bit and 12-bit models. Update the address and factor together when switching ADCs.
