# 10 - Congestion：什么时候看，为何 Route 后不再（主）看

> 面试向 · 配合 [Early Global Router](../吾爱ic知识笔记/2026_07_18/early-global-router.md)、[Summary Report：DRV/Density/Overflow](../吾爱ic知识笔记/2026_07_16/summary-report-drv-density-overflow.md)

[← 面试汇总目录](./README.md) | [返回文档索引](../README.md)

---

## 题目 / 常问题法

1. **Congestion 什么时候会去看？**
2. **为什么说 Route 之后不再看 Congestion？**

一句话答案（可背）：

> **Congestion 是布线前的「通不通」预警；Route 之后看结果（DRC/时序），所以流程上常说之后不再（主）看 Congestion。**

---

## 考查点

- 分清 **预警指标（congestion/overflow）** 与 **结果指标（DRC、unroute、timing）**
- 知道 **Placement（eGR）+ Global Route** 是盯拥塞的主窗口
- 能解释「Route 后不看」是 **验收重心转移**，不是概念消失

---

## 解答 1：什么时候看 Congestion

**Congestion（拥塞）** = 某区域绕线 **需求（Demand）相对供给（Capacity）** 是否过载（常用 H/V Overflow、congestion map）。

| 阶段 | 看什么 | 为何看 |
|------|--------|--------|
| **Floorplan / Powerplan 后** | 通道、macro 间距、stripe 占层 | 骨架或 PG 先占死高层 → 后面必堵 |
| **Placement / place_opt 中、后** | density + **eGR overflow（H/V）**、map | **最早、最该认真看**；这时改摆放/padding 成本低 |
| **CTS / CCOpt 后** | 再跑 eGR / congestion | 大量 clock buffer 可能局部突堵 |
| **Global Route** | Gcell Demand vs Capacity、overflow | **正式**拥塞分析主战场 |
| **Detail Route / S&R / ECO 后** | 多在布不通或大改后复查 | 已堵会死成 unroute/DRC；ECO 插 cell 可能再堵 |

```
Floorplan / Powerplan  →  别把通道和金属层先堵死
        ↓
Placement（+ eGR）     →  ★ 最早、最该认真看
        ↓
CTS                    →  再看一眼
        ↓
Global Route           →  ★ 正式拥塞分析
        ↓
Detail / ECO           →  盯局部堵点 / 布不通时回头查
```

Lab 常见门槛：**Placement 后 overflow 尽量 ≤1%（H/V）**。

---

## 解答 2：为什么说 Route 之后不再（主）看 Congestion

要理解成：**Detail Route 成功之后，日常验收不再以 Congestion map / Overflow 当主指标**——不是永远不许打开 congestion 图。

### 角色变了

| 阶段 | Congestion 的角色 |
|------|-------------------|
| **Placement / eGR / Global Route** | **预测**：会不会绕得通 |
| **Detail Route 做完且布通** | 预测已兑现成 **真实金属结果** |

布通之后，「会不会堵」已经变成：

| 结果 | 你实际看到的 |
|------|----------------|
| 绕通了 | 可能绕远 → 伤 **timing**；拥塞数字本身意义变小 |
| 没绕通 | 直接是 **unroute / open、DRC、short** |

因此 Route 后签核重心转为：

**DRC、connectivity、antenna、setup/hold、DRV、SI**

### 「不再看」真正的意思

```
Route 前：Congestion = 预警仪表（早改 floorplan/placement）
Route 后：以 DRC / 时序等结果仪表为主
         （overflow 报告往往过时；布不通时才回头查拥塞根因）
```

- **不是** Route 后 congestion 概念消失  
- **是** 成功 detail route 后，再纠结「overflow 0.x%」意义不大；该修的是 **违例和时序**

### Route 后仍可能看一眼的情况

- Detail Route **布不完**、大量 unfinished net  
- ECO / 插大量 buffer、shield、widen 后担心局部再堵  
- 解释「为何绕远导致 timing 变差」时回溯堵点  

---

## 面试口述模板（30 秒）

> Congestion 主要在 Placement 用 eGR、以及 Global Route 阶段看，用来判断绕线资源够不够。  
> Detail Route 布通以后，拥塞已经反映成 DRC、是否布通和时序，所以验收以这些结果为主，一般就不再把 Congestion 当主监控项。  
> 若布不通或做完大 ECO，才会再回头看局部拥塞。

---

## 相关笔记

- [Early Global Router](../吾爱ic知识笔记/2026_07_18/early-global-router.md)
- [Summary Report：DRV / Density / Overflow](../吾爱ic知识笔记/2026_07_16/summary-report-drv-density-overflow.md)
- [03 - PnR 物理概念（含 Congestion）](./03-pnr-physical-concepts-die-to-stripe.md)
- [Route 章节（course）](../吾爱ic知识笔记/2026_08_08/course.md)
