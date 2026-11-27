# 阈值电压与 LVT / RVT（Multi-Vt）

> 日期：2026-09-05  
> 来源：学习问答整理  
> 阶段：库 / 综合 / P&R 功耗与时序基础

---

## 问题

阈值电压是什么？LVT、RVT（还有 HVT、SVT）分别是什么？后端怎么用？  
补充：口语说「LVT 快」，快的是什么？

---

## 一句话

**阈值电压 \(V_t\)（Vt）** = MOS 管「刚要导通」所需的栅极电压门槛。  
Foundry 做多种 Vt 的标准单元：**LVT 快但漏电大，HVT 慢但漏电小，RVT/SVT 居中** —— 这就是 **Multi-Vt**。

---

## 1. 阈值电压 \(V_t\) 是什么

对 NMOS 粗说：栅压 \(V_{GS}\) 超过 **\(V_t\)** 才形成沟道、管子导通。

| \(V_t\) 高低 | 管子表现 | 对电路 |
|--------------|----------|--------|
| **\(V_t\) 低** | 更容易开、开关更快 | delay 小，但关态漏电大 |
| **\(V_t\) 高** | 更难开、开关更慢 | delay 大，但漏电小、更省静态功耗 |

工艺上常靠 **沟道/阱掺杂** 等做出不同 \(V_t\) 的器件；同一逻辑（如 INV）可以有多种 Vt 版本，功能一样、快慢与漏电不同。

> 体效应也会让有效 \(V_t\) 升高（源衬偏置），那是另一回事，见 [55 - 体效应](../../55-mos-body-effect-入门.md)。本文说的 LVT/HVT 是 **库里故意做成的不同 \(V_{t0}\)**。

---

## 2. LVT / RVT / SVT / HVT / ULVT

口语和库命名里常见：

| 缩写 | 全称 | \(V_t\) | 速度 | 漏电（leakage） | 典型用途 |
|------|------|---------|------|-----------------|----------|
| **ULVT** | Ultra-Low Vt | 更低 | 更快 | 更大 | 极关键 path（慎用） |
| **LVT** | Low Vt | 低 | 快 | 大 | setup 紧的关键路径 |
| **RVT / SVT** | Regular / Standard Vt | 中 | 折中 | 折中 | 默认主体单元 |
| **HVT** | High Vt | 高 | 慢 | 小 | 非关键路径省漏电 |

**RVT ≈ SVT：** 很多工艺把「常规阈值」叫 **RVT（Regular）** 或 **SVT（Standard）**，含义接近，以你库手册为准。

命名里常出现在 cell 名后缀，例如 `…HVT` / `…LVT`，见 [54 - 标准单元命名](../../54-standard-cell-naming-入门.md)。

### 记忆口诀

```
LVT  = Low  = 快、费电（漏电）
HVT  = High = 慢、省电
RVT/SVT = Regular/Standard = 中间档
```

速度 vs 漏电大致：

```
速度：  ULVT > LVT > RVT/SVT > HVT
漏电：  ULVT > LVT > RVT/SVT > HVT
```

### 「LVT 快」快的是什么？

指的是 **单元传播延迟更小（开关更快）**，不是「时钟频率本身」。

| 「快」具体指 | 说明 |
|--------------|------|
| **Cell delay 更小** | 同一逻辑、相近驱动下，输入翻转到输出翻转的时间更短 |
| **管子更好开** | \(V_t\) 低 → 同样 \(V_{GS}\) 过驱更大 → 充电/放电电流更大 → 翻转更快 |
| **间接效果** | path 上各级 delay 累加更小 → setup 更容易过 → 才有机会把 **时钟开得更高** |

所以口语说「LVT 快」= **门延迟小 / 时序路径更好收**；代价是关不紧 → **漏电流大**。

和驱动强度对比：X2/X4「更快」是把管子做得更壮、更好带负载；LVT「更快」是把 **门槛电压做低**。二者常一起用，机制不同（见下节）。

---

## 3. Multi-Vt 流程（后端怎么用）

工艺交付 **多套同一功能、不同 Vt** 的 std cell（各有 `.lib` + LEF）。综合 / `place_opt` / CTS / ECO 会在时序与功耗之间做 **swap Vt**：

```
关键 path（setup 紧）  →  多用 LVT（必要时 ULVT）抢时间
非关键 / 有余量 path →  换成 HVT（或保持 RVT）降 leakage
默认 / 多数逻辑      →  RVT 或 SVT 打底
```

| 阶段 | 和 Multi-Vt 的关系 |
|------|-------------------|
| **综合** | 按约束映射 cell，可偏 LVT 或做 leakage 优化 |
| **Placement / opt** | sizing + **Vt swap** 修 setup，顺带控漏电 |
| **CTS** | 时钟 buffer/inv 常选较快档（项目常指定 CK\* LVT/RVT 列表） |
| **Signoff** | 看 timing + leakage；LVT 铺太多 → 静态功耗爆 |

面试一句话：

> **Multi-Vt = 速度与漏电的权衡：关键路径 LVT，其余 HVT/RVT。**

---

## 4. 和驱动强度别混

| | **驱动强度（X1/X2/X4 或 D1/D2…）** | **Vt（LVT/HVT…）** |
|--|-------------------------------------|---------------------|
| 改什么 | 管子宽度 / 并联，驱动能力 | 阈值电压门槛 |
| 主要影响 | 带负载能力、transition、面积 | 本征快慢、**漏电** |
| 常见操作 | upsizing / buffering | **Vt swap** |

同一逻辑可同时有：`INV_X2_LVT` vs `INV_X2_HVT` —— 驱动一样档、Vt 不同。

---

## 5. 实务注意

| 点 | 说明 |
|----|------|
| **不是越多 LVT 越好** | 时序好看，leakage / 动态也可能变差，签核功耗过不去 |
| **持有角相关** | 不同 PVT 下 LVT/HVT 差距观感不同；以各 corner `.lib` 为准 |
| **CTS 专用 cell** | 如 `CKND*` / `CKBD*`，往往也分 Vt；选库前先 `dbGet head.libCells.name …` 核对 |
| **项目 lib 配置** | 有的 flow 补 LVT 库（globals/view）；没读进 LVT 就无法 swap |

---

## 6. 面试速答

**Q：什么是阈值电压？**  
> MOS 开启所需的栅压门槛 \(V_t\)；越低越好开、越快，但关态漏电越大。

**Q：LVT 和 HVT 区别？**  
> LVT 低阈值：快、漏电大，给关键 path；HVT 高阈值：慢、漏电小，给非关键 path。

**Q：LVT「快」指什么快？**  
> 指 **cell delay / 开关更快**，不是时钟本身；路径 delay 小了，才更容易把频率做高。

**Q：RVT 是什么？**  
> Regular Vt，和 SVT 类似，中间档，常作默认主体。

**Q：什么是 Multi-Vt？**  
> 同一工艺提供多种 Vt 单元库；工具在关键路径用低 Vt、其余用高 Vt，平衡 timing 与 leakage。

---

## 相关文档

- [54 - 标准单元命名（含 HVT/LVT）](../../54-standard-cell-naming-入门.md)
- [notes · Liberty：Vt 库](../../notes/01-lib-library-guide.md)
- [55 - 体效应（另一类 Vt 变化）](../../55-mos-body-effect-入门.md)
- [CTS 命令 · 查 CKND\* 库 cell](../cts/cts-command.md)
- [todo：补充 LVT 库的设计](../todo_list/todo.md)
