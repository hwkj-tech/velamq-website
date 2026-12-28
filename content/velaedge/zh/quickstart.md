# 本机快速入门

只启动 Cloud，就能用故障演练和点位试算熟悉操作。需要查看现场指标或向 VelaMQ 发送数据时，再启动独立的 Runtime。

以下命令固定在完整 Runtime 泵站实验的旧快照。要在工控机部署标准管理端，或接入 Lite、Micro，请使用[部署与选型](components.md)所述的配套构建。

## 取得对应版本

准备 Git、Rust 稳定工具链和 Cargo，以及编译 RocksDB 所需的 C++ 工具链、Clang 和 libclang。以下命令在一个新目录中检出本文使用的开发快照，使用仓库内已构建的控制台，无需另起前端服务。

```bash
git clone https://github.com/hwkj-tech/velaedge.git
cd velaedge
git switch --detach 04212753ea9e8a53acaf8ec2a438418c1ad33863
cargo run --locked -p cloud-api
```

在本机浏览器打开 `http://127.0.0.1:8080/`。如果没有看到「监控大屏」，请确认当前源码提交、正在运行的 Cloud 进程及其加载的 `web/console/dist` 是否来自同一版本。

![Cloud Dashboard · 左侧是监控和资源管理入口，中间显示三段连接，右侧是资源用量](velaedge/ve-cloud-zh.png)

图中已启动 Runtime。仅启动演示 Cloud 时，即使看到内置的边端记录，也不能据此判断设备在线。想复现图中的采集和上报，请按[本机实操](lab.md)使用独立测试库和模拟器。

## 第一次操作

1. 在「运维监控 → 监控大屏」切到「故障演练」，选择「MQTT 断连」。确认协议仍连接，但 MQTT 显示 `0 / 1`，再查看「恢复补传」和「积压清空」。
2. 切回「现场监控」。没有 Runtime 上报时，看不到刚才的演练曲线是正常的。详见[监控大屏与回放](monitoring.md)。
3. 在「资源管理 → 点位管理」新建点位集，按[压力点示例](point-sets.md)完成一次试算。只想体验时，取消即可，不必保存。

## 从演练到真实采集

本机示例默认使用演示数据，管理接口未启用鉴权。仅在隔离的本机环境试用，勿直接暴露到公网。Cloud 和 Runtime 都不会自动启动 MQTT Broker 或现场设备。

- 了解三个端口的用途，见[云边端架构](architecture.md)。
- 按[工业协议配置指南](capabilities.md)选择协议并建点，或[导入独立实验示例](protocol-lab.md)。
- 启动并检查独立进程，见[Runtime 本机诊断](runtime.md)。
- 部署前按[部署指南](https://github.com/hwkj-tech/velaedge/blob/04212753ea9e8a53acaf8ec2a438418c1ad33863/docs/deployment.md)配置鉴权、加密连接及持久化目录。
