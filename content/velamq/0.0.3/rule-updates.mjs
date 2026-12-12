// Apply only the passages whose behavior changed. Old headings and anchors
// stay in their original positions, including their existing sidebar links.
const paragraph = text => ({ type: 'paragraph', text })
const code = (language, code) => ({ type: 'code', language, code })
const table = (headers, rows) => ({ type: 'table', headers, rows })

function editSection(doc, title, blocks, append = false) {
  const start = doc.blocks.findIndex(block => block.type === 'heading' && block.text === title)
  if (start === -1) throw new Error(`Missing section in ${doc.id}: ${title}`)
  const level = doc.blocks[start].level
  let end = start + 1
  while (end < doc.blocks.length &&
    !(doc.blocks[end].type === 'heading' && doc.blocks[end].level <= level)) end++
  doc.blocks.splice(append ? end : start + 1, append ? 0 : end - start - 1, ...blocks)
}

// Each entry updates a complete sentence or table cell in the inherited guides.
const wording = new Map([
  ['不是。Rule Outbox 在 RocksDB 中保存外部动作失败后的重试记录；外部离线消息由配置的 Redis 或 SQL 数据源保存，服务于设备恢复后的补发。',
    '外部动作失败后，[Outbox](/outbox.md) 可按动作暂存请求，由管理员手动补发给下游。设备离线时，可选[内置 RocksDB 信箱](/offline-local.md)、Redis 或 SQL 保存消息，设备恢复后自动回放。'],
  ['对离线持久会话的 QoS 1/2 消息进行外部保存，设备恢复后补发，完成确认后删除。支持 Redis、MySQL、PostgreSQL 和 Oracle。',
    '设备离线时，匹配持久订阅的 QoS 1/2 消息可以存入内置 RocksDB 信箱或外部 Redis、MySQL、PostgreSQL、Oracle。设备恢复后回放，协议确认后清理。'],
  ['Redis 使用内置信箱；SQL 使用保存、查询和删除三条语句。',
    'OFFLINE_LOCAL 使用内置 RocksDB 信箱。Redis 动作使用 Redis 信箱；SQL 动作使用保存、查询和删除三条语句。'],
  ['如果外部动作失败，检查 Rule Outbox 是否出现 Pending、RetryScheduled 或 DeadLetter。',
    '查看失败动作的 on_failure 策略。已配置 Outbox 时，核对该动作的待补发数、容量和最近错误；默认 discard 策略不会保存失败请求。'],
  ['检查 `rule_reliability.max_payload_bytes`、每动作 rows/bytes 限额是否过小。',
    '检查动作 on_failure 的 max_payload_bytes、max_rows、max_bytes 以及元数据组总配额。'],
  ['pending、retry scheduled、dead letter 数量和最近错误。', '按规则和动作查看积压条数、字节、最近错误以及手动补发任务结果。'],
  ['Rule Outbox dead letter 持续增长。', 'Rule Outbox 积压持续增长、容量接近限额，或手动补发任务失败。'],
  ['Rule Outbox 会缓存符合限额的失败动作，支持手动重试和死信排查。',
    '外部动作可单独启用 Rule Outbox，缓存符合策略的失败请求，支持手动补发及交付核对。'],
  ['`OFFLINE_POSTGRESQL` / `OFFLINE_MYSQL` / `OFFLINE_REDIS`',
    '`OFFLINE_LOCAL` / `OFFLINE_REDIS` / `OFFLINE_POSTGRESQL` / `OFFLINE_MYSQL` / `OFFLINE_ORACLE`'],
  ['外部动作失败后缓存、重试和死信排查。', '按动作缓存失败请求，下游恢复后手动补发。'],
  ['只缓存符合大小和条数限制的失败动作；超过动作限额会按 FIFO 清理旧记录。',
    '仅为明确启用 Outbox 的外部动作缓存符合策略的请求。动作限额可触发 FIFO 清理，元数据组总配额可能拒绝新记录。'],
])

export function updateRuleGuides(documents, additions) {
  for (const doc of Object.values(documents)) {
    const replace = value => wording.get(value) ?? value
    doc.summary = replace(doc.summary)
    for (const block of doc.blocks) {
      if (block.type === 'paragraph') block.text = replace(block.text)
      if (block.type === 'list') block.items = block.items.map(replace)
      if (block.type === 'table') block.rows = block.rows.map(row => row.map(replace))
    }
  }

  const outbox = documents['guide/rule-engine/reliability-outbox']
  const outboxLink = paragraph('完整的动作 JSON、控制台操作和补发 API 示例见[规则动作失败存储与手动补发](/outbox.md)。')
  outbox.summary = '为支持的外部动作单独开启 Outbox，可在下游暂时不可用时保存失败请求，待恢复后手动补发。'
  outbox.blocks[0] = paragraph(outbox.summary)
  editSection(outbox, '页面入口', [
    paragraph('进入「规则引擎」，在动作的失败策略中选择「写入本地 Outbox」。在规则监控中按动作查看失败消息，核对数量、错误原因和下游可用性后开始补发。'),
    outboxLink,
  ])
  editSection(outbox, '工作模型', [
    code('text', '规则命中 → 执行外部动作\n  成功 → 更新成功计数\n  失败 → 按动作的 on_failure 策略丢弃或写入有界 Outbox\n  下游恢复 → 管理员启动补发任务\n  补发成功 → 删除对应记录\n  补发失败 → 更新最近错误，保留记录和原到期时间'),
  ])
  editSection(outbox, '状态说明', [
    paragraph('记录状态与补发任务状态分别查询。新失败记录等待人工处理；已有的 Pending、RetryScheduled 和 DeadLetter 记录均可纳入该动作的手动补发。当前手动补发没有尝试次数上限，失败的记录保留到原到期时间。'),
    table(['任务状态', '含义'], [
      ['running', '任务正在处理所选动作的积压。'],
      ['completed', '任务结束。核对 success、failed、剩余条数和下游业务 ID。'],
      ['failed', '查看错误并恢复目标服务，确认条件后重新启动任务。'],
    ]),
  ])
  editSection(outbox, '全局配置', [
    paragraph('在管理 API 中使用 GET /api/rule-outbox/quota 查询当前元数据组的总配额。总行数和完整编码记录的总字节数由整个组共享。'),
    paragraph('启动配置 [rule_reliability] 下的 batch_buffer_max_bytes 是本节点批量动作的内存预算。Outbox 容量在动作和元数据组上配置。'),
  ])
  editSection(outbox, '动作级限额', [
    paragraph('在规则动作上设置 on_failure.mode 为 outbox，动作的元数据以原规则 ID 和动作 ID 标识。省略 on_failure 时采用 discard。'),
    table(['on_failure 字段', '用途'], [
      ['max_rows', '该动作最多保存的记录数。'],
      ['max_bytes', '该动作保留的下发载荷总字节上限。'],
      ['max_payload_bytes', '单条下发载荷的字节上限。'],
      ['retention_days', '失败记录的保留天数。'],
    ]),
  ])
  editSection(outbox, '排查建议', [
    paragraph('先核对动作失败数、当前积压、单条载荷大小及总配额。在下游发送带业务 ID 的探针并确认实际到达，再执行手动补发。下游应按业务 ID 去重，以处理对端已接收但确认中断的情形。'),
  ])

  const config = documents['install/config']
  const configRow = config.blocks.flatMap(block => block.rows ?? []).find(row => row[0] === '`[rule_reliability]`')
  configRow.splice(1, 2, '`batch_buffer_max_bytes`', '本节点全部批量动作共享的估算缓存字节预算。')
  editSection(config, '规则可靠性与函数', [
    code('toml', '[rule_reliability]\nbatch_buffer_max_bytes = 67108864'),
    paragraph('示例为 64 MiB，覆盖已接纳的排队、聚合及执行中批量项。设为 0 会拒绝新的批量项。渲染和数据源驱动还有额外内存开销。'),
    paragraph('在规则动作中配置 on_failure 以选择失败处理策略。动态函数的执行超时和内存限制在函数定义中配置。'),
  ])

  const overview = documents['guide/rule-engine/overview']
  const diagram = overview.blocks.find(block => block.type === 'code' && block.language === 'text')
  diagram.code = diagram.code.replace('失败动作按规则可靠性配置进入 Rule Outbox', '外部动作失败时按该动作的 on_failure 策略丢弃或写入 Rule Outbox')
  const limits = overview.blocks.find(block => block.type === 'table' && block.rows.some(row => row[0] === '`rule_reliability.outbox_enabled`'))
  limits.rows = limits.rows.filter(row => !row[0].startsWith('`rule_reliability.'))
  limits.rows.push(['`rule_reliability.batch_buffer_max_bytes`', '本节点批量动作共用的估算内存预算。'],
    ['`on_failure`', '动作失败策略和 Outbox 上限。具体字段见[Outbox 操作指南](/outbox.md)。'])

  const actions = documents['guide/rule-engine/actions']
  const actionList = actions.blocks.find(block => block.type === 'table' && block.headers[0] === '动作')
  actionList.rows.push(['`OFFLINE_LOCAL`', '内置 RocksDB', '为离线持久会话保存消息。详见[内置离线信箱](/offline-local.md)。'])
  const fields = actions.blocks.find(block => block.type === 'table' && block.headers[0] === '字段')
  fields.rows.push(['`on_failure`', '支持该策略的外部动作可启用 [Outbox](/outbox.md)，将失败请求留待手动补发。'],
    ['`offline_storage`', 'OFFLINE_LOCAL 动作的共享容量，单位为记录条数和字节。'])

  const offline = documents['guide/rule-engine/offline']
  const actionTable = offline.blocks.find(block => block.type === 'table' && block.headers[0] === '动作')
  actionTable.rows.unshift(['`OFFLINE_LOCAL`', '内置 RocksDB。配置与验收见[内置离线信箱](/offline-local.md)。'])
  editSection(documents.rules, '离线规则', [paragraph('使用本地存储时选择 OFFLINE_LOCAL，按动作设置条数和字节上限。见[内置离线信箱](/offline-local.md)。')], true)

  // Reuse the version note's example and matching semantics in both SQL entry points.
  const release = additions['release-notes']
  const sqlIndex = release.blocks.findIndex(block => block.type === 'code' && block.language === 'sql')
  if (sqlIndex < 0) throw new Error('Missing multi-topic SQL example in release notes')
  const multiTopic = [paragraph('多个 MQTT 主题过滤器可共用一条规则。'), ...release.blocks.slice(sqlIndex, sqlIndex + 2)]
  editSection(documents['guide/rule-engine/events-sql'], 'Topic 规则', multiTopic, true)
  editSection(documents.rules, '发布规则示例', multiTopic, true)

  editSection(documents['api/management-api'], 'Rule Outbox', [
    paragraph('以上逐条操作保留。按动作查看和处理一组失败消息时，可用以下入口。'),
    table(['操作', '请求'], [
      ['动作占用', 'GET /api/rule-outbox/usage?rule_id={rule_id}&action_id={action_id}'],
      ['启动补发', 'POST /api/rule-outbox/dispatch，JSON 同时给出 rule_id 和 action_id。'],
      ['查询任务', 'GET /api/rule-outbox/dispatch/{job_id}'],
      ['内置离线信箱占用', 'GET /api/offline-local/usage?rule_id={rule_id}&action_id={action_id}'],
    ]),
    outboxLink,
  ], true)
  const api = documents['api/overview'].blocks.find(block => block.type === 'table' && block.rows.some(row => row[0] === 'Rule Outbox'))
  api.rows.push(['内置离线信箱', '`/api/offline-local/usage`'])
}
