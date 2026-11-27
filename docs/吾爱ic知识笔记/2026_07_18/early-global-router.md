# Early Global Router（eGR）是做什么的

> 日期：2026-07-18  
> 来源：学习问答整理

---

## 问题

Running the Early Global Router 这个阶段是做什么的？

---

## 解答

**Early Global Router（eGR）** 是 Placement / CTS / opt 等阶段里跑的一次 **「试绕线」**，不是最终 Detail Route。

目标：**在正式布线前，快速估算当前布局能不能绕得通**，并给出 congestion / overflow / 线长等反馈。

---

## 1. 它在干什么

工具把设计切成很多 **Gcell（GRC）**，然后对每条 net 做粗粒度路径规划：

```
每个 Gcell：
  Capacity = 可用 track 数
  Demand   = 预计要经过的线数
  Overflow = Demand − Capacity
```

eGR 会：

| 做 | 不做 |
|----|------|
| 把 net 分到大致的金属层和 Gcell 路径 | 不画真正的 metal 几何形状 |
| 估 congestion / overflow（H/V） | 不解决 DRC（线宽、间距等） |
| 给 placer / CCOpt 反馈「哪里堵」 | 不负责 legalize cell |

培训笔记里的说法：

> Early Global Route = placement、CTS 等阶段的**虚拟绕线**；正式 Global Route 才是正式全局布线。

---

## 2. 为什么要「Early」

正式 Route 很慢。若等到 `routeDesign` 才发现堵死，前面 Placement/CTS 白做了。

所以在 Placement / `place_opt_design` / `ccopt_design` 里穿插 eGR：

```
摆完 / 插完 clock cell
    ↓
Running the Early Global Router   ← 快速试绕
    ↓
报 Overflow（如 0.01% H / 0.00% V）
    ↓
工具据此优化 congestion / timing，或你据此改 floorplan
```

CTS/CCOpt log 里常见：

```
Overflow after Early Global Route: 17.89% H + 22.30% V
```

那就是 eGR 在警告：**当前布局横向/纵向资源严重不够**。

---

## 3. 和几类「Route」的区别

| 阶段 | 名称 | 作用 |
|------|------|------|
| Placement / CTS / opt 中 | **Early Global Route（eGR）** | 虚拟试绕，估 congestion |
| Route 正式阶段前半 | **Global Route（GR）** | 正式全局路径规划 |
| Route 后半 | **Detail Route** | 真正画金属、打 via、清 DRC |

口诀：

> **eGR = 天气预报；GR = 定航线；Detail Route = 真的修路。**

---

## 4. 你在 log 里会看到什么

典型输出：

- `Running the Early Global Router`
- `Overflow after Early Global Route: x% H + y% V`
- 有时还有各层 wire length、clock nets wire length

怎么读：

| Overflow | 含义 |
|----------|------|
| **< 1.5%** | 大概率可绕通 |
| **几 %～十几 %** | 有风险，看 congestion map |
| **> 15～20%** | 严重，往往要回退改 floorplan / density / halo |

---

## 5. 和当前流程的关系

| 阶段 | eGR 的作用 |
|------|------------|
| **Placement** | `place_opt_design` 里边摆边看堵不堵 |
| **CTS / CCOpt** | 插大量 clock buffer 后估时钟线 + 信号线拥塞 |
| **Powerplan** | stripe 占 track → eGR overflow 容易变差 |

所以看到 `Running the Early Global Router`，记住：**工具在问「按现在的摆法，线还绕得通吗？」**，不是在做最终布线。

---

## 面试一句话

> Early Global Router 是 Placement/CTS 阶段的虚拟试绕线，按 Gcell 估算 Demand vs Capacity，输出 H/V Overflow，用来预警 congestion；真正画金属是后面的 Global Route / Detail Route。

---

## 延伸阅读

- [Summary Report：DRV / Density / Overflow](../2026_07_16/summary-report-drv-density-overflow.md)
- [CTS SEGV 排查 · eGR overflow](../排查记录/cts-ccopt-segv-placedb-legalize.md)
- [培训笔记（二）§8 GRC / §9 Global Routing](../2026_07_10/two-2026-07-10.md)
- [51 - 后端术语速查 · Congestion / Overflow](../../51-backend-glossary-入门.md)
- [03 - PnR 物理概念 · Congestion](../../面试汇总/03-pnr-physical-concepts-die-to-stripe.md)
