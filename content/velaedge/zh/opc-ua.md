# OPC UA

先用服务器时间验证会话和节点读取，再把 NodeId 换成设备变量。下载示例使用隔离测试服务器的匿名端点。

[下载 opc-ua.json](./velaedge/protocols/opc-ua.json) · [导入与订阅步骤](protocol-lab.md) · [手工配置流程](capabilities.md)

## 配置端点和身份

1. 选择 OPC UA，填写服务端公布的完整地址，包括路径。示例为 `opc.tcp://127.0.0.1:4840/`，要求本机已有测试服务。
2. 核对 `version.protocolConnections[0].opc_ua`。示例使用 `none` 策略和消息模式、`anonymous` 认证，仅供本机测试。若产品表单只显示端点，请用[示例导入流程](protocol-lab.md)配置该对象。
3. 现场按服务器支持的组合填写，例如 `basic256_sha256` 和 `sign_and_encrypt`。使用用户名时，`authMode` 选 `username`，填写 `username`，将 `passwordEnv` 设为 `VELAEDGE_OPCUA_PASSWORD`，实际密码放在 Runtime 进程环境中。X.509 用户认证需提供用户证书与私钥路径。
4. 核对 Runtime 可访问的 `pkiDir`，由管理员确认并建立证书信任。保持 `verifyServerCerts` 为 `true`、`trustServerCerts` 为 `false`。

## 选择一种寻址方式

| 地址类型 | 填写方法 |
| --- | --- |
| 节点 ID `node_id` | 示例 `server_time` 使用 `i=2258`，数据类型 `string`，只读。厂商变量示例为 `ns=2;s=Pump/Pressure`，类型需与服务器一致。 |
| 语义路径 `browse_path` | 例如从 `i=2253` 开始，添加命名空间索引 0、目标名 `ServiceLevel`，用整数点读取。逐级填写路径元素。 |

## 核对上报与排障

绑定点位集，按[采集编排](flows.md)输出到 `lab/{edge_id}/opc-ua`。导入示例后订阅 `lab/edge-dev/opc-ua`。

- 对比连续两条消息，`server_time` 应为更新的时间字符串。若会话失败，检查端点路径、策略与模式组合、凭据和证书。若仅节点失败，检查命名空间索引、节点标识和读取权限。
- 可写变量还需指定准确的 UA 内置类型。例如服务器定义为 `UInt16` 时，指令点的 `writeDataType` 也要选 `UInt16`。
