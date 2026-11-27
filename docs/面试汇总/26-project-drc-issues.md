# 26 - 项目中遇到哪些 DRC 问题

> 面试向 · 配合 [Routing DRC 数量级策略](../吾爱ic知识笔记/routing/routing-drc-count-strategy.md)、[踩坑 · 假 DRC 5 万条](../踩坑记录/routing-drc-50k-fake-pg-globalnetconnect.md)、[PV 面试卡片](<./PV面试卡片 |DRC,ERC,LVS检查.md>)、[项目案例提纲](./interview-case.md)

[← 面试汇总目录](./README.md) | [上一篇：Setup / Hold Corner](./25-setup-hold-corners.md) | [返回文档索引](../README.md)

---

## 题目 / 常问题法

1. **在项目中遇到过哪些 DRC 问题？**
2. **Innovus DRC 和 Calibre DRC 有什么区别？数量爆了怎么处理？**
3. （连带）**Channel 太窄会导致什么？和 DRC 什么关系？**

一句话答案（可背）：

> 项目里 DRC 分阶段：Floorplan **base layer**、Powerplan **PG**、Route **金属/via/short**、最后 **Calibre**。印象深的是 Route 后五万多条多为漏做 `globalNetConnect` 的假违例；真问题还有 channel 窄/hold buf 扎堆、PG via open。数量 **≤100 手工，几百上报，上万先判真假再考虑回 floorplan**。

---

## 考查点

- 能分清 **P&R verify DRC** vs **Calibre foundry DRC**
- 有 **1～2 个可讲的真实案例**（假违例、channel、PG）
- 知道 **按数量级定策略**，不跟单条死磕
- 能连带 channel 窄 → congestion → DRC 的链条

---

## 解答：按阶段遇到过哪些类问题

| 阶段 | 常见 DRC / 相关违例 | 项目侧重点 |
|------|---------------------|------------|
| **Floorplan** | Macro/tap **OD/Poly/Well**（base layer）；摆放合法性（`checkPlace`） | 前道几何别撞；与金属 DRC 分工不同 |
| **Powerplan** | PG **short / open**、via 缺失、stripe 抢层 | Channel 内 VSS via / open |
| **Route（Innovus）** | **Short**、**spacing**、**via** 间距/enclosure；antenna | 目标 DRC **≤100**；曾遇假爆量 |
| **PostCTS / ECO** | Channel 被 hold buf 塞满 → 局部 DRC/拥塞 | Memory 间窄通道 |
| **ChipFinish / Calibre** | Merge 后金属/via/密度/antenna 等 foundry 规则 | GDS merge → Calibre RVE |

---

## 解答：可当案例讲的几条（有踩坑）

### 1. Route 后 DRC 爆 5 万多（假违例为主）

| | |
|--|--|
| 现象 | 数量离谱（五万+） |
| 根因 | 漏做 **`globalNetConnect`**，PG 逻辑未绑 → 每个 std cell PG pin 都像违例 |
| 真违例 | 补连接后约剩 **2 条 via1 间距** → 挪 cell + `ecoRoute` |
| 笔记 | [routing-drc-50k-fake-pg-globalnetconnect](../踩坑记录/routing-drc-50k-fake-pg-globalnetconnect.md) |

### 2. Channel 太窄 / hold buf 占满

| | |
|--|--|
| 现象 | 违例集中在 memory 间 channel |
| 根因 | 走廊不够 + 插 buf 吃轨道 → spacing/short/绕不通 |
| 连带 | congestion → detour → timing/DRV 一起差 |
| 笔记 | [routing-channel-holdbuf-dont-touch](../踩坑记录/routing-channel-holdbuf-dont-touch.md) |

### 3. Powerplan：channel 内 VSS via / open

| | |
|--|--|
| 现象 | rail 上成排红色 X（缺孔/开路） |
| 性质 | 偏 **PG 连通 / PG DRC**，不是普通信号 spacing |
| 笔记 | [powerplan-channel-vss-via](../踩坑记录/powerplan-channel-vss-via.md) |

---

## 解答：数量级策略（项目约定）

| DRC 数量 | 做法 |
|----------|------|
| **≤100** | Violation Browser 手工修 + `ecoRoute` 复查（优先 Short） |
| **几百（如 5/600）** | **上报**，看分布是局部热点还是系统问题 |
| **成千上万** | **先判真假**（如 PG 连接）；真全局不够再回 **floorplan / placement** |

详见：[Routing DRC 按数量分级处理](../吾爱ic知识笔记/routing/routing-drc-count-strategy.md)。

```
verify_drc
   ├─ ≤100 ─────► 手工 / ecoRoute
   ├─ 几百 ─────► 上报 + 看分布（集中 channel vs 全芯片）
   └─ 上万 ─────► 先判假违例 → 真才回上游
```

---

## Channel 太窄与 DRC（连带一句）

Channel 太窄 → track 不够 → **congestion** → short/spacing/via 违例；再塞 hold buf 更堵。Floorplan 要给信号 + 电源 + ECO 留余量。

---

## 面试口述模板（约 30 秒）

> 项目里 DRC 分几层：Floorplan 看 base layer 和摆放；Powerplan 看 PG short/open、via；Route 看 short、spacing、via，我们把 Innovus DRC 压到 100 以内。印象深的是一次 Route 后报五万多条，查下来是没做 globalNetConnect 的假违例，真的只剩两条 via 间距。还有 memory channel 太窄、hold buf 扎堆导致局部 DRC。最后 GDS merge 再跑 Calibre 做 foundry 签核。

---

## 相关文档

- [Routing DRC 数量级策略](../吾爱ic知识笔记/routing/routing-drc-count-strategy.md)
- [踩坑：假 DRC 5 万条](../踩坑记录/routing-drc-50k-fake-pg-globalnetconnect.md)
- [踩坑：channel + hold buf](../踩坑记录/routing-channel-holdbuf-dont-touch.md)
- [踩坑：channel VSS via](../踩坑记录/powerplan-channel-vss-via.md)
- [Floorplan：base layer DRC 与 checkPlace](../吾爱ic知识笔记/drc/floorplan-base-layer-drc-checkplace.md)
- [PV 面试卡片：DRC / ERC / LVS](<./PV面试卡片 |DRC,ERC,LVS检查.md>)
- [项目典型案例提纲 · Calibre DRC](./interview-case.md)
