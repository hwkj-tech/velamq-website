# 项目、产品与边端接入

以泵站的七个压力点为例，在 Cloud 登记一个测试边端，再从 Runtime 核对它收到的配置。完成后，你应该能回答三个问题：边端属于哪个项目、应该运行哪个版本、现场实际加载了什么。

本页针对完整 Runtime。登记 Lite 或 Micro 时，只需选项目和对应类型，无需绑定产品版本。请看[接入方式](components.md)与[采集计划](read-plans.md)。

## 选定测试项目

按[本机快速入门](quickstart.md)启动 Cloud。若已保存 `pump-pressure`，在「点位管理」查看它的所属项目，后续直接复用。若从零开始：

1. 打开「资源管理 → 项目管理 → 新建项目」，将项目名称填为 `pump-lab`，环境填为 `test`，补充负责人和说明后保存。
2. 回到列表，记录系统分配的项目 ID。按[点位集与离线试算](point-sets.md)在该项目创建并保存七个只读压力点。
3. 在「点位管理」核对点位集 ID 为 `pump-pressure`、协议为 Modbus RTU、点位数为 7。只应用到草稿而未保存的点位集不能供产品绑定。

项目决定哪些点位集可供产品复用。边端的「站点/分组」只用于标识位置，填入相同的站点名称不会让另一个项目的点位集出现在这里。

## 绑定点位并核对产品版本

已完成[采集编排](flows.md)的读者可以直接查看版本记录。新建时请使用独立测试产品，避免保存时影响其他已绑定的边端。

1. 在「产品管理 → 新建产品」选择上一步的项目，将产品名称填为 `pump-reader`，核对产品类型和产品版本。
2. 进入「协议连接 → 管理」，确认连接使用 Modbus RTU。在「绑定点位」中绑定 `pump-pressure`，确认显示「已绑定」。同一产品内，一个点位集只能绑定一个连接。
3. 按[七点合并与 JSON 输出](flows.md)完成「采集编排」，回到产品配置点击「保存并同步」。若提示「已保存，配置待完善」，先补齐配置，不要直接注册边端。
4. 打开「版本记录」，按创建时间查看记录。展开要使用的「已发布」版本，确认「点位集 ID」里有 `pump-pressure`，协议连接和采集编排数量均不为零。本例不需要指令编排。

**登记前记下已发布的版本号。** 最新保存的记录可能仍是草稿。新增边端使用产品的已发布版本；若只有草稿，Cloud 无法为新边端生成运行配置。

## 登记边端并保存接入凭据

在「边端管理」按 Edge ID 找到目标行。下图的 `edge-dev` 是示例边端。已有测试实例时，直接核对项目、关联产品及其版本，不必重新登记或重置令牌。

![边端管理列表：按 Edge ID 定位 edge-dev，核对项目、关联产品、Runtime 和状态](velaedge/ve-edges-zh.png)

1. 点击「新增边端」，填写边端名称「泵站测试网关」和站点/分组 `lab-a`。
2. 在「关联产品」下拉框同时核对项目、产品和版本，例如 `pump-lab / pump-reader` 及刚才记录的版本。点击「生成接入 token」。
3. 在「边端接入信息」中分别保存 Edge ID 和接入 Token。新 ID 由 Cloud 分配，格式如 `edge-draft-2`。边端名称、站点和 `edge-dev` 都不能替代本次分配的 ID。
4. 关闭弹窗后用新 ID 搜索，确认列表中项目和产品正确。此时「未上报」表示 Cloud 已登记但尚未收到 Runtime 上报。

接入 Token 在创建或重新生成时显示，Cloud 不保存明文。请存入密钥管理工具，勿把接入命令或弹窗截图发到工单。重新生成会使旧令牌失效；不要用它测试共享边端是否在线。

## 使用新身份首次连接

以下仅用于 Cloud 和 Runtime 同机的隔离测试环境。跨主机部署请按[部署指南](https://github.com/hwkj-tech/velaedge/blob/04212753ea9e8a53acaf8ec2a438418c1ad33863/docs/deployment.md)配置网关地址和双向 TLS。

在源码根目录将 `configs/edge.sample.toml` 复制为 `configs/edge.local.toml`。保留原有各节，按下表修改或添加字段。示例假设新 ID 为 `edge-draft-2`，请换成自己的值。

| 配置节 | 字段 | 示例或核对方法 |
| --- | --- | --- |
| `[runtime]` | `edge_id` | `"edge-draft-2"`，必须与令牌对应。 |
| `[runtime]` | `runtime_id`、`device_id` | 为进程指定可辨识的 ID，如 `"runtime-lab-a"`；设备 ID 按测试设备填写。 |
| `[runtime]` | `database_path`、`storage_path` | 分别使用独立路径，如 `"../data/lab-a.rocksdb"` 和 `"../data/lab-a.jsonl"`。 |
| `[cloud]` | `gateway_address`、`daemon` | 本机示例为 `"127.0.0.1:18080"` 和 `true`，不要填控制台或 MQTT 端口。 |
| `[cloud]` | `access_token_env` | 在 `[cloud.tls]` 之前添加 `access_token_env = "EDGEOPS_EDGE_TOKEN"`。这里填写变量名，不是令牌值。 |

通过进程环境提供 `EDGEOPS_EDGE_TOKEN`，值为该边端的接入令牌。若在本机用 Bash 交互测试，可在同一终端执行以下命令，在提示符后粘贴令牌，输入不会回显：

```bash
read -r -s -p "Edge token: " EDGEOPS_EDGE_TOKEN
echo
export EDGEOPS_EDGE_TOKEN
cargo run -p edge-runtime --bin edge-runtime -- --config configs/edge.local.toml --check-config
```

检查成功只说明本机启动配置可用，不代表 Cloud 已接受令牌。检查通过后，在同一终端启动常驻进程：

```bash
cargo run -p edge-runtime --bin edge-runtime -- --config configs/edge.local.toml
```

## 只读验收：连接、配置与采集

**核对两组编号**：用产品的「版本记录」核对边端绑定的是哪个产品版本；再用边端「配置同步」里的目标修订号核对 Runtime「生效配置」。例如，图中 `edge-dev` 使用产品版本 `v1.4.3`，本机测试时修改了连接地址，实际生效的配置修订号为 `2026.06.26-003`。两种编号不要求相同。

| 检查位置 | 通过标准 | 能证明什么 |
| --- | --- | --- |
| Cloud → 边端管理 → 目标行的「监控」 | Runtime ID 与本次启动一致，最近心跳持续更新。 | 正在上报的是目标进程，而非历史记录。 |
| Runtime → 运行概览 | 在启动日志给出的本机地址（默认 `http://127.0.0.1:19090/`）看到 EdgeLink 已连接。 | 当前云边连接已建立。 |
| Cloud → 边端管理 → 监控 → 配置同步，Runtime → 生效配置 | 对照同一 Edge ID 的版本，在「脱敏配置 JSON」中查找 `pressure_01` 到 `pressure_07`。 | 这台 Runtime 实际加载了预期的七个点。 |
| Runtime → 协议诊断 | 接入测试设备后，目标连接的采集成功数持续增加，数据质量正常。 | 设备读取也已验证；没有设备时应将此项标为未验证。 |

这几项都不需要下发设备指令。要验证 VelaMQ 收到的消息，请继续[订阅并核对业务 JSON](flows.md)。交互测试结束并停止进程后，在原终端执行 `unset EDGEOPS_EDGE_TOKEN` 清除该环境变量。

## 常见问题

| 现象 | 先排查什么 |
| --- | --- |
| 绑定列表找不到 `pump-pressure` | 核对点位集是否已保存、所属项目和协议是否与连接一致，再查是否已绑定到本产品的另一连接。 |
| 注册提示 `product has no published version` | 返回产品「版本记录」，检查是否只有草稿。补齐连接、点位和编排后保存并同步，再核对发布状态。 |
| 本地检查提示缺少环境变量 | 在实际启动 Runtime 的终端或服务环境中注入变量。另一个终端中设置的值不会自动传入。 |
| 网关提示 `invalid or missing edge access token` | 逐项核对 Edge ID、对应令牌及是否重新生成过。Cloud 管理令牌和 MQTT 密码都不能用于 EdgeLink。 |
| 页面能打开，但仍显示旧点位 | Runtime 断开时可沿用本地配置。先确认 EdgeLink、心跳与目标 ID，再对照[本机诊断](runtime.md)中的 `/api/config`。首次启动尚无生效配置时该接口返回 404。 |
