# 规则动作失败存储与手动补发

规则已经匹配消息，下游数据库、消息队列或 MQTT 服务却暂时不可用时，可以为具体动作开启 Outbox。Broker 将符合容量和保留策略的失败请求保存下来，供运维人员在下游恢复后补发。每个动作单独配置，默认失败策略为直接丢弃。

## 配置一个外部 MQTT 转发动作

假设已经在「数据源」创建名为 `plant-bridge` 的 MQTT 连接。下例将 `plant/alerts` 的消息发送到下游的 `ops/plant-alerts`，沿用原始载荷，要求下游 Broker 以 QoS 1 确认。可在「规则引擎」编辑动作，选择该 MQTT 数据源并在失败策略中选择「写入本地 Outbox」。选择了外部数据源的 MQTT 转发支持此设置，站内主题转发使用内部投递路径。

以下是管理 API `POST /api/rules` 的 JSON 请求体。启用控制台认证时，用 Operator 或 Admin 账号执行创建和补发，请求头携带 `Authorization: Bearer <token>`；发送 JSON 时指定 `Content-Type: application/json`。

```json
{
  "id": "plant-alert-forward",
  "name": "plant-alert-forward",
  "enabled": true,
  "sql": "SELECT * FROM \"plant/alerts\"",
  "actions": [
    {
      "id": "send-to-ops",
      "action_type": "SEND_MQTT",
      "source_name": "plant-bridge",
      "topic": "ops/plant-alerts",
      "qos": 1,
      "retain": false,
      "template": "${payload}",
      "on_failure": {
        "mode": "outbox",
        "max_rows": 10000,
        "max_bytes": 67108864,
        "retention_days": 7,
        "max_payload_bytes": 1048576
      }
    }
  ]
}
```

本例为该动作最多缓存 10,000 条、64 MiB，保留 7 天，每条编码后的下发载荷上限 1 MiB。API 使用字节，控制台分别以 MiB 显示缓存容量、以 KiB 显示单条上限。多个动作还可能共用启用的 Outbox 总配额，总配额按完整编码记录计量。达到限额后，新的失败记录可能无法写入，需同时检查规则失败数、Outbox 接受或拒绝条数及下游实际收到的业务 ID。

## 下游恢复后补发

1. 在下游订阅目标主题，发送带唯一业务 ID 的探针，确认目标真正收到消息。恢复连接后，积压仍等待手动下发。
2. 在规则监控中选择相应动作的「查看失败消息」，核对规则 ID、动作 ID、积压条数和最近错误。
3. 在该动作启动「开始补发」。完成后分别核对成功数、失败数、剩余积压与下游业务 ID。成功项删除，失败项保留原到期时间。
4. 若只需核对个别记录，可以在明细中逐条下发。下游用业务 ID 去重，以处理对端已接收、确认响应却中断时的重复投递。

自动化工具可按以下接口执行相同操作。启动任务返回 HTTP 202 和 `job_id`。使用响应中的任务 ID 查询进度。

| 操作 | 请求 |
| --- | --- |
| 查看动作占用 | `GET /api/rule-outbox/usage?rule_id=plant-alert-forward&action_id=send-to-ops` |
| 启动该动作的补发 | `POST /api/rule-outbox/dispatch`，JSON 请求体为 `{"rule_id":"plant-alert-forward","action_id":"send-to-ops"}` |
| 查询进度 | `GET /api/rule-outbox/dispatch/{job_id}`，查看 `status`、`success` 和 `failed` |

同一动作已有补发或清除任务时，重新启动会返回 HTTP 409，应先查正在执行的任务。「清除积压」会永久删除清除开始前该动作范围内的失败记录，验收补发结果请使用查询接口。

## 如何判断交付成功

源端发布者收到 PUBACK，只确认源端 MQTT 协议处理已到相应阶段。外部 MQTT 动作的 QoS 1 成功取决于下游 Broker 的 PUBACK，消费应用处理成功还需应用自己的回执或数据核对。12 月 4 日的一次双 Broker 故障演练中，128 条源端发布全部获确认并进入 Outbox；目标重启后手动补发，按业务 ID 核对收到 128 条，积压清零。
