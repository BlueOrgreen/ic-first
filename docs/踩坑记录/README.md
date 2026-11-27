# 踩坑记录

> 实操中真实踩过的坑 · 一坑一篇：**现象 → 定位 → 根因 → 修复 → 经验**

## 与其它文档的关系

```
吾爱ic知识笔记/  → 概念问答与现象截图（其中 排查记录/ 为同系列姊妹篇）
命令集合/        → 单条 Tcl / EDA 命令释义
踩坑记录/        → 完整踩坑闭环：现象 → 根因 → 修复 → 教训
```

## 记录列表

| 文档 | 坑点摘要 |
|------|----------|
| [Powerplan：channel 中 VSS 大量 violation](./powerplan-channel-vss-via.md) | M1 与 M9 没打孔开路；一柱到底打孔被 M8 VDD 挡住 → 分层阶梯下孔 M9→M8→M7→M1 |
| [CTS 后：memory 周围 hold buf 插太多](./cts-memory-holdbuf-clock-eco.md) | 树太长 → skew 大 → hold 差；不重跑 CTS，`report_clock_timing` 看 latency → 跳级挂树（clock ECO）把树做短；附 reg2mem 报告实例——「拖长 beginpoint」是对偶解法 |
| [Routing 后：memory 间 channel 布线出问题](./routing-channel-holdbuf-dont-touch.md) | hold buf 扎堆塞满 channel → 对 memory D/Z pin 设 don't touch 把 buf 挡出去；复查 hold 找新出口 |
| [Routing 后：DRC 爆 5 万多条](./routing-drc-50k-fake-pg-globalnetconnect.md) | 数量离谱先判真假——PG 逻辑连接（`globalNetConnect`）没做 → 假违例万级；真违例仅 2 条 via1 间距 → 挪 std cell + `ecoRoute` |
| [Powerplan：channel 中 VSS Open（VDD 正常）](./powerplan-channel-vss-open-cut-m7.md) | channel 内 M7 没下到 M1；VDD 好 VSS 开路 = 落位问题非逻辑问题 → 切旁边 M7 VSS 引下来，上接 M8 下接 M1 打孔 |
| [PostRoute Opt：reg2reg setup WNS 大（线不长）](./postroute-setup-wns-weak-drive-slew.md) | 查驱动/size up/插BUF；线长→中点repeater；底层→NDR抬层；多条&lt;100ps先批量opt |

---

[← 返回文档索引](../README.md)
