# 04 - Row / Site / Cell 与 Flip+Abutt 电源轨共享

> 面试向 · 约 40–50 分钟 · 问题拆解 + 图解 + 专业讲解  
> 配合 [37 - Row 与 Site 入门](../37-row-site-入门.md)、[36 - 标准单元库入门](../36-standard-cell-library-入门.md)、[28 - VDD/VSS](../28-vdd-vss-入门.md) 阅读

[← PnR 物理概念：Die 到 Stripe](./03-pnr-physical-concepts-die-to-stripe.md) | [面试汇总目录](./README.md) | [返回文档索引](../README.md)

---

## 学习目标

- 理解 **Site、Row、Cell** 三者的层次关系与各自定义来源
- 掌握相邻 Row **flip + abutt**、**N / FS 朝向交替** 的工程原因
- 能说清标准单元如何 **共用 VDD / VSS 电源轨（M1 Rail）**
- 区分 **Cell 类型名** 与 **Instance 实例名**
- 能读懂 Tech LEF 里的 `SITE` 与 Cell LEF 里的 `MACRO SIZE`

---

## 本文覆盖的原始问题

1. **Row flip + abutt 与 N/FS 朝向：**  
   > The rows are usually placed in a flipped and abutted pattern, with alternating north and flipped south orientations. Standard cells are placed in the rows, in N or FS orientation, such that they share VDD rails and VSS rails.

2. **Site 和 Cell 分别是什么？二者什么关系？**

3. **配图理解：** flip+abutt 与不 flip 的对比、单单元 N vs FS、俯视图与 DEF 示例

---

## 一、概念速查表

| 概念 | 是什么 | 定义在哪 | 类比 |
|------|--------|----------|------|
| **Site** | 最小摆放格子（宽 × 高） | Tech LEF（`.tlef`） | 停车场的一个标准车位 |
| **Row** | 一串 Site 横向拼成的一排 | Floorplan 阶段创建（DEF `ROW`） | 一整排停车位 |
| **Cell** | 标准单元库里的逻辑/物理模板 | Cell LEF + `.lib` | 必须停进车位的车 |
| **Instance** | 网表里某一个具体的 Cell 实例 | Verilog 网表 / DEF `COMPONENT` | 某一个具体的车（车牌号 U123） |

> **Site 是空格子，Cell 是放进格子的东西。Row 是格子排成的一行轨道。**

---

## 二、Site 详解

### 2.1 物理含义

**Site（位点）** 是 P&R 工具摆放时的**最小布局单位**，规定：

- 横向最小步进（Site Width）
- 纵向行高基准（Site Height = Row Height）

一个 **Row** = 许多 Site **横向首尾相接**拼成的一排轨道。

```
  ←──────────── 一行 Row ────────────→

  Site:  |←0.56μm→|←0.56μm→|←0.56μm→|←0.56μm→|
         ┌────────┬────────┬────────┬────────┐
         │ site 0 │ site 1 │ site 2 │ site 3 │ ...
         └────────┴────────┴────────┴────────┘
```

### 2.2 Tech LEF 中的 SITE 定义

```text
SITE core
  CLASS CORE ;
  SYMMETRY X Y R90 ;
  SIZE 0.56 BY 5.04 ;    ← 宽 × 高（单位 μm，依工艺而定）
END core
```

| 字段 | 含义 |
|------|------|
| **SIZE** | Site 宽 × 高，决定摆放网格 |
| **SYMMETRY** | 允许 X/Y 翻转、90° 旋转（与 N/FS 朝向有关） |
| **CLASS CORE** | 用于 Core 区域放标准单元 |

Innovus 示例：

```tcl
floorPlan -site core ...   # 用名为 "core" 的 SITE 创建 Row
```

### 2.3 Site 的三个关键约束

| 约束 | 说明 |
|------|------|
| **宽度是横向原子单位** | Cell 宽度必须是 Site 宽的**整数倍** |
| **高度是行高基准** | 单倍高 Cell 高度 = 1× Site 高；双倍高 = 2× |
| **原点/朝向** | Site 左下角是坐标原点，决定 snap 和 flip 对齐 |

**Site 本身没有逻辑功能**，只是 Floorplan 画出的**摆放网格**。

---

## 三、Cell（标准单元）详解

### 3.1 物理含义

**Cell（标准单元，Standard Cell）** 是单元库里预设计好的版图积木，每个 Cell 有：

- **逻辑功能**：INV、NAND2、DFF、MUX…
- **物理版图**：晶体管 + 金属 + VDD/VSS rail
- **时序特性**：delay、setup/hold、功耗（在 `.lib` 里）

综合后网表示例：

```verilog
INVD1   U123 ( .A(n45), .ZN(n46) );   // U123 = 实例名，INVD1 = Cell 类型
NAND2X1 U124 ( .A(a),  .B(b),  .Y(y) );
DFQD1   reg_a ( .D(d), .CP(clk), .Q(q) );
```

### 3.2 Cell 类型 vs Instance 实例（易混点）

| 术语 | 指什么 | 例子 |
|------|--------|------|
| **Cell Name / ref_name** | 单元**类型**（库里模板） | `INVD1`、`NAND2X1` |
| **Instance Name** | 设计里**某一个具体实例** | `U123`、`cpu/alu/U124` |

类比编程：**Cell = 类名，Instance = 对象名**。详见 [02 - Instance / Cell / Leaf Name](./02-instance-cell-leaf-name.md)。

### 3.3 Cell 的建库物理规则

| 规则 | 内容 | 和 Site 的关系 |
|------|------|----------------|
| **① 等高** | 高度 = Site 高的整数倍（1×、2×、3×） | 才能 snap 到 Row |
| **② 宽度整数倍** | 宽度 = N × Site 宽 | 占 N 个 Site |
| **③ 电源在上下边界** | VDD/VSS 在 Cell 顶/底 M1 rail | 同行 Cell 横向 abut 时 rail 对接 |
| **④ Pin 对齐布线网格** | 信号 pin 落在合法 metal track 上 | Router 能连上 |

Cell LEF 示例：

```text
MACRO INVD1
  CLASS CORE ;
  SIZE 0.56 BY 5.04 ;          ← 宽 1×site，高 1×site
  SYMMETRY X Y ;
  PIN A  DIRECTION INPUT  ...
  PIN ZN DIRECTION OUTPUT ...
  PIN VDD DIRECTION INOUT ...  ← 电源 pin 在顶部 rail
  PIN VSS DIRECTION INOUT ...  ← 地 pin 在底部 rail
END INVD1
```

> **LEF 管放哪儿，.lib 管有多快。**

### 3.4 常见 Cell 分类

```
标准单元库
├── 组合逻辑：INV, NAND, NOR, MUX, AOI, OAI, BUF...
├── 时序逻辑：DFF, Latch, Scan FF...
└── 特殊单元：Filler（填缝）、Decap（去耦）、Tap（阱偏置）...
```

---

## 四、Site、Row、Cell 三者关系

```mermaid
flowchart TB
    subgraph TLEF["Tech LEF"]
        SITE["SITE core<br/>SIZE 0.56 × 5.04"]
    end

    subgraph FP["Floorplan"]
        ROW["Row = Site 横向拼接<br/>多行 + flip/abutt"]
    end

    subgraph CLEF["Cell LEF"]
        INV["INVD1: 1×1 site"]
        NAND["NAND2: 2×1 site"]
        DFF["DFF: 3×1 site"]
    end

    subgraph PL["Placement"]
        SNAP["Cell 实例 snap 到 Row<br/>原点对齐 Site 网格"]
    end

    SITE --> ROW
    ROW --> SNAP
    INV --> SNAP
    NAND --> SNAP
    DFF --> SNAP
```

### 4.1 流程链条

```
Tech LEF 定义 Site（格子有多大）
        ↓
Floorplan 用 Site 创建 Row（一排排轨道）
        ↓
Cell LEF 定义每种 Cell 占几个 Site（车有多大）
        ↓
Placement 把 Cell 实例 snap 到 Row 上（停车）
```

### 4.2 Placement 硬约束

| 规则 | 含义 |
|------|------|
| **Snap to Row** | Cell 必须落在 Row 上，不能漂在外面 |
| **宽度 = N × Site 宽** | INV 占 1 格，NAND2 占 2 格，DFF 可能占 3～4 格 |
| **高度 = M × Site 高** | 单倍高占 1 行，双倍高占 2 行 |
| **不重叠** | 同行 Cell 横向紧挨（abut），不能压在一起 |
| **朝向匹配** | Cell 朝向必须和所在 Row 的 N/FS 一致 |

### 4.3 俯视图：Site、Cell、Row 在一起

```
  ←──────────────────── Row 0 (N 朝向) ────────────────────→

  Site:   | site0 | site1 | site2 | site3 | site4 | site5 |
          ┌───────┬───────────┬─────────────────┬───────┐
  VDD:    ════════════════════════════════════════════════  M1
          │ INVD1 │  NAND2X1  │     DFFQX1      │ FILL  │
          │ 1×site│  2×site   │    3×site       │1×site │
  VSS:    ════════════════════════════════════════════════  M1
          └───────┴───────────┴─────────────────┴───────┘
```

### 4.4 双倍高 Cell

```
  Row 0 (N):  ═══ VDD ═══ [  上半部分  ] ═══ 共用轨 ═══
  Row 1 (FS): ═══ 共用轨 ═══ [  下半部分  ] ═══ VDD ═══
              └──── 双倍高 Cell（2× site 高）────┘
```

双倍高 Cell 纵向跨 2 行 Row，Floorplan 须创建对应高度的 Row，否则 Placement 报错。

---

## 五、Row Flip + Abutt 与 N/FS 朝向

### 5.1 原文翻译

> **Row（行）通常以翻转并贴合（flipped and abutted）的方式摆放，相邻行交替采用 N（North，正向）和 FS（Flipped South，翻转南向）两种朝向。**
>
> **标准单元被摆放在这些 Row 上，以 N 或 FS 朝向放置，使得它们能够共用 VDD 电源轨和 VSS 地轨。**

### 5.2 关键术语

| 术语 | 含义 |
|------|------|
| **Abutt（贴合）** | 相邻 Row 在 Y 方向**零间隙**紧贴堆叠，Row 间距 = Site 高度 |
| **Flip（翻转）** | 相邻 Row 采用相反朝向，Cell 在版图上**上下颠倒** |
| **N (North)** | LEF/DEF 默认朝向（R0，无变换） |
| **FS (Flipped South)** | 相对 N 做垂直翻转（MY + R180） |
| **Share rail** | 相邻行在公共边界上共用同一条 VDD 或 VSS 的 M1 金属轨 |

### 5.3 标准单元的电源结构

每个标准单元在 M1 上有上下两条电源轨：

```
  ═══════════════════════════════  ← VDD rail（上方）
  ┌──┐ ┌────┐ ┌──┐ ┌──────┐ ┌──┐
  │  │ │    │ │  │ │      │ │  │   ← 标准单元（高度固定）
  └──┘ └────┘ └──┘ └──────┘ └──┘
  ═══════════════════════════════  ← VSS rail（下方）
```

同一 Row 内，相邻 Cell 横向 abut，左右单元的 rail 在 M1 上物理对接，形成贯穿整行的电源轨。

### 5.4 为什么要 Flip？—— 对比图

#### ❌ 全部 N 朝向（浪费 M1）

```
Row 0 (N):  ═══ VDD ═══════════════════════
            ┌──┐ ┌────┐ ┌──┐
            └──┘ └────┘ └──┘
            ═══ VSS ═══════════════════════
            ─ ─ ─ 边界：VSS 和下一行 VDD 各一条，无法合并 ─ ─ ─
Row 1 (N):  ═══ VDD ═══════════════════════   ← 又多一条 VDD
            ┌────┐ ┌──┐
            └────┘ └──┘
            ═══ VSS ═══════════════════════
Row 2 (N):  ═══ VDD ═══════════════════════
```

3 行 ≈ **6 条**独立 M1 电源轨，M1 被电源占满，信号绕线更挤。

#### ✅ N / FS 交替 + Abutt（工程标准）

```
Row 0 (N) ↑   ═══ VDD ═══════════════════════
              ┌──┐ ┌────┐ ┌──┐ ┌──────┐
              └──┘ └────┘ └──┘ └──────┘
              ═══ VSS ═══════════════════════
              ┃┃┃ 共用 VSS（同一条 M1）┃┃┃
Row 1 (FS) ↓  ═══ VSS ═══════════════════════  ← 翻转后 VSS 到顶边
              ┌──┐ ┌────┐ ┌──┐
              └──┘ └────┘ └──┘
              ═══ VDD ═══════════════════════  ← 翻转后 VDD 到底边
              ┃┃┃ 共用 VDD（同一条 M1）┃┃┃
Row 2 (N) ↑   ═══ VDD ═══════════════════════
              ...
```

3 行只需 **4 条** M1 轨，行间零间隙贴合。

### 5.5 单标准单元：N vs FS

```
  N 朝向（默认）              FS 朝向（垂直翻转）
  ┌─────────────┐            ┌─────────────┐
  │ VDD rail    │ ← 顶部      │ VSS rail    │ ← 原来的底部翻到顶部
  │  ┌───────┐  │            │  ┌───────┐  │
  │  │ PMOS  │  │            │  │ NMOS  │  │  上下颠倒
  │  └───────┘  │            │  └───────┘  │
  │  ┌───────┐  │            │  ┌───────┐  │
  │  │ NMOS  │  │            │  │ PMOS  │  │
  │  └───────┘  │            │  └───────┘  │
  │ VSS rail    │ ← 底部      │ VDD rail    │ ← 原来的顶部翻到底部
  └─────────────┘            └─────────────┘
       逻辑功能不变，只是电源 pin 的上下位置对调
```

### 5.6 「Share VDD/VSS rails」的准确含义

1. **行内共享**：同一 Row 内所有 Cell 通过顶部/底部 M1 rail 并联取电
2. **行间共享**：相邻 Row 在 flip+abutt 后，公共边界上 VDD 或 VSS **物理合并为一条 M1**
3. **全芯片连通**：这些 rail 最终通过 Strap / Stripe / Ring 接到 Pad，形成完整 PDN

PDN 层次（参见 [03 - PnR 物理概念](./03-pnr-physical-concepts-die-to-stripe.md)）：

```
Pad → Ring → Stripe → Strap → Rail(M1) → Cell
```

### 5.7 工程师视角：这样设计的四个原因

| 原因 | 说明 |
|------|------|
| **面积效率** | 行间电源轨从「每边界 2 条」压到「1 条」，M1 留给信号绕线 |
| **IR Drop** | Rail 连续 → 电流路径更短、阻抗更低 |
| **Well/Substrate 偏置** | N-well 接 VDD、P-substrate 接 VSS；rail 连续保证阱偏置，配合 Tap cell 防 latch-up |
| **Placement 一致性** | 单元 snap 到 Row，朝向匹配 `siteOrient`；Innovus `floorPlan -site core` 自动创建交替 N/FS 的 Row |

### 5.8 DEF 中的 Row 定义

```text
ROW row_0  core  0      0    N   DO 1000 BY 1 STEP 560 0
ROW row_1  core  0   5040   FS   DO 1000 BY 1 STEP 560 0   ← Y 偏移 = Row Height
ROW row_2  core  0  10080    N   DO 1000 BY 1 STEP 560 0   ← N/FS 交替
```

- `origY` 每次增加 Row Height → **Abutt**
- `siteOrient` 在 **N ↔ FS** 间交替 → **Flip**

### 5.9 一图记住 Flip + Abutt

```
        VDD ═══════════════════════════  ← 最顶行顶边
              Row 0 (N)  [cells]
        VSS ═══════════════════════════
              ║ 共用 VSS（一条 M1）
        VSS ═══════════════════════════
              Row 1 (FS) [cells] 翻转
        VDD ═══════════════════════════
              ║ 共用 VDD（一条 M1）
        VDD ═══════════════════════════
              Row 2 (N)  [cells]
        VSS ═══════════════════════════
              ...
        VSS ═══════════════════════════  ← 最底行底边
```

---

## 六、配图索引

完整 SVG 示意图（含不 flip vs flip 对比、N/FS 单单元、剖面、DEF 示例）：

![Row Flip + Abutt 与 VDD/VSS 共享](../assets/row-flip-abut-vdd-vss.svg)

文件路径：`docs/assets/row-flip-abut-vdd-vss.svg`

其他相关配图：

| 图 | 路径 | 内容 |
|----|------|------|
| Site 组成 Row | `docs/assets/row-site-composition.png` | Site 横向拼接 |
| Flip + Abutt | `docs/assets/row-flip-abut.png` | 相邻 Row 朝向交替 |
| Placement 结果 | `docs/assets/placement-rows-layout.png` | 标准单元沿 Row 排列 |
| 双倍高 Cell | `docs/assets/row-double-height-cell.png` | 跨两行 Row |

---

## 七、与前后端流程的对应

| 阶段 | Site 的角色 | Cell 的角色 | Row 的角色 |
|------|-------------|-------------|------------|
| **建库** | Tech LEF 定义 Site 尺寸 | 版图师按 Site 网格画 Cell | — |
| **Data Setup** | 加载 `.tlef` | 加载 Cell LEF + `.lib` | — |
| **Floorplan** | 用 Site 创建 Row | 尚未摆放 | N/FS 交替 + abutt |
| **Placement** | 提供 snap 网格 | 把网表实例摆进 Row | 约束 Cell 位置与朝向 |
| **CTS / Route** | Row 决定 pin 高度层 | Cell pin 是绕线目标 | — |

---

## 八、常见误区

| 误区 | 正解 |
|------|------|
| 「Site 是一种 Cell」 | Site 是**空网格**；Filler 才是「几乎空的 Cell」 |
| 「Cell 可以任意大小」 | 宽、高都必须是 Site 的**整数倍** |
| 「Cell = 网表里的 U123」 | U123 是**实例**；INVD1 才是 **Cell 类型** |
| 「Site 在 Cell LEF 里」 | Site 在 **Tech LEF**；Cell LEF 的 `SIZE` 是占几个 Site |
| 「Flip 是为了时序」 | 主要是**电源轨共享与面积**，不是时序优化 |
| 「每行都有独立的 VDD 和 VSS」 | 行内有上下两条轨，但**行间边界会共享其中一条** |
| 「FS = 工艺角 Fast-Slow」 | Placement 语境下 **FS = Flipped South 朝向**，与 PVT 无关 |

---

## 九、面试速记

**Q：Site 和 Cell 是什么关系？**

> Site 是 Tech LEF 定义的最小摆放格；Cell 是标准单元库里的物理模板，宽度 = N × Site 宽，高度 = M × Site 高。Floorplan 用 Site 创建 Row，Placement 把 Cell 实例 snap 到 Row 上。

**Q：Row 和 Site 是什么关系？**

> Site 是最小布局单位；Row 由一串 Site 横向组成，是标准单元摆放的「轨道」。

**Q：相邻 Row 为什么要 flip + abutt？**

> 标准单元电源在上下边界。翻转相邻行（N/FS 交替）并零间隙贴合后，相邻行在公共边界可共用 VDD 或 VSS 的 M1 电源轨，省面积、保 PDN 连续、简化 IR Drop 设计。

**Q：N 和 FS 朝向是什么？**

> N = North，默认朝向（R0）；FS = Flipped South，相对 N 垂直翻转。Row 0 用 N，Row 1 用 FS，Row 2 用 N，交替排列。

**Q：为什么 Placement 前要先有 Row？**

> Row 规定了单元能摆在哪、多高、多宽对齐、什么朝向。没有 Row，工具无法合法放置标准单元。

**Q：Tech LEF 里 SITE 看什么？**

> 看 `SIZE`（宽×高）和 `SYMMETRY`（翻转/旋转对称性）。这是生成 Row 和判断 Cell 能否放入的依据。

**Q：一句话总结全文**

> Site 是格子，Row 是格子排成的一行，Cell 是停进格子的标准单元。Floorplan 创建 N/FS 交替、零间隙 abutt 的 Row，使相邻行共用 VDD/VSS 的 M1 电源轨；Placement 把综合网表里的 Cell 实例按 Site 网格 snap 到 Row 上。

---

## 十、延伸阅读

| 文档 | 说明 |
|------|------|
| [37 - Row 与 Site 入门](../37-row-site-入门.md) | Site/Row 系统讲解、double-height |
| [36 - 标准单元库入门](../36-standard-cell-library-入门.md) | 建库物理规则、LEF + .lib |
| [28 - VDD 与 VSS §3](../28-vdd-vss-入门.md#3-标准单元里的-vdd--vss) | Row 与电源轨 |
| [02 - Instance / Cell / Leaf Name](./02-instance-cell-leaf-name.md) | 实例名 vs 单元类型名 |
| [03 - PnR 物理概念：Die 到 Stripe](./03-pnr-physical-concepts-die-to-stripe.md) | Rail/Stripe/PDN 层次 |
| [54 - 标准单元命名规则](../54-standard-cell-naming-入门.md) | Cell 名字段拆解 |
| [16 - Floorplan 入门](../16-floorplan-入门.md) | Row 在 Floorplan 全流程中的位置 |

---

## 参考来源

- 对话整理 · Row/Site/Cell 与 Flip+Abutt 专题讲解
- 交叉索引 · [37 - Row 与 Site](../37-row-site-入门.md)、[36 - 标准单元库](../36-standard-cell-library-入门.md)
- 配图 · `docs/assets/row-flip-abut-vdd-vss.svg`（AI 生成示意图）
