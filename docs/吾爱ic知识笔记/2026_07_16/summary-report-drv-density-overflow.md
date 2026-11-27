# Summary Report：DRV / Density / Routing Overflow

> 日期：2026-07-16  
> 来源：学习问答整理

---

## 问题

解析 P&R Summary Report 截图中的内容和涉及的基础概念。

---

## 现象截图

![P&R Summary Report：DRV 表、Density、Routing Overflow](./images/summary-report-drv-density-overflow.png)

| 项 | 内容 |
|----|------|
| 报告类型 | Placement / CTS / opt 后的 **Summary Report** |
| **DRV** | max_cap、max_tran、max_fanout、max_length 违例统计 |
| **Density** | **49.748%**（整体 cell density） |
| **Routing Overflow** | **0.01% H**，**0.00% V** |
| 突出项 | max_fanout Real **135** 条，Worst Vio **-56** |

---

## 解答概要

这是 P&R 工具（Innovus 等）在 **Placement 或 CTS 后** 常见的汇总报告，用来快速判断设计「健不健康」：

```
Placement / CTS / opt 做完
        ↓
   Summary Report
        ├── DRV（电气设计规则）
        ├── Density（摆放密度）
        └── Routing Overflow（绕线拥塞）
```

---

## 1. DRV（Design Rule Violations）

**DRV** = **电气设计规则违例**（不是版图 Calibre DRC），检查的是时序/电气约束有没有超标。

| 类型 | 含义 | SDC 约束 | 超标后果 |
|------|------|----------|----------|
| **max_cap** | net 负载电容超过驱动上限 | `set_max_capacitance` | delay 变大、波形变钝 |
| **max_tran** | 信号翻转时间（slew）太慢 | `set_max_transition` | 查表不准、SI 变差、时序 margin 缩小 |
| **max_fanout** | 一个输出 pin 驱动负载太多 | `set_max_fanout` | 综合/CTS 会插 buffer 或换更大驱动 |
| **max_length** | 单条 net 线长超过上限 | `set_max_length`（若有） | R/C 过大，delay 变大 |

### 表格列怎么读

| 列 | 含义 |
|----|------|
| **Real / Nr nets(terms)** | **当前需要处理**的违例 net（及 pin）数量 |
| **Real / Worst Vio** | 最严重违例超了多少（负值 = 超标） |
| **Total / Nr nets(terms)** | 被检查的总 net 数（含可能豁免的） |

### 本图解读

- **max_fanout**：Real **135** 条，Worst Vio **-56** → 最差 net fanout 超标 56，常见于 **时钟/高扇出 net**，CTS 前后要重点看。
- **max_cap / max_tran**：也有 Real 违例 → 部分 net 的负载或边沿还没收敛。

**和时序的关系：** DRV 不直接等于 setup/hold 违例，但 cap/tran 过大 → delay 变大 → 容易连带 timing 变差。

详见 [Transition / Cap / Fanout 基础概念](../2026_07_10/timing-constraint-transition-cap-fanout.md)。

---

## 2. Density（整体密度值）

```
Density: 49.748%
```

**含义：** Core 区域里，标准单元（+ macro）占可用面积的百分比，也叫 **Utilization / Cell Density**。

| 密度 | 大致判断 |
|------|----------|
| **~50%**（本图） | 中等，偏健康，还有空间给绕线和后续插 buffer |
| **60%–80%** | 常见目标区间，要盯 congestion |
| **>80%** | 很挤，绕线/CTS 插 buffer 压力大 |

Placement 目标之一就是让 **Cell Density 合理**——太挤 → overflow 涨；太松 → die 浪费。

和 Powerplan 的关系：stripe 占金属层，有效绕线资源变少；density 高时再叠密电源网，overflow 更容易上去。

---

## 3. Routing Overflow（overflow 大小）

```
Routing Overflow: 0.01% H and 0.00% V
```

**含义：** 全局绕线估算里，**需求 track 数 − 可用 track 数** 超出的比例。

| 符号 | 含义 |
|------|------|
| **H** | 水平方向 track 拥塞 |
| **V** | 垂直方向 track 拥塞 |
| **Overflow** | `Demand − Capacity`，分方向统计 |

本图：**H 0.01%、V 0.00%** → 几乎无拥塞，设计 **很好绕**。

术语速查：

> **Overflow = Demand − Capacity**。一般 **Overflow 在 1.5% 内** 大概率可绕通。

对比 [CTS SEGV 排查记录](../排查记录/cts-ccopt-segv-placedb-legalize.md) 中的 eGR overflow（**17–22%**）——那是严重拥塞；本图说明 floorplan/placement 阶段 **绕线资源充足**。

### 和 Congestion / Gcell 的关系

- 工具把设计切成 **Gcell（GRC）**，按每格资源和需求估能不能绕通  
- **Overflow** 是全局汇总数字；**Congestion Map** 是局部热点图  
- Placement / CTS 里的 **Early Global Route（eGR）** 也会报 overflow，用来预警

---

## 4. 三块指标怎么一起看

| 指标 | 本图数值 | 解读 |
|------|----------|------|
| **DRV** | max_fanout 135，worst -56 | 电气约束**没收敛**，尤其高扇出 net |
| **Density** | 49.7% | 面积利用**适中**，还有余量 |
| **Overflow** | 0.01% H / 0.00% V | 绕线资源**充足** |

组合结论：

- **能绕线**（overflow 极低）  
- **不算挤**（density ~50%）  
- **电气规则还没过关**（DRV 尤其 fanout）→ 下一步靠 **optDesign / 插 buffer / CTS 优化** 修，而不是先改 floorplan

---

## 5. 和流程阶段的对应

| 阶段 | 典型关注点 |
|------|------------|
| **Post-Placement** | density、overflow、初步 DRV |
| **Post-CTS** | fanout/tran 常增多（真实时钟树） |
| **Post-Route** | DRV + timing + 物理 DRC |

| 问题 | 常见修法 |
|------|----------|
| max_fanout 高 | CTS 插 buffer、限制 clock fanout、`set_max_fanout` |
| max_tran / max_cap | 插 buffer、NDR、缩短线长 |
| overflow 高 | 降 density、加大 halo/channel、减 stripe 密度 |
| density 过高 | 扩大 die、降 utilization |

---

## 6. 面试速记

> **DRV** 看电气约束（cap/tran/fanout/length）；**Density** 看摆得挤不挤；**Overflow** 看线绕不绕得通。三者独立但相关：density 高 → overflow 易涨；fanout 大 → cap/tran 易超标。

---

## 延伸阅读

- [Transition / Cap / Fanout 基础概念](../2026_07_10/timing-constraint-transition-cap-fanout.md)
- [51 - 后端术语速查 · Congestion / Overflow](../../51-backend-glossary-入门.md)
- [03 - PnR 物理概念 · Congestion](../../面试汇总/03-pnr-physical-concepts-die-to-stripe.md)
- [吾爱 IC 培训笔记（三）§5 Placement](../2026_07_13/three-2026-07-13.md)
- [Floorplan / Powerplan 任务清单](../floorplan/floorplan-tasks.md)
