# BACnet/IP

Start with a known UDP endpoint and read analog input 1 on device 42. Add cross-subnet registration or change notifications if needed.

[Download bacnet-ip.json](./velaedge/protocols/bacnet-ip.json) · [Import and subscribe](protocol-lab.md) · [Manual setup](capabilities.md)

## Configure the remote and local endpoints

| Connection setting | Local example | Field check |
| --- | --- | --- |
| Device endpoint | `127.0.0.1:14780` | Remote IPv4 and UDP port, commonly 47808 |
| `bacnet_ip.bindAddress` | `127.0.0.1` | Use the Runtime interface that reaches the device |
| `localPort` / `apduTimeoutMs` | `0` / `1500` | 0 selects an ephemeral local port. Timeout is in ms. |

Select BACnet/IP. If the editor only shows the endpoint, use the [sample manifest](protocol-lab.md) to supply `bacnet_ip`. Test unicast first. For cross-subnet Foreign Device registration, enter the BBMD address and lease time. Enable COV for supported objects as needed and check polling fallback if subscription fails.

## Identify the object property

Create a read-only `float32` point named `pressure`. Select BACnet object property `bacnet_object_property`, device instance `42`, object type `analog_input`, object instance `1` and property `present_value`. Leave the array index blank. Expect `42:analog_input:1:present_value`. The two instance numbers identify the controller and the object within it.

## Run the local simulator

Follow the [sample lab](protocol-lab.md) and run this command from the VelaEdge source root.

```bash
cargo run --locked --manifest-path deploy/industrial-device-lab/simulator/Cargo.toml \
  --bin protocol-device-sim -- serve-bacnet --bind 127.0.0.1:14780
```

## Verify delivery and troubleshoot

Bind the point set and [configure the flow](flows.md) to publish to `lab/{edge_id}/bacnet-ip`. For the sample, subscribe to `lab/edge-dev/bacnet-ip`.

- The simulator varies `pressure` around 21. Compare the object's current value and check its engineering units before interpreting the reading.
- For timeouts check UDP, the local interface and the return path. If the device responds but the property fails, check both instances, object type, property and array index.
- Keep this input read only. For commandable objects use a separate command flow with a write priority from 1 to 16 according to site policy.
