# Place 后用 timing 验 Macro 摆放

> 日期：2026-09-18  
> 来源：学习问答整理  
> 阶段：Floorplan / Placement / PreCTS

---

## 问题

做完 placement 后我想通过报 timing 来看我的 Macro 摆放得对不对要怎么看？

---

## 一句话

> 不要只看总 WNS。Macro 已经 Fixed，placer 救不动距离；用 **mem 相关 path group**（reg2mem / mem2reg / mem2mem）的 WNS，再看最差 path 是不是 **net delay** 把线撑长了。

---

## 先出报告

```tcl
timeDesign -preCTS -idealClock -pathReports -drvReports -slackReports -numPaths 50 -prefix preCTS -outDir ../report/preCTS
```

`-idealClock`：时钟树还没建，先当理想时钟，专门看 **data path 线长**。这时 Macro 已 Fixed，std cell 已按约束靠过去——再差，多半是 Macro 位置 / 朝向问题。

---

## 盯哪几个 group

| Path group | 谁连谁 | 跟 Macro 的关系 |
|------------|--------|-----------------|
| **reg2mem** | FF → SRAM/Macro 输入（addr/wdata/wen） | Macro 离写口逻辑太远，或 pin 背对 core |
| **mem2reg** | Macro 输出 → FF（rdata） | 读口逻辑没围在 Macro 旁边 |
| **mem2mem** | Macro → Macro | 有相关的两块 SRAM 被拆到对角 |
| **in2mem** | IO → Macro | Macro 和 IO/接口模块不在一侧 |

**reg2reg** 再差，优先怀疑逻辑散、拥塞、DRV；**mem 相关 group 差，才优先怀疑 Macro 摆放。**

PreCTS 经验：|WNS| ≤ 50ps 可先放；**mem 组深违例 + 违例 path 的 delay 主要是 net delay**，才动 Macro。

---

## 和总表怎么对照（预览）

| 现象 | 更可能的原因 |
|------|----------------|
| `all` WNS = `reg2mem`/`mem2reg` WNS，且较深 | Macro 离相关逻辑远，或 pin 朝外导致绕远 |
| mem 组干净，`reg2reg` TNS 很大 | Macro 大体对，问题在 std cell / 拥塞 |
| mem 组 WNS 不深但 congestion 糊在 Macro pin 侧 | 朝向或通道不够，后面 route 会把 delay 再打出来 |
| 只有某几颗 SRAM 的 path 差 | 只挪那几颗，不必整盘重摆 |

`optDesign -incr` **修不好** 这种问题：Macro 是 Fixed 的，增量优化只能插 buffer、换 cell，线还是那么长。该回 Floorplan 挪 Macro、翻 pin、加 halo/通道，再重跑 placement。

项目例（2026-09-04 placement）：`reg2mem` WNS −0.001，`in2mem` +1.128 → **当时 Memory 通路不构成摆放问题**。

打开最差 path 后怎么读名字 / delay / 版图，见：[从 path 判断 Macro 摆错](./path-judge-macro-placement.md)。

---

## 建议顺序

1. `timeDesign -preCTS` 看 Summary：mem 相关 group 的 WNS/TNS/条数  
2. `report_timing` 最差 10～20 条，分清 net delay vs cell delay  
3. 版图高亮 path，看是否跨 chip、pin 是否朝向逻辑  
4. 确认是距离/朝向问题 → 改 Macro，不要在 placement 里死磕  

Timing 只能验 **「相关逻辑有没有围在 Macro 旁边」**。朝向、通道、Poly 方向还要顺手看 congestion / density，尤其是 Macro 出 pin 那一侧。

---

## 面试速答

**Q：Place 后怎么用 timing 判断 Macro 摆得对不对？**  
> 看 `timeDesign -preCTS` 的 **reg2mem / mem2reg / mem2mem**。这些 path 线长几乎由 Floorplan 定死。最差 path 若是跨模块 + net delay 主导，回改 Macro；若 mem 组干净、只有 reg2reg 浅违例，别拆骨架。

---

## 相关文档

- [从 path 判断 Macro 摆错](./path-judge-macro-placement.md)
- [摆放与优化 Floorplan](./floorplan-place-and-opt.md)
- [Placement 后 timeDesign -preCTS（2026-09-04）](../placement/placement-timedesign-prects-0904.md)
- [WNS/TNS path group 报告分析](../2026_08_04/wns-tns-pathgroup-report-analysis.md)
- [Place 阶段要注意什么](../placement/place-stage-checklist.md)
- [T12nm：Macro 摆放](../../T12nm/floorplan/macro-placement.md)
- [`timeDesign -preCTS`](../../命令集合/timedesign-prects.md)
