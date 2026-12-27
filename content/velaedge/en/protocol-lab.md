# Import and verify a sample

Each protocol guide includes a complete read-only sample. This walkthrough uses Modbus TCP to go from a downloaded JSON file to a message received through VelaMQ. For manual setup, see the [industrial protocol guides](capabilities.md).

## Choose a sample and environment

Download `modbus-tcp.json` from [Modbus TCP](modbus-tcp.md). Follow the [quickstart](quickstart.md) for the source and build tools. You also need Bash, curl, jq and an MQTT client. Start each terminal in the VelaEdge repository root. Use an isolated test broker that accepts anonymous MQTT/TCP only on `127.0.0.1:18992`.

**Use a fresh local lab only.** The script creates or updates a project, point set and product, publishes a version and changes the product binding of `edge-dev`. Keep it away from existing Cloud instances. The examples contain no write commands. Serial polling sends requests, so check the target device and request bytes before starting Runtime.

## 1. Start a separate Cloud instance

In terminal A run the following command. Check the log for the new SQLite database and both loopback addresses. Open `http://127.0.0.1:18363/` and check for the demo edge `edge-dev`. Stop if startup fails or a port is in use.

```bash
(
  set -eu
  lab=$(mktemp -d)
  echo "$lab"
  EDGEOPS_HTTP_ADDR=127.0.0.1:18363 \
  EDGEOPS_GATEWAY_ADDR=127.0.0.1:19363 \
  EDGEOPS_BOOTSTRAP_MODE=demo \
  EDGEOPS_API_AUTH_MODE=disabled \
  EDGEOPS_CLOUD_DB="sqlite://$lab/cloud.sqlite?mode=rwc" \
  cargo run --locked -p cloud-api
)
```

## 2. Import and check the configuration

In terminal B set the path to the download. This file is a manifest for `bootstrap-industrial-demo.sh`. It includes the point set, product version and edge binding. Keep `configs/edge.sample.toml` for process startup.

```bash
(
  set -eu
  sample="$HOME/Downloads/modbus-tcp.json"
  test -s "$sample"
  jq '.version.protocolConnections, .pointSets[].points, .version.mqttUplinks' "$sample"
  VELAEDGE_API_BASE=http://127.0.0.1:18363 \
  VELAEDGE_DEMO_MANIFEST="$sample" \
  bash scripts/bootstrap-industrial-demo.sh
)
```

Expect `status` to be `ready`, with `protocolConnections`, `dataFlows` and `mqttOutputs` all 1 and `commandFlows` 0. For Modbus TCP, `pointMappings` should be 2. This checks the desired configuration in Cloud. Device reads start later. Look for `modbus-tcp-v1` in product version history.

## 3. Start the data source and subscriber

In terminal B start the simulator shown in the protocol guide or confirm that your test device is ready. Subscribe in terminal C and leave the client running.

```bash
mosquitto_sub -h 127.0.0.1 -p 18992 -i guide-reader -v -R -t 'lab/edge-dev/modbus-tcp'
```

For a different protocol change both the downloaded filename and the topic suffix to match its guide. When editing a point, keep its address, type and ID consistent in `pointSets[].points` and `version.dataConfigs[].points`. For serial devices, update both `endpoint` and `serial.port`. The four board interfaces require Linux Runtime.

## 4. Check live collection

In terminal D start Runtime with fresh storage. Only for the [built-in simulator](simulated.md), append `--allow-simulated` on the same line as `--mqtt-uplink`.

```bash
(
  set -eu
  lab=$(mktemp -d)
  echo "$lab"
  cargo run --locked -p edge-runtime --bin edge-runtime -- \
    --config configs/edge.sample.toml \
    --cloud-gateway-addr 127.0.0.1:19363 \
    --health-listen 127.0.0.1:19090 \
    --storage "$lab/telemetry.jsonl" \
    --runtime-db "$lab/edge.rocksdb" \
    --mqtt-uplink
)
```

Open `http://127.0.0.1:19090/` to check the [applied version and protocol diagnostics](runtime.md). Terminal C should receive a message about every three seconds with a numeric `pressure` and a boolean `running`. The examples use top-level fields with timestamps and quality disabled. If nothing arrives, [trace the delivery path](troubleshooting.md).

Stop Runtime first, followed by the subscriber, simulator and Cloud. Start fresh when changing protocols or editing a sample with the same version ID. The script reuses a published version with a matching ID.

## What you can verify without equipment

| Protocol | Test |
| --- | --- |
| [Simulation](simulated.md) | Check the entire path from Runtime to the subscriber without a device. |
| [Modbus TCP](modbus-tcp.md) | Run the built-in pump simulator. The [two-point lab](lab.md) uses different addresses and a different topic. |
| [S7](siemens-s7.md), [FINS](omron-fins.md), [IEC 104](iec104.md), [BACnet/IP](bacnet-ip.md) | Use the loopback simulator in the corresponding guide. Start just the service you need. |
| Serial and board interfaces | Check import and offline calculations. Verifying a live measurement requires the interface and a device response. |

## Check the five read-only adapters offline

On a newer development build that includes embedded acquisition, run this example with fixed inputs. It prints results without opening devices or connecting to a broker. It uses its own bundled configuration and puts values under `messages[].payload.values`.

```bash
cargo run --locked -q -p edge-runtime --example embedded-acquisition
```

Expect `samplesCollected` of 8 and five messages. Check Modbus ASCII voltage 231, I²C temperature 25 °C, SPI voltage 1.65 V, 1-Wire temperature −10.125 °C and CAN speed 4660.
