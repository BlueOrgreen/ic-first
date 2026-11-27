# TCD / ICOVL / Clamp Cell（12FFC）

> 日期：2026-09-17  
> 来源：课件截图整理（吾爱IC · TSMC12nm A55 后端训练营）  
> 阶段：T12nm · Floorplan / Chip 级 physical cell  
> 工艺：TSMC **12FFC**

---

## 原图

![TCD / ICOVL Cell（12FFC）](./images/tcd-icovl-cell.jpg)

课件红字：

- **TCD：工艺校准**
- 面积很大的芯片需要插 **ICOVL Cell**
- **ICOVL** 用来检查 **PO 和 OD**、以及 **PO–OD 之间 mask** 的图形对准偏差，减少 mask 对准错误

---

## 一句话

> **DTCD** 是工艺校准 dummy；插完后 FEOL TCD 外围还要加 **2.18 μm Placement Blockage**（std cell NWELL 会探出 PrBoundary，只挡 2 μm 会 DRC）。  
> **ICOVL** 是 chip 级 PO/OD overlay，**大 die** 才必须插，且 **先于 DTCD**。  
> **Clamp Cell** 做 **ESD**：core / IO 电压不同，分垂直和水平；电源地电阻一般 **< 0.1 Ω**。

---

## 对照表（课件）

| 12FFC | Prerequisite | Note |
|-------|----------------|------|
| **Dummy TCD（DTCD）** | 必须满足 **DRM**；每个 **2500 μm × 2500 μm** 窗口至少插 **1** 颗 DTCD | All-in-one，尺寸 **5 μm × 5 μm**；**全层 blockage**（place + route 都不能进）；**后插**（Insert secondly） |
| **ICOVL** | **大芯片**才需要：die 在 mask reticle 上为 3×1 / 1×3 / 2×2 / 2×1 / 1×2 / 1×1 这类分窗；按 Design Rule 的 pattern **分窗插入** | **64** 种，尺寸 **12.6 μm × 17.664 μm**；站在 **chip level** 考虑；优先级 **高于 DTCD（先插）** |

---

## 1. DTCD：Dummy TCD（课件圈出）

| 点 | 含义 |
|----|------|
| **干什么** | **工艺校准**结构（TCD），不是逻辑功能 cell |
| **密度** | 每 **2.5 mm × 2.5 mm** 至少 1 颗（课件：2500 μm window） |
| **尺寸** | **5 × 5 μm**，一种结构打完整套校准图形（all in one） |
| **对 P&R** | **All layer blockage**：这 5×5 里 **不能摆 cell、不能走线** |
| **何时插** | **ICOVL 之后**（Insert secondly） |

Floorplan 里要给 DTCD **留位置**；插完相当于硬核小块 + 全层挡，周围还要按 DRM 留间距。

上一页表里写 **5×5 μm**；本页外形图把 Dummy TCD 拆成两块：**FEOL 约 5.088 μm 方**、**BEOL 正好 5 μm 方**（见下节）。

---

## 2. Dummy TCD：FEOL vs BEOL，以及能怎么转

![FEOL / BEOL Dummy TCD 外形与朝向](./images/tcd-icovl-feol-beol-orient.jpg)

课件把「一颗」Dummy TCD 拆成上下两套图形（圈出）：

| | **FEOL Dummy TCD** | **BEOL Dummy TCD** |
|--|---------------------|---------------------|
| **层** | 前道：OD / Poly 一类 dummy cell | 后道：金属 **OPC dummy metal** |
| **尺寸（本图）** | **5.088 μm × 5.088 μm** | **5 μm × 5 μm** |
| **图感** | 红/青小阵列（dummy cell） | 绿色网格金属 |

上一页「all in one、5×5、全层 blockage」：FEOL+BEOL 校准图形打在同一占位里，place/route 都进不去。

### 朝向（绿圈可 / 红叉不可）

| 变换 | **BEOL** | **FEOL** |
|------|----------|----------|
| Original TCD 0°（Block with TCD） | ○ | ○ |
| Mirror in Y | ○ | ○ |
| Mirror in X | ○ | ○ |
| 180° rotation | ○ | ○ |
| 90° counter-clockwise | ○ | **×** |
| 270° counter-clockwise | ○ | **×** |

**BEOL** 金属 dummy 六个朝向都可以。  
**FEOL** 只允许 **0° / 180° / MX / MY**，**禁止 90°、270°**——Poly / OD 有优选方向，转 90° 会和 row、poly 朝向打架。

插 DTCD 时跟 Macro 一样：**Poly 方向要一致**；不要对 FEOL dummy 做 R90。

---

## 3. FEOL TCD 外围要加 Placement Blockage（2.18 μm）

![FEOL TCD Dummy 外围 Placement Blockage](./images/tcd-feol-placement-blockage.jpg)

只把 DTCD 自己设成 all-layer blockage **不够**。Std cell 的 **NWELL / implant 会伸出 PrBoundary**，贴到 2 μm 就会和 DTCD 爆 **well/implant 类 DRC**。课件做法：外围再加一圈 **Placement Blockage（或 boundary cell）= 2.18 μm**。

### Fig.1 / Fig.2

| 图 | 做法 |
|----|------|
| **Fig.1** | FEOL TCD Dummy 四周虚线框 = **Placement blockage**，宽度 **2.18 μm** |
| **Fig.2** | 同一圈用黄色 **boundary cell** 填满（同样 **2.18 μm**）——挡住 std cell 贴边 |

两种都是让 placer **离 DTCD 至少 2.18 μm**，不要贴死。

### 为什么是 2.18 不是 2

课件下半：N12 std cell 的 **NWELL / IMP** 相对 **PrBoundary** 还会再探出约 **0.12 μm**（TSMC N12 STD library）。

```
只挡 2 μm：cell 边看起来 ≥2 μm，但 NWELL 已经 <2 μm  → DRC
挡 2.18 μm：到 DTCD 的有效间距 >2 μm                 → 过
```

| 间距（到 DTCD） | 结果 |
|-----------------|------|
| **< 2 μm**（只按 2 μm 挡） | **DRC violation** |
| **2.18 μm blockage** | 实际 **> 2 μm**，井/注入不再撞 DTCD |

所以：**2 μm 是规则底线；2.18 μm 是把 std cell 外延 0.12 μm 算进去后的 placement 挡距。**

### 和 Macro Halo 的关系

Macro 通道用 [Block Halo](./block-halo-placement-blockage.md)；**DTCD 是小校准块**，同样要在 **Floorplan / 插 DTCD 当时** 就把 2.18 μm 禁摆加上，不要等 place 完再挖。

---

## 4. ICOVL：Overlay 对准

课件：检查 **PO（Poly）**、**OD（有源区）** 以及 **PO–OD 之间 mask** 的套准偏差。

| 点 | 含义 |
|----|------|
| **干什么** | 片内 overlay 标记，减少 **mask 对准错误** |
| **谁要插** | **面积很大的芯片**（reticle 上多 die / 大 die 分窗） |
| **怎么插** | 按 rule 把窗口切开，按 pattern 落 ICOVL |
| **种类 / 尺寸** | **64 types**；约 **12.6 × 17.664 μm** |
| **视角** | **Chip level**，不是单个 block 自己随便塞一颗就算完 |
| **顺序** | **先于 DTCD**（Higher priority，insert firstly） |

小 block（如单独 `ananke_core` 练习）未必轮到 ICOVL；**全芯片 / 大 die** 才是主战场。

---

## 5. 插入顺序（不要反）

```
Chip / 大 die 规划分窗
        ↓
① ICOVL（先，overlay 标记优先占位）
        ↓
② DTCD（后，每 2500 μm 窗补工艺校准 dummy）
        ↓
③ FEOL TCD 外围 **2.18 μm Placement Blockage**（或 boundary cell）
        ↓
place / route 都要避开：DTCD 本体全层挡 + 外围禁摆
```

先 DTCD 再 ICOVL，容易把 overlay 该占的窗占满，或对不齐 Design Rule 的分窗 pattern。

---

## 6. Clamp Cell（ESD）

![Clamp Cell：core/IO、方向与 ESD 路径](./images/clamp-cell-esd.jpg)

课件手写：**ESD 考虑！！！**  
Clamp 不是逻辑 cell，是给静电一条 **低阻泄放通路**，别让电流打穿 Logic / Analog 电路。

### 怎么分类

| 分法 | 种类 | 说明 |
|------|------|------|
| **按位置** | **core 区** clamp / **I/O 区** clamp | **电压不同**，不能混用 |
| **按方向** | **垂直** / **水平** | 对齐电源轨走向，方便就近接 VDD/VSS |

### 摆放约束

一般要求接到 clamp 的 **电源线和地线电阻 < 0.1 Ω**。电阻大了，ESD 电流不愿走 clamp，会改走电路（图里红箭头 Undesired Path）。

### 图里的路径

| 颜色 | 含义 |
|------|------|
| **绿** Desired Path | 静电经 **ESD Clamp / ESD Power Clamp / Required ESD Device** 泄到 Logic Gnd / Analog Gnd |
| **红** Undesired Path | 电流灌进 **Logic Circuitry / Analog Circuitry** → 器件被打 |

块：Logic Vdd → Logic Circuitry / ESD Clamp → Logic Gnd；Analog Vcc → Analog Circuitry / ESD Power Clamp → Analog Gnd。域之间可再加 ESD device **并联**，加强 power clamp。

课件：*ESD devices may be placed between power domains to increase the effectiveness of power clamps by connecting them in parallel.*

Floorplan 阶段就要按 core/IO、横/竖、**< 0.1 Ω** 把 clamp 位置留好（和 TCD 一样属于 physical-only cell）。

---

## 和项目的关系

| 项 | 对应 |
|----|------|
| 简历要点 #11 | [TCD / Clamp Cell](../../吾爱ic知识笔记/jl/t12nm-maia-cpu-project.md) |
| ESD 概念 | [PV 入门 · ESD](../../25-physical-verification-入门.md) |
| Floorplan 禁区 | [Block Halo](./block-halo-placement-blockage.md)（Macro 通道）；DTCD 外围另加 **2.18 μm Placement Blockage** |
| 总览 | [sum.md](../sum.md) |

---

## 面试速答

**Q：12nm 的 TCD / ICOVL / Clamp 各干什么？**  
> TCD（DTCD）工艺校准，FEOL 不能转 90°，外围 **2.18 μm** blockage。ICOVL 做 PO/OD overlay，大芯片 **先于 DTCD**。Clamp 做 **ESD**：分 core/IO、垂直/水平，电源地 **< 0.1 Ω**，让静电走 clamp 不走进逻辑。
