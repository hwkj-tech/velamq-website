# 1-Wire

Read a DS18B20 through Linux w1_therm. Use the directory name assigned to each probe as its point address. Read-only lab feature. Use a newer development build with this driver. Snapshot `0421275` does not include it.

[Download one-wire.json](./velaedge/protocols/one-wire.json) · [Import and subscribe](protocol-lab.md) · [Manual setup](capabilities.md)

## Find the probe directory

On the Linux edge host check that 1-Wire and the temperature driver are enabled. List devices and record the directory beginning with `28-`. If none appears, check kernel detection first.

```bash
ls /sys/bus/w1/devices
```

## Map the temperature point

| Field | Sample |
| --- | --- |
| 1-Wire endpoint | Fixed at `/sys/bus/w1/devices` |
| Point ID / type / unit | `probe_temp` / `float32` / °C |
| DS18B20 address `w1_temperature` | Replace `28-00000abc1234` with the actual directory name |

Enter `28-` followed by 12 hexadecimal digits. Omit the parent path and `w1_slave` filename. Create a point per probe. Allow time for separate probes to be read sequentially.

## Verify delivery and troubleshoot

Bind the point set and [configure the flow](flows.md) to publish to `lab/{edge_id}/one-wire`. For the sample, subscribe to `lab/edge-dev/one-wire`.

- With a valid CRC and `t=-10125` in `w1_slave`, expect `probe_temp` of `-10.125` °C. Runtime already converts millidegrees to degrees Celsius.
- For missing data, check the directory, read access, CRC indication and `t=` field. Missing fields, CRC failures and values outside −55 to 125 °C cause the reading to be discarded.
