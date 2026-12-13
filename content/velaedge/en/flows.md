# Collection flows and VelaMQ

Merge seven Modbus RTU pressure readings into one JSON message, publish it to VelaMQ from Runtime, and verify the topic and values with a separate subscriber.

## Bind the point set to a product

Follow [Point sets and offline preview](point-sets.md) to save the `pump-pressure` point set with `pressure_01` through `pressure_07`. This example only reads from a test device. No command flow is needed. Without a serial device, you can still build the flow and check its schema.

1. Go to Products → New product. Select the project that owns the point set and name the product.
2. Open Connections and select Manage on the connection row. Under Parameters → Edit parameters, verify that the protocol is Modbus RTU. Choose the serial device on the Runtime host and match its baud rate, data bits, parity and stop bits to the test device.
3. Under Bind points, select Bind for `pump-pressure` and confirm that it is bound. Only point sets from the same project and protocol appear. Within a product, a point set can belong to only one connection.
4. Open Collection flows. Check the polling interval in milliseconds under Flow settings.

![Connection workspace · pump-pressure is bound with seven points and a 1000 ms interval](velaedge/ve-bind-en.png)

If the new connection defaults to Modbus TCP, this RTU set will not appear. Select Modbus RTU under Parameters → Edit parameters, save and reopen Bind points. The serial settings in the screenshot are examples, not detected device settings.

## Wire the flow and configure the output

1. Drag the output port of each pressure point to the input of the same Merge points node. Alternatively, click an output port and then the target input port.
2. Connect Merge points to MQTT output 1. Check the arrow direction and keep a unique output field name for each of the seven points.
3. Edit the MQTT output node. Set MQTT Topic to `factory/{edge_id}/{device_id}/readable`. Select Payload only (configured fields) and turn off Include timestamp and Include quality. This example uses QoS 1.
4. If the toolbar shows unconnected items, click the count to open Topology check. Select an issue to locate a missing connection or a cycle. After correcting the flow, check that the toolbar reads Valid. For a large graph, use Auto layout and Fit to canvas to inspect the full path.

![Collection flow · Select MQTT output 1 to check its input, topic, QoS and the fields in the bottom-right JSON preview](velaedge/ve-flow-en.png)

**Before saving**, look for 9 nodes and 8 connections at the bottom, 7 inputs at Merge points, and `pressure_01` through `pressure_07` in the JSON preview. If only six fields appear, find the missing Point ID on the left and follow its line to Merge points. A valid topology does not verify the serial connection.

Each MQTT output can have a different topic and JSON format. All outputs in a flow share the QoS setting. Choose Envelope (includes runtime metadata) if consumers need the edge ID and configuration version.

Flow topics expand `{edge_id}`, `{device_id}` and `{config_id}`. In this version, `{site}` resolves to `default`, not the edge's site or group. Collection flows do not expand `{telemetry_id}`. Publish topics cannot contain `+` or `#`.

## Choose the right JSON view

| View | What to check |
| --- | --- |
| Point set → Check & preview → Sample JSON | Test read processing with decoded values entered by hand. This does not run the flow or publish messages. |
| Collection flows → JSON preview | Inspect the selected output's fields and nesting. A null is a placeholder. Before the output is connected, only candidate points appear. |
| Collection flows → Collection JSON | Inspect polling settings and the nodes and connections in visualGraph. This is the configuration, not a message payload. |

Return to Product settings, select Save and sync, then check Version history. If the console says “Saved. Configuration incomplete.”, complete the missing settings first. Starting a sync does not confirm that Runtime has loaded the new version.

## Connect to VelaMQ

[Verify the published product version](enrollment.md) before registering the edge.

1. In Edge nodes → Add edge, select the product, generate an access token and store the one-time token securely. For an existing test edge, check its product binding instead.
2. Open MQTT settings on the target edge row. Match Connection name to the sink ID referenced by the flow, for example `velamq-main`. The client ID is the edge ID.
3. Choose MQTT 3.1.1 or MQTT 5.0. Enter the broker host and listener port reachable from Runtime. Host `127.0.0.1` and port `1883` work only when Runtime and VelaMQ share the same loopback interface and VelaMQ listens there for MQTT over TCP.
4. For password authentication, supply both the username and the password environment variable name. Set the password in the Runtime process environment. Match TLS to the listener and save. Follow the [Runtime guide](runtime.md) to start the test edge and check the active configuration.

## Verify delivery

Connect a subscriber with a different client ID to the same VelaMQ broker. Subscribe to the exact expanded topic: for edge ID `edge-a` and device ID `pump-01`, use `factory/edge-a/pump-01/readable`. Keep the subscription open for a new polling cycle.

With valid readings for all seven points, the payload can look like this. The values are illustrative; actual readings depend on the test device and read processing.

```json
{
  "pressure_01": 7.65,
  "pressure_02": 8.1,
  "pressure_03": 7.93,
  "pressure_04": 7.06,
  "pressure_05": 8.37,
  "pressure_06": 8.5,
  "pressure_07": 7.78
}
```

In Runtime status → MQTT transport, check the session, publish acknowledgments, last publish time and last topic. If acknowledgments increase but the subscriber receives nothing, check the resolved topic, subscription permissions and client IDs. If acknowledgments stay flat, check collection first, then the broker connection and last error. Use the [monitoring wall](monitoring.md) to review connectivity and backlog changes.
