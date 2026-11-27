# 16 - Floorplan 入门（布局规划）

> 专题入门 · 约 45–60 分钟 · 配合 04 - 后端流程 与 [12 - P&R 入门](./12-pnr-入门.md) 阅读

[← P&R 入门](./12-pnr-入门.md) | [返回索引](./README.md) | 下一篇：OpenLane 搭建 →

---

## 学习目标

- 理解 Floorplan 在 P&R 流程中的位置与作用
- 掌握 Die Size、IO Position、Macro Position、Power Mesh 等核心概念
- 知道 Floorplan 定错会对 Congestion、时序、IR Drop 产生什么影响
- 能口述 Floorplan 阶段的主要任务与规划原则

> Row / Site 摆放网格详见 [37 - Row 与 Site 入门](./37-row-site-入门.md)。

## 1. Floorplan 是什么

**Floorplan（布局规划）** 是 P&R 的**第一步**：在摆具体标准单元之前，先定芯片的**物理骨架**。

```
综合网表（只有逻辑连接，没有坐标）
        ↓
   Floorplan  ← 定骨架
        ↓
   Placement → CTS → Routing
```

### 1.1 类比

| 类比 | Floorplan |
|------|-----------|
| 城市规划 | 先定城市边界、主干道、大型建筑、电网、出入口 |
| 后端 P&R | 先定 die 面积、macro、电源、IO，再填标准单元 |

### 1.2 为什么在第一位

| 顺序 | 原因 |
|------|------|
| Floorplan 最先 | 定面积、macro、电源，后面都在这个框里 |
| Placement 其次 | 在 core area 内摆标准单元 |
| CTS 再次 | 知道 FF 位置后建时钟树 |
| Route 最后 | cell 和 clock 就位后再连 signal net |

**核心直觉：Floorplan 定错，后面很难救。**

---

## 2. Floorplan 总览

| 任务 | 一句话 | 类比 |
|------|--------|------|
| **Die Size** | 芯片多大 | 城市边界 |
| **Core Area** | 标准单元能摆的区域 | 住宅区 |
| **Macro Placement** | SRAM、PLL 等大块 IP 放哪 | 大型建筑 |
| **IO Position** | 信号 pin 从芯片边缘哪出去 | 城市出入口 |
| **Power Plan / Power Mesh** | VDD/VSS 怎么供电 | 电网 |
| **Others** | 通道、blockage、利用率等 | 道路与禁区规划 |

典型俯视图：

```
┌────────────────────────────────────────┐
│  IO IO IO IO IO IO IO IO IO IO IO IO   │  ← IO Ring
│  IO  ┌──────────┐    ┌──────────┐  IO  │
│  IO  │  SRAM    │    │  SRAM    │  IO  │  ← Macro
│  IO  └──────────┘    └──────────┘  IO  │
│  IO  ┌────────────────────────────┐ IO │
│  IO  │      Standard Cells        │ IO │  ← Core
│  IO  └────────────────────────────┘ IO │
│  IO IO IO IO IO IO IO IO IO IO IO IO   │
└────────────────────────────────────────┘
```

### 2.1 四要素规划顺序与联动

Die Size、IO、Macro、Power Mesh **不是独立决策**，会互相牵制。实操上常见顺序：

```
1. 估算 Die Size（门数 + macro + 利用率）
        ↓
2. 摆 Macro（占大块、定通道）
        ↓
3. 分配 IO Position（贴封装、贴相关模块）
        ↓
4. 建 Power Mesh（在剩余空间里抢金属层）
        ↓
5. 反查 Die Size（macro/电源/IO 占太多 → 扩大或提高利用率）
```

| 联动关系 | 说明 |
|----------|------|
| **Macro → Die Size** | macro 越大，core 可用面积越小，die 可能要加大 |
| **Macro → IO** | SRAM 读数据口应靠近接 DDR/总线的 IO 侧 |
| **IO → Die Size** | IO ring 占边缘一圈，pad 越多 die  perimeter 越长 |
| **Power Mesh → 布线** | strap 越密，M4/M5 被占越多 → 信号 route 拥塞 |
| **Die Size → 全部** | die 太小则 macro、电源、IO 全挤在一起 |

**记忆口诀：** 先定「有多大」（die），再定「大块放哪」（macro），再定「信号从哪进出」（IO），最后定「电怎么送到每个 cell」（power mesh）—— 四步往往要 **迭代 2–3 轮**。

---

## 3. Die Size（芯片尺寸）

### 3.1 定义

整个 die 的物理面积（长 × 宽），通常以 μm 或 mm 为单位。

### 3.2 怎么定

Die size 不是随便画的，一般由多方约束**反推**：

| 输入因素 | 影响 |
|----------|------|
| 综合后的**门数 / 面积** | 需要多少 core 面积 |
| **Macro 数量和尺寸** | SRAM、模拟 IP 占多大块 |
| **目标利用率（Utilization）** | 通常 60%–80%，留空间给布线 |
| **封装 / 成本** | 面积越大，单颗芯片成本越高 |
| **时序目标** | 面积太小 → 密度高 → 拥塞 → 时序差 |

常见思路：

```
Core 所需面积 ≈ 标准单元面积 / 目标利用率
Die 面积     ≈ Core + Macro 区域 + IO Ring + 电源环/边距
```

### 3.3 太大 vs 太小

| 情况 | 后果 |
|------|------|
| Die **太小** | Placement 密度过高 → Congestion → Route 失败或绕远路 → setup 违例 |
| Die **太大** | 线变长、电容变大 → 延迟增加、功耗上升、成本浪费 |

### 3.4 相关概念

| 术语 | 含义 |
|------|------|
| **Aspect Ratio** | 长宽比（如 1:1 方形 vs 细长形），影响布线方向和 macro 摆放 |
| **Core Utilization** | core 里标准单元占可用面积的比例 |
| **Shrink / Expand** | 时序或拥塞不达标时，迭代调整 die size |

### 3.5 估算示例（直觉）

假设综合后标准单元总面积 **0.5 mm²**，目标利用率 **70%**，另有 macro 占 **0.3 mm²**：

```
Core 所需面积 ≈ 0.5 / 0.7 ≈ 0.71 mm²
Die 逻辑区     ≈ 0.71 + 0.3 ≈ 1.0 mm²（未含 IO ring、power ring 边距）
```

若第一次 P&R 后 **Congestion > 5%** 或 **Setup WNS 负很多**，常见做法是 **Expand die 5%–10%** 再跑，而不是硬挤。

---

## 4. IO Position（IO 引脚位置）

> 专题深入见 [17 - IO Position 与 IO 类型入门](./17-io-position-入门.md)。

### 4.1 定义

芯片与封装/外界通信的 **pin** 摆在 die **边缘**的什么位置。

### 4.2 为什么重要

| 影响 | 说明 |
|------|------|
| **IO 时序** | 信号从 core 到 pad 要走一段距离，影响 Input-to-Reg、Reg-to-Output 路径 |
| **封装匹配** | 需与 bonding / bump 位置对应，摆错会导致封装无法连线 |
| **信号完整性** | 高速接口（DDR、PCIe）通常要成组、对称摆放 |

### 4.3 常见规划原则

| 原则 | 说明 |
|------|------|
| **按功能分组** | 时钟、复位、数据总线、模拟 IO 分开 |
| **靠近相关模块** | DDR 控制器旁放 DDR IO，减少内部走线 |
| **电源 IO 分布** | VDD/VSS pad 沿边缘均匀分布，降低 IR Drop |
| **避免热点** | 大量翻转的 IO 不要挤在同一小段边缘 |

### 4.4 与 SDC 的关系

IO 位置定下来后，内部到 pad 的走线长度才大致可知，才能合理写 `set_input_delay` / `set_output_delay`。详见 [15 - SDC 入门](./15-sdc-入门.md)。

### 4.5 相关概念

| 术语 | 含义 |
|------|------|
| **IO Ring** | 芯片最外圈放 pad cell 的区域 |
| **Pin Assignment** | 把网表 port 映射到具体 pad 位置 |
| **Flip Chip / Wire Bond** | 封装方式不同，IO 布局策略不同 |

### 4.6 常见 IO 布局模式

| 模式 | 适用场景 |
|------|----------|
| **按边分组** | 北：时钟/复位；东：DDR；南：GPIO；西：JTAG |
| **Corner 放模拟** | PLL、ADC 等模拟 IO 放角落，远离数字翻转 |
| **Byte Lane 对齐** | DDR 等宽总线按 byte 连续排列，方便等长布线 |
| **电源穿插** | 每 N 个信号 pad 插一对 VDD/VSS，避免边缘供电弱 |

Pin Assignment 流程：`网表 port` → `封装 bump 位置约束` → `物理 pad 坐标` → 写进 DEF，供后续 route 和 IO timing 分析。

---

## 5. Macro Position（宏单元放置）

### 5.1 定义

把 **SRAM、ROM、PLL、ADC/DAC、Hard IP** 等「大块」预先摆在 core 里。它们不像标准单元那样一行行排，而是固定矩形黑盒。

### 5.2 为什么单独规划

Macro 通常：

- **面积大**，占掉大量布线通道
- **引脚在边缘**，信号要从 macro 边界进出
- **时序敏感**（如 SRAM 读端口到逻辑的路径）
- 摆放不当会制造 **布线瓶颈**

### 5.3 摆放原则（实操高频）

| 原则 | 原因 |
|------|------|
| **Pin 朝向逻辑** | macro 的 pin 面朝需要通信的标准单元区域 |
| **避免通道堵死** | 不要把 macro 摆成「墙」，挡住东西向/南北向走线 |
| **对称 / 成对** | 双 port SRAM 常对称放，均衡线长 |
| **留 Halo（保护区）** | macro 周围留空，禁止放标准单元，专供布线 |
| **模拟与数字分离** | 减少噪声干扰 |
| **考虑电源** | 大 macro 附近要加强供电 |

### 5.4 摆错会怎样

```
Macro 挡在两条模块之间
    → 信号必须绕远
    → wire delay 变大
    → setup 违例 + Congestion
```

这是 Floorplan 阶段最经典的「定错难救」场景之一。

### 5.5 相关概念

| 术语 | 含义 |
|------|------|
| **Hard Macro** | 固定版图 IP，不可拆 |
| **Soft Macro** | 可综合的模块，最终仍变成标准单元 |
| **Halo / Keepout** | macro 周围的禁摆区 |
| **Blockage** | 告诉工具某区域不能放 cell 或不能走线 |

### 5.6 常见 Macro 布局模式

```
模式 A：Perimeter（沿边）          模式 B：Island（中央岛）
┌──────────────────────┐          ┌──────────────────────┐
│ [SRAM]          [SRAM]│          │      ┌────────┐      │
│   ┌──────────────┐   │          │      │  CPU   │      │
│   │  Standard    │   │          │      │  Core  │      │
│   │  Cells       │   │          │      └────────┘      │
│   └──────────────┘   │          │ [SRAM]        [SRAM] │
└──────────────────────┘          └──────────────────────┘
  适合 macro 少、core 大            适合 macro 围合 core
```

| 模式 | 优点 | 注意 |
|------|------|------|
| **Perimeter** | core 完整、通道清晰 | macro 不要封死一条边的 IO 通道 |
| **Island / 分列** | 模块间走线短 | macro 之间必须留 **≥ N 个 row 的 halo** |
| **对称成对** | 双 port SRAM 线长均衡 | pin 朝向要一致 |

Halo 宽度经验值：通常为 **2–10 μm** 或 **若干 row 高度**，取决于 macro 引脚密度和下方金属层规划；引脚越多、halo 应越大。

---

## 6. Power Mesh / Power Plan（电源规划）

### 6.1 定义

规划 **VDD** 和 **VSS** 如何从 pad 送到全芯片每个标准单元。**Power Mesh** 是其中一种具体实现方式——用多层金属形成网格状供电。

### 6.2 为什么 Floorplan 阶段就要做

所有标准单元都要接 VDD/VSS。电源网络太弱会导致：

| 问题 | 后果 |
|------|------|
| **IR Drop** | 电压掉太多 → 单元变慢 → setup 违例 |
| **EM（电迁移）** | 电流过大的窄线，长期可靠性差 |
| **局部供电不足** | 高翻转区域（时钟树、总线）性能下降 |

### 6.3 电源结构（从外到内）

```
1. IO Pad 上的电源 pin
        ↓
2. Power Ring（环绕 core 的电源环）
        ↓
3. Power Stripe / Strap（穿过 core 的粗电源条）
        ↓
4. Power Mesh（网格状，多层金属纵横交错）
        ↓
5. Standard Cell 行的 VDD/VSS rail（M1 层，每行单元直接接入）
```

示意图：

```
┌─────────────────────────────────┐
│ VDD Ring ─────────────────────  │
│  │     │     │     │     │     │  ← Vertical Straps
│  ┼─────┼─────┼─────┼─────┼────┤
│  │     │     │     │     │     │
│  ┼─────┼─────┼─────┼─────┼────┤  ← Mesh 网格
│  │     │     │     │     │     │
│ VSS Ring ─────────────────────  │
└─────────────────────────────────┘
```

### 6.4 Ring vs Stripe vs Mesh

| 结构 | 作用 |
|------|------|
| **Power Ring** | 沿 core 边界一圈，从 pad 引入大电流 |
| **Power Stripe** | 粗电源条，周期性穿过 core，向下供电 |
| **Power Mesh** | 多层金属形成网格，降低电阻，均匀供电 |
| **Follow-pin** | 细线连接 cell row 的 rail 到上层电源 |

### 6.5 规划时要权衡

| 加粗电源 | 好处 | 代价 |
|----------|------|------|
| 更多 strap / 更密 mesh | IR Drop 小、供电更稳 | 占用布线资源 → 信号线更难走 → 拥塞 |

电源规划和布线资源是**抢金属层**的关系，Floorplan 就要预估。

### 6.6 IR Drop 直觉

```
IR Drop = I × R

I = 该区域同时翻转的单元电流（时钟树、总线最猛）
R = 从 pad 到该点的电源网络电阻（线细、路远 → R 大）
```

| 现象 | 可能原因 | Floorplan 侧修法 |
|------|----------|------------------|
| 芯片中心电压低 | mesh 稀疏、strap 不够 | 加 stripe 密度、加一层 mesh |
| macro 旁慢 | 大 macro 抽电流猛 | macro 旁加局部 strap |
| 某条总线附近违例 | 高翻转 + 供电弱 | 该 region 加粗 VDD |

Signoff 阶段用 **RedHawk / Voltus** 等做 IR Drop 分析；Floorplan 阶段靠经验和 stripe pitch 预估，避免后期大改。专题见 [46 - IR Drop 入门](./46-ir-drop-入门.md)、[27 - Power Integrity](./27-power-integrity-入门.md)。

### 6.7 Mesh 密度 vs 拥塞

| Stripe 间距 | 效果 |
|-------------|------|
| 较密（如每 50–100 μm） | IR Drop 好，但占 M4/M5 → 信号 route 难 |
| 较疏（如每 200 μm+） | 布线资源多，但中心 IR Drop 风险大 |

**原则：** 先保证 **Ring + 基本 Stripe** 通全 chip，再根据 IR 报告局部 **加粗 hotspot**；不要一开始就把 mesh 拉满。

---

## 7. Others（其他 Floorplan 内容）

### 7.1 Core Area（核心区域）

标准单元只能摆在 **core** 里，不包括 IO ring、power ring 等。

```
Die = IO Ring + Core + 各种边距
```

### 7.2 Blockage / Region

| 类型 | 用途 |
|------|------|
| **Placement Blockage** | 某区域禁止放标准单元（macro halo、通道） |
| **Routing Blockage** | 某区域禁止走线（模拟区、预留给电源） |
| **Guide / Region** | 引导某模块的 cell 聚在指定区域 |

### 7.3 通道规划（Routing Channel）

Floorplan 要**主动留走廊**，尤其 macro 之间、macro 与 core 边界之间。否则 Placement 把 cell 塞满后，Route 无路可走。

### 7.4 时钟规划（早期）

虽然 CTS 在 Placement 之后，但 Floorplan 阶段常做：

- 预留 **clock trunk** 通道
- 决定 clock root 大致位置
- 避免 macro 挡住主时钟干线的走向

详见 [14 - Launch/Capture Path 入门](./14-launch-capture-path-入门.md)。

### 7.5 Tap Cell / Endcap / Filler

Well Tap 与 Latch-up 详解见 [44 - MOS 终端与 N-Well §4–§5](./44-mos-gate-sd-nwell-入门.md#5-well-tap-cell阱接触单元详解)。

| 单元 | 作用 | 何时处理 |
|------|------|----------|
| **Well Tap Cell** | VDD/VSS → NWELL/substrate，**防 latch-up** | Floorplan / Placement 后 `addTapCell` |
| **Endcap** | row 两端封口，满足 DRC；部分含 tap | Placement 前后 |
| **Filler** | 填 row 空隙、满足 metal density | Placement 后补齐 |

**不要混淆：** Well Tap 防 **latch-up**；Filler 只填缝；Antenna cell 保护 **Gate**。

### 7.6 Multi-Voltage / Power Domain（进阶）

若设计有多个电源域（如 CPU 1.0V、SRAM 0.8V）：

- Floorplan 要划分 **voltage island**
- 放置 **level shifter** 区域
- 规划 **power switch** 位置（power gating）

### 7.7 与 Congestion / Timing 的关系

```
Die size / 利用率  →  密度  →  Congestion
Macro / IO 位置    →  线长  →  Wire delay  →  Setup/Hold
Power mesh 强度    →  IR Drop  →  单元实际速度
```

---

## 8. Floorplan 定错 vs 定对

| 问题 | 典型后果 | 修法难度 |
|------|----------|----------|
| Die 太小 | 拥塞、时序差 | 需 expand die，大改 |
| Macro 挡路 | 局部拥塞、长路径 | 回退 Floorplan |
| IO 离逻辑远 | IO 时序违例 | 改 pin 位置或加 pipeline |
| 电源太弱 | IR Drop、性能掉 | 加 strap，占布线资源 |
| 没留 halo | macro 旁无法布线 | 重做 macro 摆放 |

---

## 9. 工具与文件

| 环节 | Synopsys | Cadence | 开源（OpenROAD） |
|------|----------|---------|------------------|
| Floorplan | ICC2 | Innovus | initFloorplan |

| 文件 | 与 Floorplan 的关系 |
|------|---------------------|
| **网表 (.v)** | 逻辑连接，无物理坐标 |
| **LEF** | 单元/macro 尺寸、row 规则 |
| **SDC** | 时序约束，影响 die size 估算 |
| **DEF** | Floorplan 后记录 die/core/macro/IO 等物理信息 |

详见 04 - 后端流程 §3。

---

## 10. 面试速答

**Q：Floorplan 阶段做什么？**

> 确定 die size、macro 摆放、电源规划（power ring/stripe/mesh）、IO pin 分配。影响后续布线拥塞、时序和 IR Drop。

**Q：Floorplan 为什么最重要？**

> 它定的是物理骨架，后面 Placement、CTS、Route 都在这个框里做。Macro 挡路、电源太弱、die 太小等问题，后期很难靠局部优化救回来。

**Q：Power Mesh 和 Power Ring 有什么区别？**

> Ring 沿 core 边界引入电源；Stripe/Mesh 在 core 内部用粗金属条或网格把电送到每个标准单元行。Ring 负责「引进来」，Mesh 负责「送到位」。

---

## 11. 自检清单

- [ ] 能解释 Floorplan 在 P&R 流程中的位置
- [ ] 能说出 Die Size、IO、Macro、Power Plan 各自的作用
- [ ] 知道 macro halo 和 blockage 的用途
- [ ] 能区分 Power Ring、Stripe、Mesh
- [ ] 知道 Floorplan 与 Congestion、IR Drop、时序的关系
- [ ] 能口述 Floorplan 定错的典型后果

---

## 12. 延伸阅读

| 资源 | 说明 |
|------|------|
| 04 - 后端流程与签核 | 全流程鸟瞰、Signoff、文件格式 |
| [12 - P&R 入门](./12-pnr-入门.md) | Floorplan → Placement → CTS → Route 四步详解 |
| 05 - OpenLane 环境搭建 | 动手看真实 floorplan |
| [14 - Launch/Capture Path 入门](./14-launch-capture-path-入门.md) | 时钟路径、CTS 相关 |
| [15 - SDC 入门](./15-sdc-入门.md) | IO delay 约束 |
| [17 - IO Position 与 IO 类型入门](./17-io-position-入门.md) | IO 引脚位置、Pad 分类（本篇 §4 专题） |
| [38 - Port、Terminal、Pin 入门](./38-port-terminal-pin-入门.md) | 摆放 port、create terminal（本篇 Floorplan 基础） |
| [42 - PLL 入门](./42-pll-入门.md) | PLL Macro 摆放、模拟电源、时钟 root |
| [23 - Cortex-A7 MPCore 架构入门](./23-cortex-a7-mpcore-架构入门.md) | 多核 SoC 架构与 Macro 摆放直觉（案例） |
| [27 - Power Integrity 入门](./27-power-integrity-入门.md) | PG 网络、IR Drop、EM（本篇 §6 深入） |
| [28 - VDD 与 VSS 入门](./28-vdd-vss-入门.md) | VDD/VSS 基础、Row Rail、供电路径 |
| [53 - Metal Stack 入门](./53-metal-stack-入门.md) | Power/Clock/Signal 金属层分配（本篇 Powerplan 配套） |
| [07 - 面试基础题](./07-interview-questions.md) | Q17 Floorplan、Q23 IR Drop 面试题 |
| [面试汇总 · PnR 物理概念 Die→Stripe](./面试汇总/03-pnr-physical-concepts-die-to-stripe.md) | Die/Rail/Stripe/Tap/Halo 等 PnR 物理概念串讲 |
