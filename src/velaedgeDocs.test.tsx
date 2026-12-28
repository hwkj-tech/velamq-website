import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import App from './App'
import { createVelaEdgeDocsCatalog } from './velaedgeDocs'
import { industrialProtocols, labProtocols } from './velaedgeDocs.generated'

afterEach(() => {
  cleanup()
  window.history.replaceState(null, '', '/')
  localStorage.clear()
})

describe('VelaEdge development manual', () => {
  it.each(['zh', 'en'] as const)('checks chapter navigation, links, illustrations and JSON (%s)', locale => {
    const manual = createVelaEdgeDocsCatalog(locale)
    const ids = manual.groups.flatMap(group => group.entries.map(entry => entry.type === 'doc' && entry.id))
    expect(manual.versions[0]).toMatchObject({ id: 'v0.1.0', status: 'development' })
    expect(ids).toEqual(Object.keys(manual.documents))
    expect(ids).toEqual(expect.arrayContaining(['overview', 'lab', 'architecture', 'components', 'read-plans', 'validation', 'capabilities', 'point-sets', 'flows', 'enrollment', 'runtime', 'monitoring', 'troubleshooting']))
    expect(manual.documents.overview.blocks[0]).toMatchObject({
      type: 'image', src: `velaedge/ve-cloud-${locale}.png`,
    })
    const screenshots = new Set<string>()
    for (const article of Object.values(manual.documents)) {
      const md = readFileSync(article.sourcePath, 'utf8')
      for (const [, target] of md.matchAll(/\]\(([^)]+)\.md\)/g)) {
        if (!target.startsWith('https://')) expect(manual.documents).toHaveProperty(target)
      }
      for (const block of article.blocks) {
        if (block.type === 'image') {
          screenshots.add(block.src)
          expect(block.src).toContain('-' + locale + '.png')
          expect(existsSync(join('public', block.src))).toBe(true)
        }
        if (block.type === 'code' && block.language === 'json') {
          const example = JSON.parse(block.code)
          if (article.id === 'lab') {
            expect(example).toMatchObject({ config_id: 'pump_status', values: { pressure: 0, running: true } })
          } else if (article.id === 'read-plans') {
            expect(example).toEqual({ device: 'meter-1', seq: 0, values: { voltage_V: 231.5, temp_C: -11.6 } })
          } else {
            expect(example).toMatchObject({ pressure_01: 7.65, pressure_07: 7.78 })
          }
        }
      }
    }
    for (const scene of ['cloud', 'bind', 'flow', 'edges', 'status', 'monitor', 'runtime', 'protocol', 'mqtt', 'lite', 'micro', 'plan-preview', 'confirmed']) {
      expect(screenshots.has(`velaedge/ve-${scene}-${locale}.png`)).toBe(true)
    }
  })

  it('pairs the local meter configuration with the downloadable read-only plan', () => {
    const config = readFileSync('public/velaedge/examples/lite-meter.conf', 'utf8')
    const plan = JSON.parse(readFileSync('public/velaedge/examples/meter-read-plan.json', 'utf8'))
    expect(config).toContain('tcp=127.0.0.1:15020')
    expect(config).toContain('bank=holding')
    expect(plan).toEqual({
      first: 0, count: 2, periodMs: 1000,
      fields: [
        { name: 'voltage_V', index: 0, encoding: 'u16', factor: 1, offset: 0, decimals: 1 },
        { name: 'temp_C', index: 1, encoding: 'i16', factor: 1, offset: 0, decimals: 1 },
      ],
    })
    expect(config).toContain(`first=${plan.first}\ncount=${plan.count}\nperiod_ms=${plan.periodMs}\n`)
    expect(config.split('\n').filter(line => line.startsWith('field='))).toEqual(
      plan.fields.map((field: Record<string, string | number>) =>
        'field=' + [field.name, field.index, field.encoding, field.factor, field.offset, field.decimals].join(' ')),
    )
  })

  it('opens the deployment guide, read plans and validation downloads in both languages', () => {
    window.history.replaceState(null, '', '#product')
    render(<App />)
    fireEvent.click(screen.getByRole('tab', { name: 'VelaEdge' }))
    fireEvent.click(screen.getByRole('link', { name: '部署与选型' }))
    expect(window.location.hash).toBe('#docs/velaedge/v0.1.0/components')
    expect(screen.getByRole('link', { name: 'Lite 本机配置' })).toHaveAttribute('download')
    fireEvent.click(within(screen.getByRole('article')).getByRole('button', { name: '在线配置与回执' }))
    expect(window.location.hash).toBe('#docs/velaedge/v0.1.0/read-plans')
    expect(screen.getByRole('link', { name: '只读计划 JSON' })).toHaveAttribute('download')
    fireEvent.click(screen.getByRole('button', { name: '语言: 中文' }))
    fireEvent.click(screen.getByRole('option', { name: 'English' }))
    expect(screen.getByRole('link', { name: 'read-only plan JSON' })).toHaveAttribute('href', './velaedge/examples/meter-read-plan.json')
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'validation' } })
    expect(window.location.hash).toBe('#docs/velaedge/v0.1.0/validation')
    const summary = screen.getByRole('link', { name: 'Download the measurement summary as JSON' })
    expect(summary).toHaveAttribute('download')
    const data = JSON.parse(readFileSync(join('public', summary.getAttribute('href')!), 'utf8'))
    expect(data).toMatchObject({ physicalAcceptance: false, fullReleaseGatesRerun: false })
    expect(data.localMqttChecks).toHaveLength(6)
    for (const check of data.localMqttChecks) expect(check).toMatchObject({ matched: 25, brokerAcks: 25, qos: 1 })
  })

  it('keeps every protocol download aligned with both guides and its read-only flow', () => {
    const directory = 'public/velaedge/protocols'
    const protocols = [...industrialProtocols, ...labProtocols]
    expect(readdirSync(directory).filter(name => name.endsWith('.json')).sort())
      .toEqual(protocols.map(id => id + '.json').sort())
    const types = new Set<string>()
    for (const id of protocols) {
      const { pointSets, version, binding } = JSON.parse(readFileSync(join(directory, id + '.json'), 'utf8'))
      const [set] = pointSets
      const [connection] = version.protocolConnections
      const [flow] = version.dataConfigs
      const [sink] = version.mqttUplinks
      types.add(connection.protocol)
      expect(set.protocol).toBe(connection.protocol)
      expect(version.pointSetIds).toEqual([set.pointSetId])
      expect(binding).toMatchObject({ edgeId: 'edge-dev', desiredVersion: version.version })
      expect(version.commandFlows).toEqual([])
      expect(flow.protocol_connection_id).toBe(connection.connection_id)
      expect(flow.points).toHaveLength(set.points.length)
      expect(set.points.length).toBeGreaterThan(0)
      expect(sink.broker).toBe('mqtt://127.0.0.1:18992')
      const topic = 'lab/{edge_id}/' + id
      expect(flow.publish).toMatchObject({ sink_id: sink.sink_id, topic_template: topic, qos: 1 })
      expect(flow.visual_graph.nodes).toContainEqual(expect.objectContaining({ kind: 'Mqtt', ref_id: topic }))
      for (const point of set.points) {
        expect(point.access).toBe('read_only')
        expect(flow.points).toContainEqual(expect.objectContaining({
          point_id: point.pointId, address: point.address, value_type: point.valueType, json_field: point.pointId,
        }))
      }
      for (const locale of ['zh', 'en'] as const) {
        const { documents } = createVelaEdgeDocsCatalog(locale)
        expect(readFileSync(documents.capabilities.sourcePath, 'utf8')).toContain(`](${id}.md)`)
        const guide = readFileSync(documents[id].sourcePath, 'utf8')
        expect(guide).toContain(`](./velaedge/protocols/${id}.json)`)
        expect(guide).toContain(topic.replace('{edge_id}', binding.edgeId))
        if (connection.endpoint) expect(guide).toContain(connection.endpoint)
        for (const point of set.points) {
          expect(guide).toContain(point.pointId)
          if (point.address.kind !== 'custom_serial_frame') expect(guide).toContain(point.address.value)
        }
      }
    }
    expect(types.size).toBe(16)
  })

  it('opens protocol guides from the product page, search and mobile picker', () => {
    window.history.replaceState(null, '', '#product')
    render(<App />)
    fireEvent.click(screen.getByRole('tab', { name: 'VelaEdge' }))
    fireEvent.click(screen.getByRole('link', { name: '工业协议配置指南' }))
    expect(window.location.hash).toBe('#docs/velaedge/v0.1.0/capabilities')
    fireEvent.click(within(screen.getByRole('article')).getByRole('button', { name: 'Siemens S7' }))
    expect(screen.getByRole('link', { name: '下载 siemens-s7.json' })).toHaveAttribute('download')
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'CIO0.0' } })
    fireEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: /Omron FINS/ }))
    expect(window.location.hash).toBe('#docs/velaedge/v0.1.0/omron-fins')
    fireEvent.click(screen.getByRole('button', { name: '语言: 中文' }))
    fireEvent.click(screen.getByRole('option', { name: 'English' }))
    expect(screen.getByRole('link', { name: 'Download omron-fins.json' })).toHaveAttribute('href', './velaedge/protocols/omron-fins.json')
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'can' } })
    expect(window.location.hash).toBe('#docs/velaedge/v0.1.0/can')
    expect(screen.getByText('std:0x123:0:u16le')).toBeInTheDocument()
  })

  it('opens the overview screenshot and resets the zoom after closing', () => {
    window.history.replaceState(null, '', '#docs/velaedge/v0.1.0/overview')
    render(<App />)
    const open = screen.getByRole('button', { name: /^放大查看: Cloud 总览/ })
    const dialog = open.closest('figure')!.querySelector('dialog')!
    // jsdom does not implement the modal methods.
    dialog.showModal = () => { dialog.open = true }
    dialog.close = () => {
      dialog.open = false
      dialog.dispatchEvent(new Event('close'))
    }
    fireEvent.click(open)
    const controls = within(screen.getByRole('dialog'))
    fireEvent.click(controls.getByRole('button', { name: '查看原图' }))
    expect(dialog.querySelector('img')).toHaveClass('is-original')
    fireEvent.click(controls.getByRole('button', { name: '关闭大图' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.click(open)
    expect(dialog.querySelector('img')).not.toHaveClass('is-original')
  })

  it('reaches the guide from the product card and keeps the chapter on language changes', () => {
    window.history.replaceState(null, '', '#product')
    render(<App />)
    fireEvent.click(screen.getByRole('tab', { name: 'VelaEdge' }))
    expect(screen.getAllByRole('button', { name: /^放大查看:/ })).toHaveLength(3)
    fireEvent.click(screen.getByRole('link', { name: '查看 VelaEdge 手册' }))
    expect(window.location.hash).toBe('#docs/velaedge/v0.1.0/overview')
    expect(screen.getByRole('img', { name: /Cloud 总览/ })).toHaveAttribute('src', './velaedge/ve-cloud-zh.png')
    fireEvent.click(screen.getByRole('button', { name: '七个压力点的例子' }))
    expect(window.location.hash).toBe('#docs/velaedge/v0.1.0/point-sets')
    expect(screen.getByRole('img', { name: /离线试算/ })).toHaveAttribute('src', './velaedge/ve-lab-zh.png')
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '监控大屏与故障演练' } })
    fireEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: /监控大屏与故障演练/ }))
    fireEvent.click(screen.getByRole('button', { name: '语言: 中文' }))
    fireEvent.click(screen.getByRole('option', { name: 'English' }))
    expect(window.location.hash).toBe('#docs/velaedge/v0.1.0/monitoring')
    expect(screen.getByRole('img', { name: /Simulated frame/ })).toHaveAttribute('src', './velaedge/ve-drill-en.png')
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'runtime' } })
    expect(window.location.hash).toBe('#docs/velaedge/v0.1.0/runtime')
    expect(screen.getByText('/readyz')).toBeInTheDocument()
  })
})
