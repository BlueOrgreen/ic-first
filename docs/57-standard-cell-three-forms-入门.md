# 57 - 标准单元的三种形式入门

> 专题入门 · 约 30–40 分钟 · **转行必读** · 配合 [45 - 基本逻辑单元](./45-basic-logic-cells-入门.md)、[36 - 标准单元库](./36-standard-cell-library-入门.md)、[43 - PMOS 与 CMOS](./43-pmos-cmos-入门.md) 阅读

[← 基本逻辑单元入门](./45-basic-logic-cells-入门.md) | [返回索引](./README.md) | 下一篇：Verilog 入门 →

> 本文整理自「专用集成电路设计中的数字后端设计流程 Lec-1」课件「标准单元的三种形式」，以 **2 输入 NAND 门** 为例重写。

---

## 学习目标

- 理解标准单元从 **逻辑 → 晶体管 → 物理版图** 的三层表示
- 能读懂 **CMOS 电路图** 中 PMOS 并联、NMOS 串联的 NAND 结构
- 认识 **棍棒图（Stick Diagram）** 中 Poly、Diffusion、Metal、Contact 各代表什么
- 建立逻辑功能与 **LEF/GDS 物理单元** 之间的映射直觉

---

## 1. 一句话总览

同一个标准单元（以 **NAND2** 为例）有三种看它的方式：

| 形式 | 英文名 | 看谁 | 用在哪 |
|------|--------|------|--------|
| **① 逻辑门形式** | Logic Gate | 布尔功能 | RTL、原理图、网表抽象 |
| **② MOS 晶体管形式** | Transistor / Schematic | CMOS 开关网络 | 电路设计、LVS 原理图 |
| **③ 棍棒图形式** | Stick Diagram | 版图拓扑 | 单元 layout 设计、理解 LEF |

```
逻辑门 ──综合/映射──→ 晶体管网 ──Layout──→ 棍棒图 ──→ GDS 版图
  │                      │                    │
 功能                    电路                  物理
```

---

## 2. 三种形式全景图

![标准单元的三种形式：2 输入 NAND 的逻辑门、CMOS 晶体管、棍棒图](./assets/standard-cell-three-forms-nand2.png)

课件以 **2 输入 NAND 门** 从左到右展示三层抽象。虚线箭头表示 **MOS 电路图与棍棒图之间的物理对应关系**。

---

## 3. 形式一：逻辑门形式（Logic Gate Form）

### 3.1 是什么？

用 **逻辑符号** 表示单元功能，只关心输入输出关系，不关心晶体管。

```
        IN1 ──┐
              ├── OUT     （2 输入 NAND）
        IN2 ──┘
```

| 端口 | 说明 |
|------|------|
| **IN1、IN2** | 输入 |
| **OUT** | 输出 |

### 3.2 真值表

| IN1 | IN2 | OUT |
|-----|-----|-----|
| 0 | 0 | **1** |
| 0 | 1 | **1** |
| 1 | 0 | **1** |
| 1 | 1 | **0** |

布尔式：**OUT = ~(IN1 & IN2)**

### 3.3 在后端流程中的位置

| 阶段 | 形式 |
|------|------|
| RTL | `assign y = ~(a & b);` |
| 综合后网表 | `NAND2X1 U1 (.A(a), .B(b), .Y(y));` |
| STA / 逻辑验证 | 只认 pin 与功能，不看晶体管 |

详见 [45 - 基本逻辑单元 §3 NAND](./45-basic-logic-cells-入门.md)。

---

## 4. 形式二：MOS 晶体管形式（Transistor Form）

### 4.1 是什么？

把逻辑门 **展开成 CMOS 晶体管网络**：PMOS 拉上、NMOS 拉下，Gate 接输入，Drain/Source 接输出与电源。

### 4.2 NAND2 的 CMOS 结构（必记）

**NAND = PMOS 并联 + NMOS 串联**

```
              VDD
               │
         ┌─────┴─────┐
      [PMOS]     [PMOS]     ← 并联：任一为 0 即可拉高 OUT
         │         │
    G←IN1      G←IN2
         │         │
         └───┬─────┘
             ├── OUT
         ┌───┴───┐
         │       │
      [NMOS]─[NMOS]          ← 串联：两者都为 1 才拉低 OUT
    G←IN1  G←IN2
         │       │
         └───┬───┘
             │
            GND
```

| 网络 | 结构 | 原因 |
|------|------|------|
| **上拉（PUN）** | 2 个 PMOS **并联** | 任一输入为 0 → 对应 PMOS 导通 → OUT 拉高 |
| **下拉（PDN）** | 2 个 NMOS **串联** | 两输入都为 1 → 串联 NMOS 全导通 → OUT 拉低 |

### 4.3 各端连接

| 节点 | 连接 |
|------|------|
| **IN1** | 同时接到 4 个晶体管的 **Gate** |
| **IN2** | 同时接到 4 个晶体管的 **Gate** |
| **OUT** | PMOS 与 NMOS 网络的 **交汇点** |
| **VDD** | 所有 PMOS 的 Source 侧（上） |
| **GND** | 所有 NMOS 的 Source 侧（下） |

> PMOS / NMOS、PUN/PDN 基础见 [43 - PMOS 与 CMOS 入门](./43-pmos-cmos-入门.md)；Gate/S/D 见 [44 - MOS 终端与 N-Well](./44-mos-gate-sd-nwell-入门.md)。

### 4.4 与逻辑功能的对应

| IN1 | IN2 | PMOS 网络 | NMOS 网络 | OUT |
|-----|-----|-----------|-----------|-----|
| 0 | * | 至少一个导通 | 至少一个关断 | **1** |
| * | 0 | 至少一个导通 | 至少一个关断 | **1** |
| 1 | 1 | 全部关断 | 全部导通 | **0** |

---

## 5. 形式三：棍棒图形式（Stick Diagram Form）

### 5.1 是什么？

**棍棒图** 是版图的 **简化拓扑图**，用色块和线条表示各 **工艺层** 的相对位置，还不涉及精确尺寸，但已体现 **「哪层在哪、怎么连」**。

Layout 工程师画单元版图前，常先画 stick diagram 规划 **Poly 走线、Diffusion 分区、Metal 电源轨**。

### 5.2 图例（课件右侧）

| 符号/颜色 | 工艺层 | 作用 |
|-----------|--------|------|
| **灰色竖条** | **Poly（多晶硅）** | 晶体管 **栅极（Gate）**；IN1、IN2 走 Poly |
| **浅灰/白色区域** | **Diffusion（扩散区/有源区 OD）** | 晶体管 **源/漏** 所在的有源区 |
| **蓝色横条** | **Metal（金属）** | **VDD/GND 电源轨**（上下粗蓝条）及 **OUT** 信号连线 |
| **黑色小方块** | **Contact（接触孔）** | 连接不同层（如 Metal–Poly、Metal–Diffusion） |

| 晶体管符号 | 类型 |
|------------|------|
| Gate 上带 **圆圈** | **PMOS**（P 型） |
| Gate 上 **无圆圈** | **NMOS**（N 型） |

> Base Layer（OD、Poly、Contact）与 Metal Layer 分层见 [51 - 术语速查 §9](./51-backend-glossary-入门.md#9-版图层次与视图)。

### 5.3 棍棒图里 NAND2 怎么读？

**自上而下：**

```
══════════════════════════════  ← 蓝色 Metal：VDD 电源轨
    ┌Poly IN1┐  ┌Poly IN2┐
    │  PMOS   │  │  PMOS   │     ← 上方 Diffusion：PMOS 并联
    └────┬────┘  └────┬────┘
         └──────┬─────┘
              OUT ────            ← 蓝色 Metal：输出
         ┌──────┴─────┐
    ┌────┴────┐  ┌────┴────┐
    │  NMOS   │──│  NMOS   │     ← 下方 Diffusion：NMOS 串联
    └Poly IN1┘  └Poly IN2┘
══════════════════════════════  ← 蓝色 Metal：GND 地轨
```

| 区域 | 对应电路 |
|------|----------|
| **上方 Diffusion + Poly** | 两个 PMOS **并联**，Gate 分别为 IN1、IN2 |
| **下方 Diffusion + Poly** | 两个 NMOS **串联**，Gate 分别为 IN1、IN2 |
| **顶/底蓝色 Metal** | VDD / GND **Power Rail** |
| **中间蓝色 Metal** | OUT 输出，Contact 连到 PMOS/NMOS 交汇 diffusion 区 |

### 5.4 虚线箭头：电路图 ↔ 棍棒图映射

课件中虚线标明：

| 电路图节点 | 棍棒图位置 |
|------------|------------|
| **VDD** | 顶部 Metal 电源轨 |
| **GND** | 底部 Metal 地轨 |
| **PMOS 并联网络** | 上方 Diffusion 区，两根 Poly 交叉 |
| **NMOS 串联网络** | 下方 Diffusion 区，两根 Poly 交叉且 diffusion 串联 |
| **OUT** | 中间 Metal 线段，经 Contact 连到 diffusion 节点 |

---

## 6. 三种形式如何串起来？

```mermaid
flowchart LR
    A["① 逻辑门<br/>NAND 符号<br/>IN1, IN2 → OUT"]
    B["② CMOS 电路<br/>PMOS 并 + NMOS 串<br/>VDD / GND"]
    C["③ 棍棒图<br/>Poly / OD / Metal / Contact"]
    D["GDS 版图<br/>精确尺寸 DRC"]
    E["LEF 抽象<br/>Pin 位置 / OBS"]

    A -->|"综合映射"| B
    B -->|"Layout 设计"| C
    C -->|"参数化 / DRC"| D
    D -->|"抽象交付"| E
```

| 跳跃 | 谁来做 | 产物 |
|------|--------|------|
| 逻辑 → 晶体管 | **综合（DC）** | Mapped Netlist |
| 晶体管 → 棍棒图 → GDS | **单元库设计**（Foundry / 库团队） | 标准单元版图 |
| GDS → LEF | **库交付** | P&R 用的物理抽象 |
| LEF + Netlist → 芯片 | **后端 P&R** | 完整 DEF / GDS |

后端工程师 **通常不画 stick diagram**，但读 LEF、看 DRC、理解 **M1 Power Rail 为何在 cell 上下边界**，都依赖这套「三种形式」的直觉。见 [36 - 标准单元库 §7 建库规则](./36-standard-cell-library-入门.md#7-建库物理规则后端重点)。

---

## 7. 与后端关键概念的对应

| 棍棒图 / 电路概念 | 后端见到的 |
|-------------------|------------|
| 顶/底 Metal VDD/GND | **Power Rail**，Row 上 cell 共享 |
| Poly 竖条（Gate） | 不直接出现在 LEF pin，已在 cell 内部 |
| OUT 的 Metal + Contact | LEF 里 **Output Pin** 的 Metal 层位置 |
| Diffusion 区 | 被 cell **OBS** 遮挡，Router 不能穿过 |
| 整颗 stick 图外框 | LEF 里 **SIZE width × height** |

---

## 8. 其他常见门的 CMOS 结构速查

| 逻辑门 | PMOS（上拉） | NMOS（下拉） |
|--------|-------------|-------------|
| **INV** | 1 个 PMOS | 1 个 NMOS |
| **NAND2** | 并联 | 串联 |
| **NOR2** | 串联 | 并联 |
| **AND2** | NAND2 + INV | （或专用 AND 结构） |

**记忆：** NAND ↔ PMOS 并 + NMOS 串；NOR 反过来。

---

## 9. 面试速答

**Q：标准单元有哪三种形式？**

> 逻辑门形式（功能符号）、MOS 晶体管形式（CMOS 电路图）、棍棒图形式（Poly/Diffusion/Metal 拓扑）。

**Q：NAND2 的 CMOS 结构？**

> PMOS 并联（任一为 0 拉高），NMOS 串联（全为 1 拉低）。

**Q：棍棒图里 Poly、Diffusion、Metal 各干什么？**

> Poly 做 Gate；Diffusion 是有源区（S/D）；Metal 走电源轨和信号，Contact 层间连接。

**Q：后端工程师需要画 stick diagram 吗？**

> 一般不需要，单元库已提供。但要理解 stick 图才能读懂 LEF pin、Power Rail 和 cell 内部 OBS。

---

## 相关文档

| 主题 | 文档 |
|------|------|
| NAND/INV 功能与真值表 | [45 - 基本逻辑单元入门](./45-basic-logic-cells-入门.md) |
| CMOS 结构 | [43 - PMOS 与 CMOS 入门](./43-pmos-cmos-入门.md) |
| 标准单元库与 LEF | [36 - 标准单元库入门](./36-standard-cell-library-入门.md) |
| 版图层次 OD/Poly/Metal | [51 - 术语速查](./51-backend-glossary-入门.md) |
| 后端全流程 | [35 - 数字 IC 设计全流程](./35-digital-ic-design-flow-入门.md) |

---

## 自测

1. 三种形式分别回答什么问题？
2. NAND2 的 PMOS 是并联还是串联？NMOS 呢？
3. 棍棒图中灰色竖条、白色区域、蓝色横条、黑方块各是什么层？
4. PMOS 在 stick 图中 Gate 符号与 NMOS 有何区别？
5. 综合工具输出的是三种形式中的哪一种？

<details>
<summary>参考答案（先自测再展开）</summary>

1. **逻辑门**=功能；**晶体管**=CMOS 实现；**棍棒图**=物理拓扑。
2. PMOS **并联**；NMOS **串联**。
3. 灰色竖条=**Poly**；白色/浅灰=**Diffusion（OD）**；蓝色=**Metal**；黑方块=**Contact**。
4. PMOS Gate 上带 **圆圈**；NMOS **无圆圈**。
5. **逻辑门形式**的网表（cell 实例名 + pin 连接），底层晶体管已在库中实现。

</details>
