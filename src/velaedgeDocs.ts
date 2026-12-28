import type { Locale } from './content'
import type { VelaMQDocsCatalog } from './velamqDocs'
import { edgeDocuments, industrialProtocols, labProtocols } from './velaedgeDocs.generated'

export const createVelaEdgeDocsCatalog = (locale: Locale): VelaMQDocsCatalog => {
  const isZh = locale === 'zh'
  const documents = edgeDocuments[locale]
  const group = (title: string, ids: string[]) => ({
    title,
    entries: ids.map(id => ({ type: 'doc' as const, id, label: documents[id].title, depth: 0 })),
  })

  return {
    locale,
    productName: 'VelaEdge',
    title: isZh ? 'VelaEdge 文档中心' : 'VelaEdge Documentation',
    eyebrow: 'VelaEdge Docs',
    body: documents.overview.summary,
    searchPlaceholder: isZh ? '搜索 VelaEdge 手册' : 'Search VelaEdge docs',
    sidebarLabel: isZh ? 'VelaEdge 文档目录' : 'VelaEdge documentation navigation',
    tocLabel: isZh ? '本页内容' : 'On this page',
    versionLabel: isZh ? '文档版本' : 'Docs version',
    versionStatusLabel: isZh ? '版本状态' : 'Version status',
    commandLabel: isZh ? '开发版启动' : 'Development quickstart',
    defaultDocumentId: 'overview',
    versions: [
      {
        id: 'v0.1.0',
        label: 'v0.1.0',
        status: 'development',
        date: isZh ? 'VelaEdge v0.1.0 · 开发中' : 'VelaEdge v0.1.0 · In development',
        note: isZh ? '当前为开发版本，功能和接口可能继续调整。' : 'Development release. Features and APIs may continue to change.',
        command: 'cargo run -p cloud-api',
      },
    ],
    groups: [
      group(isZh ? '快速了解' : 'Get started', ['overview', 'quickstart', 'lab', 'architecture']),
      group(isZh ? '部署与在线配置' : 'Deployment and read plans', ['components', 'read-plans', 'validation']),
      group(isZh ? '工业协议配置' : 'Industrial protocol setup', ['capabilities', 'protocol-lab', ...industrialProtocols]),
      group(isZh ? '实验室协议' : 'Lab protocols', labProtocols),
      group(isZh ? '采集与上报' : 'Collection and delivery', ['point-sets', 'flows', 'enrollment']),
      group(isZh ? '监控与排障' : 'Monitoring and diagnostics', ['monitoring', 'runtime', 'troubleshooting']),
    ],
    documents,
  }
}
