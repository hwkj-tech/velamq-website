# Projects, products and edge enrollment

Register a test edge in Cloud and verify that Runtime has loaded all seven pump pressure points. By the end, you should be able to identify the project, the intended product version and the configuration actually running on the edge.

This page covers the full Runtime. For Lite and Micro, select the project and runtime type without binding a product version. See [enrollment options](components.md) and [read plans](read-plans.md).

## Select a test project

Start Cloud using the [local quickstart](quickstart.md). If you already saved `pump-pressure`, look up its project in Data points and use that project throughout. Otherwise:

1. Go to Resources → Projects → New project. Enter `pump-lab` as the project name and `test` as the environment. Add an owner and description, then save.
2. Note the assigned Project ID in the list. Follow [Point sets and offline preview](point-sets.md) to create and save seven read-only pressure points in this project.
3. In Data points, verify the point set ID `pump-pressure`, protocol Modbus RTU and count of seven points. Applying a batch to a draft does not save the set for use in a product.

The project determines which point sets a product can reuse. Site / Group describes the edge location. Using the same site name does not make a point set from another project available.

## Bind points and verify the product version

If you already built the [collection flow](flows.md), go straight to Version history. Otherwise, use a dedicated test product so that saving changes will not affect other edges.

1. Open Products → New product. Select the project from the previous step, name the product `pump-reader` and check Product type and Product version.
2. Open Connections → Manage and confirm that the connection uses Modbus RTU. Under Bind points, bind `pump-pressure` and check that the status changes to Bound. Within one product, each point set can be bound to only one connection.
3. Follow [Merge seven readings into JSON](flows.md) to finish the collection flow. Return to the product and select Save and sync. If you see “Saved. Configuration incomplete.”, finish the configuration before enrolling the edge.
4. Open Version history. Records are sorted by creation time, newest first. Expand the Published version you plan to use. Under Point set ID, look for `pump-pressure` and verify that the connection and collection flow counts are both nonzero. This example requires no command flows.

**Note the published version number before enrollment.** The newest saved record can still be a draft. Cloud uses a published version to generate the configuration for a new edge. A draft alone is not sufficient.

## Register an edge and keep its credentials

In Edge nodes, locate the row by Edge ID. The screenshot shows the sample edge `edge-dev`. If you already have a test edge, check its project, product and version without creating another entry or rotating its token.

![Edge nodes: locate edge-dev by Edge ID and check its project, product, Runtime and status](velaedge/ve-edges-en.png)

1. Select Add edge. Enter “Pump test gateway” for Edge name and `lab-a` for Site / Group.
2. In the Product selector, check all three values: the project and product, such as `pump-lab / pump-reader`, and the version you just recorded. Select Generate access token.
3. In Edge onboarding, save both the Edge ID and access token. Cloud assigns the new ID, for example `edge-draft-2`. Do not substitute the display name, site or the sample ID `edge-dev` for your assigned ID.
4. Close the dialog and search for the new ID. Verify the project and product in the list. At this stage, Not reporting means Cloud has a registration but has not received a Runtime report.

The access token is shown when issued or regenerated. Cloud does not store the plaintext. Save it in a secret manager and keep the connection command and dialog screenshots out of support tickets. Regenerating a token invalidates the previous one. Do not rotate a shared edge's token to check whether it is online.

## Connect Runtime for the first time

This procedure assumes Cloud and Runtime share one isolated test host. For separate hosts, follow the [deployment guide](https://github.com/hwkj-tech/velaedge/blob/04212753ea9e8a53acaf8ec2a438418c1ad33863/docs/deployment.md) to configure the gateway address and mutual TLS.

From the repository root, copy `configs/edge.sample.toml` to `configs/edge.local.toml`. Keep the existing sections and update or add these fields. Replace `edge-draft-2` with the ID Cloud assigned to you.

| Section | Fields | Example or check |
| --- | --- | --- |
| `[runtime]` | `edge_id` | `"edge-draft-2"` must match the edge that owns the token. |
| `[runtime]` | `runtime_id`, `device_id` | Give the process a distinct ID such as `"runtime-lab-a"` and use the test device's ID. |
| `[runtime]` | `database_path`, `storage_path` | Use separate paths, for example `"../data/lab-a.rocksdb"` and `"../data/lab-a.jsonl"` respectively. |
| `[cloud]` | `gateway_address`, `daemon` | Use `"127.0.0.1:18080"` and `true` for this local example. Do not use the console or MQTT port. |
| `[cloud]` | `access_token_env` | Add `access_token_env = "EDGEOPS_EDGE_TOKEN"` before `[cloud.tls]`. This is the variable name, not the token. |

Supply the edge access token in the Runtime process environment as `EDGEOPS_EDGE_TOKEN`. For an interactive local test in Bash, run the commands below in one terminal. Paste the token at the prompt. The input is hidden.

```bash
read -r -s -p "Edge token: " EDGEOPS_EDGE_TOKEN
echo
export EDGEOPS_EDGE_TOKEN
cargo run -p edge-runtime --bin edge-runtime -- --config configs/edge.local.toml --check-config
```

A successful local check does not prove that Cloud accepted the token. Once the check passes, start the daemon in the same terminal:

```bash
cargo run -p edge-runtime --bin edge-runtime -- --config configs/edge.local.toml
```

## Verify the connection, configuration and reads

**Check two identifiers separately.** Compare Version history with the product version bound to the edge. Then compare the desired revision in Configuration sync with Active config on Runtime. In this lab, `edge-dev` uses product version `v1.4.3`; after the endpoint changes its configuration revision is `2026.06.26-003`. The two identifiers need not be equal.

| Where to look | What to check | What this proves |
| --- | --- | --- |
| Cloud → Edge nodes → Monitor on the target row | The Runtime ID matches this process and Last heartbeat keeps updating. | The intended process is reporting now. |
| Runtime → Overview | Open the local address in the startup log, normally `http://127.0.0.1:19090/`. EdgeLink should show Connected. | The Cloud session is up. |
| Cloud → Edge nodes → Monitor → Configuration sync and Runtime → Active config | Compare versions for the same Edge ID and look for `pressure_01` through `pressure_07` in Redacted config JSON. | Runtime has loaded the intended points. |
| Runtime → Protocols | With a test device connected, check that successful reads increase on the target connection and data quality is good. | Device reads work. Without a device, record this check as unverified. |

None of these checks requires a device command. To verify delivery to VelaMQ, follow [Subscribe and check the JSON payload](flows.md). After stopping the interactive test, run `unset EDGEOPS_EDGE_TOKEN` in the original terminal to remove the environment variable.

## Troubleshooting

| Symptom | First checks |
| --- | --- |
| `pump-pressure` is missing from Bind points | Confirm the set was saved, its project and protocol match the connection, and it is not bound to another connection in the product. |
| Enrollment reports `product has no published version` | In Version history, check for a draft without a published version. Complete the connection, points and flow, select Save and sync, then confirm the Published status. |
| The local check reports a missing environment variable | Provide it in the terminal or service environment that launches Runtime. A value set in another terminal does not transfer automatically. |
| The gateway reports `invalid or missing edge access token` | Verify the Edge ID, the token issued for that ID and whether it has been rotated. A Cloud admin token or MQTT password cannot authenticate EdgeLink. |
| The local page opens but still shows old points | Runtime can keep using its local configuration while disconnected. Check EdgeLink, the heartbeat and the target ID, then inspect `/api/config` using [Runtime diagnostics](runtime.md). It returns 404 before the first configuration is active. |
