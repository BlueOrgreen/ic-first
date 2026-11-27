# 30 - RTL2GDS 流程与工具链入门

> 专题入门 · 约 45–60 分钟 · 配合 04 - 后端流程与签核 阅读

[← Logic Equivalence 入门](./29-logic-equivalence-入门.md) | [返回索引](./README.md) | [下一篇：后端关键文件 →](./31-backend-file-formats-入门.md)

---

## 学习目标

- 掌握 RTL → GDS 全流程的阶段划分
- 熟悉各阶段对应的商业 EDA 工具（Synopsys / Cadence 等）
- 理解 Signoff 五大块：PI、PV、LEC、STA、Extraction
- 建立「前端验证 → 综合 → P&R → Signoff → GDS」的全景图
- 能口述转行面试中最常见的工具名称和分工

---

## 1. 原图（RTL2GDS 课件）

![RTL2GDS 流程与工具链：Synthesis、P&R、Signoff 到 GDS](./assets/rtl2gds-flow-slide.png)

> 图源：Coachip 培训课件。红笔标注强调了：**综合、P&R、Signoff 全套**——这是数字 IC 从 RTL 到流片的核心工业流程。

---

## 2. 图片内容解读

课件标题 **RTL2GDS**，展示从 RTL 到 GDSII 流片的完整路径，分为三大实施阶段 + Signoff 签核：

```mermaid
flowchart TB
    subgraph frontend["前端（白框）"]
        SPEC["System Spec<br/>系统规格"]
        RTL["RTL Coding<br/>Verilog/VHDL"]
        SIM["Functional Sim<br/>功能仿真"]
    end

    subgraph impl["后端实现（紫框）"]
        SYN["Synthesis<br/>DC / DCG"]
        PNR["P&R<br/>ICC/ICC2 · Innovus · FC"]
    end

    subgraph signoff["Signoff 签核（大紫框）"]
        PI["PI 电源完整性<br/>RedHawk"]
        PV["PV 物理验证<br/>Calibre / ICV"]
        LEC["LEC 逻辑等价<br/>Formality / Conformal"]
        STA["STA 静态时序<br/>PrimeTime"]
        EXT["Extraction 寄生提取<br/>StarRC"]
    end

    GDS["GDS out<br/>流片数据"]

    SPEC --> RTL --> SIM
    SIM --> SYN --> PNR
    PNR --> signoff
    PI & PV & LEC & STA & EXT --> GDS
    SIM -.->|"验证通过"| SYN
```

| 区域 | 颜色 | 含义 |
|------|------|------|
| **白框** | 前端 | 规格、RTL 编码、功能仿真 |
| **紫框** | 后端实现 | 综合、布局布线 |
| **大紫框 Signoff** | 签核 | 流片前最终验收 |
| **红笔圈注** | 重点 | 综合、P&R、Signoff 各子项 |

---

## 3. 全流程一图速记

```
系统规格 → RTL 编码 → 功能仿真
                          ↓
                    Synthesis（DC/DCG）
                          ↓
                    P&R（ICC2/Innovus/FC）
                          ↓
        ┌─────────────────────────────────┐
        │           Signoff               │
        │  PI │ PV │ LEC │ STA │ Extract │
        └─────────────────────────────────┘
                          ↓
                      GDS out → Foundry 流片
```

---

## 4. 前端阶段（白框）

| 阶段 | 做什么 | 常用工具 |
|------|--------|----------|
| **System Spec** | 定义功能、性能、接口 | 文档 / 需求 |
| **RTL Coding** | 用 Verilog/SystemVerilog 描述硬件 | Vim、VS Code、02-Verilog |
| **Functional Simulation** | 验证 RTL 功能正确 | VCS、Xcelium、Verilator |

**和后端的分界：** 功能仿真通过后，RTL + SDC 交给综合工具，进入后端流程。

---

## 5. Synthesis 综合（紫框 ①）

### 5.1 做什么？

```
RTL + SDC + .lib  →  门级网表 (.v) + 综合报告
```

- 将 RTL 映射到标准单元库
- 在满足时序约束下优化面积/功耗
- 输出 post-synthesis netlist

详见 03 - RTL 综合与时序。

### 5.2 课件工具

| 工具 | 厂商 | 说明 |
|------|------|------|
| **DC** | Synopsys | Design Compiler，业界最常用综合工具 |
| **DCG** | Synopsys | Design Compiler Graphical，带物理信息的综合（物理综合） |
| **Genus** | Cadence | Cadence 综合工具（课件未列，行业常用） |

**DC vs DCG：**
- **DC**：纯逻辑综合，不考虑布局
- **DCG**：综合时考虑 floorplan/物理约束，结果更接近 P&R 后时序

综合后通常跑 **LEC**（Formality）验证 RTL 与网表等价。详见 [29 - Logic Equivalence](./29-logic-equivalence-入门.md)。

---

## 6. P&R 布局布线（紫框 ②）

### 6.1 做什么？

```
网表 + LEF + SDC  →  Floorplan → Place → CTS → Route  →  DEF + GDS
```

把门级网表变成芯片上的物理位置和金属连线。

详见 04 - 后端流程 §1.2、[12 - P&R 入门](./12-pnr-入门.md)。

### 6.2 课件工具

| 工具 | 厂商 | 说明 |
|------|------|------|
| **ICC** | Synopsys | IC Compiler（上一代 P&R） |
| **ICC2** | Synopsys | IC Compiler II（当前主流） |
| **Innovus** | Cadence | Cadence P&R 工具，GUI 友好，0 基础常推荐 |
| **FC** | Synopsys | Fusion Compiler，综合 + P&R 一体化 |

| 工具 | 典型命令/阶段 |
|------|---------------|
| ICC2 | `place_opt`、`clock_opt`、`route_auto`、`route_opt` |
| Innovus | `place_opt_design`、`ccopt_design`、`route_design` |
| FC | 综合与 PR 在同一平台迭代 |

**开源替代：** OpenROAD + OpenLane（见 05 - OpenLane）。

---

## 7. Signoff 签核（大紫框）

Signoff = 流片前**最终验收**，课件列出五大块，全部通过才能 **GDS out**。

详见 20 - Signoff 入门。

### 7.1 总览表

| 缩写 | 全称 | 验证什么 | 课件工具 | 专题文档 |
|------|------|----------|----------|----------|
| **PI** | Power Integrity | 电源网络、IR Drop、EM | **RedHawk** | [27-PI](./27-power-integrity-入门.md) |
| **PV** | Physical Verification | DRC、LVS、Antenna、ERC | **Calibre / ICV** | [25-PV](./25-physical-verification-入门.md) |
| **LEC** | Logic Equivalence Check | RTL/网表功能等价 | **Formality / Conformal** | [29-LEC](./29-logic-equivalence-入门.md) |
| **STA** | Static Timing Analysis | Setup/Hold 等时序 | **PrimeTime** | [22-STA](./22-sta-checks-入门.md) |
| **EXT** | Parasitic Extraction | 互连线 R/C 寄生 | **StarRC** | [21-StarRC](./21-starrc-入门.md) |

```mermaid
flowchart LR
    PNR["P&R 完成<br/>DEF / GDS"]
    EXT["StarRC<br/>→ SPEF"]
    STA["PrimeTime<br/>+ SPEF"]
    PI["RedHawk<br/>IR/EM"]
    PV["Calibre<br/>DRC/LVS"]
    LEC["Formality<br/>LEC"]
    OK{"全部通过?"}
    GDS["GDS Tape-out"]

    PNR --> EXT --> STA
    PNR --> PI & PV & LEC
    STA & PI & PV & LEC --> OK
    OK -->|是| GDS
    OK -->|否| ECO["ECO 修复 → 重跑"]
```

### 7.2 PI — Power Integrity（RedHawk）

| 项目 | 说明 |
|------|------|
| **工具** | RedHawk（Ansys）、Voltus（Cadence） |
| **检查** | PG 连通性、IR Drop、EM、功耗 |
| **输入** | DEF、LEF、网表、活动率（SAIF/VCD） |

### 7.3 PV — Physical Verification（Calibre / ICV）

| 项目 | 说明 |
|------|------|
| **工具** | Calibre（Siemens EDA，行业事实标准）、ICV（Synopsys IC Validator） |
| **检查** | DRC、LVS、Antenna、ERC |
| **输入** | GDS + Foundry rule deck |

### 7.4 LEC — Logic Equivalence（Formality / Conformal）

| 项目 | 说明 |
|------|------|
| **工具** | Formality（Synopsys）、Conformal（Cadence） |
| **检查** | RTL vs netlist 功能等价 |
| **时机** | 综合后、P&R/ECO 后 |

### 7.5 STA — Static Timing Analysis（PrimeTime）

| 项目 | 说明 |
|------|------|
| **工具** | PrimeTime（Synopsys）、Tempus（Cadence） |
| **检查** | Setup、Hold、Recovery、Removal 等 |
| **输入** | 网表 + SDC + .lib + **SPEF**（post-route） |

P&R 内置 STA 是「自测」；Signoff 必须用 **PrimeTime + StarRC SPEF**。

### 7.6 Extraction — 寄生提取（StarRC）

| 项目 | 说明 |
|------|------|
| **工具** | StarRC（Synopsys）、Quantus（Cadence） |
| **输出** | SPEF（互连线 R/C） |
| **下游** | 供 PrimeTime 做 post-route Signoff STA |

**数据链：**

```
P&R DEF/GDS → StarRC → SPEF → PrimeTime → Timing Signoff
```

---

## 8. GDS out（最终交付）

| 项目 | 说明 |
|------|------|
| **GDS / GDSII** | 流片用的版图几何数据 |
| **谁产生** | P&R 工具从 DEF 转换，经 Signoff 后交付 foundry |
| **谁消费** | Foundry 制造、Calibre PV、StarRC 提取 |

详见 [26 - GDS 入门](./26-gds-入门.md)。

---

## 9. Synopsys vs Cadence 工具对照（完整版）

| 环节 | Synopsys | Cadence | 开源 |
|------|----------|---------|------|
| 仿真 | VCS | Xcelium | Verilator |
| 综合 | DC / DCG / FC | Genus / FC | Yosys |
| P&R | ICC / ICC2 / FC | Innovus | OpenROAD |
| LEC | Formality | Conformal | — |
| STA | PrimeTime | Tempus | OpenSTA |
| 寄生提取 | StarRC | Quantus | — |
| PV | Calibre* / ICV | Calibre* | Magic |
| PI | RedHawk* | Voltus | — |

\* Calibre、RedHawk 为第三方，但几乎所有 foundry signoff 流都会用到。

---

## 10. 后端工程师日常接触最多的工具

转行做数字后端，**不必全会操作**，但面试要能说出分工：

| 优先级 | 工具 | 你会用到什么 |
|--------|------|--------------|
| ⭐⭐⭐ | **ICC2 / Innovus** | 每天：Floorplan、Place、CTS、Route |
| ⭐⭐⭐ | **PrimeTime** | 读 STA 报告、分析 timing path |
| ⭐⭐ | **StarRC** | 理解 SPEF 从哪来、何时重跑 |
| ⭐⭐ | **Calibre** | 读 DRC/LVS 报告 |
| ⭐ | **Formality** | 知道综合/ECO 后要 LEC |
| ⭐ | **RedHawk** | 知道 IR Drop/EM signoff |
| ⭐ | **DC** | 理解综合输入输出，配合前端 |

---

## 11. 与笔记库专题的映射

| 流程阶段 | 工具 | 对应笔记 |
|----------|------|----------|
| RTL | Verilog | 02、03 |
| 综合 | DC/DCG | 03 |
| Floorplan | ICC2/Innovus | [16](./16-floorplan-入门.md) |
| P&R | ICC2/Innovus | [12](./12-pnr-入门.md) |
| CTS | ICC2/Innovus | [24](./24-cts-入门.md) |
| PI | RedHawk | [27](./27-power-integrity-入门.md)、[28](./28-vdd-vss-入门.md) |
| PV | Calibre | [25](./25-physical-verification-入门.md) |
| LEC | Formality | [29](./29-logic-equivalence-入门.md) |
| STA | PrimeTime | [22](./22-sta-checks-入门.md)、[09](./09-flip-flop-timing-check-and-path.md) |
| Extraction | StarRC | [21](./21-starrc-入门.md) |
| GDS | — | [26](./26-gds-入门.md) |
| 全流程 | — | 04、[31](./31-backend-file-formats-入门.md)、20 |

---

## 12. 面试速答

**Q：RTL2GDS 流程有哪些主要阶段？**

> 前端 RTL 编码与仿真 → 综合（DC）→ P&R（ICC2/Innovus）→ Signoff（PI/PV/LEC/STA/Extraction）→ GDS 流片。

**Q：Signoff 包含哪些检查？各用什么工具？**

> PI（RedHawk/Voltus）、PV（Calibre）、LEC（Formality）、STA（PrimeTime + StarRC SPEF）、寄生提取（StarRC）。

**Q：ICC2 和 Innovus 是什么？**

> 商业 P&R 工具，Synopsys 是 ICC2，Cadence 是 Innovus，做 Floorplan、Placement、CTS、Routing。

**Q：PrimeTime 和 StarRC 什么关系？**

> StarRC 从布线后版图提取互连线 R/C，输出 SPEF；PrimeTime 读 SPEF 做 post-route 签核级 STA。先提取，后分析。

**Q：Calibre 做什么？**

> 物理验证：DRC（设计规则）、LVS（版图与网表一致性）、Antenna 等，Signoff 必过。

---

## 13. 自检清单

- [ ] 能画出 RTL → Synthesis → P&R → Signoff → GDS 流程
- [ ] 能说出 DC、ICC2、Innovus 各是什么阶段工具
- [ ] 能列举 Signoff 五大块及对应工具
- [ ] 能解释 StarRC → SPEF → PrimeTime 的数据链
- [ ] 能区分 P&R 内置 STA 与 PrimeTime Signoff STA
- [ ] 知道 RedHawk 做 PI、Calibre 做 PV、Formality 做 LEC

---

## 14. 延伸阅读

| 资源 | 说明 |
|------|------|
| 04 - 后端流程与签核 | 流程详解、PPA、文件格式 |
| 20 - Signoff 入门 | Signoff 全景 |
| 05 - OpenLane 环境搭建 | 开源 RTL2GDS 实操 |
| [08 - 资源与求职](./08-resources-and-career.md) | 商业工具列表、转行建议 |
| [07 - 面试基础题](./07-interview-questions.md) | 后端常问概念 |
