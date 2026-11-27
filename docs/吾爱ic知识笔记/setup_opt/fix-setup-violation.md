# 修复 Setup Violation 的方法

> 日期：2026-09-08  
> 来源：学习问答整理  
> 阶段：Placement / CTS / Route / ECO / PT

---

## 问题

修复 setup violation 的方法有哪些？

---

## 一句话

> Setup 违例 = 数据来得太晚（arrival 太大或 required 太紧）。先分清是 **data 太慢、clock skew、DRV、约束假违例**，再按阶段用 sizing / 插 buffer / 改摆放布线 / useful skew / 改时钟或 RTL。

---

## Setup 在修什么

```
Slack = Required − Arrival
Setup 违例：Slack < 0  →  Arrival 太大 或  Required 太小
```

常见根因：

| 根因 | 直觉 |
|------|------|
| Data path 太长 / 太慢 | cell delay、net delay、绕路 detour |
| Launch 时钟偏晚 / Capture 偏早 | skew 不利 setup |
| Transition 钝（DRV） | 边沿钝 → 下一级 delay 变差 |
| 约束/伪路径 | 假违例，不该硬修物理 |

先看 WNS/TNS → path group → 单条 `report_timing`，再动手。

---

## 修复方法（按手段）

### 1. Data path（最常用）

| 方法 | 做什么 |
|------|--------|
| **Upsize / 换 LVT** | 单元更快（面积、漏电↑） |
| **插 buffer / 重缓冲** | 切长线、改善驱动与 transition（为何能加快 data 见 [加 Buffer 怎么加快 Data](./buffer-speedup-data.md)） |
| **逻辑优化** | 少级数、重综合（或 RTL pipeline） |
| **靠近摆放** | 缩短关键 net；Region/Guide 聚模块 |
| **改善布线** | 少 detour、NDR、适当走高层减 RC |

### 2. Clock 侧

| 方法 | 做什么 |
|------|--------|
| **Useful skew** | 故意调 skew：利于 setup 的一边 skew（详解见 [Useful Skew 利 Setup](./useful-skew-setup.md)；buffer/`insertion_delay` 见 [专篇](./clock-buffer-insertion-delay.md)） |
| **缩短 launch clock** | launch 更早到 → 数据更早发（先确认该 FF 当 capture 时还有 margin） |
| **加长 capture clock** | capture 更晚采（同样要看别的 path） |
| **Clock ECO** | 调树、减多余级数 |

### 3. DRV / 物理环境

| 方法 | 做什么 |
|------|--------|
| 修 **max_tran / max_cap / fanout** | 边沿变陡，间接改善 setup |
| 降 **congestion** | 少绕路 → net delay↓ |
| 改善 **IR Drop** | 电压够 → cell 不拖慢 |

### 4. 约束 / 架构（先怀疑再改）

| 方法 | 做什么 |
|------|--------|
| 查 false path / multicycle | 假违例别硬插 buffer |
| `set_input/output_delay` 是否合理 | 尤其 in2reg / reg2out |
| 降频、加 pipeline | 架构级（不总可行） |

---

## 按阶段怎么用工具

| 阶段 | 常见动作 |
|------|----------|
| **Placement / preCTS** | `place_opt_design`、`optDesign -preCTS`；sizing / buffer / 调摆放 |
| **postCTS** | `optDesign -postCTS -setup`；useful skew / 调时钟 |
| **postRoute / ECO** | `optDesign -postRoute`；DMSA `fix_eco_timing -type setup`；手工 size / buffer / clock ECO |
| **PT 签核** | 对照 SPEF；回 Innovus 改 net/NDR 或改时钟路径 |

经验顺序（与 DMSA 脚本一致）：**先 setup，再 DRV，hold 最后**（修 hold 插 delay 会吃 setup）。

---

## 实操口诀

```
1. 真违例？约束/伪路径？
2. 慢在 cell 还是 net？DRV 钝不钝？
3. Data 修：size / Vt / buffer / 摆近 / 布好
4. Clock 修：useful skew / 短 launch / 长 capture（小心副作用）
5. 重跑 timing，看 WNS/TNS，别只修一条却炸一片
```

---

## 面试速答

**Q：怎么修 setup violation？**  
> Setup = 数据太晚。先分析 path，再：加快 data（size、LVT、buffer、摆近、少绕线）、调 clock（useful skew / 短 launch）、先修 DRV；约束问题先改 SDC。Hold 与 setup 对打，setup 优先收敛。

---

## 相关文档

- [加 Buffer 怎么加快 Data Path](./buffer-speedup-data.md)（Data 手段深挖）
- [Useful Skew：怎么故意调 Skew 利 Setup](./useful-skew-setup.md)（Clock 手段深挖）
- [Clock Buffer 与 insertion_delay](./clock-buffer-insertion-delay.md)（正 skew 方向 + 属性口径）
- [缩短 Launch Clock 修 Setup](../pt/setup-shorten-launch-clock.md)
- [PT：constraint→timing→NDR](../pt/pt-command.md)
- [DMSA ECO：修 setup](../eco/dmsa-eco-flow.md)
- [`place_opt_design`](../placement/place-opt-design.md)
- [Placement 修 timing 思路](../placement/placement-task.md)
- [Timing 分析与问题 Path](../../面试汇总/06-timing-analysis-problematic-paths.md)
