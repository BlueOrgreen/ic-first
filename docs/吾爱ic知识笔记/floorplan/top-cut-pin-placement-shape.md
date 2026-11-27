# Floorplan：「pin 摆好和形状确定是顶层切好的」是什么意思

> 日期：2026-07-21  
> 来源：学习问答整理

---

## 问题

培训/笔记里常说：

> Floorplan 阶段，pin 摆好和形状的确定是顶层切好的。

这句话是什么意思？和普通单 block Floorplan 有什么区别？

---

## 解答

这句话说的是 **层次化后端（Hierarchical P&R / 顶层切块）** 里的接口分工，不是说「标准单元上的 cell pin 在 Floorplan 里随便摆」。

一句话：

> **子 block 边界上的接口（位置 + 物理形状）由顶层 partition / top Floorplan 定死；子模块做内部 Floorplan 时一般照单全收，不能自己另起一套。**

---

## 1. 先拆开读这句话

| 片段 | 实际含义 |
|------|----------|
| **顶层切好的** | Chip 在 **top（顶层）** 做 partition：把整颗芯片切成若干 **block**，并定好每个 block 的边界与接口 |
| **pin 摆好** | 每个 block 边界上 **IO port / terminal 的位置**（哪一边、坐标、顺序）已由顶层定死 |
| **形状的确定** | 这些接口的 **物理形态** 已定：金属层、宽度、几何形状、是否 bump/pad 等 |
| **Floorplan 阶段** | 这些事发生在 **顶层 Floorplan / 切块** 时，不是各 block 后期随意改 |

口语里常把 block 边界的 **Port + Terminal** 也叫 pin。更严谨：

| 说法 | 对应概念 |
|------|----------|
| **摆好** | Port 位置 + Terminal 落点 |
| **形状** | Terminal / 边界 pin 的 metal shape（层、几何） |

延伸：[Port / Pin / Net 基本概念](../2026_07_21/port-pin-net-basics.md)、[38 - Port / Terminal / Pin](../../38-port-terminal-pin-入门.md)

---

## 2. 为什么要「顶层切好」

层次化流程里，顶层要保证：

- block 与 block、block 与 pad/IO 拼 chip 时 **对齐、可布**
- 接口时序预算、通道、电源能 **自上而下分配**
- 各 block 并行实现后能 **接得回去**

若每个 block 自己改边界 pin 的位置或形状 → 顶层集成对不齐、连不上、通道挤爆。

```
Top Floorplan（切块 / Partition）
  ├─ 定 block 形状与面积
  ├─ 定 block 边界 pin 位置     ← 「pin 摆好」
  └─ 定 pin 层 / 宽 / 形状       ← 「形状确定」
           ↓ 下发为约束（如 DEF / pin 约束 / budget）
各 Block 内部 Floorplan → Place → CTS → Route
  （内部可优化；边界 pin 通常固定不动）
           ↓
Top 集成：按已定接口拼回整 chip
```

---

## 3. 和「单 block / flat」Floorplan 的差别

| 场景 | 边界 pin 谁定 |
|------|----------------|
| **Flat / 单 block** | 本 block 自己做 IO Port 摆放（见 [Floorplan 要做哪些事](./floorplan-tasks.md)） |
| **Hierarchical（本题）** | **顶层切块时已定**；子 block Floorplan **继承**，一般不当作「自己重新规划」的自由度 |

所以笔记强调「是顶层切好的」——提醒你：子模块工程师看到的边界 pin，很多是 **上游约束**，不是本阶段的自由设计变量。

---

## 4. 子模块 Floorplan 还做什么

边界 pin 固定后，子模块仍然要做内部骨架，例如：

- Die / Core 相对本 block 边界的用法（受顶层给定边界约束）
- Macro / Memory 摆放与朝向
- Halo / Blockage / 通道
- 与已固定边界 pin 对齐的内部走线走廊规划
- （衔接）Powerplan：ring / stripe 等

边界接口：**位置与形状顶层已切好**；内部：**本 block 负责收敛**。

---

## 5. 面试 / 复习一句话

| 问 | 答 |
|----|----|
| 「pin 顶层切好」指什么？ | 层次化设计里，子 block 边界 IO 的 **位置和物理形状** 由 top partition 定 |
| 子 block 能改吗？ | 原则上 **不改**；改了顶层拼不回去 |
| 和 cell pin 一回事吗？ | **不是**。这里说的是 **block 边界接口**，不是 INV/DFF 的 A/ZN 那种 cell pin |

---

## 延伸阅读

- [Floorplan 要做哪些事情](./floorplan-tasks.md)
- [init_design 输入输出](./init-design-输入输出.md)
- [Port / Pin / Net 基本概念](../2026_07_21/port-pin-net-basics.md)
- [16 - Floorplan 入门](../../16-floorplan-入门.md)
- [17 - IO Position 入门](../../17-io-position-入门.md)
- [38 - Port / Terminal / Pin](../../38-port-terminal-pin-入门.md)
