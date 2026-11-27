# 24 - CTS 入门（时钟树综合）

> 专题入门 · 约 45–60 分钟 · 配合 [12 - P&R 入门](./12-pnr-入门.md) 与 [14 - Launch/Capture Path](./14-launch-capture-path-入门.md) 阅读

[← Cortex-A7 MPCore](./23-cortex-a7-mpcore-架构入门.md) | [返回索引](./README.md) | [下一篇：Floorplan 入门 →](./16-floorplan-入门.md)

---

## 学习目标

- 理解 CTS 的一句话定义：root → sink 的 clock buffer/inverter tree
- 掌握 Root、Sink、Clock Buffer、Skew、Latency 等基础概念
- 知道 CTS 在 P&R 流程中的位置，以及 CTS 前/后的差异
- 理解 CTS 与 Launch/Capture Path、Data Path 的分工
- 能回答「CTS 后为什么 Hold 容易违例」等面试常见问题

---

## 1. 一句话定义

> **时钟树综合（CTS）** 就是从某个 clock 的 **root** 点「长」到各个 **sink** 点的 **clock buffer/inverter tree** 的过程——并由工具自动**优化**各分支延迟，使 skew、latency、slew 等满足约束。

### 1.1 原句拆解

| 关键词 | 含义 | 是否准确 |
|--------|------|----------|
| **root** | 时钟进入本 block 的源点（CLK_ROOT） | ✅ |
| **sink** | 时钟树的叶子，通常是各 FF 的 CLK 引脚 | ✅ |
| **长到** | 从根向叶逐级插入、连接 buffer/inverter | ✅ |
| **buffer/inverter tree** | 树状结构，用专用时钟单元驱动高扇出 | ✅ |
| **综合（Synthesis）** | 不仅是连线，还要**优化**延迟、skew、slew | ⚠️ 原句未体现，需补充 |

### 1.2 更完整的表述

> CTS 是在 Placement 之后，以 clock root 为起点、各 sink 为终点，**自动插入并优化** clock buffer/inverter，构建一棵物理时钟树，使同一时钟沿到达各 sink 的时间尽量一致（低 skew），并满足 latency、slew、功耗等约束。

**类比：** 给所有学校同时打铃——root 是总部发令枪，sink 是各校铃声接收点，buffer 是沿途「中继站」，CTS 要保证每校几乎同时听到铃声。详见 [12 - P&R §4.3](./12-pnr-入门.md#43-ctsclock-tree-synthesis-给全芯片同时敲钟)。

---

## 2. 基础概念

### 2.1 结构总览

```mermaid
flowchart TB
    ROOT["Clock Root<br/>时钟根（源点）"]
    BUF1["Clock Buffer"]
    BUF2["Clock Buffer"]
    BUF3["Clock Buffer"]
    INV["Clock Inverter<br/>（有时用于极性翻转）"]
    S1["Sink: FF_1 CLK"]
    S2["Sink: FF_2 CLK"]
    S3["Sink: FF_3 CLK"]
    S4["Sink: FF_N CLK"]

    ROOT --> BUF1
    BUF1 --> BUF2 & BUF3
    BUF2 --> S1 & S2
    BUF3 --> INV --> S3 & S4
```

### 2.2 Clock Root（根）

时钟进入当前设计/block 的**起点**。

| 来源 | 场景 |
|------|------|
| **IO Pad** | 外部晶振/PLL 从 pad 进芯片 |
| **PLL 输出** | SoC 内部时钟生成（详见 [42 - PLL 入门](./42-pll-入门.md)） |
| **上级模块输出** | 做 block 级 PR 时，时钟从顶层传入 |

CTS 前，STA 里时钟往往是 **ideal**（零延迟、完美波形）；CTS 后变成**真实物理路径**，Launch/Capture Path 才有实际 delay。详见 [14 - Launch/Capture Path §3.1](./14-launch-capture-path-入门.md#31-它是什么)。

### 2.3 Sink（汇点 / 叶节点）

时钟树的**终点**，要接收时钟信号的引脚。

| 类型 | 例子 |
|------|------|
| **FF 的 CLK** | 最常见，成千上万个 |
| **Clock Gating Cell** | 门控时钟 |
| **Memory / Macro** | SRAM 的时钟口 |
| **其他时序单元** | Latch 的 enable/clock 等 |

### 2.4 Clock Buffer / Inverter

一个 `clk` 要驱动**数万 FF**，扇出极大，必须在路径上逐级插入专用单元：

| 单元 | 作用 |
|------|------|
| **Clock Buffer** | 增强驱动、整形波形、分担扇出 |
| **Clock Inverter** | 有时用于极性翻转或平衡树结构 |

这些单元本身有 **delay、slew、功耗**，CTS 要**全局平衡**各分支，不是「插上就行」。

### 2.5 为什么是 Tree（树）？

```
❌ 一根线直连所有 FF
   → 扇出巨大、负载电容极大、线超长、延迟不可控

✅ 树状：Root → Buf → Buf → … → 各 FF
   → 分层驱动、可控延迟、可平衡 skew
```

```
         CLK_IN（Root）
            │
          [Root Buf]
         ╱    │    ╲
      [Buf] [Buf] [Buf]
       ╱╲    ╱╲    ╱╲
      FF FF FF FF FF FF   ← Sinks
```

---

## 3. CTS 在流程中的位置

```mermaid
flowchart LR
    FP[Floorplan] --> PL[Placement]
    PL --> CTS["CTS<br/>建时钟树"]
    CTS --> RT[Route]
    RT --> STA[STA 重跑]
```

| 为什么在 Placement 之后？ | 为什么在 Route 之前？ |
|--------------------------|----------------------|
| 必须先知道 FF（sink）在哪，才能规划树的分支 | 时钟是大 net，先占布线资源，避免和普通信号抢路 |

详见 04 - 后端流程 §1.2 与 [12 - P&R §4](./12-pnr-入门.md#4-四步详解)。

---

## 4. CTS 要优化什么？

CTS 不只是「建树」，**Synthesis = 构建 + 优化**。

| 指标 | 含义 | 为什么重要 |
|------|------|------------|
| **Skew** | 同一时钟沿到达不同 sink 的时间差 | 直接影响 Setup/Hold |
| **Latency** | root 到 sink 的总延迟 | 影响时钟周期预算、IO 时序 |
| **Slew** | 时钟边沿的陡峭程度 | 太慢 → FF 时序变差；太快 → 功耗/EMI |
| **Insertion Delay** | 插入 buffer 带来的额外延迟 | 与 latency 相关 |
| **功耗** | 时钟网络翻转频繁 | 可占芯片动态功耗 30%+ |
| **Max Transition / Cap** | 时钟网络的 DRV 约束 | Signoff 必须满足 |

### 4.1 Skew 与时序的关系

Launch / Capture Path 来自同一棵时钟树的不同分支：

```
时钟源 (Root)
    │
    ├── buffer ── ... ──→ Launch FF 的 CLK    ← Launch Path
    │
    └── buffer ── ... ──→ Capture FF 的 CLK   ← Capture Path

Skew ≈ T_clk_capture - T_clk_launch
```

| Skew 情况 | 对 Setup | 对 Hold |
|-----------|----------|---------|
| Capture **晚到**（正 skew） | 有利（多时间给 Data Path） | 不利 |
| Capture **早到**（负 skew） | 不利 | 相对有利 |

CTS 的核心目标之一：**让 skew 可控、尽量小**。深入见 [14 - Launch/Capture Path §6](./14-launch-capture-path-入门.md#6-clock-skew两条时钟路径的差) 与 [09 - 时序路径 §Clock Skew](./09-flip-flop-timing-check-and-path.md)。

### 4.2 Useful Skew（进阶）

工具有时会**故意**让某些 sink 早到/晚到，换取 Data Path 的 setup 裕量，称为 **useful skew**。这是 CTS 优化的高级手段，需要配合 `optMode` 等设置，避免 unintended 的 skew 恶化。

---

## 5. CTS 前 vs CTS 后

| | CTS 前 | CTS 后 |
|---|--------|--------|
| **时钟网络** | 理想时钟（ideal clock）或简单连接 | 真实 buffer/inverter 树 |
| **STA** | 时钟路径 delay ≈ 0 或估算 | 有真实 launch/capture delay |
| **网表** | 时钟 net 扇出极大，无物理 buffer | 插入大量 clock cell |
| **Hold 违例** | 较少（理想时钟下） | **常增多**（真实 skew 暴露） |

**关键直觉：** CTS 后 Hold 违例变多是正常现象，需要 post-CTS 优化（`clock_opt` / `optDesign`）或调整树结构。

---

## 6. 与 Data Path 的分工

| 路径 | 走什么 | 经过什么 | 后端谁管 |
|------|--------|----------|----------|
| **Launch / Capture Path** | 时钟 CLK | 时钟树 buffer | **CTS** |
| **Data Path** | 数据 Q → D | 组合门 + 普通连线 | **Placement + Route** |

常见误区：

- ❌ CTS 优化数据路径延迟
- ❌ Launch Path 是 Launch FF 的 Q 到 D 的路
- ✅ CTS 只优化**时钟到 FF CLK 引脚**的路径
- ✅ Launch Path = 时钟到 Launch FF CLK；Data Path = Q 到 D

详见 [14 - Launch/Capture Path §8、§11](./14-launch-capture-path-入门.md#8-和-data-path-的对比别混)。

---

## 7. CTS 与 Clock Routing

CTS 和 Clock Routing 可以分开理解：

| 步骤 | 做什么 |
|------|--------|
| **CTS（综合）** | 决定插哪些 buffer、树结构如何，建立逻辑时钟树 |
| **Clock Route（绕线）** | 把时钟树上的 net 用金属线物理连接 |

ICC2 示例：

```tcl
# 只做 CTS，方便早期分析时钟树质量
clock_opt -to build_clock

# CTS + 时钟绕线
clock_opt -from build_clock -to route_clock

# 只做 post-CTS 优化
clock_opt -from final_opto
```

Innovus 对应命令为 `ccopt_design`。

---

## 8. 工具命令对照

| 工具 | CTS 命令 | 说明 |
|------|----------|------|
| **ICC2** | `clock_opt` | 含 CTS + post-CTS 优化，可分段执行 |
| **Innovus** | `ccopt_design` | CCOpt 时钟树综合与优化 |
| **OpenROAD** | TritonCTS | 开源 CTS 引擎 |

CTS 后通常还有 **route 前的 clock route** 和 **route 后的 route_opt / optDesign** 做 timing、crosstalk、DRC 修复。

---

## 9. STA 报告里怎么认 CTS 结果？

```
Startpoint: reg_a (flip-flop)          ← Launch FF
Endpoint:   reg_b (flip-flop)          ← Capture FF

Launch clock path delay: 0.30 ns       ← CTS 建的 Launch Path
Capture clock path delay: 0.35 ns      ← CTS 建的 Capture Path
Clock skew: 0.05 ns

Point                          Incr    Path
...
CLK_ROOT/CK                    0.00    0.00   ← Root
CTS_BUF_12/ZN                  0.05    0.05   ← Clock Buffer
CTS_BUF_45/ZN                  0.08    0.13
reg_a/CLK                      0.17    0.30   ← Launch Sink
...
reg_b/CLK                      0.22    0.35   ← Capture Sink
```

读报告时关注：clock path 上的 `CTS_BUF_*` 单元、launch/capture delay 差值（skew）、以及 post-CTS 后 Hold 是否新增违例。

---

## 10. 面试速答

**Q：用一句话说 CTS 是什么？**

> 从 clock root 到所有 sink，自动插入并优化 clock buffer/inverter，构建物理时钟树，使各 FF 的时钟到达时间尽量一致，满足 skew、latency、slew 等约束。

**Q：root 和 sink 分别是什么？**

> Root 是时钟源进入设计的起点；Sink 是时钟树叶子，通常是各触发器的 CLK 引脚。

**Q：为什么需要 buffer tree？**

> 一个时钟要驱动数万 FF，扇出和负载极大，必须分层用 clock buffer 驱动，并平衡各分支延迟。

**Q：CTS 为什么在 Placement 之后、Route 之前？**

> Placement 后才知道 sink 位置；Route 前先建好时钟树，避免时钟与普通信号抢布线资源。

**Q：CTS 后为什么 Hold 容易出问题？**

> CTS 前用 ideal clock，skew 看不到；CTS 后真实时钟路径 delay 暴露，capture 与 launch 的到达时间差可能导致 Hold 违例。

**Q：CTS 和 Data Path 优化谁负责？**

> CTS 管 Launch/Capture Path（时钟树）；Placement + Route 管 Data Path（数据信号）。

---

## 11. 自检清单

- [ ] 能解释 root、sink、clock buffer 的含义
- [ ] 能画出 root → buffer → sink 的树状结构
- [ ] 能说出 CTS 在 Floorplan → Placement → CTS → Route 中的位置及原因
- [ ] 能解释 skew 对 Setup/Hold 的不同影响
- [ ] 能区分 CTS 前（ideal clock）与 CTS 后（真实时钟树）的差异
- [ ] 能说明 CTS 与 Data Path 优化的分工
- [ ] 知道 CTS 后 Hold 违例变多是常见现象

---

## 12. 延伸阅读

| 资源 | 说明 |
|------|------|
| [12 - P&R 入门 §4.3](./12-pnr-入门.md#43-ctsclock-tree-synthesis-给全芯片同时敲钟) | CTS 在 P&R 四步中的位置 |
| [14 - Launch/Capture Path 入门](./14-launch-capture-path-入门.md) | 时钟路径、skew、CTS 为何只管时钟路 |
| [09 - 触发器与时序路径](./09-flip-flop-timing-check-and-path.md) | Clock Skew、Setup/Hold 公式 |
| 04 - 后端流程与签核 §2.4 | 流程鸟瞰 |
| [15 - SDC 入门](./15-sdc-入门.md) | `create_clock`、`set_clock_uncertainty` 等 CTS 输入约束 |
| [16 - Floorplan 入门](./16-floorplan-入门.md) | Clock root 大致位置、CTS 前规划 |
| [27 - Power Integrity 入门](./27-power-integrity-入门.md) | 时钟树功耗与 Dynamic IR Drop |
| [22 - STA 检查类型入门](./22-sta-checks-入门.md) | Setup/Hold/Recovery 等 signoff 检查 |
