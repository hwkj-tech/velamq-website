# VelaEdge Overview

VelaEdge collects device data with a standalone Runtime. Use Cloud to configure points and flows, then publish the results to VelaMQ over MQTT. This guide covers the v0.1.0 development build.

## Choose a starting point

- **No hardware yet?** [Start Cloud locally](quickstart.md) and open Monitoring wall → Fault lab. Find out how a pump can still report 100% collection success while 45 messages are queued.
- **Have a register map?** [Check protocol capabilities](capabilities.md), then [configure seven pressure points](point-sets.md), check for overlap and preview JSON.
- **Connecting to VelaMQ?** [Build a collection flow](flows.md) and check the topic and fields with an MQTT subscriber.
- **Troubleshooting?** [Review snapshots on the monitoring wall](monitoring.md) and use [local Runtime diagnostics](runtime.md) to distinguish collection, synchronization and delivery issues.

## Positioning

[Cloud and Runtime](architecture.md) are separate processes. Cloud manages projects, products, versions and edge nodes. Runtime initiates the connection, fetches its configuration and handles acquisition, processing, buffering and delivery near the device. VelaMQ runs separately.

## Current stage

This guide targets [VelaEdge development snapshot 0421275](https://github.com/hwkj-tech/velaedge/tree/04212753ea9e8a53acaf8ec2a438418c1ad33863). Features and APIs can change. Catalog entries do not imply interoperability testing with every field device.

## Working with VelaMQ

```text
Device → Runtime decoding and computation → MQTT → VelaMQ → subscriber or rule
```
