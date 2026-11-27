# Scan Chain（扫描链）是什么

> 日期：2026-07-16  
> 来源：学习问答整理

---

## 问题

讲一讲 Scan Chain（扫描链）。

---

## 解答

**Scan Chain（扫描链）** 是 DFT（可测性设计）里最核心的结构：把芯片里大量触发器在测试模式下串成一条「移位寄存器链」，让测试机从少数 IO 引脚就能**控制内部 FF 状态、读出内部结果**，用来查制造缺陷。

---

> 面试简洁回答: scan chain 是 DFT中的扫描链，将普通寄存器替换为 scan cell，首尾相连成串，实现外部控制和观测

## 1. 为什么需要 Scan Chain

芯片流片后没法像软件一样单步调试。制造完成后要放到 **ATE（测试机）** 上，从 IO 灌信号、看输出，判断有没有坏。

问题是：功能模式下，内部成千上万个 FF 的状态从外面**够不着、看不见**。

**Scan Chain 的解法：** 测试时把 FF 排成一队，像传话游戏一样，从 `Scan In` 逐 bit 灌进去、从 `Scan Out` 逐 bit 读出来。

术语速查中的定义：

> DFT 中的扫描链。普通寄存器替换为 scan cell（多 SI、SE、SO 端口），首尾相连成串，实现外部控制和观测。

---

## 2. Scan Cell 长什么样

综合/DFT 插入时，普通 DFF 会被换成 **Scan DFF（SDFF）**，多几个端口：

| 端口 | 含义 |
|------|------|
| **SI**（scan_in） | 来自上一级 FF 的 scan 数据 |
| **SO**（scan_out） | 输出给下一级 FF |
| **SE**（scan_enable） | 0 = 功能模式；1 = scan 模式 |
| **D / Q** | 正常功能数据路径 |

每个 Scan FF 前面有一个 **MUX**：

```
功能模式（SE=0）：Q 从 D 采样，芯片正常工作
Scan 模式（SE=1）：Q 从 SI 移位，串成链
```

---

## 3. 功能模式 vs Scan 模式

```
功能模式：
  组合逻辑 ←→ FF ←→ 组合逻辑 ←→ FF
  （内部 FF 状态从外面够不着）

Scan 模式：
  Scan In → FF → FF → FF → ... → Scan Out
  （FF 排成一队，像移位寄存器）
```

---

## 4. 测一次的三步（必记）

```
① Shift In   — 把测试向量从 Scan In 逐 bit 传进所有 FF
② Capture    — 切回功能路径，给一次时钟，组合逻辑结果写入 FF
③ Shift Out  — 把 FF 里的结果从 Scan Out 逐 bit 读出，和期望值比对
```

| 阶段 | 在干什么 | 速度 |
|------|----------|------|
| **Shift** | 传数据进/出链 | 可以慢 |
| **Capture** | 真正测逻辑有没有坏 | 往往要正常速度 |

**直觉：** Shift 是「装弹/读结果」；Capture 是「开枪」——真正在测组合逻辑和 FF 有没有制造缺陷。

---

## 5. 链太长怎么办

| 问题 | 常见做法 |
|------|----------|
| 单链太长，测试太慢 | 拆成**多条链**并行 |
| IO 引脚不够 | 加 **Compressor / Decompressor** 压缩 |
| 物理上 FF 离得远，scan 线太长 | 后端做 **Scan Chain Reorder** |

### Scan Chain Reorder（和后端相关）

综合阶段常按**名称/字母序**串链（如 Chain1=`ABCD`，Chain2=`EFGH`），物理上可能绕很远。

Placement 后，工具可按**物理位置**重排链顺序（如改成 `ACBD`、`EGHF`），缩短 scan 连线：

```tcl
setPlaceMode -place_global_reorder_scan false   ;# 关闭自动重排
setPlaceMode -place_global_ignore_scan true     ;# placement 时忽略 scan 连接
```

Placement 流程关注点：PlaceMode 设置 → scan chain reorder → `place_opt_design` → 结果查看。

---

## 6. 和后端的关系

| 后端概念 | 和 Scan Chain 的关系 |
|----------|---------------------|
| **P&R / 布线** | Scan 链在版图里要**连对、不断** |
| **STA** | Capture 阶段测的是真实 reg-to-reg 路径；`scan_enable` 常设 false path |
| **CTS** | Capture 也要时钟；OCC 和 CTS 会配合 |
| **LEC** | Scan 插入后网表结构大变，通常要重新跑等价性检查 |

DFT 专职一般由 DFT 工程师负责；后端工程师要知道 Scan 对 **timing、布线、面积** 有影响，signoff 前链不能断。

---

## 7. 面试一句话

> **Scan Chain = 测试时把 FF 串成移位寄存器链，通过 Scan In/Out 控制内部状态、读出内部结果，用来查制造缺陷。**

三步必记：**Shift In → Capture → Shift Out**。

---

## 延伸阅读

- [10 - DFT 入门](../../10-dft-入门.md)
- [51 - 后端术语速查 · Scan Chain](../../51-backend-glossary-入门.md)
- [吾爱 IC 培训笔记（三）§5.3 Scan Chain Reorder](../2026_07_13/three-2026-07-13.md)
- [54 - 标准单元命名 · Scan DFF（SDF）](../../54-standard-cell-naming-入门.md)
