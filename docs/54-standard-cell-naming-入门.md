# 54 - 标准单元命名规则入门

> 专题入门 · 约 40–50 分钟 · **面试高频** · 配合 [36 - 标准单元库](./36-standard-cell-library-入门.md)、[45 - 基本逻辑单元](./45-basic-logic-cells-入门.md) 阅读

[← 标准单元库入门](./36-standard-cell-library-入门.md) | [返回索引](./README.md) | [下一篇：Row 与 Site 入门 →](./37-row-site-入门.md)

> 本文以 TSMC 28nm 标准单元库（TCBN28HPCPLUSBWP 系列 Datasheet）为例，整理 Cell 完整命名与各类型 Prefix Code。

---

## 学习目标

- 能拆解标准单元完整名称（如 `IOA21D1BWP12T20P90HVT`）各字段含义
- 熟悉 **组合 / 时序 / 特殊 / Scan / Datapath** 各类 Cell 的 Prefix Code
- 知道 **驱动强度、Track 高度、阈值电压** 在命名中的位置
- 读 Mapped Netlist 和 Timing Report 时能快速识别 cell 类型与特性

---

## 1. 为什么要学命名规则？

综合后的网表里，每个实例都是标准单元名：

```verilog
IOA21D1BWP12T20P90HVT U123 ( .A1(a), .A2(b), .B(c), .Y(y) );
DFQD1BWP12T20P90HVT     reg_a ( .D(d), .CP(clk), .Q(q) );
FILLBWP12T20P90           U_fill ( );
```

后端工程师日常要：

- 读 **Timing Report** 知道违例路径上是什么类型的 cell
- 做 **ECO** 时换驱动（D1→D4）、换阈值（HVT→LVT）
- 面试被问「网表里 `AOI211` 是什么？」「HVT 和 LVT 区别？」

**一句话：** Cell 名 = 功能 + 结构 + 物理 + 电气特性的「条形码」。

---

## 2. 完整命名拆解（8 段结构）

以 TSMC 28nm 库中一个复合门为例：

```
IOA - 21 - D1 - BWP - 12T - 20 - P90 - HVT
```

![标准单元命名各字段含义：Prefix、Input Config、Drive、Architecture、Track、Gate length、Poly pitch、Vt](./assets/standard-cell-naming-breakdown.png)

| 字段 | 名称 | 示例 | 含义 |
|------|------|------|------|
| ① | **Prefix Code** | `IOA` | Cell **功能类型**（什么逻辑门/什么特殊单元） |
| ② | **Input Configuration Code** | `21` | **输入配置**（几路输入、各输入几 bit、拓扑结构） |
| ③ | **Driving Capability Code** | `D1` | **驱动能力**（D0/D1/D2/D4…，数字越大驱动越强） |
| ④ | **Cell Architecture Code** | `BWP` | **单元架构/工艺库系列**（layout style，如 BWP = Base Wafer Process） |
| ⑤ | **Track Number Code** | `12T` | **Cell 高度**（以 routing track 数计，如 12-track high） |
| ⑥ | **Gate length** | `20` | **栅长**（nm），如 20 nm |
| ⑦ | **Poly pitch** | `P90` | **Poly 间距**（nm），如 90 nm |
| ⑧ | **Threshold Voltage Code** | `HVT` | **阈值电压类型**（HVT / SVT / LVT / ULVT…） |

> 实际网表中分隔符 `-` 常省略，连写为 `IOA21D1BWP12T20P90HVT`。不同 Foundry / 库版本字段顺序可能略有差异，以 **Design Manual / Datasheet Chapter 3** 为准。

### 2.1 各字段详解

#### ① Prefix Code — 功能是什么

标识 cell 的逻辑功能或特殊用途，见 §3–§6 完整分类表。例：`IOA` = Inverting Or-And（OAI 类复合门的一种变体）。

#### ② Input Configuration Code — 输入怎么接

描述输入 pin 的数量与拓扑，通常与 Prefix 配合解读：

| 示例 | 常见解读 |
|------|----------|
| `21` on IOA | 2 路 A 输入 + 1 路 B 输入（具体含义查 Datasheet） |
| `ND2` / `NR3` | 2 输入 NAND / 3 输入 NOR |
| `AOI211` | AND-OR-Invert：2-1-1 输入结构 |

#### ③ Driving Capability Code — 驱动多强

| Code | 含义 |
|------|------|
| `D0` / `D1` / `D2` / `D4` / `D8`… | 驱动强度等级，数字越大 → 驱动越强 → delay 越小、面积/功耗越大 |

综合/P&R 修 timing 时常做 **Upsize**：`D1 → D4`。

#### ④ Cell Architecture Code — 哪套库架构

| Code | 说明 |
|------|------|
| `BWP` | 常见 Base Wafer Process 架构代号 |
| 其他 | 不同 height / pin 布局的库系列（如 HPC、HPC+） |

决定 cell 在 LEF 里的 **site、pin 位置、可用 row 类型**。

#### ⑤ Track Number Code — 多高

| Code | 含义 |
|------|------|
| `12T` | 12-track 高度（cell 纵向占 12 条 routing track） |
| `9T` / `10T` | 更矮或更高的 cell 系列 |

须与 Floorplan 中创建的 **Row / Site** 匹配，见 [37 - Row 与 Site 入门](./37-row-site-入门.md)。

#### ⑥ Gate length — 栅长

晶体管 **沟道长度**（nm），影响速度与 leakage。同一库内通常固定（如 20 nm），出现在名字里便于区分不同工艺角/库版本。

#### ⑦ Poly pitch — 多晶间距

相邻 Poly 栅之间的 **pitch**（nm），影响 cell 密度和性能。如 `P90` = 90 nm poly pitch。

#### ⑧ Threshold Voltage Code — 阈值类型

| Code | 全称 | 特点 |
|------|------|------|
| **HVT** | High Vt | 慢、**漏电小**，非关键路径常用 |
| **SVT / RVT** | Standard / Regular Vt | 折中 |
| **LVT** | Low Vt | 快、**漏电大**，关键 timing 路径 |
| **ULVT** | Ultra-LVT | 更快、漏电更大 |

多 Vt 库是 timing/power 协同优化的基础：关键路径 LVT，其余 HVT 降 leakage。

---

## 3. Core Cell 分类：组合逻辑

来自 TSMC 28nm Datasheet **Table 1.3 Cell Categories — (1) Core cells**：

![Table 1.3 Core Cell 分类：Combinational Logic 与 Storage Elements](./assets/standard-cell-categories-core.png)

### 3.1 简单组合逻辑（Simple Logic）

| Prefix | 全称 | 功能 |
|--------|------|------|
| **INV** | Inverter | 反相器 |
| **BUFF** | Buffer | 缓冲器（增强驱动） |
| **BUFT** | Tri-state Buffer | 三态缓冲 |
| **ND** | NAND | 与非门 |
| **NR** | NOR | 或非门 |
| **AN** | AND | 与门 |
| **OR** | OR | 或门 |
| **XNR** | XNOR | 同或门 |
| **XOR** | XOR | 异或门 |

### 3.2 复杂组合逻辑（Complex Logic）

| Prefix | 全称 | 布尔结构（概念） |
|--------|------|------------------|
| **AO** | And-Or | 与-或 |
| **OA** | Or-And | 或-与 |
| **AOI** | And-Or-Invert | 与-或-非，如 `Y = ~((A&B)\|C)` |
| **IAO** | Inverting And-Or | 带反相输入的 AO |
| **IOA** | Inverting Or-And | 带反相输入的 OA |
| **OAI** | Or-And-Invert | 或-与-非 |
| **IND** | Inverting NAND | 输入带反相的 NAND |
| **INR** | Inverting NOR | 输入带反相的 NOR |
| **IIND** | Double Inverting NAND | 双反相输入 NAND |
| **IINR** | Double Inverting NOR | 双反相输入 NOR |
| **MUX** | Multiplexer | 多路选择器 |
| **MUXXN** | XNOR Multiplexer | XNOR 型 MUX |
| **MAOI** | Multiplexer AOI | MUX + AOI 复合 |
| **MOAI** | Multiplexer OAI | MUX + OAI 复合 |

> **后端直觉：** 综合工具偏好 **AOI/OAI** 等复合门——用一个 cell 代替多级 AND+OR+INV，减少 delay 和面积。详见 [45 - 基本逻辑单元 §4](./45-basic-logic-cells-入门.md)。

---

## 4. Core Cell 分类：时序单元（Storage Elements）

### 4.1 锁存器（Latch）

| Prefix | 说明 |
|--------|------|
| **LH** | Latch with **High** enable（高电平使能） |
| **LN** | Latch with **Low** enable（低电平使能） |

### 4.2 触发器（Flip-Flop）

| Prefix | 说明 |
|--------|------|
| **DF** | D Flip-Flop（基本 D 触发器） |
| **DFK** | D FF with synchronized **set/reset** |
| **DFN** | D FF with **Negative** clock trigger |
| **DFX** | D FF with **multiple** input（多输入 DFF） |
| **EDF** | **Enabled** D Flip-Flop |
| **EDFK** | Enabled D FF with set/reset |

> ASIC 主流是 **边沿触发 DFF（DF 系列）**；Scan 版本见 §5。

---

## 5. Scan Cell 与特殊单元

![Scan Cell、Special Cell、Datapath Cell 分类表](./assets/standard-cell-categories-special.png)

### 5.1 Scan Cell（可测试性）

| Prefix | 说明 |
|--------|------|
| **SDF** | Scan D Flip-Flop |
| **SDFK** | Scan D FF with set/reset |
| **SDFX** | Scan D FF with multiple input |
| **SEDF** | Scan Enabled D Flip-Flop |
| **SEDFK** | Scan Enabled D FF with set/reset |

用于 DFT Scan Chain，比普通 DFF 多 SI/SE/SO 端口。见 [10 - DFT 入门](./10-dft-入门.md)。

### 5.2 Special Cell（特殊功能）

| 子类 | Prefix | 说明 |
|------|--------|------|
| **Delay Cell** | `DEL` | 增加固定 delay，修 hold |
| **Clock Buffer** | `CKB`, `CKN`, `DCCKB`, `DCCKN` | 时钟专用 buffer |
| **Clock And** | `CKND2`, `CKAN2` | 时钟 AND 门 |
| **Clock MUX** | `CKMUX2` | 时钟多路选择 |
| **Clock XOR** | `CKXOR2` | 时钟 XOR |
| **Gated Clock Latch** | `CKLNQ`, `CKLHQ` | 时钟门控锁存（ICG 相关） |
| **Adder** | `FA1`, `HA1` | 全加器 / 半加器 |
| **Bus Holder** | `BHD` | 总线保持（防 floating） |
| **Antenna Diode** | `ANTENNA` | 天线效应保护 |
| **Tie Cell** | `TIEH`, `TIEL` | 接逻辑 1 / 逻辑 0 |
| **Filler** | `FILL` | 填充 row 空隙 |
| **Decap (IO)** | `OD*CAP` | IO 器件去耦电容 |
| **Decap (Core)** | `DCAP`, `DCAPX` | Core 去耦电容 |
| **Level Shifter** | `LVL` | 跨电压域电平转换 |
| **Isolation Cell** | `ISO` | 电源关断域隔离 |

> 这些 cell **大多无逻辑功能或辅助逻辑**，Placement 后按规则插入。见 [51 - 术语速查 §5 Physical Cell](./51-backend-glossary-入门.md)。

### 5.3 Datapath Cell（数据通路专用）

| 子类 | Prefix | 说明 |
|------|--------|------|
| **Booth Encoder** | `BENC` | Booth 编码（乘法器） |
| **Booth Operator** | `BML` | Booth 运算 |
| **Compressor** | `CMPE42` | 4:2 压缩器（快速乘法） |
| **Special Full Adder** | `FCICIN`, `FCICON`, `FCSICIN`, … | 带进位链的全加器变体 |
| **Special Half Adder** | `HCOSCIN`, `HICIN`, … | 半加器变体 |

Datapath cell 面向 **算术运算硬连线**，面积大，综合时按需映射。

---

## 6. 另一套命名：G-Prefix 库

部分库（或特定 height 系列）在 Prefix 前加 **`G`** 前缀：

![G-Prefix 标准单元命名：GAN、GND、GDF、GFILL 等](./assets/standard-cell-categories-g-prefix.png)

| Type | Sub-Type | Prefix |
|------|----------|--------|
| Combinational | AND | **GAN** |
| | NAND | **GND** |
| | NOR | **GNR** |
| | OR (2-input) | **GOR** |
| | XNOR | **GXN** |
| | XOR | **GXO** |
| | AOI | **GAOI** |
| | OAI | **GOA** |
| | Inverter | **GINV** |
| | Buffer | **GBUFF** |
| | MUX | **GMUX** |
| | D Flip-Flop | **GDF** |
| | Scan Flip-Flop | **GSDF** |
| | Tie Cell | **GTIEH**, **GTIEL** |
| Storage | Filler | **GFILL** |
| | Decap | **GDCAP** |

> **`G` = 某特定 Cell Architecture / Height 系列** 的标识，并非所有库都有。读网表时看到 `G` 开头，查对应 Datasheet Chapter 3 即可。

---

## 7. 命名实例：从网表到物理

### 7.1 读一个完整 Cell 名

```
IOA21D1BWP12T20P90HVT
│  │  │  │   │  │  │   └── High Vt（慢、低漏电）
│  │  │  │   │  │  └────── Poly pitch 90 nm
│  │  │  │   │  └───────── Gate length 20 nm
│  │  │  │   └──────────── 12-track 高度
│  │  │  └──────────────── BWP 架构
│  │  └─────────────────── Drive strength D1
│  └────────────────────── 2+1 输入 IOA 复合门
└───────────────────────── Inverting Or-And 功能
```

### 7.2 常见简化命名（综合网表）

不同工具/库可能用更短的名字：

| 短名 | 对应概念 |
|------|----------|
| `INVX1` | INV + X1 驱动 |
| `NAND2X4` | 2 输入 NAND + X4 驱动 |
| `DFFQX1` | D FF + Q 输出 + X1 驱动 |
| `AOI211X2` | AOI 2-1-1 输入 + X2 驱动 |

短名省略了 Architecture / Track / Vt 等字段——这些信息在 **库绑定** 时已确定。

### 7.3 ECO 时改什么字段？

| 目标 | 改什么 | 示例 |
|------|--------|------|
| 加强驱动、减 delay | Driving Capability | `D1 → D4` |
| 关键路径加速 | Threshold Voltage | `HVT → LVT` |
| 修 hold | 插 Delay Cell | 加 `DEL` |
| 修 max transition | 插 Buffer | 加 `BUFF` / `CKB` |

---

## 8. 面试速答

**Q：标准单元名 `IOA21D1BWP12T20P90HVT` 怎么读？**

> IOA 是 Inverting Or-And 复合门，21 是输入配置，D1 是驱动强度，BWP 是库架构，12T 是 12-track 高度，20 是 20 nm 栅长，P90 是 90 nm poly pitch，HVT 是高阈值（低漏电）。

**Q：HVT 和 LVT 怎么选？**

> 关键 timing 路径用 LVT（快、漏电大）；非关键路径用 HVT（慢、漏电小）。综合/P&R 做多 Vt 优化。

**Q：AOI 和 OAI 区别？**

> AOI = And-Or-Invert，`Y = ~((A&B)|C)`；OAI = Or-And-Invert，`Y = ~((A|B)&C)`。都是复合门，减少级数。

**Q：FILL 和 DCAP 是什么？**

> FILL 是填充 cell，无逻辑，填 row 空隙；DCAP 是去耦电容 cell，降低 dynamic IR drop。都是 Physical / Special cell。

**Q：SDF 和普通 DF 区别？**

> SDF 是 Scan DFF，多 SI/SE/SO 端口，用于 DFT 扫描链测试。

---

## 相关文档

| 主题 | 文档 |
|------|------|
| 标准单元库总览 | [36 - 标准单元库入门](./36-standard-cell-library-入门.md) |
| 各单元功能与真值表 | [45 - 基本逻辑单元入门](./45-basic-logic-cells-入门.md) |
| Row / Site 与 12T 高度 | [37 - Row 与 Site 入门](./37-row-site-入门.md) |
| Liberty 时序库 | [notes/Liberty 库详解](./notes/01-lib-library-guide.md) |
| DFT Scan Cell | [10 - DFT 入门](./10-dft-入门.md) |

---

## 自测

1. 命名 `ND2D4BWP12T20P90LVT` 中，`ND2`、`D4`、`LVT` 分别什么意思？
2. AOI 和 OAI 的 Prefix 分别是什么？综合为什么喜欢用它们？
3. `FILL`、`DCAP`、`DEL`、`TIEH` 分别是什么类型的 cell？
4. Scan 链上网表里常见什么 Prefix？
5. 12T 代表什么？和 Floorplan 什么概念相关？

<details>
<summary>参考答案（先自测再展开）</summary>

1. **ND2** = 2 输入 NAND；**D4** = 4 级驱动强度；**LVT** = 低阈值（快、漏电大）。
2. Prefix 分别是 **AOI** 和 **OAI**；复合门减少逻辑级数，降低 delay 和面积。
3. **FILL** = 填充 cell；**DCAP** = 去耦电容；**DEL** = 延迟单元（修 hold）；**TIEH** = 接逻辑 1。
4. **SDF**、**SDFK**、**SDFX**、**SEDF**、**SEDFK** 等 Scan DFF 系列。
5. **12-track** 单元高度；须与 Tech LEF 中 **Site/Row** 高度匹配才能合法摆放。

</details>
