# 12 - P&R 入门（布局布线）

> Phase 2 专题 · 建议 1–2 周 · 配合 04 - 后端流程 阅读

← 后端流程 | [返回索引](./README.md) | 下一篇：OpenLane 搭建 →

---

## 学习目标

- 理解 P&R 在整个后端流程中的位置
- 搞清 Floorplan、Placement、CTS、Routing 各干什么
- 知道标准单元、连线、LEF/DEF 等基础概念
- 理解时序收敛（Timing Closure）和后端工程师的日常
- 为 OpenLane 实操建立概念基础

---

## 1. P&R 是什么？

**P&R（Place & Route，布局布线）** = 把综合后的门级网表，变成芯片上**真实的物理位置和金属连线**。

```
RTL + SDC
    ↓ 综合（Synthesis）
门级网表（.v）—— 只有逻辑连接，没有物理位置
    ↓
┌─────────────────────────────────────┐
│  P&R                                │
│  Floorplan → Placement → CTS → Route │
└─────────────────────────────────────┘
    ↓
版图（GDS）→ 流片制造
```

| 阶段 | 分工 |
|------|------|
| **综合** | 决定「用什么门」 |
| **P&R** | 决定「门放在哪、线怎么连」 |

### 与编译器的类比

| 编译器 | 后端 |
|--------|------|
| 源码 | RTL |
| 目标码 | 门级网表 |
| 链接 + 加载地址 | **P&R** |
| 二进制文件 | GDS 版图 |

---

## 2. P&R 在「摆」和「连」什么？

### 2.1 标准单元（Standard Cell）

网表最终映射成工艺厂提供的标准单元，例如 INV、NAND2、DFF、BUF 等。

每个单元有固定 **高度**（如 2.16μm），**宽度** 随功能变化，只能摆在合法的 **Row（行）** 里：

```
  ┌──┐ ┌────┐ ┌──┐ ┌──────┐ ┌──┐
  │  │ │    │ │  │ │      │ │  │   ← 同一 row，高度相同
  └──┘ └────┘ └──┘ └──────┘ └──┘
  ───────────────────────────────  ← VDD
  ───────────────────────────────  ← VSS
```

### 2.2 连线（Net / Wire）

网表里 `A → B` 的逻辑连接，在物理上是 **金属线**，可能跨越多层：

| 金属层 | 典型用途 |
|--------|----------|
| M1 | 局部短线 |
| M2–M5 | 较长距离 |
| 更高层 | 长距离、电源、时钟 |

**关键直觉：** 线越长、越绕，**延迟越大**，时序越差。P&R 的核心矛盾是：既要连上，又要快、又要塞得进。

---

## 3. P&R 的三个「原材料」

| 文件 | 是什么 | 类比 |
|------|--------|------|
| **网表 (.v)** | 谁连谁（逻辑） | 电路原理图 |
| **LEF** | 单元长宽、引脚位置、row 规则 | 积木尺寸说明书 |
| **SDC** | 时钟频率、IO 时序 | 性能合同 |

P&R 过程中产生 **DEF**——记录每个 cell 的坐标、每条 net 的走线，是核心中间文件。

```
网表（逻辑） + LEF（物理规则） → P&R → DEF（物理结果） → GDS（最终版图）
```

详见 04 - 后端流程 §3。

---

## 4. 四步详解

整体顺序（**顺序很重要**）：

```
Floorplan → Placement → CTS → Routing
  规划        摆单元      建时钟树    连线
```

---

### 4.1 Floorplan（布局规划）—— 先画「城市地图」

在摆具体逻辑之前，先定芯片的 **骨架**。

| 任务 | 说明 | 类比 |
|------|------|------|
| **Die Size** | 芯片总面积 | 城市边界 |
| **Macro 放置** | SRAM、PLL 等大块 IP | 大型建筑 |
| **Power Plan** | VDD/VSS 电源网络 | 电网 |
| **IO Pin** | 信号从芯片边缘哪出去 | 城市出入口 |
| **Core Area** | 标准单元可用区域 | 住宅区 |

```
┌────────────────────────────────────────┐
│  IO IO IO IO IO IO IO IO IO IO IO IO   │
│  IO  ┌──────────┐    ┌──────────┐  IO  │
│  IO  │  SRAM    │    │  SRAM    │  IO  │
│  IO  └──────────┘    └──────────┘  IO  │
│  IO  ┌────────────────────────────┐ IO │
│  IO  │      Standard Cells        │ IO │  ← Core
│  IO  └────────────────────────────┘ IO │
│  IO IO IO IO IO IO IO IO IO IO IO IO   │
└────────────────────────────────────────┘
```

**Floorplan 定错，后面很难救：**

- Macro 挡路 → **布线拥塞（Congestion）**
- 电源太弱 → **IR Drop**（电压掉太多，单元变慢）
- 模块离太远 → **时序路径太长**

详见 [16 - Floorplan 入门](./16-floorplan-入门.md)（Die size、IO、Macro、Power mesh 等专题）。

---

### 4.2 Placement（布局）—— 把单元摆上去

把网表里每个标准单元，放到 core area 的 **合法位置**。

| 阶段 | 做什么 |
|------|--------|
| **Global Placement** | 粗略摆放，优化线长、时序估计（允许虚拟重叠） |
| **Detail Placement** | 合法化：对齐 row、不重叠、满足间距 |

#### Placement 在优化什么？

同时在权衡 **PPA**：

```
        Performance（时序）
              /\
             /  \
            / PPA \
          /________\
    Power          Area
```

| 目标 | 做法 |
|------|------|
| 时序好 | 关键路径上的 cell 放近 |
| 面积小 | cell 排得密 |
| 功耗低 | 减少长线 |

#### 关键概念

| 术语 | 含义 |
|------|------|
| **Wirelength** | 预估线长，越短通常 delay 越小 |
| **Density** | 某区域 cell 密度，太挤 → 后面 Route 拥塞 |
| **Timing-driven Placement** | 边摆边看 STA，critical path 优先靠近 |

**类比：** Floorplan 定功能区；Placement 定每栋楼的具体地块。

---

### 4.3 CTS（Clock Tree Synthesis）—— 给全芯片「同时敲钟」

时钟要同时驱动 **成千上万个 FF**，对 **skew（偏斜）** 极其敏感。

#### 问题：Clock Skew

```
         Clock Root
              │
         ┌────┴────┐
        BUF       BUF
        │          │
      ┌─┴─┐      ┌─┴─┐
     FF  FF     FF  FF
      ↑          ↑
   早到        晚到   → skew 吃掉 setup/hold 裕量
```

#### CTS 做什么？

1. 在 clock path 上 **插入 buffer**
2. 调整树形结构，各分支 **延迟尽量均衡**
3. 控制 **latency**（根到叶的总延迟）

```
         CLK_IN
            │
          [Root Buf]
         ╱    │    ╲
      [Buf] [Buf] [Buf]
       ╱╲    ╱╲    ╱╲
      FF FF FF FF FF FF
```

**注意：** 时钟网络 **功耗很大**（可达 30%+）；CTS 后 Hold 违例较常见。

**类比：** 给所有学校同时打铃——中间要加「中继站」（buffer），保证每校听到的时间差不多。

详见 03 - 时序基础 §3.3 时钟偏斜 与 [24 - CTS 入门](./24-cts-入门.md)。

---

### 4.4 Routing（布线）—— 连成真实电路

Placement 只定了 cell 位置；**net 还没物理连线**。Routing 把逻辑连接变成金属线。

| 阶段 | 做什么 |
|------|--------|
| **Global Route** | 规划每条 net 大致走哪条通道 |
| **Detail Route** | 在具体 metal track 上连线，满足 DRC |

#### DRC（Design Rule Check）

| 规则 | 含义 |
|------|------|
| 最小线宽 | 线太细造不出来 |
| 最小间距 | 太近会短路/串扰 |
| Via 规则 | 层间孔有尺寸要求 |

Route 完必须 **DRC Clean**，否则无法流片。

#### 拥塞（Congestion）

```
某区域 cell 太密 + 线太多 → track 不够 → 绕远路或失败
```

后果：延迟变大（setup 违例）或 Route 直接失败。

#### 寄生参数与 Post-Route STA

线有 **电阻 R** 和 **电容 C**。Route 之后用 **SPEF** 提取 RC，做真实 STA：

```
Pre-Route STA：估算延迟，往往偏乐观
Post-Route STA：真实 RC，可能出新违例
```

**类比：** Global Route = 导航规划路线；Detail Route = 实际铺电缆，要避障、满足规范。

---

## 5. 为什么是这个顺序？

| 顺序 | 原因 |
|------|------|
| Floorplan 最先 | 定面积、macro、电源，后面都在这个框里 |
| Placement 在 CTS 前 | 先知道 FF 在哪，才能建时钟树到它们 |
| CTS 在 Route 前 | 时钟是大 net，先占通道，避免和普通信号抢路 |
| Route 最后 | cell 和 clock 就位后，再连 signal net |

实际项目会有 **迭代**（Route 拥塞 → 回退调整 Placement），但大方向如此。

---

## 6. 时序收敛（Timing Closure）

P&R 不是跑一遍就结束：

```
Placement → CTS → Route → STA
                ↑              │
                └── 违例？优化 ←┘
```

### 关键指标

| 指标 | 含义 |
|------|------|
| **WNS** | Worst Negative Slack，最差路径余量（负 = 违例） |
| **TNS** | Total Negative Slack，所有违例路径 slack 之和 |
| **Slack > 0** | 满足时序 ✅ |

### 常见问题与修法

| 问题 | 常见原因 | 常见修法 |
|------|----------|----------|
| Setup 违例 | 路径太长、cell 太慢 | upsize cell、换 fast VT、缩短距离 |
| Hold 违例 | 数据太快、clock skew | 插 delay buffer、调 CTS |
| Congestion | 区域太挤 | spread cell、改 floorplan |
| IR Drop | 电源弱 | 加强 power strap、降 density |

### 延迟从哪来？

```
Launch FF → 组合逻辑 delay → 布线 delay → Capture FF
              ↑                  ↑
           cell delay        wire delay（P&R 主要影响这块）
```

**判断违例归属：** 逻辑层级太深 → 可能改 RTL；只是线太长 → 后端优化 placement/route。

---

## 7. 工具对照

| 环节 | Synopsys | Cadence | 开源（OpenROAD） |
|------|----------|---------|------------------|
| P&R | ICC2 | Innovus | OpenLane |
| STA | PrimeTime | Tempus | OpenSTA |
| Floorplan | ✓ | ✓ | initFloorplan |
| Placement | ✓ | ✓ | RePlAce / OpenDP |
| CTS | ✓ | ✓ | TritonCTS |
| Routing | ✓ | ✓ | TritonRoute |

详见 05 - OpenLane 环境搭建 动手跑一遍。

---

## 8. 一张总图

```mermaid
flowchart TB
    subgraph input["输入"]
        NL["网表 .v"]
        LEF["物理库 LEF"]
        SDC["约束 SDC"]
    end

    subgraph pr["P&R"]
        FP["Floorplan\n定面积、macro、电源"]
        PL["Placement\n摆标准单元"]
        CTS["CTS\n建时钟树"]
        RT["Routing\n金属连线"]
    end

    subgraph check["检查与迭代"]
        STA["STA 时序"]
        DRC["DRC 物理规则"]
        CONG["Congestion 拥塞"]
    end

    subgraph out["输出"]
        GDS["GDS 版图 → 流片"]
    end

    NL --> FP
    LEF --> FP
    SDC --> FP
    FP --> PL --> CTS --> RT
    RT --> STA & DRC & CONG
    STA & DRC & CONG -->|违例| PL
    STA & DRC & CONG -->|通过| GDS
```

---

## 9. 一句话总结

| 概念 | 一句话 |
|------|--------|
| **P&R** | 把网表变成物理位置 + 金属连线 |
| **Floorplan** | 定芯片骨架：面积、macro、电源、IO |
| **Placement** | 把标准单元摆到合法位置 |
| **CTS** | 建时钟树，控制 skew |
| **Routing** | 用金属线连接所有 net |
| **Timing Closure** | 迭代直到 STA/DRC 等指标全部达标 |

---

## 10. 自检清单

- [ ] 能解释 P&R 和综合的分工
- [ ] 能口述 Floorplan → Placement → CTS → Route 的顺序和原因
- [ ] 知道 LEF、DEF、SPEF 各是什么
- [ ] 能解释 Congestion 是什么、为什么危险
- [ ] 知道 WNS 含义，以及 Route 之后为什么要重跑 STA
- [ ] 理解 setup/hold 违例和后端优化的基本对应关系

---

## 11. 推荐学习顺序

```
03 时序基础（setup/hold、STA 报告）
         ↓
04 后端流程（全局鸟瞰）
         ↓
12 本篇（P&R 概念打牢）  ← 你在这里
         ↓
05 OpenLane 实操（看真实的 floorplan 和 routing）
         ↓
10 DFT 入门（选修，可延后）
```

---

## 12. 延伸阅读

| 资源 | 说明 |
|------|------|
| [16 - Floorplan 入门](./16-floorplan-入门.md) | Die size、IO、Macro、Power mesh 专题 |
| [32 - Data Setup 入门](./32-data-setup-入门.md) | 进 P&R 前五大输入、逻辑→物理映射 |
| [17 - IO Position 与 IO 类型入门](./17-io-position-入门.md) | IO 引脚位置、Pad 分类 |
| 04 - 后端流程与签核 | Signoff、PPA、文件格式 |
| [19 - DFM 入门](./19-dfm-入门.md) | 可制造性、metal fill、DRC 与 DFM 区别 |
| 20 - Signoff 入门 | Tape-out 签核专题 |
| [21 - StarRC 入门](./21-starrc-入门.md) | 寄生提取、SPEF |
| [21 - STA 输入文件入门](./21-sta-input-files-入门.md) | STA 输入文件 |
| 03 - RTL 综合与时序基础 | SDC、STA、时钟偏斜 |
| [09 - 触发器与时序路径](./09-flip-flop-timing-check-and-path.md) | Launch/Capture/Data Path |
| [13 - Data Path 入门](./13-data-path-入门.md) | Data Path 通俗入门 |
| [14 - Launch/Capture Path 入门](./14-launch-capture-path-入门.md) | 时钟路径、skew 与 CTS 关系 |
| [24 - CTS 入门](./24-cts-入门.md) | Root/Sink、时钟树综合专题（本篇 §4.3 深入） |
| [11 - Cell Delay 与 Input Transition](./11-cell-delay-and-input-transition.md) | 单元延迟建模 |
| 05 - OpenLane 环境搭建 | 动手跑 P&R |
| [07 - 面试基础题](./07-interview-questions.md) | 后端常问概念 |
