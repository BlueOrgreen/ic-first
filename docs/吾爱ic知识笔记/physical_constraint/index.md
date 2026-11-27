# Physical Constraint

物理约束：限制/引导 **摆放与布线** 的规则（相对 timing constraint 管时序）。

- Placement Blockage
- Routing Blockage
- Region/Fence/Guide
- Tech LEF（Design Rule）
- **Routing Layer Constraint**
- Routing Mode Constraint（Congestion）

---

## Placement 阶段为什么要做 Routing Layer Constraint

### 一句话

**Routing Layer Constraint** 规定信号（有时含 clock）**允许走哪些金属层**；Placement 阶段就要设，是因为摆单元时工具已在做 **拥塞预估（early global route）**——可用层数/层范围会直接影响「这儿能不能摆密、会不会堵死」。

### 它约束什么

| 典型设定 | 作用 |
|----------|------|
| 可用层范围（如 M2–M6） | 信号只在这些层走线 |
| 排除某层（如不用 M1 走信号） | M1 留给 rail / 短跳线等 |
| Preferred top/bottom layer | 优先用哪些层（常配合 clock / NDR） |

（Innovus 里常见于 `set_route` / exclude layer、route type 的 preferred layer 等；属 **物理约束**，不是 SDC 时序约束。）

### 为什么要在 Placement 就设（而不是等 Route）

```
Placement
  ├─ 摆 std cell
  └─ 同时估 congestion（early GR）← 按「当前允许的 routing layer」算轨道供需
        ↓
层约束错 / 设晚了 → 摆完看起来 density 还行，一布线才发现层不够用、overflow 爆
```

| 原因 | 说明 |
|------|------|
| **1. 拥塞模型依赖层资源** | 层越多、可用 track 越多；限制层 = 有效布线资源变少，同样摆法更容易堵 |
| **2. 引导单元分布** | 工具知道某些区域/设计只能用有限层时，会倾向拉开或避开通道过窄处 |
| **3. 和 Powerplan 一致** | 高层常被 PG stripe 占用；信号层约束要和电源规划匹配，避免 placement 按「满层可布」乐观估计 |
| **4. 与后续 Route/CTS 一致** | Placement 按错误层假设优化，CTS/Route 再改层约束，等于前面 congestion/timing 白估 |

### 和其它物理约束的关系

| 约束 | 管什么 |
|------|--------|
| **Routing Blockage** | 某区域 **禁止布线**（或禁某些层） |
| **Routing Layer Constraint** | 全局/按类型规定 **能用哪些层** |
| **Routing Mode（Congestion）** | 布线/拥塞优化的努力程度与策略 |
| **Placement Blockage** | 某区域 **禁止或限制摆 cell** |

层约束收紧 → 等效布线资源↓ → 往往要更严的 blockage/更低 density，或更高 `congEffort`。

### 不做会怎样

- Placement 报告 overflow 很低，一 Route 才大面积 congestion  
- 关键 net 被挤到不该用的层，antenna / via 爆炸 / 时序变差  
- Clock 与 signal 抢层，CTS 质量差  

### 小结

> **Placement 不只“摆格子”，还按可布线资源预判拥塞。**  
> 提前设 **Routing Layer Constraint**，让 early GR 与真实可走层一致，摆放结果才和后续 Route 对得上。
