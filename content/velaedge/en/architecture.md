# Cloud, edge and device architecture

Telemetry, configuration sync and local diagnostics use different connections. A heartbeat alone does not prove that a subscriber is receiving messages.

## Responsibilities

| Component | Responsibilities | Local example |
| --- | --- | --- |
| Cloud console and API | Projects, products, point sets, revisions, alerts and audit | Browser at `127.0.0.1:8080` |
| Cloud EdgeLink listener | Runtime-initiated sessions, configuration and health reports | TCP `127.0.0.1:18080`, not a web page |
| Full Runtime | Acquisition, rules, local storage and MQTT publishing | Read-only UI at `127.0.0.1:19090` |
| Lite | Read one Modbus block, emit JSON, optionally publish to local MQTT | Managed binary connects to EdgeLink; offline binaries use a file |
| Micro SDK | Firmware validates and runs plans; the application handles telemetry | Direct EdgeLink connection or a dedicated control UART to a gateway |
| Field device | Registers, objects, variables and device logic | Depends on protocol and device |

Lite and Micro use [read-only plans](read-plans.md), not full Runtime product packages. All three can share [one standard Cloud instance](components.md).

## Full Runtime data and configuration paths

Saving a complete, valid configuration creates an internal revision. An online Runtime validates the update before applying it. An offline Runtime syncs on reconnection. Check Active config for the applied revision rather than relying on the save notification.

```text
Runtime → EdgeLink ⇄ Cloud    configuration and metrics
Device → Runtime → VelaMQ    acquisition, processing and MQTT
Browser → Runtime            local read-only diagnostics
```

Cloud and VelaMQ are separate services. To confirm delivery, check MQTT connectivity, publish counters and [messages received by a subscriber](flows.md).

## AI and device controls

AI can assist with analysis, configuration drafts and command proposals. Writes still require authorization, policy checks and audit. These checks do not replace device and PLC safeguards. The examples here need only read access.
