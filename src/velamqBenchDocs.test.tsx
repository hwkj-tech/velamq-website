import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import App from './App'
import { benchDocs } from './velamqBenchDocs.generated'

afterEach(() => {
  cleanup()
  window.history.replaceState(null, '', '/')
  localStorage.clear()
})

describe('VelaMQ Bench manual', () => {
  it('keeps both languages, chapter links, downloads and screenshots in sync', () => {
    const ids = ['overview', 'install', 'http', 'mqtt', 'websocket', 'scenarios', 'reports', 'troubleshooting', 'api', 'events']
    for (const catalog of Object.values(benchDocs)) {
      expect(catalog.versions[0]).toMatchObject({ id: 'v0.4.0', status: 'stable' })
      expect(catalog.groups.flatMap(group => group.entries.map(entry => entry.type === 'doc' && entry.id))).toEqual(ids)
      expect(Object.keys(catalog.documents)).toEqual(ids)
      for (const doc of Object.values(catalog.documents)) {
        const source = readFileSync(doc.sourcePath, 'utf8')
        expect(source).not.toMatch(/scenario init|velamq-bench run|--format html/)
        for (const [, href] of source.matchAll(/\]\(([^)]+\.md)\)/g)) {
          if (href.startsWith('./velamq-bench/')) expect(existsSync(join('public', href))).toBe(true)
          else expect(catalog.documents).toHaveProperty(href.slice(0, -3))
        }
        for (const block of doc.blocks) {
          if (block.type === 'image') expect(existsSync(join('public', block.src))).toBe(true)
          if (block.type === 'code' && block.language === 'json') expect(() => JSON.parse(block.code)).not.toThrow()
        }
      }
    }
  })

  it('opens from the product page and preserves topics across search, language and chapter changes', () => {
    window.history.replaceState(null, '', '#product')
    render(<App />)
    fireEvent.click(screen.getByRole('tab', { name: 'VelaMQ Bench' }))
    fireEvent.click(screen.getByRole('link', { name: '查看压测手册' }))
    expect(window.location.hash).toBe('#docs/velamq-bench/v0.4.0/overview')
    expect(screen.getByRole('img', { name: /压测工作台/ })).toHaveAttribute('src', './velamq-bench/workbench.png')
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'MQTT 压测' } })
    fireEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: /MQTT 压测/ }))
    expect(window.location.hash).toBe('#docs/velamq-bench/v0.4.0/mqtt')
    fireEvent.click(screen.getByRole('button', { name: '语言: 中文' }))
    fireEvent.click(screen.getByRole('option', { name: 'English' }))
    expect(screen.getByRole('heading', { name: benchDocs.en.documents.mqtt.title })).toBeInTheDocument()
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'api' } })
    expect(window.location.hash).toBe('#docs/velamq-bench/v0.4.0/api')
    const download = screen.getByRole('link', { name: /Download the full API v2/ })
    expect(download).toHaveAttribute('href', './velamq-bench/api.md')
    expect(download).toHaveAttribute('download')
  })

  it('keeps preview links working and lists all five service packages in both languages', () => {
    for (const locale of ['zh', 'en']) {
      localStorage.setItem('hannet-locale', locale)
      window.history.replaceState(null, '', '#docs/velamq-bench/preview/install')
      render(<App />)
      const base = 'https://github.com/hwkj-tech/velamq-bench/releases/download/v0.4.0/'
      const filenames = ['linux-x86_64-musl.tar.gz', 'linux-aarch64-musl.tar.gz', 'macos-x86_64.tar.gz', 'macos-aarch64.tar.gz', 'windows-x86_64.zip']
      const article = within(screen.getByRole('article'))
      for (const target of filenames) {
        const name = 'velamq-bench-v0.4.0-' + target
        expect(article.getByRole('link', { name })).toHaveAttribute('href', base + name)
      }
      expect(article.getByRole('link', { name: 'SHA256SUMS' })).toHaveAttribute('href', base + 'SHA256SUMS')
      cleanup()
    }
  })

  it.each(['overview', 'scenarios', 'reports'])('opens the old %s bookmark without claiming a 1.0.0 release', id => {
    window.history.replaceState(null, '', '#docs/velamq-bench/v1.0.0/' + id)
    render(<App />)
    expect(screen.getByRole('heading', { name: benchDocs.zh.documents[id].title })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '版本: v0.4.0' })).toBeInTheDocument()
  })
})
