# Routing DRC 按数量分级处理：≤100 手工修、几百上报、成千上万回 floorplan

> 日期：2026-08-28  
> 来源：实操经验整理  
> 阶段：Route / DRC 收敛

---

## 原话

> routing drc 控制在 100 以内，可以手工来 fixed；如果几百例如 5/600，就得上报了；如果出现成千上万，那么就得重新回到 floorplan（调大面积）和 placement 去进行改正。

---

## 一句话

**DRC 的数量级 = 问题的性质刻度**：零散局部问题手工修，局部系统性问题上报共析，全局系统性问题回上游返工——**修的层级跟数量级走，不跟单条违例较劲**。

---

## 分级表

| DRC 数量 | 定性 | 处理策略 |
|----------|------|----------|
| **≤ 100** | 零散局部问题（router 个别 spot 失手） | **手工 fix**：Violation Browser 逐条定位，手改/挪线补孔 → `ecoRoute` 增量重布 → `verify_drc` 复查 |
| **几百（5/600）** | 局部系统性问题 | **上报**（lead / 团队）：超出个人手工产能，一起分析根因（congestion 热点 / blockage / 局部密度）再定方案 |
| **成千上万** | 全局系统性问题 | **回 floorplan（调大面积）+ placement 重排**：布线资源根本不够，ECO / 手工都修不动 |

> **前置一步：先判真假。** 数量异常巨大（成千上万）时，第一反应不是"回 floorplan"，而是怀疑**假违例**——典型：PG 逻辑连接没做（`globalNetConnect`），每个没逻辑绑定的 PG pin 都被报成违例，一爆就是几万条。实例见[踩坑记录 · DRC 爆 5 万条，真的只有 2 条](../../踩坑记录/routing-drc-50k-fake-pg-globalnetconnect.md)。

---

## 为什么数量级决定策略（补充理解）

DRC 数量是「**布线资源供需**」的体温计：

| 档位 | 资源供需状态 | 为什么对应的修法有效 / 无效 |
|------|--------------|------------------------------|
| ≤100 | 整体够用，个别 spot 不够 | router 是启发式算法，零星失手正常；手工 / ECO 局部挪线补孔就能闭合 |
| 几百 | 某区域供不应求 | 手工修一条冒一条（收敛不动），但全局面积不一定缺——先上报分析分布，别急着返工 |
| 上万 | 全局供不应求 | 根因是 die/core 面积与布局密度，金属层怎么挪都无解，必须回 floorplan 调大面积、placement 重新排 |

---

## 修复路径

```
verify_drc（-report drc.rpt）
   │
   ├─ ≤100 ─────► Violation Browser 逐条手工修 → ecoRoute → 复查（优先看 Short）
   ├─ 几百 ─────► 上报 + 根因分析：违例分布（集中 or 均匀）、congestion 热图、blockage / 密度
   └─ 成千上万 ─► 先判真假：假违例（如 globalNetConnect 没做）补逻辑连接即可；
                  真违例才回 floorplan 调大面积 / placement 重排 → 重跑后续流程
```

---

## 先看分布再定档（补充理解）

同样「几百条」，分布形态不同、结论不同：

- **集中在一个区域 / channel** → 局部 congestion、blockage，或该处被塞了太多 cell（典型：memory 间 channel 里扎堆 hold buf，见[踩坑记录](../../踩坑记录/routing-channel-holdbuf-dont-touch.md)）→ 局部手段 / 定向 ECO 可解；
- **全芯片均匀爆** → 面积与布线资源整体不够 → 坐实回 floorplan。

---

## 同族经验线

| 经验线 | 出处 | 共同思想 |
|--------|------|----------|
| hold > 200ps 不让工具硬插，重新长树 / ECO | [CTS hold 排查 §3.4.2](../cts/cts-task.md) | 量级 / 程度定策略，硬修治标不治本 |
| DRC ≤100 手工 / 几百上报 / 上万回上游 | 本篇 | 数量级告诉你问题出在哪个层级 |

---

## 相关笔记

- [`verify_drc`（命令集合）](../../命令集合/verify-drc.md) —— 检查命令本身
- [Route 后 DRC 检查详解](../2026_07_19/Innovus-Route后DRC检查详解.md) —— DRC 类型与检查流程
- [`ecoRoute` 做什么](../2026_08_08/ecoRoute-what-and-why-after-violation.md) —— 手工修之后的增量重布
- [Violation Browser 三类 DRC](../2026_08_08/violation-browser-drc-types.md) · [优先看 Short](../2026_08_08/violation-browser-priority-short.md)
- [踩坑记录 · memory channel 里 hold buf 塞太多](../../踩坑记录/routing-channel-holdbuf-dont-touch.md) —— 「集中在 channel」这一档的实例
- [踩坑记录 · DRC 爆 5 万条，真的只有 2 条](../../踩坑记录/routing-drc-50k-fake-pg-globalnetconnect.md) —— 「先判真假」的实例：PG 逻辑连接没做 → 假违例万级
- [Floorplan 都做什么](../floorplan/floorplan-tasks.md) —— 回上游时能调什么
