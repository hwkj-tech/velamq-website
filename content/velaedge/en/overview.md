# VelaEdge Overview

One standard Cloud instance on an industrial PC can manage the full Runtime, Lite on Linux and Micro on MCUs. This pump station tour follows the full Runtime from acquisition and calculation to MQTT delivery. Select a screenshot to enlarge it.

![Cloud dashboard · One edge online, with protocol, EdgeLink and MQTT each showing 1 / 1](velaedge/ve-cloud-en.png)

Start with the Edge data pipeline. The protocol channel connects to the device, EdgeLink carries configuration and status, and the MQTT session connects to the broker. Even when all three are connected, check a subscriber for new messages.

Planning a deployment? [Choose a package](components.md), try [an online plan with two registers](read-plans.md), or review [resource measurements and validation](validation.md).

For connection settings, point addresses and downloadable examples, choose your device in the [industrial protocol guides](capabilities.md). Without hardware, try the [simulated protocol](simulated.md) to check delivery.

## From registers to JSON

Suppose a dashboard needs seven pressure readings. [Configure seven pressure points](point-sets.md), convert the first decoded sample from `76.52` to `7.65 MPa` and copy the conversion to the other six. In the [collection flow](flows.md), connect all seven inputs to Merge points, then connect that node to one MQTT output.

![Collection flow · Register addresses on the left, connections in the center, topic, QoS and JSON preview on the right](velaedge/ve-flow-en.png)

The preview lists `pressure_01` through `pressure_07` with `null` values. This is a schema, not a live reading. Use the offline preview for sample values, or connect a test device and subscribe with a separate client.

## Verify what runs on the edge

Runtime serves the following page on the edge host, outside the Cloud menu. This is a separate, reproducible [two-point Modbus TCP lab](lab.md). A cycle reads pressure and running state and publishes one message to `factory/edge-dev/pump-1/status`.

![Runtime overview · Check points in the latest cycle, MQTT acknowledgements, local backlog and active version on the edge host](velaedge/ve-runtime-en.png)

Check the edge ID at the top left, then look for two points in the latest cycle. Wait a few cycles. The acknowledgement count should increase without a growing local queue. Finally, check `values.pressure` and `values.running` in the subscriber to confirm delivery.

## Where to go next

| Goal | Start here | What to verify |
| --- | --- | --- |
| Explore a fault without hardware | [Start Cloud](quickstart.md) → [Monitoring wall and fault lab](monitoring.md) | Explain how 45 messages can be queued with 100% collection success. |
| Read, publish and subscribe locally | [From Modbus TCP to VelaMQ](lab.md) | Receive fresh pressure and state values and observe the state toggle. |
| Connect a test device | [Check protocol support](capabilities.md) → [Enroll an edge](enrollment.md) | Match the desired Cloud configuration revision to the active revision on the edge. |
| Trace missing data | [Local Runtime diagnostics](runtime.md) → [Troubleshooting](troubleshooting.md) | Compare two samples to isolate collection, synchronization, publication or subscription issues. |

## Version and environment

The local quickstart and full Runtime pump lab use [VelaEdge v0.1.0 development snapshot 0421275](https://github.com/hwkj-tech/velaedge/tree/04212753ea9e8a53acaf8ec2a438418c1ad33863). Deployment, Lite and Micro read plans and resource measurements describe a later development build dated December 28, 2026. The earlier snapshot does not include the new features. The live views use a local protocol simulator; the fault lab uses built-in frames. Resource readings and counters describe the capture session, not a benchmark or field acceptance test. Review [how Cloud, Runtime and VelaMQ connect](architecture.md) before deployment.
