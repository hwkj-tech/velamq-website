# Deployment and package selection

Install standard Cloud once on a management-only industrial PC. Choose the full Runtime, Lite or Micro for each collector. All three can share a project.

## Choose by workload

| Where it runs | Package | What it does |
| --- | --- | --- |
| Plant PC or server | Cloud | Manage projects, devices, versions and status on the plant network. No public cloud required. |
| Linux gateway with multiple protocols or local rules | Full Runtime | Run a product version with flows, calculations, alarms, durable buffering and retries. |
| Linux device reading a single Modbus block | Lite | Convert registers to JSON. Choose the managed binary for online changes to fields and polling periods. |
| MCU without Linux, bare metal or RTOS | Micro SDK | Embed acquisition and plan validation in firmware. The application supplies drivers, timing, storage and uplink. |

One PC can manage a full gateway running pump logic, a Lite meter reader and a Micro temperature board. Add a collector to the PC only if it also reads devices directly. Deploy the MQTT broker, such as VelaMQ, separately.

This page describes the December 28, 2026 v0.1.0 development build. The four packages are separate and unsigned. The commands assume you have verified the relevant archive digest through a trusted channel. This site provides configuration examples, not candidate binaries.

## Industrial PC: Cloud only

1. Choose `bin/linux-amd64` for Linux x86-64 or `bin/linux-arm64` for ARM64. Install `cloud-api` in `/opt/edgeops/bin/` and the console in `/opt/edgeops/console/`. No Node.js or MCU toolchain is needed.
2. Start from `deploy/env/cloud.env.example` with `EDGEOPS_CLOUD_PROFILE=standard` and `EDGEOPS_BOOTSTRAP_MODE=empty`. Configure persistent storage, the database, authentication and EdgeLink certificates for the service account. Use empty bootstrap for a clean installation.
3. Run `/opt/edgeops/bin/cloud-api --check-config` with the service environment loaded. Start the service, check `/health/ready` and sign in. The preflight does not open the database or verify field connectivity.

The example management listener uses HTTP port 8080. Use a protected HTTPS endpoint across networks. Edges initiate a mutually authenticated TLS connection to EdgeLink on the PC, port 18080 in the example. Neither port is an MQTT listener. See [connection directions](architecture.md).

## Linux gateway: full Runtime or Lite

Choose `edge-runtime` for AMD64 or ARM64 if you need multiple protocols, cross-point calculations, visual flows or durable retries. [Enroll an edge](enrollment.md), then verify messages at a subscriber in the [pump lab](lab.md). To convert a single register block to JSON, pick one Lite binary.

| Lite binary | Plan source | Output or role |
| --- | --- | --- |
| `edge-lite-managed` | Cloud | Keeps the last valid plan locally, with optional local MQTT. A 64-bit build can also run as a dedicated Micro bridge. |
| `edge-lite-tcp` | Local file | TCP only, one JSON record per line. |
| `edge-lite` | Local file | TCP or RTU without MQTT. |
| `edge-lite-mqtt` | Local file | Optional MQTT over loopback. |

AMD64 and ARM64 support all four binaries. ARMv7 hard-float provides managed, tcp and mqtt only. It supports TCP acquisition, not RTU or serial bridging.

Download the [local Lite configuration](./velaedge/examples/lite-meter.conf) to the extracted Lite directory. On ARM64 Linux, run the checks below. The example targets loopback at `127.0.0.1:15020`. Checking the file does not start acquisition.

```sh
./bin/linux-arm64/edge-lite-managed --version
./bin/linux-arm64/edge-lite-managed --check-config ./lite-meter.conf
```

For online configuration, add an edge in Cloud, choose Lite and select a project. Allocate a unique Edge ID per device. Store the enrollment token securely when it is displayed once. Lite and Micro do not need the full Runtime product binding.

![Lite enrollment · Verify the Edge ID, cache path, offline preflight and collection commands](velaedge/ve-lite-en.png)

## MCU: direct connection or serial bridge

Micro is a Rust `no_std` library with no heap allocation or external Cargo dependencies. It is neither a Linux executable nor ready-to-flash firmware. On a development host with Rust, run the offline example from the Micro SDK directory.

```sh
cargo test --locked --offline
cargo run --locked --offline --example meter
```

- **Board with mutual TLS**: Build control requests with `control::request`. Firmware supplies networking and protects certificates and keys. Connect to Cloud using the Micro identity without installing Lite.
- **Board without a network stack**: Run `edge-lite-managed --micro-bridge /dev/ttyUSB0` on a trusted 64-bit Linux gateway. Dedicate a 115200 8N1 UART to control, separate from the sensor bus. Use the same Micro Edge ID on both ends and keep the token on the gateway. Do not enroll a second Lite identity.

![Micro enrollment · Direct board connection above the expanded Linux serial bridge settings](velaedge/ve-micro-en.png)

Serial CRC detects errors; it does not authenticate a peer. The bridge carries plans and status, not telemetry JSON. Firmware still needs a data uplink. Continue with [read plans and acknowledgements](read-plans.md) or check [resource measurements and validation](validation.md) before sizing hardware.
