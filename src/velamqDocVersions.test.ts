import { describe, expect, it } from 'vitest'
import { getVelaMQDocs } from './velamqDocVersions'
import { velamqDocs } from './velamqDocs'
import { existsSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { posix, resolve } from 'node:path'

describe('versioned VelaMQ documentation', () => {
  it('defaults to the complete Chinese 0.0.3 manual with its own articles', () => {
    const latest = getVelaMQDocs('zh')
    expect(latest.versions[0]).toMatchObject({ id: 'v0.0.3', status: 'current' })
    expect(latest.defaultDocumentId).toBe('release-notes')
    expect(Object.keys(latest.documents)).toEqual(expect.arrayContaining(['release-notes', 'outbox', 'offline-local', 'performance-recovery', 'vs-emqx', 'upgrade']))
    expect(getVelaMQDocs('zh', 'v0.0.2').documents.outbox).toBeUndefined()
    expect(getVelaMQDocs('en', 'v0.0.3')).toBe(velamqDocs.en)
  })

  it('recomputes the comparison from the published delivery counts and timings', () => {
    const page = getVelaMQDocs('zh', 'v0.0.3').documents['vs-emqx']
    const dir = resolve('public/velamq-docs/performance/v0.0.3')
    const manifest = readFileSync(resolve(dir, 'SHA256SUMS.txt'), 'utf8').trim().split('\n')
    expect(manifest.map(line => line.split('  ')[1])).toEqual([
      'affinity.csv', 'artifacts.txt', 'bridge.csv', 'incomplete.csv', 'quota.csv', 'release.csv',
      'runs.csv', 'steady.csv', 'suspended.csv', 'threads.csv', 'width.csv',
    ])
    for (const line of manifest) {
      const [hash, file] = line.split('  ')
      expect(JSON.stringify(page.blocks)).toContain('/' + file + ')')
      expect(createHash('sha256').update(readFileSync(resolve(dir, file))).digest('hex')).toBe(hash)
    }
    const trials = (file: string) => {
      const [header, ...lines] = readFileSync(resolve(dir, file), 'utf8').trim().split('\n')
      const columns = header.split(',')
      return lines.map(line => {
        const cells = line.split(',')
        expect(cells).toHaveLength(columns.length)
        return Object.fromEntries(columns.map((key, index) => [key, cells[index]]))
      })
    }
    const rows = trials('release.csv')
    const steady = trials('steady.csv')
    expect(rows).toHaveLength(120)
    expect(steady).toHaveLength(18)
    for (const r of steady) {
      expect(Number(r.sent)).toBe(Number(r.target) * 60)
      expect([r.nodes, r.workers]).toEqual(['3', '6'])
    }
    for (const r of [...rows, ...steady]) {
      expect(Number(r.received)).toBe(Number(r.sent) * Number(r.fanout))
      expect([r.missing, r.duplicates]).toEqual(['0', '0'])
      expect(Number(r.complete_per_s)).toBe(Math.round(Number(r.sent) / Number(r.elapsed_s)))
      expect(r.workers).toBe(r.suite === 'finalCore' || r.nodes === '1' ? '4' : '6')
      if (r.build.startsWith('emqx-')) {
        expect(r.build).toBe(r.nodes === '3' ? 'emqx-5.8.9' : 'emqx-5.10.6')
      }
    }
    const figure = readFileSync(resolve(dir, 'throughput.svg'), 'utf8')
    for (const direction of ['one-way', 'cross']) {
      const medians = ['velamq-0.0.3', 'emqx-5.8.9'].map(build => {
        const trio = rows.filter(r => r.suite === 'finalWide' && r.pairs === '8' && r.direction === direction && r.build === build)
        expect(trio).toHaveLength(3)
        const median = trio.map(r => Number(r.complete_per_s)).sort((a, b) => a - b)[1]
        expect(figure).toContain(median.toLocaleString('en-US'))
        return median
      })
      expect(page.summary).toContain(medians[0].toLocaleString('en-US'))
      expect(page.summary).toContain((medians[0] / medians[1]).toFixed(2) + '×')
    }
  })

  it('carries every 0.0.2 article and the full navigation hierarchy into 0.0.3', () => {
    const previous = getVelaMQDocs('zh', 'v0.0.2')
    const latest = getVelaMQDocs('zh', 'v0.0.3')
    for (const [id, source] of Object.entries(previous.documents)) {
      const historical = id === 'release-notes' || id === 'upgrade'
      const inherited = latest.documents[historical ? `previous/${id}` : id]
      expect(inherited, id).toBeDefined()
      expect(inherited.blocks.length, id).toBeGreaterThan(0)
      if (historical) {
        expect(inherited.blocks, id).toEqual(source.blocks)
        expect(latest.documents[id].blocks, id).not.toEqual(source.blocks)
      }
    }

    // Extend the menu without losing any of its original categories, page order or indentation.
    for (const group of previous.groups) {
      const added = latest.groups.find(candidate => candidate.title === group.title)
      expect(added, group.title).toBeDefined()
      const originalEntries = group.entries.map(entry => [
        entry.type, entry.type === 'doc' ? entry.id : entry.label, entry.depth,
      ])
      const inheritedEntries = added!.entries
        .filter(entry => entry.type === 'category' || Object.hasOwn(previous.documents, entry.id))
        .map(entry => [entry.type, entry.type === 'doc' ? entry.id : entry.label, entry.depth])
      expect(inheritedEntries, group.title).toEqual(originalEntries)
    }
    const navigation = latest.groups.flatMap(group => group.entries)
      .filter(entry => entry.type === 'doc').map(entry => entry.id)
    for (const id of ['previous/release-notes', 'previous/upgrade', 'performance-recovery', 'vs-emqx', 'offline-local', 'outbox']) {
      expect(navigation.filter(item => item === id), id).toHaveLength(1)
    }
    expect(latest.groups.find(group => group.title === '版本与升级')?.entries)
      .toContainEqual(expect.objectContaining({ id: 'performance-recovery' }))
    expect(previous.documents['previous/release-notes']).toBeUndefined()
    expect(previous.documents['release-notes'].title).toBe('VelaMQ 0.0.2 版本说明')

    // Keep the original configuration examples and media usable in the inherited guide.
    for (const id of ['guide/datasources/kafka', 'guide/datasources/redis', 'template-functions']) {
      const blocks = previous.documents[id].blocks
      for (const block of blocks.filter(block => block.type === 'code' || block.type === 'image')) {
        expect(latest.documents[id].blocks, id).toContainEqual(block)
      }
    }
  })

  it('uses the matching ZIP for all five 0.0.3 platforms across download and installation pages', () => {
    const docs = getVelaMQDocs('zh', 'v0.0.3').documents
    const downloads = JSON.stringify(docs['install/package'].blocks)
    expect(downloads).toContain('TOKIO_WORKER_THREADS')
    expect(downloads).toContain('../vs-emqx.md')
    expect(JSON.stringify(getVelaMQDocs('zh', 'v0.0.2').documents['install/package'].blocks))
      .not.toContain('../vs-emqx.md')
    for (const [os, platform] of [
      ['linux', 'linux-musl-x86_64'], ['linux', 'linux-musl-aarch64'],
      ['macos', 'macos-aarch64'], ['macos', 'macos-x86_64'], ['windows', 'windows-x86_64'],
    ]) {
      const file = `velamqd-0.0.3-${platform}.zip`
      const url = `https://velamq.obs.cn-east-3.myhuaweicloud.com/${file}`
      expect(downloads, platform).toContain(`[${file}](${url})`)
      expect(JSON.stringify(docs[`install/${os}`].blocks), platform).toContain(url)
    }
    expect(downloads).not.toMatch(/velamqd-0\.0\.[12]-/)
    for (const os of ['linux', 'macos', 'windows']) {
      const commands = docs[`install/${os}`].blocks.filter(block => block.type === 'code').map(block => block.code)
      expect(commands.some(code => code.includes(`velamqd-0.0.3-${os}`) && /unzip|Expand-Archive/.test(code)), os).toBe(true)
      expect(commands.join('\n'), os).not.toMatch(/velamqd-0\.0\.[12]-[\w-]+\.zip/)
    }
  })

  it('keeps the full 0.0.2 manual and the older archive independent', () => {
    const latest = getVelaMQDocs('zh', 'v0.0.2')
    const old = getVelaMQDocs('zh', 'v0.0.1')
    expect(latest.versions.map(version => version.id)).toEqual(['v0.0.3', 'v0.0.2', 'v0.0.1'])
    expect(Object.keys(latest.documents)).toHaveLength(Object.keys(old.documents).length + 10)
    for (const id of Object.keys(old.documents)) expect(latest.documents[id], id).toBeDefined()
    const currentNav = latest.groups.flatMap(group => group.entries).filter(entry => entry.type === 'doc').map(entry => entry.id)
    for (const group of old.groups) {
      for (const entry of group.entries) if (entry.type === 'doc') expect(currentNav).toContain(entry.id)
    }
    expect(latest.documents['offline-redis'].blocks.some(block => block.type === 'code' && block.code.includes('OFFLINE_REDIS'))).toBe(true)
    expect(old.documents['release-notes']).toBeUndefined()
    expect(old.documents['product/introduction']).toBeDefined()
    expect(old.documents).not.toBe(latest.documents)
    expect(old.documents).toEqual(velamqDocs.zh.documents)
  })

  it('retains original installation, datasource and function configuration content', () => {
    const latest = getVelaMQDocs('zh', 'v0.0.2')
    for (const id of ['install/linux', 'install/macos', 'install/windows', 'guide/rule-engine/functions', 'guide/datasources/kafka', 'guide/datasources/redis', 'guide/cluster']) {
      for (const heading of velamqDocs.zh.documents[id].headings) {
        expect(latest.documents[id].headings.some(value => value.id === heading.id), `${id}: ${heading.text}`).toBe(true)
      }
    }
  })

  it('places each new function and offline article under rule engine exactly once', () => {
    const catalog = getVelaMQDocs('zh', 'v0.0.2')
    expect(catalog.groups.map(group => group.title)).not.toContain('规则引擎与函数')
    expect(catalog.groups.map(group => group.title)).not.toContain('离线消息')
    const guides = catalog.groups.find(group => group.title === '功能指南')!
    const branchStart = guides.entries.findIndex(entry => entry.type === 'category' && entry.label === '规则引擎')
    expect(branchStart).toBeGreaterThan(-1)
    const children = guides.entries.slice(branchStart + 1)
    const branchEnd = children.findIndex(entry => entry.depth === 0)
    const branch = children.slice(0, branchEnd < 0 ? undefined : branchEnd)
    for (const id of ['builtin-functions', 'template-functions', 'offline-redis', 'offline-mysql']) {
      const depth = id.startsWith('offline-') ? 2 : 1
      expect(branch.some(entry => entry.type === 'doc' && entry.id === id && entry.depth === depth), id).toBe(true)
      expect(catalog.groups.flatMap(group => group.entries).filter(entry => entry.type === 'doc' && entry.id === id), id).toHaveLength(1)
    }
    const offlineIndex = branch.findIndex(entry => entry.type === 'doc' && entry.id === 'guide/rule-engine/offline')
    expect(branch.slice(offlineIndex + 1, offlineIndex + 3).map(entry => entry.type === 'doc' && entry.id)).toEqual(['offline-redis', 'offline-mysql'])
    expect(getVelaMQDocs('zh', 'v0.0.1').groups).toEqual(velamqDocs.zh.groups)
  })

  it('omits duplicate event and custom-function navigation without removing examples', () => {
    const catalog = getVelaMQDocs('zh', 'v0.0.2')
    const ids = catalog.groups.flatMap(group => group.entries).filter(entry => entry.type === 'doc').map(entry => entry.id)
    for (const id of ['rules', 'custom-functions']) {
      expect(ids).not.toContain(id)
      expect(catalog.documents[id].blocks.length).toBeGreaterThan(0)
    }
    for (const id of ['guide/rule-engine/events-sql', 'guide/rule-engine/functions']) {
      expect(ids.filter(value => value === id)).toHaveLength(1)
    }
  })

  it('documents complete rule inputs for all eleven event types', () => {
    const doc = getVelaMQDocs('zh', 'v0.0.2').documents['guide/rule-engine/events-sql']
    const base = ['client_id', 'timestamp', 'client_ip', 'client_port', 'node_ip', 'username']
    const message = ['topic', 'qos', 'message_id', 'id']
    const fields: Record<string, string[]> = {
      CONNECT: ['keepalive', 'clean_session', 'version', 'transport', 'proxied', 'proxy_tcp', 'user_properties'],
      PUBLISH: [...message, 'retain', 'dup', 'is_offline', 'payload', 'user_properties'],
      SUBSCRIBE: ['message_id', 'topic_filters', 'topic', 'qos', 'id'],
      UNSUBSCRIBE: ['topics'],
      ACK: [...message, 'desc'], DISCONNECT: [], PING: [], DELIVERED: message,
      OFFLINE: [...message, 'is_offline', 'retain', 'dup', 'payload'],
      DROP: [...message, 'drop_type'], CLOSE: ['reason'],
    }
    for (const [event, extra] of Object.entries(fields)) {
      const id = `event-input-${event.toLowerCase()}`
      expect(doc.headings.filter(heading => heading.id === id)).toHaveLength(1)
      const start = doc.blocks.findIndex(block => block.type === 'heading' && block.id === id)
      const json = doc.blocks.slice(start + 1).find(block => block.type === 'code' && block.language === 'json')
      if (json?.type !== 'code') throw new Error(`Missing JSON for ${event}`)
      const input = JSON.parse(json.code)
      expect(Object.keys(input).sort(), event).toEqual([...base, ...extra].sort())
      expect(input.timestamp).toMatch(/^\d{13}$/)
      expect(input.client_id).toBe('device-001')
    }
    expect(doc.blocks.filter(block => block.type === 'code' && block.language === 'json')).toHaveLength(12)
    const archived = getVelaMQDocs('zh', 'v0.0.1').documents['guide/rule-engine/events-sql']
    expect(archived.headings.some(heading => heading.id === 'event-input-json')).toBe(false)
  })

  it('removes retired monitoring UI and keeps external metric collection', () => {
    const latest = getVelaMQDocs('zh', 'v0.0.2')
    for (const [id, doc] of Object.entries(latest.documents)) {
      const content = JSON.stringify(doc)
      expect(content, id).not.toMatch(/监控指标|metrics\.png|warmup|sampler|指标历史页面|RocksDB metrics keyspace|\/metrics\/history\?since_ms/)
      expect(doc.blocks.some(block => block.type === 'video'), id).toBe(false)
      for (const block of doc.blocks) {
        if (block.type === 'image') {
          if (block.src.includes('/screenshots/')) expect(block.src).toContain('/screenshots/v0.0.2/')
          if (block.src.startsWith('/')) expect(existsSync(resolve('public', block.src.slice(1))), block.src).toBe(true)
          if (block.src.includes('/screenshots/v0.0.2/') && block.src.endsWith('.png')) {
            const png = readFileSync(resolve('public', block.src.slice(1)))
            // Catch screenshots clipped to a sliver while a drawer is opening.
            expect(png.readUInt32BE(16), block.src).toBeGreaterThanOrEqual(400)
            expect(png.readUInt32BE(20), block.src).toBeGreaterThanOrEqual(200)
          }
        }
      }
    }
    expect(JSON.stringify(latest.documents.monitoring)).toContain('/-/metrics')
    expect(JSON.stringify(velamqDocs.zh.documents['guide/metrics-connections'])).toContain('metrics.png')
  })

  it.each(['v0.0.2', 'v0.0.3'])('has valid navigation and table-of-contents targets in %s', (version) => {
    const catalog = getVelaMQDocs('zh', version)
    for (const group of catalog.groups) {
      for (const entry of group.entries) {
        if (entry.type === 'doc') expect(catalog.documents[entry.id]).toBeDefined()
      }
    }
    for (const doc of Object.values(catalog.documents)) {
      expect(doc.summary).not.toBe('')
      const headings = doc.blocks.filter(block => block.type === 'heading')
      expect(new Set(headings.map(heading => heading.id)).size).toBe(headings.length)
      expect(doc.headings).toHaveLength(headings.length)
      for (const block of doc.blocks) {
        if (block.type === 'table') expect(block.rows.every(row => row.length === block.headers.length)).toBe(true)
      }
    }
  })

  it('resolves every manual-to-manual link to an article in 0.0.3', () => {
    const { documents } = getVelaMQDocs('zh', 'v0.0.3')
    for (const doc of Object.values(documents)) {
      for (const block of doc.blocks) {
        const text = block.type === 'paragraph' ? block.text
          : block.type === 'list' ? block.items.join('\n')
          : block.type === 'table' ? [block.headers, ...block.rows].flat().join('\n') : ''
        for (const match of text.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
          const href = match[1].split('#')[0]
          if (!href || /^(?:https?:|mailto:)/.test(href)) continue
          if (href.startsWith('./velamq-docs/performance/')) {
            expect(existsSync(resolve('public', href)), href).toBe(true)
            continue
          }
          const target = posix.resolve('/', posix.dirname(doc.id), href).slice(1)
            .replace(/\.mdx?$/, '').replace(/\/$/, '')
          expect(Object.hasOwn(documents, target), `${doc.id} -> ${href}`).toBe(true)
        }
      }
    }
  })

  it('does not relabel English 0.0.1 content as 0.0.2', () => {
    expect(getVelaMQDocs('en', 'v0.0.2').versions[0].id).toBe('v0.0.1')
  })

  it('uses 0.0.2 download links and install paths without changing the archive or rollback paths', () => {
    const latest = getVelaMQDocs('zh', 'v0.0.2').documents
    const archive = getVelaMQDocs('zh', 'v0.0.1').documents
    const downloads = JSON.stringify(latest['install/package'])
    expect(downloads).toContain('当前公开安装包版本为 `0.0.2`')
    expect(downloads).not.toContain('0.0.1')
    for (const platform of ['linux-musl-x86_64', 'linux-musl-aarch64', 'macos-aarch64', 'macos-x86_64', 'windows-x86_64']) {
      const filename = `velamqd-0.0.2-${platform}.zip`
      expect(downloads).toContain(`[${filename}](https://velamq.obs.cn-east-3.myhuaweicloud.com/${filename})`)
    }
    for (const id of ['install/linux', 'install/macos', 'install/windows', 'product/basic-info']) {
      let historicalExample = false
      for (const block of latest[id].blocks) {
        if (block.type === 'heading' && block.level === 2) historicalExample = /更新|回滚/.test(block.text)
        if (!historicalExample) expect(JSON.stringify(block), id).not.toContain('velamqd-0.0.1-')
      }
    }
    for (const id of ['install/linux', 'install/macos', 'install/windows']) {
      expect(JSON.stringify(latest[id])).toContain('velamqd-0.0.1-')
    }
    expect(JSON.stringify(archive['install/package'])).toContain('当前公开安装包版本为 `0.0.1`')
    expect(JSON.stringify(latest['install/linux'])).toContain('http://127.0.0.1:8080/')
  })
})
