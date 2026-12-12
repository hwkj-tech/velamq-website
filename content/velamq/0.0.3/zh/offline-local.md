# 内置离线信箱

已订阅的设备离线时，规则动作 `OFFLINE_LOCAL` 可以将原始 QoS 1 或 QoS 2 消息及其 MQTT 属性存入内置 RocksDB。设备恢复连接并具有匹配订阅后，Broker 自动补发；设备完成相应协议确认后，Broker 清理已确认的信箱记录。

## 配置持久订阅与规则

1. 用固定 Client ID 建立持久会话。MQTT 3.1.1 设置 `Clean Session=false`；MQTT 5 为会话设置足够长的 Session Expiry Interval，恢复已有会话时使用 `Clean Start=false`。
2. 让设备以 QoS 1 或 2 订阅业务主题，确认 SUBACK 成功后断开连接。设备的离线订阅要能匹配后续发布，并通过权限检查；投递到设备的有效 QoS 至少为 1。
3. 在「规则引擎」添加离线规则，选择动作「离线消息（内置存储）」，填写该动作的总条数、总容量、消息保留时间并启用。Broker 管理消息存取，配置此动作只需内置存储参数。

以下是管理 API `POST /api/rules` 的 JSON 请求体。示例接收离线事件，为此动作在所有收件人之间共享最多 10,000 条、64 MiB 的信箱空间。

```json
{
  "id": "device-mailbox",
  "name": "device-mailbox",
  "enabled": true,
  "sql": "SELECT * FROM \"$EVENT.OFFLINE\"",
  "actions": [
    {
      "id": "save-offline",
      "action_type": "OFFLINE_LOCAL",
      "expire_time": 86400,
      "offline_storage": {
        "max_rows": 10000,
        "max_bytes": 67108864
      }
    }
  ]
}
```

| 字段 | 作用 |
| --- | --- |
| `expire_time` | 从入队开始计算的保留秒数，示例为 24 小时。填 0 表示动作不额外指定过期时间。MQTT 5 消息另有过期时间时，取两个截止时间中较早者。 |
| `offline_storage.max_rows` | 同一规则、同一动作下所有收件人合计的记录数上限。 |
| `offline_storage.max_bytes` | 同一规则、同一动作下信箱记录的字节上限；控制台按 MiB 输入。单个收件人还受会话队列的条数和字节上限约束。 |

达到条数或容量上限时，信箱会淘汰最旧记录。验收期间保持规则 ID 和动作 ID 稳定，便于在恢复后从原信箱取回积压。

## 验证重连、回放与确认

1. 保持订阅设备离线，向其订阅主题发布 10 条带连续业务序号的 QoS 1 消息。
2. 使用有规则读取权限的管理令牌请求 `GET /api/offline-local/usage?rule_id=device-mailbox&action_id=save-offline`。检查返回条目的 `rows`、`bytes`；离线保存是异步的，在受控的单订阅者测试中等待观察到 10 条再重连。
3. 用同一 Client ID 恢复持久会话，核对收到的载荷、序号和数量。已有订阅可以触发回放；重新订阅时，当前匹配并获准的订阅也能触发回放。
4. 对 QoS 1 消息完成 PUBACK；对 QoS 2 消息完成直至 PUBCOMP 的握手。再次查询用量，确认已确认记录被清理。途中断开时按业务 ID 识别后续重投。

## 突发负载下的顺序

当离线写入队列满、存储失败或单条记录超出可保存容量时，Broker 会尝试回退到有界的原生会话队列。用量接口统计物理信箱占用，包含等待清理的过期记录；回退到原生会话队列的消息单独计量。12 月 4 日的本机测试中，一名发布者对同一主题连续发布 512 条 QoS 1 消息，8 个离线收件人重连后三轮都收齐了各自的 512 条，但每轮分别有 5、6、7 名收件人的接收顺序与发布顺序不同。依赖严格顺序的业务应验证每个收件人的序号，并单独处理缺号、乱序和重复。
