# 35 - 数字 IC 设计全流程入门（前端与后端）

> 全局入门 · 约 40–50 分钟 · **转行后端建议首读** · 配合 04 - 后端流程与签核 阅读

[← Synopsys Tcl 入门](./59-synopsys-tcl-入门.md) | [返回索引](./README.md) | 下一篇：后端流程与签核 →

---

## 学习目标

- 建立「前端 → 网表 → 后端 → GDSII」的全景图
- 分清前端设计与后端设计的职责边界
- **重点理解红线下各步骤：做什么、为什么要做**
- 知道初学者可先略读、应精读的部分
- 为后续专题学习（Floorplan、P&R、Signoff）建立地图

---

## 1. 两段式理解：前端 vs 后端

数字 IC 设计大致可分为 **前端设计** 和 **后端设计** 两大段：

| 段落 | 输入 → 输出 | 核心工作 | 主要角色 |
|------|-------------|----------|----------|
| **前端设计** | 需求/Spec → **门级网表** | RTL 设计、IP 集成、DFT、功能验证、综合 | 前端工程师、验证工程师 |
| **后端设计** | 门级网表 → **GDSII** | 物理实现、时序/功耗/物理收敛、签核 | **数字后端工程师** |

### 1.1 前端设计在做什么？

前端工程师根据客户需求制定 **Spec（规格）**，完成 **RTL 设计**，把各类 **IP 集成** 在一起；芯片功能完成后还要做 **DFT（可测性设计）** 插入；之后进行 **验证**，确保功能正确性和完整性；最后 **综合（Synthesis）** 输出 **网表** 交给后端。

> 初学者：知道前端「产出 RTL + 网表」即可，RTL/验证细节见 01、02、03。

### 1.2 后端设计在做什么？

后端设计就是 **物理实现** 的过程：把综合后的网表，在工艺规则约束下，变成可制造的 **物理版图**，最终以 **GDSII** 格式交给芯片代工厂 **流片（Tape-out）**。

做 **Block 级** 实现时，典型步骤包括：

```
Floorplan → Placement → Clock/CTS → ClockOpt
    → Route → RouteOpt → ChipFinish
    → StarRC 抽寄生 → STA → ECO
    → PV（DRC/LVS）→ GDSII
```

还可能穿插 **功耗分析**、**DFM（可制造性）** 等问题处理。

> **本文重点：图中红线下面的部分**——初学者应先从全局掌握与数字后端相关的整条链路，后续学习才有针对性。

---

## 2. 原图：数字 IC 设计全流程

### 2.1 培训课件流程图（前端 / STA / 后端）

![数字芯片设计流程：前端（绿）、静态时序分析 STA（中）、后端 Place/CTS/Route/DRC/LVS/Tape out（橙）](./assets/digital-ic-design-flow-sta-training.png)

> 图源：数字后端培训 · STA 静态时序分析课件。左列 **前端**，右列 **后端**，中间 **STA** 贯穿综合与 P&R 各阶段；手写 **Signoff** 表示时序签核是 Tape-out 前的关键关口。

#### 前端（左列，绿色）

| 步骤 | 说明 |
|------|------|
| **功能和指标定义** | 定义芯片做什么、性能/功耗/面积目标 |
| **架构设计** | 划分模块、总线、时钟域等顶层设计 |
| **详细设计** | 编写 RTL（Verilog/SystemVerilog） |
| **功能验证（前仿真）** | RTL 级仿真，确认逻辑功能正确；有问题可反馈到架构/设计 |
| **逻辑综合、优化** | RTL → 门级网表，映射标准单元 |
| **一致性验证** | LEC：网表与 RTL 逻辑等价 |
| **DFT** | 插入 Scan 等可测性结构（图中橙色，靠近前后端交界） |

#### 静态时序分析 STA（中间）

| 要点 | 说明 |
|------|------|
| **作用** | 不跑仿真，静态计算各路径是否满足 Setup/Hold 等时序约束 |
| **连接关系** | 综合后、Place / CTS / Route 后都会跑 STA |
| **Signoff** | 图中手写标注——**Tape-out 前必须通过** 的最终时序签核 |

详见 [15 - SDC 入门](./15-sdc-入门.md)、20 - Signoff 入门。

#### 后端（右列，橙色）

| 步骤 | 说明 |
|------|------|
| **单元布局 Place** | 把标准单元摆放到 Row 上 |
| **时钟树综合 CTS** | 建时钟树，控制 skew / latency |
| **布线 Route** | 完成信号线与电源网络布线 |
| **DRC / LVS** | 物理规则检查 + 版图与网表一致性 |
| **自动生成版图** | 输出 GDSII 等版图数据 |
| **功能验证（后仿真）** | 带寄生参数的时序仿真；与前仿真形成闭环 |
| **流片 Tape out** | 将 GDS 交给 Foundry 制造 |

前后仿真关系：**前仿真** 验证 RTL 功能；**后仿真** 在布局布线、提取 RC 之后验证时序与功能。后仿发现问题可能需回到前段修改 RTL 或约束。

#### 读图提示

```
前端：Spec → 架构 → RTL → 前仿 → 综合 → LEC → DFT
                    ↓
              STA（贯穿）← Signoff
                    ↓
后端：Place → CTS → Route → DRC/LVS → 版图 → 后仿 → Tape out
```

---

### 2.2 前后端分水岭流程图

![数字 IC 设计全流程：系统设计、前端设计、后端设计](./assets/digital-ic-design-flow.png)

> 图源：培训课件流程图。图中 **红色横线** 是前后端的分水岭：**红线上 = 前端设计部分；红线下 = 后端设计部分（转行重点）**。

与 [§2.1 培训课件流程图](#21-培训课件流程图前端--sta--后端) 对照阅读：§2.1 强调 **STA 居中 + 前后仿真**；本节强调 **红线上/下** 的职责划分。

右侧标注三个大区：

| 区域 | 位置 | 转行关注度 |
|------|------|------------|
| **系统设计部分** | 最上方 | 了解即可 |
| **前端设计部分** | 红线上 | 知道分工即可 |
| **后端设计部分** | 红线下 | **重点掌握** |

---

## 3. 红线上：前端设计（初学者了解即可）

| 步骤 | 做什么 | 为什么要做 |
|------|--------|------------|
| **系统设计规划** | 定义芯片功能、性能、接口、功耗目标 | 后续 RTL 与架构的源头 |
| **模块设计（HDL 输入、验证）** | 各模块 Verilog/SystemVerilog 编码与模块级仿真 | 保证局部功能正确 |
| **顶层模块集成** | 把 CPU、SRAM、外设 IP 等拼成 Top | 形成完整芯片 RTL |
| **顶层验证** | 整芯片级功能仿真、覆盖率 | 综合前确认 RTL 行为正确 |

**前端交付给后端的典型产物：**

- RTL 源码（或综合后网表）
- SDC 时序约束
- 工艺库 / IP 的 LEF、LIB 等（见 [32 - Data Setup](./32-data-setup-入门.md)）

---

## 4. 红线下：后端设计全景（重点）

下图概括红线以下主流程与旁路检查（功耗、形式验证、STA 等）：

```mermaid
flowchart TD
    subgraph bridge["综合与交接"]
        SYN["逻辑综合 + DFT 插入<br/>Logic Synthesis"]
        LEC1["形式验证<br/>RTL vs 门级"]
        STA0["静态时序分析 STA"]
    end

    subgraph pnr["物理实现 P&R"]
        FP["版图物理规划<br/>Floorplan"]
        PL["单元布局与优化<br/>Placement"]
        CTS["时钟树综合<br/>Clock Tree Synthesis"]
        RT["详细布线<br/>Route"]
        SI["信号完整性<br/>SI Driven Routing"]
    end

    subgraph signoff["签核与交付"]
        RC["寄生参数提取<br/>RC Extraction / StarRC"]
        STA1["STA + 后仿真<br/>Timing Signoff"]
        ECO["ECO 工程变更"]
        PV["物理验证<br/>DRC & LVS"]
        FM["形式验证<br/>Formality"]
        GDS["GDSII → 代工厂流片"]
    end

    SYN --> LEC1 --> STA0
    STA0 --> FP --> PL --> CTS --> RT --> SI
    SI --> RC --> STA1
    STA1 -->|违例| ECO
    ECO --> STA1
    STA1 -->|通过| PV --> FM --> GDS

    PL -.-> PA1["功耗分析"]
    CTS -.-> STA_MID["STA"]
    RT -.-> PA2["功耗分析"]
```

---

## 5. 红线下逐步详解：做什么 & 为什么

### 5.1 逻辑综合 + DFT 插入（Logic Synthesis）

| | |
|--|--|
| **做什么** | 把 RTL 映射到标准单元库，生成门级网表；插入扫描链等 DFT 结构 |
| **为什么** | RTL 是行为描述，工厂无法直接制造；需要变成具体门电路。DFT 保证芯片可测试 |
| **工具** | Design Compiler / Genus |
| **初学者** | **先知道干什么即可**，细节见 03 - 综合与时序、[10 - DFT 选修](./10-dft-入门.md) |

---

### 5.2 形式验证（RTL 级与门级）

| | |
|--|--|
| **做什么** | 用形式化方法证明综合后网表与 RTL **逻辑等价** |
| **为什么** | 综合可能引入错误或优化过度，需在 P&R 前确认「功能没变」 |
| **工具** | Formality / Conformal |
| **初学者** | **先知道干什么即可**，详见 [29 - Logic Equivalence](./29-logic-equivalence-入门.md) |

---

### 5.3 静态时序分析 STA（综合后）

| | |
|--|--|
| **做什么** | 不跑仿真，基于 .lib 检查 setup/hold 等时序 |
| **为什么** | 综合后先粗看时序是否离谱，再进入耗时的物理实现 |
| **工具** | PrimeTime |
| **初学者** | 理解 STA 概念即可，见 03、[15 - SDC](./15-sdc-入门.md) |

---

### 5.4 版图物理规划（Floorplan）

| | |
|--|--|
| **做什么** | 根据 Top 划分的 block 形状和要求，确定 die/core 大小，摆放 **Macro**（SRAM/PLL 等）和 **IO** |
| **为什么** | 物理实现的「地基」——面积、电源、宏块位置错了，后面很难收敛 |
| **工具** | Innovus / ICC2 |
| **专题** | [16 - Floorplan 入门](./16-floorplan-入门.md)、[17 - IO Position](./17-io-position-入门.md) |

---

### 5.5 单元布局与优化（Placement）

| | |
|--|--|
| **做什么** | 在 core 区域内自动摆放标准单元，满足时序与物理约束 |
| **为什么** | 单元离得太远 → 线长增加 → 延迟变大 → 时序变差 |
| **旁路** | **功耗分析**：评估布局后动态/漏电功耗 |
| **专题** | [12 - P&R 入门](./12-pnr-入门.md) |

---

### 5.6 时钟树综合（Clock Tree Synthesis / CTS）

| | |
|--|--|
| **做什么** | 从时钟根到各个 FF 的 CLK 引脚，插入 buffer、构建时钟树，控制 **skew** 和 **latency** |
| **为什么** | 时钟到各 FF 的时刻要可控，否则 setup/hold 无法正确计算 |
| **旁路** | 形式验证（扫描网表 vs 布局网表）；**STA** 检查 post-CTS 时序 |
| **工具命令** | Innovus: `ccopt_design`；ICC2: `clock_opt` |
| **专题** | [24 - CTS 入门](./24-cts-入门.md)、[14 - Launch/Capture Path](./14-launch-capture-path-入门.md) |

> 工业界常把 **Clock**（建树）和 **ClockOpt**（时钟树优化）分开或合并执行，本质都是 CTS 阶段。

---

### 5.7 详细布线（Route）

| | |
|--|--|
| **做什么** | 把逻辑连接变成真实的金属线（signal route） |
| **为什么** | Placement 只定了单元位置，线还没连；连线带来 RC 延迟和耦合 |
| **专题** | [12 - P&R 入门](./12-pnr-入门.md) |

---

### 5.8 信号完整性分析（SI Driven Routing）

| | |
|--|--|
| **做什么** | 检查 **串扰（crosstalk）**、噪声等信号完整性问题，必要时修布线 |
| **为什么** | 纳米工艺下相邻线耦合强，可能影响时序和功能 |
| **旁路** | 形式验证（布局网表 vs CT 网表）；**功耗分析** |
| **初学者** | 知道「布线后还要查 SI」即可，深入见 [25 - Physical Verification](./25-physical-verification-入门.md) |

---

### 5.9 寄生参数提取（RC Extraction / StarRC）

| | |
|--|--|
| **做什么** | 从布线后的版图提取每条线的 **R、C**，生成 SPEF 等寄生文件 |
| **为什么** | 综合用的是 .lib 里的估算延迟；签核必须用 **真实布线后** 的寄生才算准 |
| **工具** | StarRC / QRC |
| **专题** | [21 - StarRC 入门](./21-starrc-入门.md) |

---

### 5.10 静态时序分析 + 后仿真（Timing Signoff）

| | |
|--|--|
| **做什么** | 用 SPEF + SDC 做 **签核级 STA**；可选门级后仿真验证带延时的行为 |
| **为什么** | 流片前最终确认：所有路径满足 setup/hold，无 timing violation |
| **工具** | PrimeTime（STA） |
| **专题** | 20 - Signoff、[22 - STA 检查类型](./22-sta-checks-入门.md) |

---

### 5.11 ECO（Engineering Change Order）

| | |
|--|--|
| **做什么** | 在不重跑全流程的前提下，做小范围修改（补线、换单元、微调布局） |
| **为什么** | 全量 reroute 成本高；后期少量违例常用 ECO 快速修复 |
| **旁路** | ECO 后需重新 **STA** 确认 |
| **初学者** | 理解「小改不动全身」的概念即可 |

---

### 5.12 物理验证 DRC & LVS（PV）

| | |
|--|--|
| **做什么** | **DRC**：版图是否符合代工厂制造规则；**LVS**：版图与网表是否一致 |
| **为什么** | 违反规则 → 芯片造不出来；LVS 错 → 逻辑和物理对不上 |
| **工具** | Calibre / ICV |
| **专题** | [25 - PV 入门](./25-physical-verification-入门.md)、[33 - DRC Rule Deck](./33-drc-rule-deck-入门.md) |

---

### 5.13 形式验证 Formality（签核级）

| | |
|--|--|
| **做什么** | 流片前再次确认网表与 RTL 逻辑等价 |
| **为什么** | P&R、ECO 过程中网表可能变化，最终交付前再验一次 |
| **专题** | [29 - Logic Equivalence](./29-logic-equivalence-入门.md) |

---

### 5.14 ChipFinish、RouteOpt、功耗、DFM

Block 实现中常见的补充步骤：

| 步骤 | 做什么 | 为什么 |
|------|--------|--------|
| **RouteOpt** | 布线后的时序/DRC/拥塞优化 | 初布往往有违例，需迭代收敛 |
| **ChipFinish** | 插 filler cell、补 ECO cell、导出最终网表/DEF/GDS | 交付前收尾，满足制造密度与接口要求 |
| **功耗分析** | 评估动态/静态功耗、IR Drop 等 | 避免芯片过热或电源塌陷 |
| **DFM** | 金属填充、via 优化等可制造性处理 | 提高良率 |

详见 04 - 后端流程 §1.2、[19 - DFM](./19-dfm-入门.md)、[27 - Power Integrity](./27-power-integrity-入门.md)。

---

## 6. Block 级后端步骤与工具命令对照

做单个 Block 时，Innovus 风格流程可与上图步骤对应：

| 顺序 | 流程步骤 | 英文 | 目的（一句话） |
|------|----------|------|----------------|
| 1 | 设计导入 | Design Import | 读入网表、LEF、SDC（[32 - Data Setup](./32-data-setup-入门.md)） |
| 2 | 版图规划 | Floorplan | 定形状、摆 Macro/IO |
| 3 | 电源规划 | Powerplan | 建 VDD/VSS 网络 |
| 4 | 布局 | Placement | 摆标准单元 |
| 5 | 时钟树 | Clock / CTS | 建时钟树 |
| 6 | 时钟优化 | ClockOpt | 优化 skew/latency |
| 7 | 布线 | Route | 金属连线 |
| 8 | 布线优化 | RouteOpt | 修时序/DRC/拥塞 |
| 9 | 收尾 | ChipFinish | filler、导出 GDS |
| 10 | 抽寄生 | StarRC | RTL→真实 RC |
| 11 | 签核 STA | STA Signoff | 最终时序验收 |
| 12 | 工程变更 | ECO | 小范围修复 |
| 13 | 物理验证 | PV (DRC/LVS) | 制造规则 + 一致性 |
| — | 功耗 / DFM | Power / DFM | 贯穿或 signoff 前 |

---

## 7. 初学者怎么学这条链路？

### 7.1 建议阅读顺序

```
本文（35 全局流程）→ 04 后端流程详解 → 12 P&R → 16 Floorplan → 20 Signoff → 05 OpenLane 实操
```

### 7.2 精读 vs 略读

| 类别 | 内容 | 策略 |
|------|------|------|
| **略读（知道即可）** | 逻辑综合、形式验证（RTL vs 门级）、系统设计 | 面试能一句话说清 |
| **精读（后端核心）** | Floorplan、Placement、CTS、Route、StarRC、STA、ECO、PV | 配合专题文档逐个突破 |
| **实操** | OpenLane 跑通 RTL→GDS | 05 - OpenLane |

### 7.3 学完全文你应该能回答

1. 前端和后端的分界是什么？（网表）
2. 后端输入什么、输出什么？（网表 → GDSII）
3. 为什么要有 CTS？为什么 Route 后还要 StarRC？
4. DRC 和 LVS 分别查什么？
5. ECO 在什么场景用？

---

## 8. 面试速记

**Q：数字 IC 前端和后端分别做什么？**

> 前端：Spec → RTL → 验证 → 综合 → 网表。后端：网表 → 物理实现（Floorplan/Place/CTS/Route）→ 签核（STA/RC/PV）→ GDSII 流片。

**Q：后端流程里最关键的几步？**

> Floorplan 定格局；Placement 定单元位置；CTS 建时钟树；Route 连线；StarRC 抽真实寄生；STA 签核时序；DRC/LVS 保证可制造。

**Q：为什么 Route 之后还要做 RC 提取和 STA？**

> 综合和布局阶段用的是估算延迟；只有布线完成后才能知道真实线长和耦合电容，必须用 StarRC 抽寄生再做签核级 STA。

---

## 9. 自检清单

- [ ] 能画出「前端 → 网表 → 后端 → GDS」主链路
- [ ] 能说出图中红线上 4 个前端步骤各自目的
- [ ] 能说出红线下至少 8 个后端步骤及「为什么需要」
- [ ] 知道综合、形式验证初学者只需了解概念
- [ ] 知道 Block 流程中 Floorplan / CTS / Route / StarRC / PV 的先后顺序
- [ ] 能对应到本仓库中的专题文档编号

---

## 10. 延伸阅读

| 文档 | 说明 |
|------|------|
| 04 - 后端流程与签核 | PR 分阶段详解 + OptDesign |
| [36 - 标准单元库入门](./36-standard-cell-library-入门.md) | 网表里的 INV/NAND/DFF 是什么 |
| [30 - RTL2GDS 流程与工具链](./30-rtl2gds-flow-and-tools-入门.md) | 商业 EDA 工具对照 |
| [32 - Data Setup 入门](./32-data-setup-入门.md) | 进 Innovus 前的数据准备 |
| 20 - Signoff 入门 | STA/DRC/LVS 签核全景 |
| 06 - 按周学习计划 | 12 周执行计划 |
| [ic-digital-backend-learning-roadmap](./ic-digital-backend-learning-roadmap.md) | 转行总路线 |
