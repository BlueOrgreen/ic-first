# 29 - Logic Equivalence 入门（逻辑等价性检查）

> 专题入门 · 约 30–45 分钟 · 配合 03 - RTL 综合与时序 与 20 - Signoff 入门 阅读

[← Metal Stack 入门](./53-metal-stack-入门.md) | [返回索引](./README.md) | [下一篇：RTL2GDS 流程与工具 →](./30-rtl2gds-flow-and-tools-入门.md)

---

## 学习目标

- 理解 Logic Equivalence Checking（LEC，逻辑等价性检查）是什么
- 掌握「RTL vs Netlist」形式验证在流程中的位置
- 理解布尔代数等价与逻辑综合的关系
- 能区分 LEC、LVS、STA、DRC 各自验证什么
- 知道综合后、P&R 后为什么要做 Formal Check

---

## 1. 原图（Logic Equivalence 课件）

![Logic Equivalence 课件：RTL 与 Netlist 之间的 Formal Check](./assets/logic-equivalence-slide.png)

> 图源：Coachip 培训课件。核心：**Check logic equivalence between RTL and Final Netlist**（检查 RTL 与最终网表之间的逻辑等价性）。

---

## 2. 图片内容解读

### 2.1 标题与目标

课件标题 **Logic Equivalence**，核心任务：

> **检查 RTL 与 Final Netlist 之间的逻辑等价性。**

即：综合、P&R 等自动化工具把设计从高层描述变成门级网表后，**功能逻辑不能变**。

### 2.2 左侧：布尔代数等价推导

幻灯片左侧用布尔代数证明：同一逻辑函数 **F** 可以有多种等价表达形式。

从 NAND 形式出发，经 De Morgan 定律等变换，最终可写成不同但等价的公式，例如：

```
F = z̄₁ · z̄₂ · z̄₃   （NAND 形式）
         ↓ 布尔变换
F = ABC̄(A + B + C)̄   （另一种等价形式）
```

**含义：** 综合工具可能把 RTL 里的 `if/else`、运算符映射成完全不同的标准单元组合，只要**真值表相同**，就是逻辑等价。LEC 要证明的不是「电路长得一样」，而是「输入输出行为一样」。

### 2.3 右侧：设计流程与 Formal Check

课件右侧是 IC 设计流程四步，红笔标注了 Formal Check 的位置：

```mermaid
flowchart TD
    RTL["1. RTL coding<br/>Verilog / VHDL"]
    SYN["2. Synthesis<br/>综合 → netlist"]
    PNR["3. P&R<br/>布局布线 → netlist"]
    GDS["4. GDS out<br/>流片数据"]

    RTL -->|"Formal check"| SYN
    SYN -->|"Formal check"| PNR
    PNR --> GDS
```

| 阶段 | 输出 | Formal Check 比什么 |
|------|------|---------------------|
| **RTL coding** | RTL 源码 | — |
| **Synthesis** | 门级 **netlist** | **RTL ↔ post-synth netlist** |
| **P&R** | 物理实现后的 **netlist** | **RTL ↔ post-P&R netlist**（或 synth netlist ↔ post-P&R netlist） |
| **GDS out** | GDSII 版图 | 逻辑等价性通常不再直接比 GDS，而用 LVS 比版图与网表 |

红笔双向箭头 **Formal check** 强调：每次工具大幅改写网表后，都要验证逻辑没被「改坏」。

---

## 3. 一句话定义

| 概念 | 一句话 |
|------|--------|
| **Logic Equivalence** | 两个设计描述（RTL 与 netlist）对**所有合法输入**产生**相同输出** |
| **LEC** | Logic Equivalence Checking，用形式验证工具自动证明或反驳等价性 |
| **Formal Check** | 形式验证检查，LEC 是其中最常用的一种 |

**类比：**

- **RTL** = 建筑设计图纸（你要什么功能）
- **Netlist** = 施工后的实际结构（门级实现）
- **LEC** = 验收时确认「盖出来的房子和图纸功能一致」

---

## 4. 为什么需要 LEC？

综合和 P&R 工具会做大量自动优化，理论上可能引入逻辑错误：

| 阶段 | 工具可能做什么 | 出错风险 |
|------|----------------|----------|
| **综合** | 资源共享、布尔化简、retiming、插 ICG | 优化 bug、约束误解导致逻辑变化 |
| **P&R** | ECO、optDesign、scan insertion | 错误 swap cell、误删逻辑 |
| **人工改网表** | 手工 ECO | 手误改错信号 |

STA 只检查**时序**，DRC 只检查**几何规则**，LVS 检查**版图与网表结构**——它们都**不能**代替「功能对不对」的验证。

```
STA   → 快不快？（时序）
DRC   → 几何规则合不合？
LVS   → 版图和网表结构一不一致？
LEC   → 功能逻辑变没变？  ← 本专题
```

---

## 5. LEC 在流程中的检查点

### 5.1 常见比对组合

| 检查点 | Golden（参考） | Revised（被验证） | 何时做 |
|--------|----------------|-------------------|--------|
| **Post-Synthesis** | RTL | Post-synth netlist | 综合完成后 |
| **Post-P&R** | RTL 或 post-synth netlist | Post-route netlist | P&R / ECO 完成后 |
| **Post-ECO** | ECO 前 netlist | ECO 后 netlist | 每次金属/逻辑 ECO 后 |

**Golden** = 被认为正确的参考设计；**Revised** = 工具改写后的设计。

### 5.2 与全流程的关系

```mermaid
flowchart LR
    subgraph frontend["前端"]
        RTL[RTL]
        SYN[综合]
    end
    subgraph backend["后端"]
        PNR[P&R]
        GDS[GDS]
    end
    subgraph verify["验证"]
        LEC1["LEC<br/>RTL vs synth"]
        LEC2["LEC<br/>RTL vs final"]
        STA[STA]
        DRC[DRC]
        LVS[LVS]
    end

    RTL --> SYN --> PNR --> GDS
    RTL -.-> LEC1
    SYN -.-> LEC1
    RTL -.-> LEC2
    PNR -.-> LEC2
    PNR --> STA & DRC
    GDS --> LVS
```

详见 04 - 后端流程 与 20 - Signoff 入门。

---

## 6. 逻辑等价 vs 布尔等价

### 6.1 组合逻辑

对纯组合逻辑，等价 = **真值表完全相同**：

```
输入 (A,B,C) → 输出 F

RTL 描述：        F = ~(A & B & C)
Netlist 实现：    NAND + INV + ... 标准单元链

若对所有 (A,B,C) 组合，两者 F 相同 → 逻辑等价
```

课件左侧的布尔推导正是在说明：**形式不同，真值表可相同**。

### 6.2 时序逻辑

有寄存器时，等价检查更复杂，需要考虑：

| 要素 | 说明 |
|------|------|
| **复位状态** | 上电/复位后状态是否一致 |
| **时钟域** | 同一时钟下的状态转移 |
| **X 态（未知态）** | 未初始化行为是否一致 |
| **黑盒 / 宏单元** | SRAM、模拟 IP 常作为 black box 跳过比对 |

LEC 工具会把 RTL 和 netlist 都建模为**有限状态机**，比较输入输出行为。

---

## 7. 常用工具

| 工具 | 厂商 | 说明 |
|------|------|------|
| **Formality** | Synopsys | 业界最常用的 LEC 工具 |
| **Conformal** | Cadence | 等价性检查 |
| **Yosys equiv** | 开源 | 轻量级等价性验证 |

典型 Formality 流程：

```tcl
# 读入 golden（RTL）和 revised（netlist）
read_verilog -r rtl_design.v
read_verilog -impl netlist.v

# 匹配参考模块
match

# 验证等价性
verify
# → 通过：Equivalent
# → 失败：报告不等价的点（mismatch）
```

---

## 8. LEC 与 LVS 的区别（易混）

| | **LEC（逻辑等价）** | **LVS（版图 vs 网表）** |
|---|---------------------|-------------------------|
| **比什么** | RTL/网表 vs 网表（逻辑行为） | GDS 版图 vs 网表（晶体管/connectivity） |
| **层次** | 逻辑/功能层 | 物理/器件层 |
| **工具** | Formality、Conformal | Calibre、Pegasus |
| **何时** | 综合后、P&R 后 | Signoff，有 GDS 后 |
| **能发现什么** | 综合优化改错逻辑 | 版图连错线、少器件 |

```
LEC：  「功能对不对？」
LVS：  「版图和网表结构一不一致？」
```

详见 [25 - Physical Verification 入门](./25-physical-verification-入门.md) 中 LVS 章节。

---

## 9. 什么情况下 LEC 可能失败？

| 原因 | 说明 |
|------|------|
| **约束不一致** | SDC 或复位约束在 RTL/网表侧不匹配 |
| **未综合的 RTL 结构** | RTL 里有 netlist 不支持的语法 |
| **黑盒不匹配** | 宏单元模型不一致 |
| **真实逻辑 bug** | 工具优化错误或人工 ECO 改错 |
| **X 态传播** | 未初始化寄存器行为不同 |

失败时工具会报告 **mismatch point**（第一个不等价的地方），工程师需排查是工具问题还是真实 bug。

---

## 10. 后端工程师要关注什么？

作为数字后端，你不需要每天跑 Formality，但要清楚：

| 知识点 | 为什么重要 |
|--------|------------|
| **P&R 不能改逻辑** | opt 只能换 cell、插 buffer，不能改功能；ECO 后需 re-LEC |
| **LEC 是 signoff 一环** | 见 20 - Signoff §4.5 |
| **与 STA 互补** | STA 通过 ≠ 逻辑正确；LEC 通过 ≠ 时序正确 |
| **Scan/DFT 插入后** | 网表结构大变，通常要重新跑 LEC |

---

## 11. 面试速答

**Q：什么是 Logic Equivalence Checking？**

> 用形式验证工具（如 Formality）证明 RTL 与综合/布线后的网表在功能上完全等价，确保自动化工具没有把逻辑改错。

**Q：LEC 在流程中什么时候做？**

> 综合后做 RTL vs post-synth netlist；P&R 或 ECO 后做 RTL vs final netlist。每次网表被工具大幅改写后都应检查。

**Q：LEC 和 LVS 有什么区别？**

> LEC 比较逻辑功能（RTL/网表之间行为是否相同）；LVS 比较物理版图与网表的结构/connectivity 是否一致。一个管功能，一个管物理。

**Q：STA 通过了还需要 LEC 吗？**

> 需要。STA 只验证时序，不验证功能。逻辑被改错但时序仍可能满足的情况理论上存在。

**Q：左侧布尔代数推导在说明什么？**

> 同一逻辑函数可以有多种等价电路实现；综合后网表结构可能与 RTL 差异很大，但只要真值表/状态行为相同即为逻辑等价。

---

## 12. 自检清单

- [ ] 能解释 Logic Equivalence 的含义
- [ ] 能画出 RTL → Synthesis → P&R 流程中 Formal Check 的位置
- [ ] 能区分 LEC、STA、DRC、LVS 各自验证什么
- [ ] 知道综合后和 P&R 后为什么要做 LEC
- [ ] 知道 Golden 和 Revised 的含义
- [ ] 知道 Formality / Conformal 是 LEC 工具

---

## 13. 延伸阅读

| 资源 | 说明 |
|------|------|
| 03 - RTL 综合与时序基础 | 综合过程、RTL → 网表 |
| 04 - 后端流程与签核 | 全流程鸟瞰 |
| 20 - Signoff 入门 | Equivalence 在 Signoff 中的位置 |
| [25 - Physical Verification 入门](./25-physical-verification-入门.md) | LVS 与 LEC 对比 |
| [10 - DFT 入门](./10-dft-入门.md) | Scan 插入后需 re-LEC |
| 01 - 数字逻辑基础 | 布尔代数、组合逻辑 |
| 02 - Verilog 入门 | RTL 编码 |
