# 运行监控与报告

拿到运行 ID 后，通过 API v2 跟踪进度、订阅实时事件、核对各协议的统计结果，并保存报告或可导入的数据包。

## 查询运行状态

把 `run_id` 替换为启动接口返回的运行 ID。以下命令使用默认监听地址，后续示例沿用这两个变量。

```bash
api=http://127.0.0.1:8088/api/v2
run_id=REPLACE_WITH_RUN_ID
curl -sS "$api/runtime/state"
curl -sS "$api/runs/$run_id"
```

`GET /runtime/state` 返回 `active_run_id` 和服务当前的 `state`。查询指定任务时，以 `GET /runs/{id}` 的 `status` 为准。该记录还包含 `workloads`，其中每个工作负载的 `config_snapshot_json` 是一个 JSON 字符串，解析后可查看启动时的定义。

| 运行状态 | 如何判断 |
| --- | --- |
| `pending`、`running` | 等待执行或执行中，指标还在变化 |
| `completed` | 运行按计划结束，仍需检查请求或消息错误数 |
| `stopped` | 已响应停止请求，保留停止前的采样 |
| `failed` | 执行过程失败，结合运行日志排查 |

若需提前结束，调用 `POST /runs/{id}/stop`。释放客户端期间，运行时状态可能暂时显示 `stopping`。继续查询运行记录，直到状态变为 `stopped`、`completed` 或 `failed`。

```bash
curl -sS -X POST "$api/runs/$run_id/stop"
```

## 读取指标快照

`GET /runs/{id}/snapshots` 按写入顺序返回采样记录。只查询某个工作负载时，从运行详情的 `workloads` 数组取该项的 `id` 作为 `run_workload_id`。同一项的 `workload_id` 是场景中的原始标识。

```bash
curl -sS "$api/runs/$run_id/snapshots?since_ms=0&limit=1000"

rw_id=REPLACE_WITH_RUN_WORKLOAD_ID
curl -sS "$api/runs/$run_id/snapshots?run_workload_id=$rw_id&since_ms=0"
```

- `since_ms` 以运行开始为零点，包含指定毫秒的记录。`ts` 是采样时间戳，`elapsed_ms` 是从运行开始经过的毫秒数。
- `limit` 默认 1,000，最大 20,000。长时间运行需要完整记录时，可在结束后读取 JSON 报告中的 `snapshots`。
- 同一毫秒内可能出现多条采样，例如停止前的最后一次采样和释放连接后的采样。续读时保留边界毫秒，并按 `run_workload_id` 和完整的 `ts` 去重。

## 订阅 SSE 事件

使用 `curl -N` 关闭输出缓冲，按 `Ctrl+C` 结束订阅。退出订阅不会停止压测。

```bash
curl -sS -N "$api/runs/$run_id/events?since_ms=0&limit=1000"
```

服务先回放已保存的指标，再推送这次运行的实时事件。`run_workload_id`、`since_ms` 和 `limit` 只控制回放范围。要持续观察一个工作负载，请在客户端继续按 ID 过滤实时事件。

| 事件名 | data 中的 JSON 字段 |
| --- | --- |
| `run_state` | `run` 包含运行时状态，可读取 `run.status` |
| `workload_metric` | `run_workload_id` 和 `snapshot` |
| `workload_log` | `log` 及可能为空的 `run_workload_id` |
| `annotation` | `annotation` 包含新备注 |
| `lagged` | `skipped` 表示跳过的事件数 |

如果收到 `lagged` 或连接中断，可用最后保存的 `elapsed_ms` 重新查询快照并去重。多个工作负载的采样频率不同时，分别记录每个工作负载的进度，重连时从最早的进度开始回放。历史备注通过 `GET /runs/{id}/annotations` 获取。

## 解读不同协议的指标

每个工作负载独立计数。混合场景中，先按工作负载查看各协议，再用运行报告评估总吞吐。

| 快照字段 | HTTP 和原生 WebSocket | MQTT |
| --- | --- | --- |
| `connected` | 当前活跃的 HTTP 客户端或已建立的 WebSocket 连接 | 当前在线客户端 |
| `published` | 已发起的请求或消息往返次数 | 已进入客户端发送队列的发布数 |
| `received` | 已收到的成功响应数 | 订阅客户端收到的消息数 |
| `errors` | 超时、网络或协议错误、HTTP 状态码不符 | 客户端或连接错误 |
| `latency_count` | 已结束且测得耗时的请求数，包含失败请求 | 携带有效发送时间戳的接收消息数 |

`connected` 是瞬时值，其余表中字段是该工作负载的累计值。`publish_rate`、`receive_rate`、`connect_rate` 和 `error_rate` 均按当前采样窗口折算到每秒。例如，`error_rate` 为 2 表示每秒发生 2 次错误。运行到期或手动停止时，在途请求可能被取消，因此 `published` 可能大于 `received` 与 `errors` 之和。

延迟以毫秒表示。`latency_p50_ms`、`latency_p95_ms` 和 `latency_p99_ms` 分别描述当前采样窗口的 P50、P95 和 P99。MQTT 发布数和订阅接收数还受订阅关系影响，一条发布可以被多个订阅者接收。

## 下载并核对报告

运行结束后再下载，可得到完整的统计结果。下面的命令将文件写入当前目录，文件名中带有运行 ID。

```bash
curl -fsS "$api/runs/$run_id/report" -o "$run_id.json"
curl -fsS "$api/runs/$run_id/report.csv" -o "$run_id.csv"
curl -fsS "$api/runs/$run_id/report.svg?lang=zh-CN" -o "$run_id.svg"
curl -fsS "$api/runs/$run_id/report.pdf?lang=zh-CN" -o "$run_id.pdf"
```

JSON 报告包含 `run`、`stats` 和完整的 `snapshots`。跨协议运行的 `run.mode` 为 `mixed`。`run.config` 仅概括一个工作负载，全部配置请查运行详情。CSV 包含汇总指标和原始快照，数据行可按 `run_workload_id` 分组。SVG 和 PDF 提供吞吐与延迟图，省略 `lang` 时使用英文标签。

- 总量取各工作负载最后一条记录的累计值之和。切勿把同一工作负载每次采样的累计值相加。
- 平均发送、接收速率分别使用对应总量除以整次运行时长。峰值速率按时间对齐，只叠加同一时段内的负载。
- 平均延迟按各窗口的延迟样本数加权。跨窗口分位数根据合并后的直方图桶上界估算，以实测最大值为上限。缺少直方图的历史数据沿用各窗口对应分位数的最大值。

## 管理历史记录与备注

| 请求 | 用途 |
| --- | --- |
| `GET /runs?limit=50` | 列出历史运行，可加 `scenario_id` 或 `status` 筛选 |
| `PATCH /runs/{id}` | 修改运行名称 `name`、说明 `description` 或标签 `tags` |
| `GET /runs/{id}/annotations` | 查询已保存的备注 |
| `POST /runs/{id}/annotations` | 记录测试过程中发生的事件，例如切换配置的时间 |
| `DELETE /runs/{id}` | 删除运行及其测量记录，删除前请确认已经保存所需数据 |

## 导出与导入数据包

跨环境复查测试时，可以将运行记录、引用的场景和配置、备注及指标快照打包。请求头、请求体、查询参数和 Broker 凭据可能随配置一同导出。请使用测试凭据，并在分享前检查数据包内容。

```bash
curl -fsS "$api/bundles/export" \
  -H 'Content-Type: application/json' \
  --data "{\"run_ids\":[\"$run_id\"],\"include_snapshots\":true,\"format\":\"zip\"}" \
  -o "$run_id.zip"
```

`run_ids` 支持多个运行 ID。将 `include_snapshots` 设为 `false` 可省略快照。将 `format` 改成 `json` 可导出 JSON 数据包，建议同时修改输出文件名。

确认目标服务地址后再执行导入。以下命令使用 `rename`，为导入对象生成新的 ID，保留原有记录。

```bash
curl -fsS "$api/bundles/import?conflict=rename" \
  -H 'Content-Type: application/zip' \
  --data-binary "@$run_id.zip"
```

导入接口接受包含 `bundle.json` 的 ZIP、直接导出的 JSON 数据包，或由 `bundle` 和 `conflict` 字段组成的 JSON 对象。上传上限为 64 MiB，ZIP 内解压后的 `bundle.json` 上限为 256 MiB。导入成功后，响应会列出各类对象的导入数量。

| 冲突策略 | 行为 |
| --- | --- |
| `skip` | 默认策略，跳过已存在的对象 |
| `rename` | 生成新的 ID，适合在同一服务中保留副本 |
| `overwrite` | 覆盖匹配 ID 的对象，原有运行及其采样可能被替换 |
