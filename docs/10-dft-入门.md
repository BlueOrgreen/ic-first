# 10 - DFT 入门（选修）

> 选修 · 约 30 分钟 · **建议在掌握 Floorplan、Placement、CTS、STA 后再读**

← 后端流程 | [返回索引](./README.md) | [下一篇：面试题 →](./07-interview-questions.md)

---

## 学习目标

- 知道 DFT 是什么、为什么需要它
- 理解 Scan Chain 的三步测试流程
- 能一句话说清 OCC、压缩、MBIST 各自解决什么问题
- 知道和后端（P&R、STA）的大致关系

---

## 1. 为什么需要 DFT？

芯片流片后**没法像软件一样单步调试**。制造完成后，要把 die 放到 **ATE（测试机）** 上，从 IO 灌信号、看输出，判断有没有制造缺陷。

问题是：芯片内部有**大量触发器（FF）**，功能模式下从外面很难直接控制或观测它们。

**DFT（Design For Test，可测性设计）** = 为了好测，在芯片里**故意加测试结构**。Scan、OCC、压缩、MBIST 都属于 DFT，入门阶段**先搞懂 Scan 即可**。

---

## 2. Scan Chain —— 核心概念

### 2.1 功能模式 vs Scan 模式

```
功能模式：  组合逻辑 ←→ FF ←→ 组合逻辑 ←→ FF
            （内部 FF 状态从外面够不着）

Scan 模式：  Scan In → FF → FF → FF → ... → Scan Out
            （FF 排成一队，像传话游戏）
```

每个 Scan FF 前有一个 **MUX（多路选择器）**：

| 模式 | Scan Enable | 行为 |
|------|-------------|------|
| 功能模式 | 0 | 正常从 D 采样，芯片正常工作 |
| Scan 模式 | 1 | 从上一级 FF 移位，串成链 |

### 2.2 测一次的三步（必记）

```
① Shift In   — 把测试数据从 Scan In 逐 bit 传进所有 FF
② Capture    — 切回功能路径，给一次时钟，组合逻辑结果写入 FF
③ Shift Out  — 把 FF 里的结果从 Scan Out 逐 bit 读出，和期望值比对
```

- **Shift** = 传数据（可以慢）
- **Capture** = 真正在测逻辑有没有坏

### 2.3 链太长怎么办？

| 问题 | 常见做法 |
|------|----------|
| 单链太长，测试太慢 | 拆成**多条链**并行 |
| IO 引脚不够 | 加 **Compressor / Decompressor**（见 §4） |
| 物理上 FF 离得远 | 后端做 **Scan Reordering**，按布局重排链顺序 |

---

## 3. OCC —— 测试时的时钟遥控器

Scan 里时钟有两种用法：

| 阶段 | 时钟用途 | 速度 |
|------|----------|------|
| Shift In/Out | 只是传数据 | 可以**慢** |
| Capture | 像芯片真跑一样算一下 | 往往要**正常速度** |

**OCC（On-Chip Clock Control）** = 插在时钟路上的测试控制块，测试时精确控制「何时、多快、发几个 pulse」。

类比：功能模式是正常开车；测试模式像教练车，该慢则慢、该 Capture 则发标准脉冲。

入门只需知道：**测试 Capture 也要过 STA**，和后端时钟树（CTS）有关。

---

## 4. Compressor / Decompressor —— 省引脚

芯片可能有几百条 Scan 链，但封装**引脚有限**。

```
测试机少量 SI ──► [Decompressor 解压缩] ──► 很多条 Scan 链
很多条 Scan 链 ──► [Compressor 压缩] ──► 测试机少量 SO
```

类比：一个进水口分成很多根水管；很多根水管的水汇到一个出水口。

入门只需知道：为了**省 IO、缩短测试时间**，会多占一点面积。细节（XOR、aliasing）以后再说。

---

## 5. MBIST —— 测 Memory，Scan 测不了

| | Scan | MBIST |
|---|------|-------|
| **测什么** | FF + 组合逻辑 | SRAM、Cache 等 Memory |
| **为什么分开** | Memory 不是 FF 链，结构完全不同 | 需要专门的读写 pattern |

**MBIST** = 芯片里放一个小「考官」，自动对 Memory 写数据、读回来、比对 Pass/Fail。

```
[MBIST 控制器] ←→ [SRAM 块]
       ↑
  测试机启动，测完报结果
```

入门只需知道：SoC 几乎都有 Memory，几乎都要 MBIST；测 Memory 时 CPU **不能同时访问**这块 Memory。

---

## 6. 和后端的关系（先混个脸熟）

| 你已学的 | 和 DFT 的关系 |
|----------|---------------|
| **FF、setup/hold** | Capture 阶段测的就是真实 reg-to-reg 路径 |
| **SDC、false path** | 测试模式信号（如 `scan_enable`）常设为 false path |
| **P&R、布线** | Scan 链在版图里要**连对、不断** |
| **CTS** | 测试 Capture 也要时钟，OCC 和 CTS 会配合 |

DFT 专职通常由 **DFT 工程师**负责；后端工程师需要知道 Scan 对 **timing、布线、面积** 有影响，signoff 前链不能断。

---

## 7. 一张总图

```mermaid
flowchart TB
    ATE["ATE 测试机"] --> DFT["芯片 DFT 结构"]

    subgraph DFT
        direction TB
        S["Scan：测逻辑\n· Scan Chain 传数据\n· OCC 管测试时钟\n· 压缩/解压缩 省引脚"]
        M["MBIST：测 Memory"]
    end

    DFT --> R{"Pass?"}
    R -->|是| OK["良品"]
    R -->|否| NG["不良品"]
```

---

## 8. 一句话总结

| 概念 | 一句话 |
|------|--------|
| **DFT** | 为了好测，在芯片里加测试结构 |
| **Scan Chain** | 测试时 FF 排成队，从 Scan In/Out 传数据、读结果 |
| **OCC** | 测试时管时钟，该慢则慢、Capture 发标准脉冲 |
| **Compressor / Decompressor** | 引脚少、链多时，片内把少量 IO 扩成很多链 |
| **MBIST** | 芯片自带考官，自动读写 Memory 查坏点 |

---

## 9. 自检清单

- [ ] 能解释：为什么功能测试不够，还需要 Scan
- [ ] 能说出 Shift In → Capture → Shift Out 三步
- [ ] 能一句话说清 OCC、压缩、MBIST 各自干什么
- [ ] 知道 DFT 和后端 P&R、STA 有大略关系，细节可后学

---

## 10. 推荐学习顺序

```
先打牢：Floorplan → Placement → CTS → STA（见 [12 - P&R 入门](./12-pnr-入门.md)、04、03）
         ↓
再回来看本篇（10），建立 DFT 整体印象
         ↓
以后深入：ATPG、Scan Compression、Logic BIST 等
```

---

## 11. 延伸阅读

| 资源 | 说明 |
|------|------|
| 04 - 后端流程与签核 | Signoff、PPA，DFT 是其中一环 |
| 03 - RTL 综合与时序基础 | FF、STA、false path |
| [07 - 面试基础题](./07-interview-questions.md) | 含 Latch 与 DFT 相关问答 |
