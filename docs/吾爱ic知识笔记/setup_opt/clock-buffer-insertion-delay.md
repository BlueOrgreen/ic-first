# Clock Buffer 与正 Skew、`insertion_delay`

> 日期：2026-09-08  
> 来源：学习问答整理  
> 阶段：CTS / postCTS / Clock ECO  
> 关联：[Useful Skew 利 Setup](./useful-skew-setup.md)、[修复 Setup Violation](./fix-setup-violation.md)

---

## 问题

1. 是不是插 clock buffer，就能做正 skew？  
2. `insertion_delay` 是什么？

---

## 一句话

> 1. **不一定。** 插 clock buffer 只是加该枝 latency；正 skew 要看加在 **launch 还是 capture**。  
> 2. **`insertion_delay -pin`** = 引导 CCOpt 对某个 sink **做短/做长** 多少；与整树的 `target_insertion_delay` 不同。

---

## 1. 插 clock buffer ≠ 自动正 skew

正 skew（利于 setup）：

```
Skew ≈ T_capture − T_launch  > 0
→ Capture 相对 Launch 更晚，或 Launch 相对 Capture 更早
```

插 clock buffer = 在时钟路径上多一级 → **该枝 latency ↑**。

| 你把 buffer 插在哪 | Latency 变化 | 对这条 path 的 skew | 对 setup |
|--------------------|--------------|---------------------|----------|
| **Capture** 枝 | `T_capture` ↑ | 正 skew ↑ | **有利** |
| **Launch** 枝 | `T_launch` ↑ | 正 skew ↓（甚至负） | **不利** |
| **公共路径**（两边共用） | 两边一起晚 | skew 几乎不变 | setup 基本不变 |

要点：

- 想正 skew 利 setup：常见是 **capture 多 delay**，或 **launch 少 delay（减 buffer / 做短）**
- 只说「插 clock buffer」而不说插哪边 → **方向可能完全反了**
- 同一个 FF 既当 launch 又当 capture：给它加 buffer 会 **一条变好、另一条变差**

与 useful skew 总览：[Useful Skew：故意调 Skew 利 Setup](./useful-skew-setup.md)。

---

## 2. `insertion_delay` 是什么

先分清两个词：

| 概念 | 含义 |
|------|------|
| **Insertion delay（物理量）** | 时钟从根到某个 sink 走了多久 = **latency** |
| **`set_ccopt_property insertion_delay … -pin`** | 给 **某一个 pin** 的引导属性，告诉 CCOpt 平衡时对这个脚 **做短还是做长** |

```
时钟根 ●───buf───buf───● FF/Macro CLK
      └──── insertion delay（latency）────┘
```

### 和 `target_insertion_delay` 的区别

| | `target_insertion_delay` | `insertion_delay -pin` |
|--|--------------------------|-------------------------|
| 范围 | **整棵树 / skew group** | **单个 sink pin** |
| 作用 | 树大概建多深（全局目标） | 这个脚相对别人怎么对齐 |
| 典型用途 | 对齐 preCTS 的 latency 假设 | Memory CLK、特殊 sink、useful skew 式微调 |

```tcl
# 整树目标深度（示例）
set_ccopt_property target_insertion_delay 0.5

# 只对某一个 Memory CLK（示例）
set_ccopt_property insertion_delay 0.1 -pin u_xxx/u_bank0/CLK
```

### 课件口径（正数 / 负数）

| `insertion_delay` 取值 | 平衡时大致效果 |
|------------------------|----------------|
| **正数**（如 `0.1` = +100ps） | 到该脚的树 **做短 ~100ps** → 时钟 **更早到** |
| **负数**（如 `-0.1`） | 到该脚的树 **做长 ~100ps** → 时钟 **更晚到** |

注意：这里的「正数」**不是**「多插 100ps buffer」，而是属性语义：**希望相对别人短 100ps**。工具会少插 / 调分支来逼近。

### 和 useful skew / 正 skew 怎么对上

对某条 setup path：

| 目标 | 对 launch / capture 脚可怎么设 |
|------|--------------------------------|
| Launch 更早（正 skew↑） | launch 脚 `insertion_delay` **正数**（做短） |
| Capture 更晚（正 skew↑） | capture 脚 `insertion_delay` **负数**（做长） |

或不用属性、直接 ECO：capture 枝加 clock buf、launch 枝减级数——效果同类，只是手段不同。

---

## 面试速答

**Q：插 clock buffer 就能正 skew 吗？insertion_delay 是什么？**  
> 插 buffer 只加该枝 latency；插在 capture 才倾向正 skew 利 setup，插在 launch 反而伤 setup。`insertion_delay -pin` 按脚引导：正数做短、负数做长；`target_insertion_delay` 才是整树深度目标。

---

## 相关文档

- [Useful Skew：怎么故意调 Skew 利 Setup](./useful-skew-setup.md)
- [修复 Setup Violation 的方法](./fix-setup-violation.md)
- [cts-command：insertion_delay vs target_insertion_delay](../cts/cts-command.md)
- [缩短 Launch Clock 修 Setup](../pt/setup-shorten-launch-clock.md)
- [面试：Target Insertion Delay ≠ Max Transition](../../面试汇总/16-cts-insertion-delay-vs-transition.md)
