# BACnet/IP

先用确定的 UDP 地址读取设备 42 的模拟输入 1，再按需要配置跨网段注册或变化订阅。

[下载 bacnet-ip.json](./velaedge/protocols/bacnet-ip.json) · [导入与订阅步骤](protocol-lab.md) · [手工配置流程](capabilities.md)

## 配置远端和本地接口

| 连接参数 | 本机示例 | 现场核对 |
| --- | --- | --- |
| 设备端点 | `127.0.0.1:14780` | 远端 IPv4 和 UDP 端口，常用 47808 |
| `bacnet_ip.bindAddress` | `127.0.0.1` | 改为能到达设备的 Runtime 网卡地址 |
| `localPort` / `apduTimeoutMs` | `0` / `1500` | 0 由系统分配本地端口，超时单位为 ms |

选择 BACnet/IP。若表单只显示端点，用[示例清单](protocol-lab.md)保留 `bacnet_ip` 对象。先验证单播读取。跨网段需要 Foreign Device 注册时，再填写 BBMD 地址和租期。需要变化通知时，按对象能力启用 COV，并观察订阅失败后的轮询情况。

## 定位对象属性

新建 `pressure`，数据类型 `float32`，只读。选择 BACnet 对象属性 `bacnet_object_property`，设备实例填 `42`，对象类型选 `analog_input`，对象实例填 `1`，属性选 `present_value`，数组索引留空。核对生成的地址为 `42:analog_input:1:present_value`。设备实例和对象实例分别标识控制器和控制器内的对象。

## 在本机运行模拟器

按[导入示例](protocol-lab.md)准备独立环境，在 VelaEdge 源码根目录执行。

```bash
cargo run --locked --manifest-path deploy/industrial-device-lab/simulator/Cargo.toml \
  --bin protocol-device-sim -- serve-bacnet --bind 127.0.0.1:14780
```

## 核对上报与排障

绑定点位集，按[采集编排](flows.md)输出到 `lab/{edge_id}/bacnet-ip`。导入示例后订阅 `lab/edge-dev/bacnet-ip`。

- 模拟器的 `pressure` 在 21 附近变化。先对照对象的当前值，工程单位以现场对象定义为准。
- 超时时核对 UDP、本地网卡和回包路径。若能看到设备但属性读取失败，依次核对两个实例号、对象类型、属性和数组索引。
- 示例模拟输入保持只读。控制可写对象时另建指令编排，按现场策略设置写优先级 1–16。
