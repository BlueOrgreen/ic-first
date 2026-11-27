# 23 - Cortex-A7 MPCore 架构入门

> 专题入门 · 约 45–60 分钟 · 配合 [16 - Floorplan 入门](./16-floorplan-入门.md) 阅读

[← STA 检查类型](./22-sta-checks-入门.md) | [返回索引](./README.md) | [下一篇：CTS 入门 →](./24-cts-入门.md)

---

## 学习目标

- 理解 Cortex-A7 MPCore 的整体层次：多核 + 共享 L2
- 掌握单核内部主要模块（DPU、ICU、DCU、TLB、BIU）及数据通路
- 理解 SCU、GIC、L2 Cache 在多核系统中的作用
- 建立「处理器架构 ↔ Floorplan 物理分区」的直觉

---

## 1. 一句话定义

| 概念 | 一句话 |
|------|--------|
| **Cortex-A7** | ARM 高能效应用处理器核，常见于手机、平板、嵌入式 SoC |
| **MPCore** | Multi-Processor Core，多核封装形态：多个同构 CPU 核 + 共享 L2 子系统 |
| **本图** | 展示最多 4 个 Processor 如何通过 SCU 共享 L2，并接入 SoC 主总线 |

**类比：** MPCore 像一栋办公楼——每层（Processor）有独立工位（L1 Cache），但共用一楼大堂和仓库（L2 + SCU）。

---

## 2. 整体架构

```mermaid
flowchart TB
    subgraph MPCore["Cortex-A7 MPCore Processor"]
        direction TB
        P0["Processor 0"]
        P1["Processor 1"]
        P2["Processor 2"]
        P3["Processor 3"]
    end

    subgraph L2["Level 2 Memory System（共享）"]
        SCU["Snoop Control Unit<br/>侦听控制单元"]
        TAG["Tag RAMs"]
        L2C["L2 Cache Controller"]
        L2D["L2 Data RAMs"]
        GIC["GIC<br/>通用中断控制器"]
    end

    BUS["Main System Bus<br/>（AXI 等 SoC 互联）"]

    P0 & P1 & P2 & P3 --> SCU
    SCU --> TAG & L2C & L2D
    GIC --> SCU
    SCU --> BUS
```

| 层次 | 包含什么 | 核心作用 |
|------|----------|----------|
| **MPCore 层** | Processor 0～3 | 并行执行指令，每核有独立 L1 Cache |
| **L2 层** | SCU + L2 Cache + GIC | 核间一致性、共享缓存、中断分发 |
| **SoC 层** | Main System Bus | 接 DDR、外设、其他 IP |

---

## 3. 单核内部模块（Processor 0 为例）

Processor 1/2/3 与 Processor 0 **同构**，属于 SMP（对称多处理）架构。

### 3.1 执行与取指

```mermaid
flowchart LR
    PFU["Prefetch Unit<br/>预取单元"]
    BP["Branch Predictor<br/>分支预测"]
    ICU["Instruction Cache Unit<br/>指令 L1 Cache"]
    DPU["Data Processing Unit<br/>执行单元"]

    PFU --> BP
    PFU --> ICU
    ICU --> DPU
```

| 模块 | 缩写 | 功能 |
|------|------|------|
| **Prefetch Unit** | PFU | 提前取指，减少流水线等待 |
| **Branch Predictor** | — | 预测分支走向，降低流水线冲刷 |
| **DPU** | Data Processing Unit | 算术/逻辑运算、Load/Store 执行 |
| **ICU** | Instruction Cache Unit | L1 指令 Cache，缓存常用指令 |

**知识点：** 取指路径与数据路径分离，属于 **哈佛架构变体**（I-Cache 与 D-Cache 独立）。

### 3.2 数据存储与写缓冲

| 模块 | 功能 |
|------|------|
| **DCU**（Data Cache Unit） | L1 数据 Cache，缓存读写数据 |
| **CP15** | 系统控制协处理器寄存器，管理 MMU、Cache 控制等（位于 DCU 区域） |
| **STB**（Store Buffer） | 写缓冲：Store 先写入缓冲再异步刷到 Cache/内存，不阻塞流水线 |

| 操作 | 路径 |
|------|------|
| **Load** | DPU → TLB 翻译 → DCU 查 L1 → miss 则去 L2 |
| **Store** | DPU → STB（缓冲）→ DCU → 可能写回 L2 |

### 3.3 地址翻译（MMU）

```mermaid
flowchart TB
    MAIN["Main TLB<br/>主转换旁路缓冲"]
    ITLB["Instruction micro-TLB"]
    DTLB["Data micro-TLB"]

    MAIN --> ITLB & DTLB
    ITLB --> ICU & PFU
    DTLB --> DCU & DPU
```

| 模块 | 功能 |
|------|------|
| **Main TLB** | 虚拟地址 → 物理地址的主翻译表 |
| **Instruction micro-TLB** | 指令侧小型 TLB，加速取指地址翻译 |
| **Data micro-TLB** | 数据侧小型 TLB，加速 Load/Store 地址翻译 |

**知识点：** TLB = Translation Lookaside Buffer，MMU 的「快表」。两级结构：micro-TLB（快、小）→ Main TLB（大、慢）。TLB miss 代价高，是性能敏感路径。

### 3.4 对外接口与调试

| 模块/接口 | 功能 |
|-----------|------|
| **BIU**（Bus Interface Unit） | 核与 L2/外部的总线网关，汇聚 ICU、DCU、TLB 流量 |
| **ETM**（Embedded Trace Macrocell） | 嵌入式跟踪，记录指令/数据执行轨迹 |
| **Debug** | 调试逻辑（断点、单步等） |
| **APB interface** | 低速外设总线，供 Debug 寄存器访问 |
| **ETM interface** | 跟踪数据输出到外部调试器 |

---

## 4. L2 共享存储子系统

四核通过 **BIU → SCU** 接入共享 L2，SCU 是整图的核心枢纽。

```mermaid
flowchart TB
    subgraph cores["4 × Processor Core"]
        BIU0["BIU"]
        BIU1["BIU"]
        BIU2["BIU"]
        BIU3["BIU"]
    end

    SCU["SCU<br/>Snoop Control Unit"]
    L2CTRL["L2 Cache Controller"]
    TAG["Tag RAMs"]
    DATA["L2 Data RAMs"]
    GIC["GIC"]
    EXT["Interrupts 外部中断"]

    BIU0 & BIU1 & BIU2 & BIU3 --> SCU
    SCU --> L2CTRL
    L2CTRL --> TAG & DATA
    EXT --> GIC
    GIC --> SCU
    SCU --> SYS["Main System Bus"]
```

| 模块 | 功能 | 关键概念 |
|------|------|----------|
| **SCU** | 侦听控制单元，L2 系统中枢 | 维护多核 L1 Cache **一致性** |
| **L2 Cache Controller** | L2 读写、替换、命中判断 | 二级缓存管理 |
| **Tag RAMs** | 存 L2 Cache 地址标签 | 判断 hit/miss |
| **L2 Data RAMs** | 存 L2 Cache 实际数据 | 通常是 **SRAM 宏单元** |
| **GIC** | Generic Interrupt Controller | 接收外部中断，分发给各核 |

### 4.1 SCU 与 Cache 一致性

**Snoop（侦听）：** SCU 监听各核 BIU 上的 Cache 访问，保证 4 个核的 L1 Data Cache 看到最新数据。

```
Core0 L1 DCU ─┐
Core1 L1 DCU ─┼→ BIU → SCU（snoop）→ 同步各核 Cache 状态
Core2 L1 DCU ─┤
Core3 L1 DCU ─┘
```

某核修改共享数据后，SCU 通过侦听让其他核的 Cache line **失效或更新**，避免脏读。底层通常实现 MESI / MOESI 等一致性协议。

### 4.2 GIC 中断路由

```
外部设备中断 → GIC → SCU → 路由到目标 Processor
```

多核下由 GIC 决定哪个核处理哪个中断，避免多核抢同一中断。

---

## 5. 三条主数据通路

### 5.1 指令通路

```
L2 → SCU → BIU → ICU ← PFU ← Branch Predictor
                      ↑
              Instruction micro-TLB（地址翻译）
```

1. PFU 预取指令地址
2. 经 Instruction micro-TLB 翻译
3. ICU 查 L1 指令 Cache
4. 未命中则经 BIU → SCU → L2 取指
5. 指令送入 DPU 执行

### 5.2 数据通路

```
DPU ↔ STB ↔ DCU ↔ Data micro-TLB ↔ Main TLB ↔ BIU ↔ SCU ↔ L2
```

1. Load：DPU 发地址 → TLB 翻译 → DCU 查 L1
2. L1 miss → BIU → SCU → L2
3. Store：DPU → STB → DCU → 可能写回 L2

### 5.3 完整单核 + 共享 L2 速记图

```mermaid
flowchart TB
    subgraph P0["Processor 0（每核相同）"]
        direction TB
        ETM["ETM"] --- DPU["DPU 执行单元"]
        DBG["Debug ← APB"]
        PFU["PFU + Branch Predictor"] --> ICU["ICU 指令 L1 Cache"]
        DPU <--> STB["Store Buffer"] <--> DCU["DCU 数据 L1 Cache<br/>含 CP15"]
        ITLB["Instr micro-TLB"] --> ICU
        DTLB["Data micro-TLB"] --> DCU
        TLB["Main TLB"] --> ITLB & DTLB
        ICU & DCU & TLB --> BIU["BIU 总线接口"]
    end

    subgraph L2SYS["Level 2 Memory System"]
        SCU["SCU"]
        L2["L2 Controller + Tag RAM + Data RAM"]
        GIC["GIC ← Interrupts"]
    end

    BIU --> SCU
    SCU --> L2
    GIC --> SCU
    SCU --> MSB["Main System Bus → DDR / 外设"]
```

---

## 6. 知识点清单

### 6.1 必会概念

| # | 知识点 | 一句话 |
|---|--------|--------|
| 1 | 多核同构 | 4 个相同 Processor，共享 L2 |
| 2 | L1 I/D Cache 分离 | ICU 管指令，DCU 管数据 |
| 3 | L2 共享 Cache | 四核共用，由 SCU 管理 |
| 4 | SCU + Snoop | 多核 Cache 一致性的核心 |
| 5 | TLB 两级结构 | micro-TLB（快）+ Main TLB（大） |
| 6 | Store Buffer | 写操作缓冲，提升 Store 性能 |
| 7 | BIU | 单核对外的唯一总线出口 |
| 8 | GIC | 多核中断路由与分发 |
| 9 | Tag RAM / Data RAM | Cache 的「标签」和「数据」物理存储 |

### 6.2 进阶概念

| # | 知识点 | 说明 |
|---|--------|------|
| 10 | CP15 | ARM 系统寄存器，控制 MMU/Cache |
| 11 | Branch Predictor | 减少分支误判带来的流水线惩罚 |
| 12 | ETM / Debug / APB | 片上调试与跟踪基础设施 |
| 13 | Cortex-A7 定位 | 高能效应用处理器核，ARMv7-A 架构 |

---

## 7. 与数字后端的关联

图中每个方框往往对应 Floorplan 中的一块**物理分区**——宏单元或标准单元逻辑。

| 架构特点 | Floorplan / P&R 影响 |
|----------|----------------------|
| 4 核 + 共享 L2 | L2/SCU 放中央，四核环绕，缩短 BIU 到 SCU 的线长 |
| L2 Data/Tag RAM | 大 **SRAM Macro**，需提前摆放、留足电源和布线通道 |
| BIU → SCU 星型连接 | 高扇出、高拥塞热点，CTS 和 Route 压力大 |
| Cache 路径时序敏感 | ICU/DCU/TLB 到 BIU 是关键 timing path |
| GIC 接外部中断 | IO 侧需预留到 GIC 的物理连接 |
| Debug/ETM 接口 | 通常靠边放置，靠近 chip boundary 的 pad |

典型 Floorplan 俯视图（概念示意）：

```
┌────────────────────────────────────────┐
│  IO IO IO IO IO IO IO IO IO IO IO IO   │
│  IO  ┌────────┐          ┌────────┐ IO │
│  IO  │ Proc 0 │          │ Proc 1 │ IO │
│  IO  └────┬───┘          └───┬────┘ IO │
│  IO       │    ┌────────┐    │      IO │
│  IO       └───→│ SCU+L2 │←───┘      IO │  ← 共享 L2 居中
│  IO       ┌───→│ + GIC  │←───┐      IO │
│  IO  ┌────┴───┘          └───┴────┐ IO │
│  IO  │ Proc 2 │          │ Proc 3 │ IO │
│  IO  └────────┘          └────────┘ IO │
│  IO IO IO IO IO IO IO IO IO IO IO IO   │
└────────────────────────────────────────┘
```

详见 [16 - Floorplan 入门 §4 Macro Placement](./16-floorplan-入门.md#4-macro-placement宏块摆放)。

---

## 8. 面试速答

**Q：MPCore 和普通单核 CPU 有什么区别？**

> MPCore 是多核封装：多个同构 CPU 核共享一套 L2 存储子系统。单核只有自己的 L1，不共享 L2 和 SCU。

**Q：SCU 是干什么的？**

> Snoop Control Unit，维护多核 L1 Cache 一致性。监听各核 BIU 上的访问，确保所有核看到最新数据。

**Q：L1 和 L2 Cache 分别在哪？**

> L1 在每个核内部：ICU（指令）和 DCU（数据）。L2 在核外，四核通过 SCU 共享，含 Tag RAM 和 Data RAM。

**Q：为什么要有 Store Buffer？**

> Store 指令写入缓冲后不阻塞流水线，异步刷到 Cache/内存，提升写操作吞吐。

**Q：GIC 的作用？**

> Generic Interrupt Controller，接收外部中断并路由到合适的 Processor 核处理。

---

## 9. 自检清单

- [ ] 能画出 MPCore 两层结构（多核 + 共享 L2）
- [ ] 能说出 DPU、ICU、DCU、BIU、SCU 各自的功能
- [ ] 能解释 SCU 与 Cache 一致性的关系
- [ ] 能区分 Main TLB 与 micro-TLB
- [ ] 能口述指令通路和数据通路
- [ ] 能说明该架构对 Floorplan 的影响（L2 居中、SRAM macro 等）

---

## 10. 延伸阅读

| 资源 | 说明 |
|------|------|
| [16 - Floorplan 入门](./16-floorplan-入门.md) | Macro 摆放、Die Size、与 Congestion 关系 |
| [53 - Metal Stack 入门](./53-metal-stack-入门.md) | A7 @ TSMC 28nm 1P10M5x2y2z 分层规划 |
| 04 - 后端流程与签核 | RTL → GDS 全流程 |
| [12 - P&R 入门](./12-pnr-入门.md) | Placement、CTS、Route 各阶段 |
| [13 - Data Path 入门](./13-data-path-入门.md) | 数据路径与时序的关系 |
| ARM Cortex-A7 TRM | 官方技术参考手册（深入各模块寄存器） |
