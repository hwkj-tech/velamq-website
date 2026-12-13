import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import App from './App'
import { createVelaEdgeDocsCatalog } from './velaedgeDocs'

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
    expect(ids).toEqual(expect.arrayContaining(['overview', 'lab', 'architecture', 'capabilities', 'point-sets', 'flows', 'enrollment', 'runtime', 'monitoring', 'troubleshooting']))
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
          expect(JSON.parse(block.code)).toMatchObject(article.id === 'lab'
            ? { config_id: 'pump_status', values: { pressure: 0, running: true } }
            : { pressure_01: 7.65, pressure_07: 7.78 })
        }
      }
    }
    for (const scene of ['cloud', 'bind', 'flow', 'edges', 'status', 'monitor', 'runtime', 'protocol', 'mqtt']) {
      expect(screenshots.has(`velaedge/ve-${scene}-${locale}.png`)).toBe(true)
    }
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
