# 03 - PnR 物理概念大全：从 Die 到 Stripe

> 面试向 · 约 50–70 分钟 · 整理自微信公众号原文 + 交叉索引  
> 原文作者：**lookoutwl** · 原文链接：[PnR 物理概念大全：从 die 到 stripe](https://mp.weixin.qq.com/s/a89krr-OQ_sGJINmaZXDxg)

[← Instance / Cell / Leaf Name](./02-instance-cell-leaf-name.md) | [面试汇总目录](./README.md) | [下一篇：Row / Site / Cell 与 Flip+Abutt →](./04-row-site-cell-flip-abutt.md)

---

## 学习目标

- 建立 **RTL/综合视角** 与 **PnR/物理视角** 的分工直觉
- 按 **L0→L3** 掌握从 Die 到 Stripe 的 PnR 物理概念
- 能说出 **Rail / Stripe / Ring / Strap** 在 PDN 中的层次关系
- 区分 **Tap / Endcap / Filler / Decap / Spare** 等特殊单元的作用
- 理解 **Blockage / Obstruction / Halo / Track / Congestion** 的诊断含义
- 能把本文概念与 `.tf` / `.lef` / `.lib` 及现有学习文档对应起来

---

## 阅读指引

原文按 **四个层级** 组织，难度递增：

| 层级 | 主题 | 目标 |
|------|------|------|
| **L0** | Die、Core、Pad、Site/Row | 看到版图 **能认出来** |
| **L1** | Rail、Stripe、Ring、Strap | **会用** PDN 概念读报告 |
| **L2** | Tap、Endcap、Filler、Decap、Spare | **理解** 特殊物理单元 |
| **L3** | Blockage、Halo、Track、Congestion | **诊断** PnR 问题 |

**一句话：** 综合关心逻辑门；PnR 关心硅片上的面积、电源、走线和特殊单元——这些词在 RTL 里一个都找不到。

---

## 概念总图

```
晶圆 Wafer
  └── Die（裸片）
        ├── I/O Pad Ring（焊盘环）
        └── Core Area（标准单元区）
              ├── Site / Row（摆放网格）
              ├── 标准单元 + 特殊单元（Tap/Filler/Decap…）
              ├── PDN：Pad → Ring → Stripe → Strap → Rail → Cell
              └── 约束：Blockage / Halo / Track / Congestion
```

---

## L0 — 基础概念：芯片的骨架

### L0 速查表

| 概念 | 物理对应 | 人话 | 延伸阅读 |
|------|----------|------|----------|
| **Die** | 切割后的方形硅片 | 晶圆上划出来的一块 | [16 - Floorplan](../16-floorplan-入门.md) |
| **Core Area** | 摆标准单元的矩形区 | 芯片里真正干活的「工厂」 | [16 - Floorplan](../16-floorplan-入门.md) |
| **Pad / I/O Ring** | 边缘金属焊盘 | 封装 bonding 的「港口」 | [17 - IO Position](../17-io-position-入门.md) |
| **Site / Row** | 标准单元摆放网格 | 固定大小的「座位」一排排 | [37 - Row 与 Site](../37-row-site-入门.md) |

### fig-01 芯片层次结构

![Die、Core、I/O Pad Ring 层次结构](../assets/pnr-die-to-stripe/fig-01-die-hierarchy.png)

### 2.1 Die（裸片）

**物理对应物：** 芯片切割后那个方形的硅片。所有电路都在这个矩形区域内。

**人话：** 晶圆上划出来的那块硅，就是 die。一个晶圆上有很多 die，切割后每个 die 封装成一个芯片。

**相关术语：**

| 术语 | 含义 |
|------|------|
| **Die size** | 芯片物理尺寸（如 2mm × 2mm），影响成本 |
| **Die area utilization** | 标准单元占 core area 的比例（通常 60%–80%） |
| **Die-to-die variation** | 不同 die 之间的工艺偏差（与 [48 - PVT](../48-pvt-入门.md) 相关） |

### 2.2 Core Area（核心区域）

**物理对应物：** die 内部摆放标准单元的矩形区域。I/O pad 和 core 之间有一条空白带。

**人话：** pad 是外围的「港口」，core 是内部的「工厂」。

### 2.3 Pad / I/O Ring（焊盘 / IO 环）

**物理对应物：** die 边缘一圈的金属焊盘——芯片封装时用金线 bonding 到引脚的地方。

- I/O pad 包含 ESD 保护、驱动 buffer、level shifter
- **Pad pitch**（焊盘间距）由封装厂 bonding 能力决定，通常 > 80μm

### 2.4 Site / Row（站点 / 行）

**物理对应物：** 标准单元摆放的网格。每个 site 是一个标准单元的最小宽度。

**人话：** 每个座位大小固定（site），一排一排排列（row）。标准单元像「坐进去」——占 1 个或 2 个座位（double-height cell）。

![Site 与 Row 网格示意](../assets/pnr-die-to-stripe/fig-03-site-row.png)

```tcl
# Innovus 中查看 site 定义
report_place_sites
# Site Name: CORE_SITE   Width: 0.56μm   Height: 5.04μm
# Rows: 120 rows, Row Height 5.04μm, Total Sites: 42000
```

| 术语 | 含义 |
|------|------|
| **Site width** | 标准单元最小宽度（180nm 约 0.56μm） |
| **Row height** | 标准单元高度，通常为 site 高度的整数倍 |
| **Double-height cell** | 占两行高度的大驱动 buffer 等 |

---

## L1 — 电源分配：芯片的血管（PDN）

### L1 速查表

| 概念 | 粗细 | 典型金属层 | 作用 |
|------|------|------------|------|
| **Rail** | 细 | M1 | 标准单元直接取电 |
| **Strap** | 中 | M2/M3 | Stripe → Rail 的中间分配 |
| **Stripe** | 粗 | M3/M4/M5 | 从 pad 向 core 引大电流 |
| **Ring** | 粗（闭环） | 中高层 | 围绕 core 均匀配电 |

**电源网络层次（从粗到细）：**

```
Pad → Ring → Stripe → Strap → Rail → Cell
```

![PDN：Ring + Stripe 示意](../assets/pnr-die-to-stripe/fig-02-pdn-ring-stripe.png)

![Stripe → Strap → Rail → Cell 供电层次](../assets/pnr-die-to-stripe/fig-04-stripe-strap-rail-cell.png)

### 3.1 Power Rail（电源轨）

**物理对应物：** M1（第一层金属）上横向的小细条。标准单元通过 rail 取电。

**人话：** 每个标准单元顶部 VDD、底部 VSS 各有一条 M1 电源线。相邻单元并排时 rail 对接，形成贯穿整行的电源轨。

**关键数据（180nm 9TV50 示例）：**

| 参数 | 值 |
|------|-----|
| Rail 宽度 | 0.56μm（M1 最小宽度的 2 倍） |
| Rail 间距 | 5.04μm（等于 row height） |
| 每行供电 | 顶部 VDD + 底部 VSS 两条 rail |

延伸阅读：[28 - VDD/VSS §Row Rail](../28-vdd-vss-入门.md)

### 3.2 Power Stripe（电源条带）

**物理对应物：** 高层金属（M3/M4/M5）上纵向或横向的粗金属线，从 power pad 把电流引到 core 内部。

**为什么需要 stripe？** Rail 很细（0.56μm），电流从 pad 流到 core 中间时 **IR drop** 会大到无法接受。Stripe 是粗的「主干道」，rail 是细的「小巷」。

**典型参数：**

| 参数 | 典型范围 |
|------|----------|
| Stripe 宽度 | 2–10μm（取决于电流） |
| Stripe 间距 | 50–200μm |
| Stripe 层 | M3/M4/M5（中高层，电阻低） |
| Stripe 方向 | 相邻层交叉（M3 横、M4 纵） |

延伸阅读：[46 - IR Drop](../46-ir-drop-入门.md)、[62 - A7 Powerplan](../62-a7-powerplan-教程.md)

### 3.3 Power Ring（电源环）

**物理对应物：** 围绕 core 四周的闭环金属线，像护城河一样把整个 core 圈起来。

**作用：** 把来自不同 pad 的电流在进入 stripe 之前均匀分布。**Ring + Stripe + Rail** 构成完整 PDN。

### 3.4 Strap / Trunk（次干线）

| 术语 | 作用 |
|------|------|
| **Strap** | 介于 stripe 和 rail 之间，把电流从 stripe 分配到 rail |
| **Trunk** | 更局部的电源连线，通常在 macro 内部 |

### 跨工艺节点对比

| 参数 | 180nm | 55nm | 7nm |
|------|-------|------|-----|
| Rail 金属层 | M1 | M1 | M0（埋层） |
| Stripe 层 | M3/M4 | M5/M6 | M6/M7 |
| Stripe 间距 | 100–200μm | 50–100μm | 20–50μm |
| IR drop 目标 | < 5% VDD | < 3% VDD | < 1% VDD |

---

## L2 — 物理单元：标准单元之外的特殊角色

标准单元（与门、或门、触发器）是主角。下面这批「配角」不做逻辑运算，但芯片没它们不行。

![Tap / Endcap / Filler 等特殊单元](../assets/pnr-die-to-stripe/fig-05-special-cells.png)

![Endcap 与 Tap Cell 示意](../assets/pnr-die-to-stripe/fig-06-endcap-tap.png)

### L2 速查表

| 单元 | 做什么 | 为什么需要 | 常见陷阱 |
|------|--------|------------|----------|
| **Tap Cell** | N-well / substrate 偏置 | 防 **Latch-up** | 间距太大 → 闩锁风险 |
| **Endcap Cell** | 封闭行端 N-well 边界 | 满足 DRC 注入层规则 | 行首行尾必须有 |
| **Filler Cell** | 填缝隙，只连 rail | 保证 VDD/VSS rail 连续 | 缝隙会导致 rail 断 |
| **Decap Cell** | VDD–VSS 间 MOS 电容 | 平滑 IR drop / 电流 surge | 热点区要多插 |
| **Spare Cell** | 预放未连接的标准单元 | ECO 时复用，省 mask 成本 | 需提前规划位置 |

### 4.1 Tap Cell（阱接触单元）

**物理上做了什么：** 在 N-well 和 P-substrate 之间提供低阻抗偏置连接，防止 latch-up。

**为什么需要：** CMOS 中 N-well 接 VDD、P-substrate 接 VSS。偏置不对 → 寄生 SCR 导通 → 大电流 → 芯片烧毁。

**摆放规则：** 180nm 通常每 **20–50μm** 放一个 tap cell。

**常见陷阱：** 间距太大 → latch-up 风险；未接 power rail → 整行 well 悬空。

延伸阅读：[44 - Latch-up](../44-mos-gate-sd-nwell-入门.md#4-latch-up闩锁详解)、[28 - Well Tap](../28-vdd-vss-入门.md)

### 4.2 Endcap Cell（端盖单元）

**物理上做了什么：** 放在每行标准单元左右两端，封闭 N-well 边界。

**为什么需要：** N-well 边界处需要特定注入层图案满足 DRC。Endcap 在行首行尾提供该图案。

### 4.3 Filler Cell（填充单元）

**物理上做了什么：** 在标准单元缝隙里放「空壳」——只有电源 rail 连接，无逻辑功能。

**为什么需要：** 单元宽度不总是 site 整数倍，行里有空隙。Filler 填满空隙，保证 **rail 连续性**（有缝隙 rail 就断）。

**关键参数：** Filler 有多种宽度（1×、2×、4× site 宽度），工具自动选组合填满。

### 4.4 Decap Cell（去耦电容单元）

**物理上做了什么：** VDD 和 VSS 之间做 MOS 电容，充当局部储能。

**为什么需要：** 单元瞬间切换 → 电流 surge → 局部电压下降（IR drop）。Decap 提供局部电荷储存，平滑波动。

```tcl
# Innovus 中插入 filler/decap
addFiller -cell {FILL1 FILL2 FILL4 DECAP1 DECAP2} -prefix FILL
```

### 4.5 Spare Cell（备用单元）

**物理上做了什么：** 预先放一些标准单元，不做任何连接。

**为什么需要：** ECO 时直接复用 spare cell，用 **金属层改连接** 实现新逻辑，不动 base layer → 省 mask 成本和 fab 周期。

延伸阅读：20 - Signoff §ECO、[面试汇总 · 项目经历指标 §ECO](./01-后端项目经历指标.md)

---

## L3 — 布局约束：规划师的规则（诊断层面）

![Blockage 与 Halo 示意](../assets/pnr-die-to-stripe/fig-07-blockage-halo.png)

### L3 速查表

| 概念 | 是什么 | 两种/典型类型 |
|------|--------|---------------|
| **Blockage** | 禁止 placement 或 routing 的区域 | hard / soft |
| **Obstruction** | Macro LEF 里定义的不可用区 | 工具自动识别 |
| **Halo** | Macro 周围不放 cell 的缓冲区 | 太小 congest，太大浪费面积 |
| **Track** | 每层金属的绕线网格 | 走线必须对齐 track |
| **Congestion** | 绕线拥塞诊断指标 | 局部 / 全局 / 单层 |

### 5.1 Blockage（阻挡）

**物理对应物：** 一片禁止工具放置单元或绕线的区域。

| 类型 | 含义 |
|------|------|
| **Placement blockage** | 不允许放标准单元 |
| **Routing blockage** | 不允许走线 |

```tcl
# Innovus 中创建 placement blockage
create_placement_blockage -name blk_core_left \
  -area {50 50 200 200} -type hard   ;# hard=完全禁止
```

**常见场景：** Macro 周围、noise-sensitive 模拟区域、预留 spare 区域。

### 5.2 Obstruction（障碍）

**物理对应物：** Macro（SRAM、ADC 等）内部的不可用区域。

Obstruction 在 macro 的 **LEF** 中定义，PnR 工具读 LEF 后自动识别——例如 SRAM 中间部分不能走线。

### 5.3 Halo / Block Margin（光环）

**物理对应物：** Macro 周围的「缓冲区」——不放标准单元，但不能太远。

```tcl
# 设置 macro 的 halo（左右上下各 5μm 内不放 cell）
create_halo -halo_x 5.0 -halo_y 5.0 [get_cells u_sram]
```

**为什么需要：** Macro 周围密度太高 → routing congestion。Halo 给绕线留空间。

**陷阱：** Halo 太小 → congest；Halo 太大 → 面积浪费、die size 变大。

### 5.4 Track（绕线轨道）

**物理对应物：** 每层金属上预定义的绕线网格。所有走线必须对齐到 track。

**人话：** 像停车场划线车位——金属线必须走在 track 上。

```tcl
report_tracks -layer M2
# Layer: M2, Direction: vertical
# Track spacing: 0.44μm, Offset: 0.22μm
# Total tracks: 2560
```

| 术语 | 含义 |
|------|------|
| **Track pitch** | 相邻 track 间距（取决于该层最小 pitch） |
| **Track utilization** | 已用 track 比例 → congest 主要衡量指标 |

延伸阅读：[53 - Metal Stack](../53-metal-stack-入门.md)

### 5.5 Pin / Terminal（引脚）

**物理对应物：** 标准单元或 macro 的电气接口——金属层上的一块矩形区域。

Pin 的关键属性：**层、形状、位置**——决定绕线器能不能连到这个 pin。

延伸阅读：[38 - Port/Pin/Terminal](../38-port-terminal-pin-入门.md)

### 5.6 Congestion（拥塞）

**不是物理结构，但是最重要的 PnR 诊断指标。**

![Congestion 诊断示意](../assets/pnr-die-to-stripe/fig-08-congestion.png)

| 现象 | 可能原因 | 修复 |
|------|----------|------|
| **局部 congest** | macro 周围 halo 不够 | 加大 halo 或挪 macro |
| **全局 congest** | 利用率太高 | 降 utilization 或优化面积 |
| **single layer congest** | 某层 track 不够 | 调整 layer 方向或增加可用层 |

---

## EDA 库文件 ↔ 物理概念对照

原文「记忆曲线回访」整理如下：

| EDA 库文件 | 定义的 PnR 物理概念 |
|------------|---------------------|
| **.tf**（工艺技术文件） | Track pitch、metal layer 规则 |
| **.lef**（macro / 物理描述） | Obstruction、macro pin 位置 |
| **.lib**（时序库） | Cell 的 timing、power |
| **.db**（二进制库） | 工具时序引擎使用的编译库 |

> 没有 `.tf` 定义的 track pitch，就没有绕线轨道。  
> 没有 `.lef` 中的 obstruction，工具不知道 macro 内部哪些区域不能走线。

延伸阅读：[31 - 后端关键文件](../31-backend-file-formats-入门.md)、[notes/01-lib-library-guide](../notes/01-lib-library-guide.md)

### UPF ↔ PDN 对照

| 逻辑层（UPF） | 物理层（PDN） |
|---------------|---------------|
| PD_TOP（always-on） | power ring + stripe + rail |
| PD_SW（switched） | 可关断域的独立 PDN |

> **UPF** = 逻辑上告诉工具这个域怎么供电；**PDN** = 物理上真的把电送到每个 cell。

---

## 与现有文档的交叉索引

| 本文概念 | 仓库专题 |
|----------|----------|
| Die / Core / Floorplan | [16 - Floorplan](../16-floorplan-入门.md) |
| Site / Row | [37 - Row 与 Site](../37-row-site-入门.md) |
| I/O Pad | [17 - IO Position](../17-io-position-入门.md) |
| Rail / Stripe / Ring | [28 - VDD/VSS](../28-vdd-vss-入门.md)、[46 - IR Drop](../46-ir-drop-入门.md) |
| Stripe 手算 | [62 - A7 Powerplan](../62-a7-powerplan-教程.md) |
| Tap / Latch-up | [44 - MOS 终端](../44-mos-gate-sd-nwell-入门.md) |
| Metal 层 | [53 - Metal Stack](../53-metal-stack-入门.md) |
| Pin / Port | [38 - Port/Pin](../38-port-terminal-pin-入门.md) |
| Utilization / Density | [面试汇总 · 项目经历指标](./01-后端项目经历指标.md) |
| 全流程位置 | [35 - 设计流程](../35-digital-ic-design-flow-入门.md)、[12 - P&R](../12-pnr-入门.md) |
| 术语速查 | [51 - 后端术语速查](../51-backend-glossary-入门.md) |

---

## 面试速答

**Q：Rail 和 Stripe 有什么区别？**

> Rail 是 M1 上细电源线，给标准单元直接取电；Stripe 是高层金属上的粗电源条带，从 pad 向 core 引大电流。Stripe 粗、Rail 细，层次是 Pad→Ring→Stripe→Strap→Rail→Cell。

**Q：Tap Cell 和 Filler Cell 分别干什么？**

> Tap 做 well/substrate 偏置防 latch-up；Filler 填单元缝隙保证 VDD/VSS rail 不断。二者都无逻辑功能，但 Tap 关安全，Filler 关 rail 连续。

**Q：Halo 和 Blockage 有什么区别？**

> Halo 是 macro 周围自动留出的不放 cell 缓冲区，通常工具按规则生成；Blockage 是人工指定的禁止 placement 或 routing 区域，可 hard/soft。

**Q：Congestion 怎么修？**

> 先看局部还是全局：局部加大 halo 或挪 macro；全局降 utilization；单层 congest 调整 metal 方向或层分配。

**Q：综合工程师和 PnR 工程师看的有什么不同？**

> 综合看逻辑和时序（门、路径）；PnR 看物理实现（die、rail、stripe、tap、halo、congestion）。网表交接后进入完全不同的概念体系。

---

## 自检清单

- [ ] 能画出 Pad → Ring → Stripe → Strap → Rail → Cell 的 PDN 层次
- [ ] 能区分 Die size 与 Core utilization
- [ ] 能解释 Site/Row 与 double-height cell
- [ ] 能说出 Tap / Endcap / Filler / Decap / Spare 各解决什么问题
- [ ] 能区分 Blockage、Obstruction、Halo
- [ ] 知道 Track utilization 与 Congestion 的关系
- [ ] 能把 .tf / .lef 与 Track、Obstruction 对应起来

---

## 附录 A — 原文完整粘贴

> 以下为微信公众号原文正文，仅做排版清理，内容尽量保持原貌。  
> 来源：[lookoutwl · PnR 物理概念大全：从 die 到 stripe](https://mp.weixin.qq.com/s/a89krr-OQ_sGJINmaZXDxg)

---

### 一、从一个问题开始

做综合的时候，我们关心的是逻辑：`assign sum = a + b` 会综合成什么门，关键路径能不能跑到 2.5MHz。

但综合做完，网表交到 PnR 工程师手里——**他们看的完全不是同一套东西**：

PnR 工程师口中的 **stripe、rail、die、tap cell、blockage、halo**——这些词在 RTL 代码里一个都找不到，但它们是芯片从逻辑变成物理实体的基础。

**问题就是：这些概念到底对应物理上的什么？它们怎么从无到有把芯片搭起来？**

---

### 二、L0 — 基础概念：芯片的骨架（认识层面）

这个阶段的目标是**知道每个概念的物理对应物**——看到版图能认出来。

#### 2.1 Die（裸片）

**物理对应物：** 芯片切割后那个方形的硅片。所有电路都在这个矩形区域内。

**人话：** 晶圆上划出来的那块硅，就是 die。一个晶圆上有很多 die，切割后每个 die 封装成一个芯片。（参见 fig-01 芯片层次结构图）

**相关术语：**

- **Die size：** 芯片的物理尺寸（如 2mm × 2mm），决定成本
- **Die area utilization：** 标准单元占 core area 的比例（通常 60-80%）
- **Die-to-die variation：** 不同 die 之间的工艺偏差

#### 2.2 Core Area（核心区域）

**物理对应物：** die 内部摆放标准单元的矩形区域。I/O pad 和 core 之间有一条空白带。

**人话：** 芯片里真正干活的地方。pad 是外围的"港口"，core 是内部的"工厂"。

#### 2.3 Pad / I/O Ring（焊盘/IO环）

**物理对应物：** die 边缘一圈的金属焊盘——芯片封装时用金线 bonding 到引脚的地方。（参见 fig-01，外围一圈即为 I/O Pad Ring）

- I/O pad 包含了 ESD 保护电路、驱动 buffer、level shifter
- Pad pitch（焊盘间距）由封装厂的 bonding 能力决定，通常 > 80μm

#### 2.4 Site / Row（站点/行）

**物理对应物：** 标准单元摆放的网格。每个 site 是一个标准单元的最小宽度。

**人话：** 想象操场上的座位——每个座位大小固定（site），一排一排排列（row）。标准单元就像人坐进去，一个人可以占一个座位，也可以占两个（它比较胖）。

```tcl
# Innovus 中查看 site 定义
report_place_sites
Site Name: CORE_SITE   Width: 0.56μm   Height: 5.04μm
Rows: 120 rows, Row Height 5.04μm, Total Sites: 42000
```

- **Site width：** 标准单元的最小宽度，取决于工艺（180nm 约 0.56μm）
- **Row height：** 标准单元的高度，通常等于 site 高度的整数倍
- **Double-height cell：** 有些特殊 cell（如大驱动 buffer）占两行高度

---

### 三、L1 — 电源分配：芯片的血管（会用层面）

#### 3.1 Power Rail（电源轨）

**物理对应物：** M1（第一层金属）上横向的小细条。标准单元就是通过 rail 取电的。

**人话：** 每个标准单元的顶部和底部都有一条 M1 的电源线——顶部 VDD，底部 VSS。单元并排放时，相邻单元的 rail 自动对接，形成一条贯穿整行的电源轨。

**关键数据（180nm 9TV50）：**

- Rail 宽度：0.56μm（M1 最小宽度的 2 倍）
- Rail 间距：5.04μm（等于 row height）
- 每行由顶部 VDD + 底部 VSS 两条 rail 供电

#### 3.2 Power Stripe（电源条带）

**物理对应物：** 高层金属（M3/M4/M5）上纵向或横向的粗金属线，从 power pad 把电流引到 core 内部。（fig-04 完整展示了 Stripe → Strap → Rail → Cell 的供电层次）

**为什么需要 stripe？** Rail 很细（0.56μm），电流从 pad 流到 core 中间时，IR drop 会大到无法接受。Stripe 是粗的"主干道"，rail 是细的"小巷"。IR drop 分析就是看从 stripe 到 rail 再到 cell 的整条路径压降是否在允许范围内。

**典型参数：**

- Stripe 宽度：2-10μm 取决于电流需求
- Stripe 间距：50-200μm
- Stripe 层：通常 M3/M4/M5（中高层金属，电阻低）
- Stripe 方向：相邻层交叉（如 M3 横向、M4 纵向）

#### 3.3 Power Ring（电源环）

**物理对应物：** 围绕 core 四周的闭环金属线，像护城河一样把整个 core 圈起来。（参见 fig-02 PDN 图中的 Ring 层）

**作用：** 把来自不同 pad 的电流在进入 stripe 之前均匀分布。Ring + Stripe + Rail 构成完整的电源分配网络（PDN）。

#### 3.4 Strap / Trunk（次干线）

- **Strap：** 介于 stripe 和 rail 之间的中间层电源线，用于把电流从 stripe 分配到 rail
- **Trunk：** 更局部的电源连线，通常在 macro 内部

**电源网络层次结构（从粗到细）：** Pad → Ring → Stripe → Strap → Rail → Cell（完整示意参见 fig-02 PDN 图）

#### 跨工艺节点对比

| 参数 | 180nm | 55nm | 7nm |
|------|-------|------|-----|
| Rail 金属层 | M1 | M1 | M0（埋层） |
| Stripe 层 | M3/M4 | M5/M6 | M6/M7 |
| Stripe 间距 | 100-200μm | 50-100μm | 20-50μm |
| IR drop 目标 | < 5% VDD | < 3% VDD | < 1% VDD |

---

### 四、L2 — 物理单元：标准单元之外的特殊角色（理解层面）

标准单元（与门、或门、触发器）是芯片的主角。但还有一批重要的"配角"——它们不做逻辑运算，但芯片没它们不行。

#### 4.1 Tap Cell（阱接触单元）

**物理上做了什么：** 在 N-well 和 P-substrate 之间提供一个低阻抗的偏置连接，防止 latch-up。

**为什么需要：** CMOS 工艺中，N-well 需要接 VDD，P-substrate 需要接 VSS。如果没接好，寄生 BJT 导通会导致 latch-up——相当于芯片内部短路，电流猛增，烧毁芯片。

**摆放规则：** 每隔一定距离必须放一个 tap cell。180nm 通常每 20-50μm 放一个。

**常见陷阱：** 如果 tap cell 间距太大 → latch-up 风险。如果忘记和 power rail 连接 → 整个行的 well 悬空。

#### 4.2 Endcap Cell（端盖单元）

**物理上做了什么：** 放在每一行标准单元的左右两端，用来封闭 N-well 边界。

**为什么需要：** N-well 的边界处需要特定的注入层图案来满足 DRC 规则。Endcap cell 在行首行尾提供这个图案。（参见 fig-06 上半部分）

#### 4.3 Filler Cell（填充单元）

**物理上做了什么：** 在标准单元之间的缝隙里放一个"空壳"——只有电源 rail 连接，没有逻辑功能。

**为什么需要：** 标准单元的大小不总是 site 宽度的整数倍，行里有空隙。Filler cell 填满这些空隙，保证 rail 的连续性（VDD/VSS rail 是从一个 cell 传递到下一个 cell 的，有缝隙就会断）。

**关键参数：** Filler 有多种宽度（1 倍、2 倍、4 倍 site 宽度），工具自动选最合适的尺寸组合填满空隙。

#### 4.4 Decap Cell（去耦电容单元）

**物理上做了什么：** 在 VDD 和 VSS 之间做一个 MOS 电容，充当局部储能。

**为什么需要：** 当标准单元瞬间切换状态时，电流 surge 会导致局部电压下降（IR drop）。Decap cell 提供局部电荷储存，平滑电压波动。

```tcl
# Innovus 中插入 filler/decap
addFiller -cell {FILL1 FILL2 FILL4 DECAP1 DECAP2} -prefix FILL
```

#### 4.5 Spare Cell（备用单元）

**物理上做了什么：** 预先放一些标准单元在芯片上，不做任何连接。

**为什么需要：** ECO（Engineering Change Order）时可以直接复用这些 spare cell，用金属层改连接实现新逻辑，不用动 base layer。节省了 mask 成本和 fab 周期。

---

### 五、L3 — 布局约束：规划师的规则（诊断层面）

#### 5.1 Blockage（阻挡）

**物理对应物：** 一片禁止工具放置单元或绕线的区域。

两种类型：

- **Placement blockage：** 不允许在这个区域内放标准单元
- **Routing blockage：** 不允许在这个区域内走线

```tcl
# Innovus 中创建 placement blockage
create_placement_blockage -name blk_core_left \
  -area {50 50 200 200} -type hard  # hard=完全禁止
```

**常见场景：** Macro 周围、noise-sensitive 模拟区域、预留的 spare 区域。

#### 5.2 Obstruction（障碍）

**物理对应物：** Macro（如 SRAM、ADC）内部的不可用区域。

Obstruction 是 macro 的 LEF 文件中定义的，PnR 工具读 LEF 后自动识别。比如一个 SRAM macro 的中间部分可能不能在上面走线。

#### 5.3 Halo / Block Margin（光环）

**物理对应物：** Macro 周围的一个"缓冲区"——不放标准单元，但不能太远。

```tcl
# 设置 macro 的 halo（左右上下各 5μm 内不放 cell）
create_halo -halo_x 5.0 -halo_y 5.0 [get_cells u_sram]
```

**为什么需要：** Macro 周围密度太高会导致 routing congestion。Halo 给了 PnR 工具绕线的空间。

**陷阱：** Halo 太小 → 绕线 congest。Halo 太大 → 面积浪费，die size 变大。需要根据 macro 的 pin 密度和 metal layer 调整。

#### 5.4 Track（绕线轨道）

**物理对应物：** 每一层金属上预定义的绕线网格。所有走线必须对齐到 track 上。

**人话：** 就像停车场的划线车位——车必须停在线内。金属线也必须走在 track 上。

```tcl
# Innovus 中查看 track 定义
report_tracks -layer M2
Layer: M2, Direction: vertical
Track spacing: 0.44μm, Offset: 0.22μm
Total tracks: 2560
```

- **Track pitch：** 相邻两条 track 的间距（取决于该层金属的最小 pitch）
- **Track utilization：** 已使用的 track 比例 → 绕线 congest 的主要衡量指标

#### 5.5 Pin / Terminal（引脚）

**物理对应物：** 标准单元或 macro 的电气接口——金属层上的一块矩形区域。

Pin 的关键属性：**层、形状、位置**——决定了绕线器能不能连到这个 pin。如果 pin 被 blocking 挡住了，工具就绕不进去。

#### 5.6 Congestion（拥塞）

**不是物理结构，但是最重要的 PnR 诊断指标：**

| 现象 | 可能原因 | 修复 |
|------|----------|------|
| 局部 congest | macro 周围 halo 不够 | 加大 halo 或挪 macro |
| 全局 congest | 利用率太高 | 减小 die size 或优化面积 |
| single layer congest | 某层 track 不够 | 调整 layer 方向或增加可用层 |

---

### 六、记忆曲线回访

#### 回访 EDA 库文件全景（5/31）

5/31 的 EDA 库文件介绍了 `.lib`、`.db`、`.lef`、`.tf` 等文件格式。本篇的物理概念和那些文件的关系：

| EDA 库文件 | PnR 物理概念 |
|------------|--------------|
| .tf（工艺技术文件） | Track pitch、metal layer 规则 |
| .lef（macro 描述） | Obstruction、macro pin 位置 |
| .lib（时序库） | Cell 的 timing、power |
| .db（二进制库） | 工具的时序引擎使用的库 |

没有 `.tf` 定义的 track pitch，就没有绕线轨道。没有 `.lef` 中的 obstruction，工具不知道 macro 内部哪些区域不能走线。

#### 回访 UPF power domain（5/27）

UPF 中定义 power domain 时说的 PD_TOP（always-on）和 PD_SW（switched），在物理上对应的就是本篇讲的 **power ring + stripe + rail** 的物理供电网络。

UPF 是"逻辑上告诉工具这个域怎么供电"，PDN（power stripe/ring/rail）是"物理上真的把电送到每个 cell"。

---

## 参考来源

- 微信公众号 · lookoutwl · [PnR 物理概念大全：从 die 到 stripe](https://mp.weixin.qq.com/s/a89krr-OQ_sGJINmaZXDxg)
- 配图已本地化至 `docs/assets/pnr-die-to-stripe/`
