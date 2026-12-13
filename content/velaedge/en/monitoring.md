# Monitoring wall and fault lab

A successful read is not proof of delivery. Use the five-minute pump simulation to locate a fault, then check a live edge with the same tools.

## Reproduce a disconnect without hardware

Open Monitoring wall → Fault lab. The browser generates 61 simulated snapshots and starts at frame 41. Collection is at 100%, MQTT shows `0 / 1` and both Buffered and Pending show 45. They describe the same simulated backlog, so do not add them together.

![Simulated frame 41: collection is healthy, MQTT is down and 45 records are queued.](velaedge/ve-drill-en.png)

## Compare the five stages

| Scenario | What to look for |
| --- | --- |
| Normal | The protocol and MQTT are connected, collection succeeds and the buffer is empty. |
| Timeout | The protocol circuit opens and collection success falls to 0%. Check the device link first. |
| MQTT down | Collection continues. Choose Backlog and step forward to see the queue peak at 75. |
| Draining | MQTT has reconnected but 65 records remain in the first recovery frame. Watch for a downward trend. |
| Recovered | Both counts return to zero. Historical failures do not imply a current outage. |

Select a stage or finding to see advice. Select Auto focus to restore automatic selection. Expand the wall with the upper-right control and press Esc to exit. The simulation never connects to a device, sends a command or replays real messages.

## Reading a storage warning

![Live view · edge-dev reports 100% collection success, nothing buffered or pending, and a disk warning](velaedge/ve-monitor-en.png)

**Why is Buffered highlighted at zero?** This is the [local lab](lab.md), not a simulated disconnect. Select Buffered: disk usage is 99.2%, above the 90% warning threshold. MQTT is at `1 / 1` and the queue is empty. Check free disk space and retention before taking action on the broker.

## Review live snapshots

Switch to Live and select a project and edge. Cloud checks for new reports every 5 seconds. Repeated polls of the same timestamp do not create duplicate frames. The first report shows markers; a trend needs a second report. Check the last report time if the edge goes offline or refresh fails.

Click a chart, drag the timeline or step between frames to review past diagnostics. Playback advances frame by frame, not at the original sampling rate. New reports continue to arrive in the background. Choose Go live to resume tracking.

The browser keeps the last 120 frames of the current edge. Changing project or edge, reloading or leaving the page clears them. This is not a long-term archive or a raw telemetry log. To verify delivery, see [local Runtime diagnostics](runtime.md).
