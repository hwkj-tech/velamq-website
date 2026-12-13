# VelaEdge 产品概览

VelaEdge 用独立的 Runtime 在现场读取设备数据，在 Cloud 配置点位和采集规则，处理结果可经 MQTT 发往 VelaMQ。本文档对应 v0.1.0 开发版。

## 选择你的起点

- **没有设备，先看效果**：[启动本机 Cloud](quickstart.md)，打开「监控大屏 → 故障演练」。采集成功率仍是 100% 时，为什么会有 45 条数据积压？在模拟泵站里可以看到是哪一段出了问题。
- **手头有点表**：先[确认协议能力](capabilities.md)，再按[七个压力点的例子](point-sets.md)批量生成地址、检查重叠并预览 JSON。
- **准备接入 VelaMQ**：[配置采集编排与 MQTT 输出](flows.md)，用订阅端核对实际主题和字段。
- **正在排障**：在[监控大屏](monitoring.md)逐帧查看指标，再用[Runtime 本机诊断](runtime.md)区分采集、同步和消息投递问题。

## 产品定位

[Cloud 与 Runtime](architecture.md) 是两个进程。Cloud 管理项目、产品、版本和边端。Runtime 主动获取配置，在设备附近执行采集、计算、缓存和上报。VelaMQ 是单独部署的消息服务。

## 当前阶段

指南基于 [VelaEdge 开发快照 0421275](https://github.com/hwkj-tech/velaedge/tree/04212753ea9e8a53acaf8ec2a438418c1ad33863)。功能和接口仍在调整，协议目录不代表已完成全部现场设备的互操作验收。

## 与 VelaMQ 协同

```text
现场设备 → Runtime 协议解码与计算 → MQTT → VelaMQ → 订阅端或规则
```
