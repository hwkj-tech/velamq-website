# Lite and Micro read plans

Turn two meter registers into JSON with units, then check whether the device actually switched versions. This guide covers managed Lite and Micro firmware with the control interface integrated.

## 1. Wait for the device to report its limits

This guide uses the December 28, 2026 development build. Back up the database and upgrade Cloud and its console together before adding the new edge types. Existing full Runtime devices need no migration.

After [enrollment](components.md), open the edge’s collection plan in Cloud. Until the first sync, Cloud does not know the permitted address range or payload budget. This view does not take offline Lite binaries, full Runtime product packages or firmware updates.

**Lite**: Start from [lite-meter.conf](./velaedge/examples/lite-meter.conf). Configure the authorized endpoint, unit, register range, period and timeout in `/etc/edgeops/collector/meter.plan`. The example targets a loopback simulator only. Follow `deploy/env/managed.env.example` and have the service manager load a separate environment file per instance with mode `0600`.

- `EDGEOPS_EDGE_ID`, `EDGEOPS_EDGE_TOKEN`: Use this edge’s identity, not an administrator token or MQTT password.
- `EDGEOPS_GATEWAY_ADDR`: A numeric IP and EdgeLink port, for example the plant PC’s private IP followed by `:18080`.
- `EDGEOPS_TLS_CA`, `EDGEOPS_TLS_CERT`, `EDGEOPS_TLS_KEY`, `EDGEOPS_TLS_SERVER_NAME`: Specify paths to the CA, client certificate and private key, plus the name on the server certificate. Plaintext is for loopback tests only.
- `EDGEOPS_STATE_PATH`: A dedicated absolute path to a persistent file. Create and protect its writable parent directory first.

Run the local preflight in the service environment. The second command starts acquisition. Run it only against an authorized test device. The default three-second sync interval is independent of the one-second polling period.

```sh
/opt/edgeops/bin/edge-lite-managed --check-managed /etc/edgeops/collector/meter.plan
/opt/edgeops/bin/edge-lite-managed --managed /etc/edgeops/collector/meter.plan
```

**Micro**: Connect directly or through a dedicated serial bridge. Firmware advertises the register range, minimum period, field slots and payload limit. Validate the plan in an inactive buffer. Switch and acknowledge only after a successful trial read, encoding and verified persistent write. Firmware must implement power-loss recovery.

## 2. Decode two registers

Use function 03 to read two holding registers every 1000 ms. Offset `0` corresponds to the conventional `40001`. Download the [read-only plan JSON](./velaedge/examples/meter-read-plan.json) as a field reference. This is the `plan` value only, without identity, credentials or an API request envelope.

The SDK simulates the Modbus RTU response `01 03 04 09 0B FF 8C C8 38`. The two register values are `09 0B` and `FF 8C`.

| JSON key | Relative index and encoding | Raw value and conversion |
| --- | --- | --- |
| `voltage_V` | `0`, unsigned `u16` | `0x090B` → 2315 → 231.5 V |
| `temp_C` | `1`, signed `i16` | `0xFF8C` → −116 → −11.6 °C |

Set factor to 1, offset to 0 and decimals to 1 on both fields. The formula is `(raw × factor + offset) / 10^decimals`. This output is from the SDK meter example, not a field reading from the device in the screenshots.

```json
{"device":"meter-1","seq":0,"values":{"voltage_V":231.5,"temp_C":-11.6}}
```

Only functions 03 and 04 are allowed, with 1–125 contiguous registers. Stay between the device’s minimum period and 3600000 ms. Use unique keys, block-relative indices and `u16`, `i16` or `bit0` through `bit15`. Factor and offset are integers; decimals range from 0 to 6. You can also import compatible point sets from the same project. Review exclusions and the final span before publishing.

## 3. Preview, publish and verify

This local Micro simulation permits offsets 0–7. The draft reads 0–1 and uses 109 B of this device’s 512 B budget. During preview the device is still running v3. The proposed v4 is not active. Preview checks the plan without reading field registers.

![Plan preview · Two fields at 1000 ms, proposed v4, payload 109 / 512 B](velaedge/ve-plan-preview-en.png)

After publishing, compare the reported version with the desired version. Both show v4 below, confirming that the device acknowledged the change. Check the latest acquisition result as well. For MQTT delivery, inspect a fresh message at the subscriber. The control channel does not carry telemetry JSON.

![Device acknowledgement · Both versions are v4, with the contents of v3 available for rollback](velaedge/ve-confirmed-en.png)

## 4. Resolve version differences

| Symptom | Next action |
| --- | --- |
| Published, waiting for confirmation | Check the last heartbeat. After 30 seconds the device appears offline. A registered device fetches the latest desired plan on reconnect and may skip intermediate versions. |
| Limit exceeded or version conflict | Reload device limits and the current version. Plans cannot change the endpoint, unit or credentials, or write registers. |
| Trial read, encoding or persistence failed | The device retains the old plan. Check addresses, timeouts, storage and permissions, then publish a new version. |
| Restore the contents of v3 | With v4 confirmed and v3 available for rollback, select rollback. Cloud republishes the contents of v3 as v5. Wait for the v5 acknowledgement. |

Online plans do not carry scripts, full rule graphs or firmware updates. Use [full Runtime flows](flows.md) for complex logic. See the [validation scope](validation.md) for test coverage and field checks.
