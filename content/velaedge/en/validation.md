# Resource measurements and validation

These observations come from local software tests of the December 28, 2026 v0.1.0 development build. Use them to plan further testing, not as hardware minimums, capacity guarantees or physical acceptance results.

## Four packages, three different measurements

| Independent archive | Compressed | What to size separately |
| --- | --- | --- |
| `velaedge-cloud.tar.gz` | 21.55 MiB | Install only this package on a management-only PC. Allow space for the database, events, backups and logs. |
| `velaedge-runtime.tar.gz` | 24.92 MiB | Select the target binary and measure actual rules, protocols, offline queues and retries. |
| `velaedge-lite.tar.gz` | 3.85 MiB | Includes several architectures and feature sets. Deploy only the required binary. |
| `velaedge-micro-sdk.tar.gz` | 24.73 KiB | Source archive. Size Flash and RAM from the final firmware link map and runtime measurements. |

Compressed size measures transfer volume. Linux RSS counts resident process memory, not all system resources. MCUs lack a comparable process RSS; code size and observed stack usage are listed separately. [Download the measurement summary as JSON](./velaedge/examples/validation-2026-12-28.json)

## Linux ARM64 workloads

| Scenario | Observation | Conditions |
| --- | --- | --- |
| Standard Cloud, empty database | Startup RSS 12.44 MiB | Median of three starts. |
| Standard Cloud, 3,000 stored edges | Peak RSS 23.94 MiB, pagination P95 0.648 ms | Four local clients, 320 requests per run, 20 rows per page. Median of three runs per metric. |
| Full Runtime, simulated rules | Highest sampled RSS 61.33 MiB | 10,000 simulated rules at 100 ms. Only two memory samples in about three seconds. Neither idle startup nor a sustained peak. |
| Lite, local polling | 688 KiB with 2 points; 696 KiB with 100 | Peak RSS per run, 100 ms polling, 51 reads in about five seconds each. |
| Managed Lite, mixed fleet | Peak RSS 1060 KiB | One standard Cloud instance managing full Runtime, Lite and bridged Micro over mutually authenticated EdgeLink. |

Cloud ran in a Linux container limited to 4 vCPUs and 384 MiB. The 3,000 edges were database records, not concurrent connections. The collector workloads differ, so comparing these rows cannot predict memory savings. Cross-architecture emulation checks functionality, not target board speed.

## Micro: probe first, then measure the board

| Managed probe target | Code section | Observed stack |
| --- | --- | --- |
| Cortex-M0 · `thumbv6m-none-eabi` | 7940 B | 1064 B |
| Cortex-M4F · `thumbv7em-none-eabihf` | 7436 B | 972 B |
| RV32IMC · `riscv32imc-unknown-none-elf` | 9952 B | 960 B |

Each managed probe processed four frames. Observed stack usage is not a worst-case bound. These figures exclude complete board drivers, RTOS, TLS, networking, application uplink and dual-slot storage. Test nested interrupts, communications buffers and power-loss recovery on the board.

## What was verified

- Standard Cloud handled a mixed fleet and a direct Micro connection without Lite in both ARM64 and AMD64 environments. Micro used a host simulator, and the bridge used a virtual serial port.
- Local VelaMQ checks covered ARM64, AMD64 and ARMv7 hard-float, each with Lite MQTT and managed Lite. Six groups of 25 yielded 150 matched JSON messages and 150 QoS 1 broker acknowledgements. This does not establish WAN, production TLS or downstream database delivery.
- Rust regression tests reported 784 passed and 8 ignored; 301 console unit tests passed. The first browser setup timed out. Two subsequent runs passed both browser cases.

## Before field acceptance

No physical acquisition hardware was connected. A separate host disk utilization check exceeded its threshold, the full release checks were not rerun and the candidate archives are unsigned.

1. Use a [read-only plan](read-plans.md) to verify units, signed values and addresses against the device manual, instrument display and subscriber output.
2. Run a soak test on the actual gateway with realistic point counts and polling periods. Track CPU, peak memory, missed cycles, backlog and free storage. Check reconnect and replay behavior against the selected collector’s capabilities.
3. On a controlled bench, verify rejection of out-of-range plans, retention after failed trial reads, power-loss recovery and [version rollback](read-plans.md). On MCUs, also record stack headroom and the Flash endurance budget.
