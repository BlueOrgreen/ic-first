# 摆放与优化 Floorplan

> 日期：2026-09-18  
> 来源：学习问答整理  
> 阶段：Floorplan / Placement

---

## 问题

给我总结下，摆放和优化 floorplan。

---

## 一句话

> Floorplan 定骨架（谁跟谁能近），Placement 只在这个骨架里摆 std cell。**骨架不对，place 只能微调。** timing 里 mem 组和 net delay 是在给 Floorplan 打分。

---

## 两步各干什么

```
Floorplan  定 die/core、Macro、IO、halo/通道、tap
    ↓
Powerplan  建电源（改 Macro 往往要重做）
    ↓
Placement  摆 std cell，按 SDC 往相关逻辑靠
    ↓
看报告    决定是 optDesign，还是回改 Floorplan
```

| | Floorplan | Placement |
|--|-----------|-----------|
| 动什么 | Die 大小、Macro 位置/朝向、通道、IO | std cell |
| Macro | **Fixed**，你手摆 | 基本不动 |
| 优化手段 | 挪、翻、加宽通道、改利用率 | sizing、插 buffer、拉近 cell |

---

## 怎么摆（Floorplan）

课件三条，加上「跟谁近」：

1. **Macro 靠边** — 中间留给 std cell 和走线  
2. **pin 朝 core** — 信号从里进出，不要朝墙  
3. **Poly 方向一致** — 少 DRC / 工艺风险  
4. **同一模块成组** — IFU 的 SRAM 跟 IFU，DCU 的跟 DCU（Module Highlight 对颜色）  
5. **先留通道再摆死** — Halo / blockage Floorplan 当时就加，别等 place 完再挖  

Innovus：**Floorplan → ToolBox** 推边、对齐定距、翻转。摆完 `saveFPlan` / `defOut`。

---

## 怎么验收（Place 之后）

```tcl
timeDesign -preCTS -idealClock -pathReports -drvReports -slackReports -numPaths 50 -prefix preCTS -outDir ../report/preCTS
reportCongestion -overflow -hotSpot
```

同时看四件事：

| 看什么 | 用来判 |
|--------|--------|
| **mem 相关 WNS**（reg2mem / mem2reg / mem2mem） | Macro 跟没跟对逻辑岛 |
| **reg2reg WNS/TNS** | std cell 散不散、逻辑锥深不深 |
| **DRV**（max_tran / max_cap 硬指标） | 线是否过长、驱动够不够 |
| **congestion / density** | 通道够不够、夹缝有没有塞死 |

PreCTS 时钟是理想的，**hold、版图 DRC 不是这轮主验收。** Setup 经验：|WNS| ≤ 50ps 可先放；mem 组深违例才动 Macro。

怎么从单条 path 判断摆错，见：[从 path 判断 Macro 摆错](./path-judge-macro-placement.md)。

---

## 怎么优化 Floorplan（迭代）

按报告对症，不要一律 `optDesign`：

| 现象 | 改 Floorplan | 留在 Placement |
|------|----------------|----------------|
| mem 组深 WNS + 长 net | 挪 Macro 靠近对应逻辑，翻 pin | — |
| 两块相关 SRAM 对角 | 成组靠边重排 | — |
| pin 侧 congestion / 线绕一圈 | 翻转 Macro、加宽通道、改 halo | — |
| 夹缝 hotspot、overflow 高 | 拉开 Macro、加 blockage、必要时加大 die | 降密度、congEffort |
| mem 组干净，reg2reg 浅违例一大片 | 不动 Macro | `optDesign -preCTS` / sizing |
| max_tran 在 macro↔IO 长线上 | 缩短距离、加通道 | 插 buffer 只是补丁 |

改完 Macro：**halo 跟着走 → 常要重做 Powerplan → 重跑 place**。place 里增量优化修不好 Fixed Macro 的距离。

---

## 收工顺序

1. 按模块高亮，Macro 靠边、成组、pin 朝内，加 halo/通道  
2. Powerplan → `place_opt_design`  
3. `timeDesign -preCTS` + congestion/density  
4. mem 组 + 长 net + 飞线 → **回 Floorplan**  
5. 只有 reg2reg / 浅 setup / 少量 DRV → **optDesign，别拆骨架**

---

## 面试速答

**Q：Floorplan 怎么摆、怎么优化？**  
> 靠边、pin 朝内、Poly 一致、同模块成组、先加通道。Place 后用 mem 相关 timing 和拥塞打分：长 net / 飞线就回改 Macro；只有 reg2reg 浅违例就 `optDesign`，不要拆骨架。

---

## 相关文档

- [Place 后用 timing 验 Macro 摆放](./placement-timing-check-macro.md)
- [从 path 判断 Macro 摆错](./path-judge-macro-placement.md)
- [Floorplan 要做哪些事情](../floorplan/floorplan-tasks.md)
- [T12nm：Macro 摆放](../../T12nm/floorplan/macro-placement.md)
- [Place 阶段要注意什么](../placement/place-stage-checklist.md)
- [`place_opt_design` 做了哪些事情](../placement/place-opt-design.md)
- [Placement 后的 Setup / DRV](../placement/placement-drv-max-tran-cap.md)
