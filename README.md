# 翰网科技官网

南京翰网科技有限公司官方网站。页面以“翰网科技”为公司主品牌，展示 `VelaMQ`、`VelaMQ Bench` 和 `VelaEdge`。项目使用 React、TypeScript 和 Vite 构建，并内置 GitHub Pages 自动部署 workflow。

## 本地开发

```bash
npm install
npm run dev
```

## 验证

```bash
npm test -- --run
npm run lint
npm run build
```

## VelaMQ 版本文档

中文文档默认打开 [VelaMQ 0.0.3 完整手册](https://www.velamq.com/#docs/velamq/v0.0.3/release-notes)。0.0.3 继承了 0.0.2 的产品、安装部署、安全、数据源、规则引擎、集群和运维章节，并提供动作 Outbox、本地离线信箱、升级回退和性能验证指南。安装包及各平台命令见 [0.0.3 安装包下载](https://www.velamq.com/#docs/velamq/v0.0.3/install/package)。版本选择器保留 0.0.2 和 0.0.1 归档，英文手册沿用 0.0.1。

[VelaMQ vs EMQX 性能实测](https://www.velamq.com/#docs/velamq/v0.0.3/vs-emqx) 的逐轮数据、图表和 SHA-256 校验文件位于 `public/velamq-docs/performance/v0.0.3/`。更新报告时，需同步更新图表和正文。测试会复算三节点吞吐中位数和倍率。

0.0.3 新增文章位于 `content/velamq/0.0.3/zh/`，文档生成入口为 `scripts/build-velamq-v003-docs.mjs`。0.0.2 的 Markdown 和归档章节更新位于 `content/velamq/0.0.2/`，历史 0.0.1 内容在 `src/velamqDocs.ts`。修改文章后，在网站仓库生成版本数据并验证。

```bash
npm run docs:generate
npm test -- --run
npm run lint
npm run build
```

## VelaMQ Bench 文档

[VelaMQ Bench 0.4.0 手册](https://www.velamq.com/#docs/velamq-bench/v0.4.0/overview) 使用 `content/velamq-bench/zh/` 和 `content/velamq-bench/en/` 的同名 Markdown 文件。按协议和任务安排目录，保留旧的 overview、scenarios 和 reports 链接。增删章节时请同步修改 `scripts/build-velamq-bench-docs.mjs` 的导航。更新截图时，请核对结果页内的实测数字。

`public/velamq-bench/api.md` 是 Bench 项目 `docs/api.md` 的下载副本。更新接口时，请同步下载副本和中英文 API 指南。执行 `npm run docs:generate` 生成 `src/velamqBenchDocs.generated.ts`，再用上方的验证命令检查。

## VelaEdge 文档

[VelaEdge v0.1.0 开发版手册](https://www.velamq.com/#docs/velaedge/v0.1.0/overview) 使用 `content/velaedge/zh/` 和 `content/velaedge/en/` 下同名的 Markdown 文件，截图放在 `public/velaedge/`。新增章节时同步更新 `scripts/build-velaedge-docs.mjs` 的文章列表和 `src/velaedgeDocs.ts` 的分组；运行 `npm run docs:generate` 后提交生成的 `src/velaedgeDocs.generated.ts`。更新开发快照时同步核对源码链接、启动参数和协议能力表。

[部署与选型](https://www.velamq.com/#docs/velaedge/v0.1.0/components)、[在线计划](https://www.velamq.com/#docs/velaedge/v0.1.0/read-plans)和[资源验证](https://www.velamq.com/#docs/velaedge/v0.1.0/validation)按开发候选构建单独标明日期。更新时对照 VelaEdge 的 `docs/packages/`、`docs/managed-runtime.md`、`scripts/fixtures/lite-meter.conf` 和同批验证记录。`public/velaedge/examples/` 仅放无凭据的回环配置、计划值和脱敏测量摘要，不要上传候选安装包、原始现场日志或含令牌的截图。

[工业协议配置指南](https://www.velamq.com/#docs/velaedge/v0.1.0/capabilities)按现场协议和实验室协议分组。协议页面的文件名、文档 ID 和 `public/velaedge/protocols/` 中的清单文件名共用同一标识。更新协议时同步修改生成脚本内的协议列表、中英文索引和教程，并核对示例中的点位集、采集编排与 MQTT 主题。按[示例导入步骤](content/velaedge/zh/protocol-lab.md)验证时仅使用临时 Cloud 库，导入会重新绑定演示边端。

## GitHub Pages 自动部署

当前 GitHub Pages 可以使用两种发布方式。

### 方式一：Deploy from a branch

如果仓库 `Settings -> Pages` 中配置为 `Deploy from a branch`，请选择：

- Branch: `main`
- Folder: `/docs`

本仓库已提交 `docs/index.html` 与构建后的静态资源，因此该方式可以直接访问：

```text
https://hwkj-tech.github.io/velamq-website/
```

更新页面内容后，运行并提交构建产物：

```bash
npm run build:docs
git add docs package.json
git commit -m "Update Pages build"
git push
```

### 方式二：GitHub Actions

仓库也包含 `.github/workflows/deploy.yml`。如果在 `Settings -> Pages` 中将 Source 设为 `GitHub Actions`，
推送到 `main` 分支后，GitHub Actions 会执行：

1. 安装依赖：`npm ci`
2. 运行测试：`npm test -- --run`
3. 构建静态文件：`npm run build`
4. 上传 `dist`
5. 使用 GitHub Pages 发布

如果希望 workflow 在首次运行时自动启用 GitHub Pages，可以在仓库 `Settings -> Secrets and variables -> Actions`
添加 `PAGES_TOKEN`。该 token 需要具备 Pages 写权限；使用 PAT 时需要 `repo` scope 或 Pages write permission。
没有配置该 secret 时，workflow 仍会完成测试与构建，并在 Pages 未启用时输出 notice 提醒手动启用。

Vite 已设置 `base: './'`，因此部署到用户/组织站点或项目子路径时静态资源都能以相对路径加载。

## 设计说明

- 公司 Logo：抽象 `H` 字母与网络节点组合，表达实时消息网络与基础设施可靠性。
- 产品结构：`VelaMQ` 是设备数据接入与业务协同平台，`VelaMQ Bench` 是容量评估与上线验证工具。
- 原始 Stitch 项目：`14630401735232463479`
- 本地规格文档：`docs/superpowers/specs/2026-06-01-velamq-website-design.md`
