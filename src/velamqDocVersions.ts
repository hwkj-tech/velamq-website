import { velamqDocs, type VelaMQDocsCatalog } from './velamqDocs'
import { velamqDocsV002Data } from './velamqDocsV002.generated'
import { velamqDocsV003Data } from './velamqDocsV003.generated'

const versions = [
  {
    id: 'v0.0.3', label: 'v0.0.3', status: 'current', date: 'VelaMQ v0.0.3',
    note: '完整中文手册，含安装部署、规则动作 Outbox、内置离线信箱、集群运维与恢复验证。', command: '',
  },
  {
    id: 'v0.0.2', label: 'v0.0.2', status: 'archived', date: 'VelaMQ v0.0.2',
    note: '完整使用手册，含规则函数、离线消息、配置迁移和 Prometheus 集成。',
    command: '',
  },
  ...velamqDocs.zh.versions,
]

const catalogs: Record<string, VelaMQDocsCatalog> = {
  'v0.0.3': {
    ...velamqDocs.zh,
    ...velamqDocsV003Data,
    body: 'VelaMQ 0.0.3 完整中文使用手册，涵盖安装部署、安全认证、数据源、规则引擎、集群运维与故障恢复。',
    defaultDocumentId: 'release-notes',
    versions,
  },
  'v0.0.2': {
    ...velamqDocs.zh,
    ...velamqDocsV002Data,
    body: 'VelaMQ 0.0.2 完整使用手册：安装部署、数据源、安全认证、规则引擎、集群与运维。',
    defaultDocumentId: 'release-notes',
    versions,
  },
  'v0.0.1': { ...velamqDocs.zh, versions },
}

export function getVelaMQDocs(locale: 'zh' | 'en', version?: string): VelaMQDocsCatalog {
  if (locale === 'en') return velamqDocs.en
  return version && Object.hasOwn(catalogs, version) ? catalogs[version] : catalogs[versions[0].id]
}

export function resolveVelaMQVersion(locale: 'zh' | 'en', version: string | undefined, topic: string) {
  const available = getVelaMQDocs(locale).versions
  if (version) return available.find(entry => entry.id === version) ?? available[0]
  return available.find(entry => Object.hasOwn(getVelaMQDocs(locale, entry.id).documents, topic)) ?? available[0]
}
