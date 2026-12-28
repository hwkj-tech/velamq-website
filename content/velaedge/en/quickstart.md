# Local quickstart

Start Cloud alone to explore fault scenarios and preview points. Start a separate Runtime to see field metrics or publish data to VelaMQ.

These commands pin the older full Runtime pump lab snapshot. For a standard plant PC installation or Lite and Micro enrollment, use matching builds as described in [deployment and package selection](components.md).

## Get the matching build

Install Git, stable Rust with Cargo, and the C++ toolchain, Clang and libclang needed to build RocksDB. In a fresh directory, check out the snapshot used in this guide. The compiled console is included, so there is no separate frontend server to start.

```bash
git clone https://github.com/hwkj-tech/velaedge.git
cd velaedge
git switch --detach 04212753ea9e8a53acaf8ec2a438418c1ad33863
cargo run --locked -p cloud-api
```

Open `http://127.0.0.1:8080/` locally. If Monitoring wall is missing, check that the source revision, running Cloud process and served `web/console/dist` assets match.

![Cloud Dashboard · Monitoring and resources on the left, three connections in the center and host utilization on the right](velaedge/ve-cloud-en.png)

Runtime is running in this screenshot. A seeded edge in the demo Cloud alone does not prove a device is connected. To reproduce the live pipeline, use the [local lab](lab.md) with a separate database and simulator.

## Try it without hardware

1. Open Monitoring wall → Fault lab and select MQTT down. The protocol stays connected, but MQTT shows `0 / 1`. Compare Draining with Recovered.
2. Return to Live. The simulated curves disappear. Until Runtime reports, there may be no field data. See [Monitoring and replay](monitoring.md).
3. Open Data points → New point set and try the [pressure example](point-sets.md). Cancel instead of saving if you are only exploring.

## Move to field data

The default local example uses demo data and an unauthenticated management API. Keep it on an isolated local machine, off the public internet. Neither Cloud nor Runtime starts an MQTT broker or a field device.

- [Architecture](architecture.md) explains the three ports.
- [Choose a protocol and map points](capabilities.md) or [import an isolated sample](protocol-lab.md).
- [Local Runtime diagnostics](runtime.md) covers starting and checking the separate process.
- Before deployment, follow the [deployment guide](https://github.com/hwkj-tech/velaedge/blob/04212753ea9e8a53acaf8ec2a438418c1ad33863/docs/deployment.md) for authentication, encrypted connections and persistent paths.
