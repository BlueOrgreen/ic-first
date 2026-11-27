# 25 - Physical Verification 入门（物理验证）

> 专题入门 · 约 45–60 分钟 · 配合 20 - Signoff 入门 与 [19 - DFM 入门](./19-dfm-入门.md) 阅读

[← Physical Verification 入门](./25-physical-verification-入门.md) | [返回索引](./README.md) | [下一篇：GDS 入门 →](./26-gds-入门.md)

---

## 学习目标

- 理解 Physical Verification（物理验证）是什么、解决什么问题
- 能区分 Physical Verification、Signoff、Implementation DRC、DFM 的边界
- 掌握 Antenna cell 的用途，以及与 Metal jump、Buffer 等插 cell 的区别
- 知道物理验证的输入输出、常用工具与典型违例修法
- 能口述 Physical Verification 在后端流程中的位置

---

## 1. 一句话定义

| 概念 | 一句话 |
|------|--------|
| **Physical Verification（PV）** | 用 foundry 规则检查**版图几何与电气连接**是否合法、是否与网表一致 |
| **核心问题** | 这张 GDS **能不能造出来**、**造出来是不是你要的电路** |
| **典型工具** | Calibre（工业界）、Magic / KLayout（开源） |

**类比：**

| 检查 | 类比 |
|------|------|
| **DRC** | 建筑图纸有没有违反消防间距、最小走廊宽度 |
| **LVS** | 竣工图和结构设计图是不是同一栋楼 |
| **ERC** | 有没有把火线和地线短接这种「电气上不该连的」 |

Physical Verification **不负责**「跑不跑得快」——那是 **STA** 的事。

---

## 2. Physical Verification 在流程中的位置

```
P&R（Route 完成）
    ↓
Implementation DRC/LVS     ← P&R 工具内置，快速迭代
    ↓
Metal fill / Via 优化 / ECO
    ↓
┌──────────────────────────────────────┐
│     Signoff Physical Verification      │
│  DRC │ LVS │ ERC │ Antenna │ Density  │
└──────────────────────────────────────┘
    ↓ 全部 clean
GDSII → Foundry（Tape-out）
```

```mermaid
flowchart TB
    subgraph impl["Implementation 阶段"]
        RT["Detail Route"]
        IDRC["P&R 内置 DRC<br/>快速反馈"]
    end

    subgraph pv["Physical Verification / Signoff"]
        GDS["GDS / DEF"]
        DRC["DRC<br/>几何规则"]
        LVS["LVS<br/>版图 vs 网表"]
        ERC["ERC<br/>电气规则"]
        ANT["Antenna<br/>天线效应"]
    end

    RT --> IDRC
    IDRC -->|迭代修复| RT
    RT --> GDS
    GDS --> DRC
    GDS --> LVS
    GDS --> ERC
    GDS --> ANT
    DRC -->|clean| TAPE["Tape-out"]
    LVS --> TAPE
    ERC --> TAPE
    ANT --> TAPE
```

| 阶段 | 目的 | 工具特点 |
|------|------|----------|
| **Route 中 / 后** | 指导布线修复 | Innovus/ICC2 内置 DRC，规则可能简化 |
| **Signoff PV** | **最终放行** | Calibre + foundry 完整 rule deck |

详见 20 - Signoff 入门、04 - 后端流程 §4.2。

---

## 3. 和 Signoff、DFM、STA 的边界

| 概念 | 查什么 | 不过会怎样 |
|------|--------|------------|
| **Physical Verification** | 几何规则 + 拓扑一致性 + 基础电气规则 | **不能流片** |
| **STA** | 时序 slack | 芯片可能跑不到目标频率 |
| **DFM** | 良率、工艺窗口（density、CMP 等） | 可能 DRC clean 但良率低 |
| **IR Drop / EM** | 电源完整性 | 性能掉或长期可靠性差 |

```
Physical Verification  ⊂  Signoff（物理相关部分）
DFM                    ⊂  Signoff（可制造性部分，常与 PV 一起跑）
STA                    ⊂  Signoff（时序部分，不算 PV）
```

**记忆：**

- **PV** = 能不能造、连得对不对
- **DFM** = 能不能**好**造、良率高不高（见 [19 - DFM 入门](./19-dfm-入门.md)）
- **STA** = 造出来快不快

---

## 4. 核心检查项详解

### 4.1 DRC（Design Rule Check，设计规则检查）

**查什么：** 版图每一层几何形状是否违反 foundry 的 **Design Rule Manual（DRM）**。

DRC **只看形状**（线宽、间距、面积等），**不管逻辑对不对**——逻辑一致性是 LVS 的事。可以把 DRC 理解成版图的「制造规范检查」：线太细、太近、面积太小，fab 可能做不出来或不可靠。

![DRC 三类基础几何规则：Route Spacing、Route Width、Area](./assets/drc-basic-rules.png)

#### 4.1.1 三类最基础规则（Route Spacing / Width / Area）

业界入门 PPT 和 foundry DRM 通常先把 DRC 拆成三类直觉规则：

**① Route Spacing（布线间距）**

两根不同 net 的 metal 之间必须 ≥ **最小间距（min spacing）**。

```
net1  ████████
      ← min spacing →
net2  ████████
```

| 要点 | 说明 |
|------|------|
| **查什么** | 任意两条 wire 是否靠太近 |
| **为什么** | 太近可能 **短路**，或耦合太强（串扰） |
| **报告里** | `M2 spacing violation`、`m1.2` 等 |
| **常见来源** | 布线拥塞、macro pin 附近、窄 channel |

**② Route Width（布线线宽）**

每根 wire 的宽度必须 ≥ **最小线宽（min width）**。图中 **M2** 表示 Metal 2 层。

```
太细（违例）         合法
   │                 ████
   │                 ████
```

| 要点 | 说明 |
|------|------|
| **查什么** | 单根 metal 是否细于规则 |
| **为什么** | 太细 → 光刻/刻蚀难做、电阻大、**EM** 风险 |
| **报告里** | `M2 width violation`、`m2.1` 等 |
| **常见来源** | 拥塞区域的细 **jog**、错误 via 组合 |

**③ Area（最小面积）**

单个 metal polygon 的面积必须 ≥ **最小面积（min area）**。

| 要点 | 说明 |
|------|------|
| **查什么** | 某个图形是否太小 |
| **为什么** | 小碎片在刻蚀/CMP 后可能 **脱落、不完整** |
| **报告里** | `M2 area violation`、`min area` 等 |
| **常见来源** | Route 产生的 **sliver**、ECO 手改留下的小块 |

**三者关系：**

```
Route Width   → 单根线「够不够粗」
Route Spacing → 两根线「离够不够远」
Area          → 单个图形「够不够大」
```

> **一句话：** DRC = 版图的制造规范——线要够宽、线之间要够远、图形要够大。

#### 4.1.2 其他常见 DRC 规则

| 规则类型 | 例子 | 直觉 |
|----------|------|------|
| **Enclosure** | Via 被 Metal 包住的最小 overlap | Via 没包住会断 |
| **Extension** | 线端延伸 | 端点太短容易断线 |
| **Density** | 某区域 metal 占比 | 太稀或太密，CMP 后厚度不均 |
| **Notch / Jog** | 各厂自定义 | 尖锐缺口、细缝 |

#### 4.1.3 常见违例来源

| 来源 | 例子 |
|------|------|
| **Routing** | 窄缝、jog 过多、via 偏位 |
| **Standard cell** | row 边界、endcap 附近 |
| **Macro / IP** | halo 不够、pin 附近 congestion |
| **Manual ECO** | 手改 metal 未跑完整 DRC |

**修法：** 通常回 P&R 做 **route repair / ECO route**，或调整 floorplan、加 routing layer。OpenLane 报告解读见 [§17 OpenLane 看报告示例](#17-openlane-看报告示例sky130--magic--netgen)。

Route 阶段 DRC 概念见 [12 - P&R 入门 §4.4](./12-pnr-入门.md#44-routing布线--把-net-连成-metal)。

---

### 4.2 LVS（Layout Versus Schematic，版图与原理图一致性）

**查什么：** 从 **GDS 提取的版图网表** 与 **逻辑网表（.v / .sp）** 在拓扑上是否一致。

**核心问题：** 物理版图连出来的电路，和逻辑设计（网表）是不是同一张「连接图」？

Schematic 说「谁该连在一起」；Layout 用多层 metal + via 去实现；**LVS 检查「做出来的连接」和「设计要的连接」是否一致。**

![LVS：Layout Versus Schematic — 逻辑连接 vs 物理布线](./assets/lvs-layout-vs-schematic.png)

#### 4.2.1 图里左右两边各是什么

**左边 Schematic（逻辑/网表视角）：**

- 例如 AND 门连到 Buffer，中间一根简单线
- 逻辑上：「AND 输出 → Buffer 输入」，属于 **同一个 net**

**右边 Layout（物理版图视角）：**

两个 **std**（标准单元）之间，同一根逻辑 net 在物理上可能是：

| 示意图状态 | 含义 |
|------------|------|
| **仅两个 std，中间无线** | Placement 完成、尚未 Routing |
| **m1 和 m3 各伸半截、中间断开** | **Open（开路）** → LVS fail |
| **m1 → via → m2 → via → m3 完整连通** | 正确连线 → LVS 期望状态 |

#### 4.2.2 一根「逻辑线」≠ 一根「物理线」

Schematic 里一条线，在版图里往往是多层结构：

```
[std A]── m1 ──■── m2 ──■── m3 ──[std B]
              via      via
           (蓝)  (橙)  (棕)  ← 不同 metal 层
```

| 符号 | 含义 |
|------|------|
| **m1 / m2 / m3** | Metal 1 / 2 / 3 层（M1 常走水平，M2 常走垂直，依 PDK 而定） |
| **红色小方块（via）** | 层间垂直连接孔，换层时必须经过 via |
| **std** | 标准单元（NAND、BUF、DFF 等） |

LVS **不管** 用了几层 metal、绕了多少弯，只问：**该连的 pin 是否都在同一个 net 上？**

#### 4.2.3 LVS 工具在比什么

```
GDS 版图 ──提取──→ Layout Netlist（从图形识别 device + 连接）
                        ↕ 比对
综合/P&R 网表 ──────→ Source Netlist（.v）
```

| 比对项 | 问什么 |
|--------|--------|
| **Device** | 每个 cell / transistor 有没有、类型对不对 |
| **Net** | 哪些 pin 应该在同一 net 上 |
| **Pin** | 顶层 port 是否与 pad 一致 |

**LVS 不查：** 时序（STA）、功能仿真、DRC 线宽间距。

#### 4.2.4 断线图 = 典型 Open 违例

Schematic 要求 AND → Buffer **必须连通**；若 layout 里 m1 与 m3 **没接上**：

```
[std A]── m1 ──        ── m3 ──[std B]
              ↑ 断在这里 → Open
```

- 提取网表认为两个 pin **不在同一 net**
- LVS 报告：`Net mismatch` / `Open circuit`
- **DRC 可能仍 clean**（每段 metal 自身 width/spacing 合法），**LVS 一定 fail**

> **记忆：DRC 看形状，LVS 看连接。**

#### 4.2.5 常见 LVS fail 类型

| 类型 | 含义 | 图/场景 |
|------|------|---------|
| **Open** | 该连的没连上 | 中间 m1/m3 断开 |
| **Short** | 不该连的连在一起 | 两根 net 的 metal 意外相碰 |
| **Missing device** | 网表有、版图没有 | cell 未 place 或 GDS 缺失 |
| **Extra device** | 版图多了 device | tap/filler 被 LVS 误识别 |
| **Pin mismatch** | 端口对不上 | top port 与 pad 名不一致 |

#### 4.2.6 和 P&R、DRC 的关系

```
Placement  →  cell 摆好（只有 std，还没线）
Routing    →  用 metal + via 把 net 连上
DRC        →  每段 metal 线宽、间距、面积是否合法
LVS        →  连出来的拓扑是否和网表一致
```

| 检查 | 关注 |
|------|------|
| **DRC** | m1/m2/m3 每段形状是否合规 |
| **LVS** | m1-via-m2-via-m3 是否真正连通两个 std 的 pin |

**修法：** 查 route short/open、cell 缺失或 netlist 版本不一致；常需 **ECO** 补 wire/via 或重 export GDS。OpenLane LVS 报告见 [§17](#17-openlane-看报告示例sky130--magic--netgen)。

---

### 4.3 ERC（Electrical Rule Check，电气规则检查）

**查什么：** 电气上不合理的连接，**不一定**违反几何 DRC。

| 检查 | 说明 |
|------|------|
| **Floating gate / floating net** | 浮空节点，状态不确定 |
| **Short power/ground** | 电源短路 |
| **Well / substrate 连接** | NWELL、PWELL、substrate 接法正确 |
| **Antenna 相关** | 有时并入 ERC 或单独 Antenna check |

ERC 在 analog / mixed-signal 更重要；数字后端也要跑，避免低级电气错误。

---

### 4.4 Antenna Check（天线效应检查）

**问题：** 长 metal 在制造（等离子刻蚀等）过程中积累电荷，通过 gate 上的 thin oxide 放电，**损坏 MOS 栅氧**。

```
长 Metal（天线）──→ Gate Oxide ──→ 损坏
```

**修法（常见）：**

| 手段 | 说明 |
|------|------|
| **Antenna cell（天线二极管单元）** | 插专用 cell，charge 泄到 substrate |
| **Metal jump / layer change** | 换层打断 cumulative antenna，不插 cell |
| **Routing 优化** | 缩短到 gate 的长 wire |

专题深入：**Antenna cell 是什么、怎么用、与跳线/其他插 cell 的对比** 见 [§16.3.1](#1631-antenna-cell天线单元与跳线插-cell-对比)。

Antenna 也常被归入 DFM / Signoff PV 清单，见 [19 - DFM 入门](./19-dfm-入门.md)。

---

### 4.5 Density / Metal Fill（与 DFM 交界）

**Metal density** 检查：某层 metal 在指定窗口内占比是否在 foundry 要求范围内。

| 太稀 | 太密 |
|------|------|
| CMP 后凹坑、厚度不均 | 刻蚀困难、残留 |

**Metal fill** 是加 dummy metal 满足 density 的常用手段。Fill 会改变寄生 → **fill 后需重跑 extraction + STA**。

Density / fill 更偏 **DFM**，但 Calibre 等 PV 流程里常与 DRC 一起跑。详见 [19 - DFM 入门](./19-dfm-入门.md)。

---

## 5. 输入与输出

### 5.1 需要什么

| 输入 | 用途 |
|------|------|
| **GDS / OASIS** | 版图几何（Signoff PV 主输入） |
| **Netlist（.v / .sp）** | LVS 比对 |
| **LEF / tech file** | 单元抽象、层定义 |
| **Rule deck** | Foundry 提供的 DRC/LVS/ERC 规则文件 |
| **LVS setup** | Device recognition、pin swap 等配置 |

```
GDS + DRC deck     →  DRC report
GDS + Netlist + LVS deck  →  LVS report
GDS + ERC deck     →  ERC report
```

### 5.2 输出是什么

| 输出 | 内容 |
|------|------|
| **DRC report** | 违例坐标、规则名、层、severity |
| **LVS report** | mismatch 类型、device/net 差异 |
| **Waived / Fixed** | 工程师 review 后 waive 或 ECO 修复 |

**Signoff clean** = 所有必须项 **0 error**（warning 需 review，foundry 有规定）。

---

## 6. 工具对照

| 工具 | 类型 | 说明 |
|------|------|------|
| **Calibre** | 商业 Signoff | 行业事实标准，Synopsys 出品，Cadence 流也常用 |
| **Pegasus** | 商业 | Synopsys 另一 PV 产品线 |
| **IC Validator** | 商业 | Synopsys 集成 PV |
| **Magic** | 开源 | Sky130 等开源 PDK 常用 |
| **KLayout** | 开源 | DRC/LVS viewer + 脚本 |
| **OpenROAD / OpenLane** | 开源流程 | 内置或外挂 Magic DRC |

| 环节 | 商业 | 开源（OpenLane） |
|------|------|------------------|
| Route 中 DRC | Innovus / ICC2 内置 | TritonRoute DRC |
| Signoff DRC/LVS | Calibre | Magic / Netgen |

OpenLane 实操见 05 - OpenLane 环境搭建。

---

## 7. Implementation DRC vs Signoff DRC

| | **Implementation DRC** | **Signoff DRC** |
|---|------------------------|-----------------|
| **何时跑** | Route 中/后，迭代频繁 | Tape-out 前最终一次 |
| **规则 deck** | 简化子集或 foundry 子集 | **完整 foundry deck** |
| **目的** | 快速定位 fix | **法律意义上的放行** |
| **工具** | P&R 内置 | Calibre 等 |

**教训：** P&R 说 DRC clean ≠ Signoff DRC clean。Rule deck 版本、fill、ECO 都可能引入新违例。

---

## 8. 典型工作流（后端工程师视角）

```
1. Route 完成 → 跑 implementation DRC，修到基本 clean
2. 加 metal fill / double via 等 DFM 修复
3. Export GDS + 最终网表
4. 跑 Signoff DRC / LVS / Antenna
5. 有违例 → 定位 layer/坐标 → ECO route 或改 fill
6. LVS fail → 查 short/open/device → ECO
7. 全部 clean → 提交 foundry tape-out 审查
```

**与 STA 的交叉：** PV clean 后若改了 metal（尤其 fill），要重跑 **StarRC → SPEF → PrimeTime**，见 [21 - StarRC 入门](./21-starrc-入门.md)。

---

## 9. 常见违例与修法速查

| 违例 | 常见原因 | 修法方向 |
|------|----------|----------|
| **Min spacing** | 布线拥塞、窄 channel | Spread cell、加 layer、改 floorplan |
| **Min width** | 细 jog、错误 via | Route repair、删多余 jog |
| **Via enclosure** | Via 偏、row 边界 | 移 via、换 via 类型 |
| **LVS short** | 两层 metal 意外连上 | ECO 删 metal、查 route bug |
| **LVS open** | 线断、via 缺失 | ECO 补 wire/via |
| **Antenna** | 长 wire 到 gate | 插 diode、换层、改 route |
| **Density** | 大空区或过密 | Metal fill / 删 fill |

---

## 10. 面试速答

**Q：Physical Verification 是什么？**

> 流片前对版图做 DRC、LVS、ERC、Antenna 等检查，确认几何符合 foundry 规则、版图与网表拓扑一致。常用 Calibre。不过不能 tape-out。

**Q：DRC 和 LVS 区别？**

> DRC 查**几何制造规则**（线宽、间距等）；LVS 查**版图连接**和**逻辑网表**是否一致。DRC 回答「能不能造」，LVS 回答「造出来是不是对的电路」。

**Q：DRC 和 DFM 区别？**

> DRC 是硬规则，违反就不能流片；DFM 关注良率和工艺窗口，如 metal density、CMP 友好性。DRC clean 不等于良率一定高。见 [19 - DFM 入门](./19-dfm-入门.md)。

**Q：P&R DRC clean 就能流片吗？**

> 不能。Signoff 要用完整 rule deck 和独立 PV 工具（如 Calibre）再跑一遍，还要 LVS、Antenna、STA 等全套 Signoff。

更多面试题见 [07 - 面试题 Q20](./07-interview-questions.md)。

---

## 11. 一张总图

```mermaid
flowchart LR
    subgraph PV["Physical Verification 查什么"]
        DRC["DRC<br/>几何能造吗"]
        LVS["LVS<br/>连接对吗"]
        ERC["ERC<br/>电气合理吗"]
        ANT["Antenna<br/>制造会损 gate 吗"]
    end

    GDS["GDS 版图"] --> PV
    NET["逻辑网表"] --> LVS
    PV -->|全过| OK["PV Clean"]
    PV -->|违例| FIX["ECO / Route 修复"]
    FIX --> GDS
```

---

## 12. 一句话总结

| 概念 | 一句话 |
|------|--------|
| **Physical Verification** | 版图几何 + 连接 + 基础电气规则的 Signoff 检查 |
| **DRC** | 制造规则，线宽间距等 |
| **LVS** | 版图网表 vs 逻辑网表 |
| **ERC / Antenna / ESD** | 电气合理性、制造可靠性、静电防护 |
| **与 STA** | PV 不管快慢，STA 不管几何 |
| **与 DFM** | PV 管「能造」，DFM 管「好造、良率高」 |

---

## 13. 自检清单

- [ ] 能解释 Route Spacing、Route Width、Area 三类基础 DRC 规则
- [ ] 能解释 Schematic 一条 net 与 Layout 多层 metal+via 的关系
- [ ] 能区分 LVS Open 违例与 DRC spacing 违例
- [ ] 能区分 Antenna cell、Metal jump、Buffer 插 cell 各自目的
- [ ] 知道 Antenna 与 ESD 的区别（制造 vs 使用阶段）
- [ ] 能区分 Implementation DRC 与 Signoff DRC
- [ ] 能区分 PV、DFM、STA 各自查什么
- [ ] 知道 PV 的输入（GDS、netlist、rule deck）
- [ ] 知道常见 DRC/LVS 违例的修法方向
- [ ] 能在 OpenLane run 目录找到 signoff DRC/LVS 报告
- [ ] 知道 `Total DRC errors found: 0` 和 `Total errors = 0`（LVS）代表 clean

---

## 14. 推荐学习顺序

```
04 后端流程（Signoff 鸟瞰）
         ↓
12 P&R 入门（Route、DRC 概念）
         ↓
20 Signoff 入门（全套 checklist）
         ↓
25 本篇（Physical Verification 深入）  ← 你在这里
         ↓
19 DFM 入门（density、fill、良率）
         ↓
05 OpenLane 实操（§8 看 DRC/LVS 报告）
```

---

## 16. 五大检查深入：DRC / LVS / Antenna / ERC / ESD

Signoff 物理验证里，这五项名字最常一起出现。先记一张对照表：

| 检查 | 查什么 | 输入 | 不过会怎样 | 常见工具 |
|------|--------|------|------------|----------|
| **DRC** | 几何制造规则 | GDS + DRC deck | **不能流片** | Calibre / Magic |
| **LVS** | 版图连接 vs 逻辑网表 | GDS + Netlist + LVS deck | 功能可能对不上 | Calibre / Netgen |
| **Antenna** | 制造阶段 charge 损伤 gate | GDS + Antenna 规则 | 可靠性/良率风险 | Calibre（常合在 DRC deck） |
| **ERC** | 电气合理性 | GDS + ERC deck | 浮空/短路等隐患 | Calibre |
| **ESD** | IO/电源静电防护 | GDS + ESD 规则/IP | 上板 ESD 测试 fail | Calibre + 专用 ESD 工具 |

```
DRC      → 「形状」合不合规
LVS      → 「连接」对不对
Antenna  → 「制造过程」会不会伤 transistor
ERC      → 「电气接法」合不合理
ESD      → 「外界静电」芯片扛不扛得住
```

> **Antenna DRC：** 业界口语里有时把 Antenna 规则叫 **Antenna DRC**——它不是另一类几何间距规则，而是 DRC rule deck 里专门的天线效应规则组；Calibre 里可能单独跑 Antenna runset，也可能合并在 DRC deck 中。

---

### 16.1 DRC（Design Rule Check）

**本质：** 只看 **polygon 几何**，不问逻辑功能。

**规则从哪来：** Foundry 的 **Design Rule Manual（DRM）**，写成 Calibre `.drc` rule deck。

**高频规则类别：**

| 类别 | 典型规则名 | 直觉 |
|------|------------|------|
| **Width** | `M1.W.1` | Metal1 最小线宽 |
| **Spacing** | `M2.S.1` | 两根 M2 最小间距 |
| **Via** | `VIA12.EN.1` | M1 包住 Via12 的最小 enclosure |
| **Area** | `POLY.A.1` | 多晶硅最小面积 |
| **Density** | `M3.DEN.1` | 窗口内 metal 密度上下限 |
| **Notch / Jog** | 各厂自定义 | 尖锐缺口、细缝 |

**数字后端最常见违例：**

1. **Min spacing** — 拥塞区域两根 signal 挤在一起
2. **Via enclosure** — row 边界、macro pin 附近 via 偏位
3. **Min area / sliver** — 细 jog 产生碎片 polygon
4. **Off-grid** — 坐标不在 manufacturing grid 上

**修法优先级：**

```
Route repair（自动修）
    ↓ 不行
ECO route（改局部 metal）
    ↓ 还不行
改 floorplan / 加 routing layer / spread cells
```

**和 Antenna / Density 的关系：** Density 规则形式上属于 DRC；Antenna 规则在 deck 里有时单独成章，但跑法类似 DRC。

---

### 16.2 LVS（Layout Versus Schematic）

**本质：** 比对 **两套网表** 的拓扑是否一致：

```
GDS ──提取──→ Layout Netlist（版图网表）
                    ↕ 比对
逻辑综合/P&R 输出 ──→ Source Netlist（源网表 .v）
```

**LVS 三步（Calibre 术语）：**

| 步骤 | 做什么 |
|------|--------|
| **Extract** | 从 GDS 识别 transistor、device、连接关系 |
| **Compare** | 与 source netlist 逐 device、逐 net 比对 |
| **Report** | 输出 mismatch：missing/extra device、short/open net |

**数字设计里 LVS 比什么：**

| 层级 | 说明 |
|------|------|
| **Standard cell** | 每个 cell 实例是否存在、类型是否匹配 |
| **Net** | 信号 net 是否 short（多连）或 open（断连） |
| **Power/Ground** | VDD/VSS 是否正确连接 |
| **Port** | Top-level port 是否与 pad 对应 |

**LVS 常见 fail 模式：**

| 报告 | 含义 | 常见根因 |
|------|------|----------|
| **Short** | 两个 net 被连成同一个 | Route 短路、via 错误 |
| **Open** | net 断开 | 缺 via、metal 断线 |
| **Missing device** | 源网表有、版图没有 | Cell 没 place、GDS 导出问题 |
| **Extra device** | 版图多了 device | Tap/filler 识别错误、LVS deck 配置问题 |
| **Pin swap** | 功能等价但 pin 顺序不同 | 需 LVS setup 允许 swap（如 NAND input） |

**修法：** 先确认 **netlist 版本** 和 **GDS 版本** 一致，再查 short/open 坐标做 ECO。

**LVS 不替代 STA：** LVS 只保证「连对了」，不保证「够快」。

---

### 16.3 Antenna / Antenna DRC（天线效应）

**问题发生在制造，不是使用时：**

```
等离子刻蚀 M1/M2...
    → 长 metal 像天线一样收集 charge
    → charge 通过 gate 上的 thin oxide 泄放
    → 栅氧化层损坏 → transistor 阈值漂移或失效
```

**Antenna Ratio（天线比）：**

```
Antenna Ratio = 连接到 gate 的 metal 面积（或周长）
                ─────────────────────────────────────
                能泄放 charge 的 gate oxide 面积
```

Foundry 规定：**Ratio 不能超过阈值**（按每层 metal 分别算，常 cumulative）。

**三条典型规则（概念）：**

| 规则 | 含义 |
|------|------|
| **Area ratio** | 连到 gate 的 metal 总面积 vs gate area |
| **Side area ratio** | 侧壁面积版本（先进工艺更常用） |
| **Cumulative antenna** | M1→M2→M3 逐层累积，不能越叠越大 |

**修法：**

| 方法 | 原理 |
|------|------|
| **Antenna diode** | 制造时把 charge 先导到 substrate，保护 gate |
| **Metal jump（layer hop）** | 换一层 metal，打断 cumulative 路径 |
| **Route 改线** | 缩短到 gate 的长 wire，先连 diode 再连 gate |
| **Gate diode cell** | 在标准单元库里专门的天线保护 cell |

**和 DRC 的关系：** Antenna 规则写在 DRC deck 的 Antenna 章节，工具报告里可能显示为 `ANT.*` 或 `ANTENNA.*` 规则名——所以有人叫 **Antenna DRC**。

**和 ERC 的关系：** 部分 foundry 把浮空 gate 等也放在 ERC；Antenna 更专注制造 charge 路径。

#### 16.3.1 Antenna Cell（天线单元）与跳线、插 Cell 对比

##### Antenna Cell 是什么

**Antenna cell**（常叫 **antenna diode cell**）是标准单元库里的一种 **专用物理 cell**，内部是连接到 substrate 的 **保护二极管**：

```
Signal net ──→ Antenna cell ──→ Substrate (VSS)
                    ↑
         制造时 charge 在此泄放，保护后面 gate 的 thin oxide
```

| 特点 | 说明 |
|------|------|
| **正常工作时** | 反向偏置，对信号几乎无影响 |
| **制造时** | 提供 charge 泄放路径，降低 Antenna Ratio |
| **库中形态** | PDK 提供的 `ANTENNA_*`、`DIODE_*` 等，有 LEF/GDS |
| **与 ESD cell** | ESD 防 **封装后静电**；Antenna cell 防 **fab 刻蚀 charge** |

##### 为什么需要插在 gate 之前

```
❌ 危险（易 Antenna 违例）：

[Driver] ──── 长 M1 ────────────────────→ [FF gate]


✅ 加 Antenna cell：

[Driver] ─── M1 ─── [Antenna cell] ─── M1 ─── [FF gate]
                         ↑
                   charge 在此泄到 substrate
```

Foundry 常要求：到 gate 的大面积 metal 之前，须先有 **diode** 或 **source/drain** 等合法泄放点。

##### 如何使用 Antenna Cell

| 方式 | 说明 |
|------|------|
| **Router 自动** | Antenna fail → 工具自动插 cell 或做 jump |
| **ECO 手动** | 据违例坐标在 net 上插 cell → 重跑 Antenna/LVS |
| **综合/RTL** | 一般不写；多为 **P&R / Signoff** 阶段行为 |

```
Route → Antenna check → 违例 → 插 cell / jump → 重跑 Antenna + DRC + LVS
```

OpenLane：在 `drc.rpt` 搜 `antenna` / `ANT`（见 [§17](#17-openlane-看报告示例sky130--magic--netgen)）。

**插入原则：**

| 原则 | 原因 |
|------|------|
| 插在 ratio 超标的 net 上 | 只修有问题段 |
| 在 gate 之前、符合 foundry 顺序 | 真正保护 gate oxide |
| 避免堵 routing channel | 否则新 DRC / 拥塞 |
| 插完跑 LVS | 确保 net 无 open/short |

##### Antenna Cell vs Metal Jump（跳线）

两者都修 Antenna，**都不改逻辑**，机制不同：

| | **Antenna Cell** | **Metal Jump（跳线）** |
|---|------------------|------------------------|
| **做法** | 插 diode 标准单元 | via 换层（M1→M2→M1） |
| **原理** | charge **泄到 substrate** | **打断 cumulative** 天线累积 |
| **占面积** | 占 row（一个 cell 宽） |  mainly 多占 via |
| **对 timing** | 极小 | 多 via 电容，通常更小 |
| **LVS** | 多一个 device | 只改 metal，无新 device |
| **适用** | ratio 很高、jump 不够 | 轻度违例、有层可换 |

```
跳线（不插 cell）：

[Driver] ── M1 ── via ── M2 ── via ── M1 ── [FF gate]
              ↑ 换层后 antenna 累积清零/重算


Antenna cell：

[Driver] ── M1 ── [ANT cell] ── M1 ── [FF gate]
```

**选用顺序（概念）：** 轻度违例 → 优先 **jump**；仍不过 → **Antenna cell**；再不行 → 改 route / 驱动位置。

> **Jump：** 电气连着，天线统计上「断开累积」，不增加 device。  
> **Antenna cell：** 电气连着，**多一个 device**，专门泄 charge。

##### Antenna Cell vs 其他「插入 Cell」

后端「插 cell」种类多，**目的完全不同**：

| 插入的 cell | 解决什么 | 是否为了 Antenna |
|-------------|----------|------------------|
| **Antenna cell** | 制造 charge 伤 gate | ✅ |
| **Buffer** | Hold / 驱动（STA） | ❌ |
| **Upsize cell** | Setup（STA） | ❌ |
| **Filler cell** | 填满 row、DRC | ❌ |
| **Tap cell** | 衬底/阱、防 latch-up | ❌ |
| **Endcap cell** | Row 端 DRC 封口 | ❌ |
| **ESD cell** | 封装后静电 | ❌ |
| **Decap cell** | 电源去耦 | ❌ |

**与 Buffer 对比（常混淆）：**

| | **Antenna cell** | **Buffer（时序插入）** |
|---|------------------|------------------------|
| **动机** | Antenna ratio | Setup / Hold / 驱动 |
| **驱动检查** | Antenna DRC | STA |
| **对 delay** | 几乎无感 | Hold 时 **故意加 delay** |
| **能否互换** | **不能** | buffer 不替代 antenna 规则 |

**与 Filler / Tap 对比：**

| | **Antenna cell** | **Filler / Tap** |
|---|------------------|------------------|
| **连接** | 在 **信号 net** 上 | 接 VDD/VSS/衬底 |
| **插入方式** | 针对违例 net | 按 row 批量铺 |

##### 内置 Gate Diode vs 独立 Antenna Cell

| | **FF/逻辑 cell 内置 gate diode** | **独立 Antenna cell** |
|---|----------------------------------|------------------------|
| **谁提供** | 库工程师做进 cell | Router/ECO 在 net 上插 |
| **优点** | 不占额外 row | 可修任意 net |
| **缺点** | 非每颗 cell 都有 | 占面积 |

##### 面试速答

**Q：Antenna cell 干什么？**

> 制造阶段把刻蚀 charge 经 diode 泄到 substrate，保护 gate thin oxide，降低 Antenna Ratio 违例。

**Q：Antenna cell 和跳线区别？**

> Cell 提供 **泄放路径**；跳线 **换层打断累积**。Jump 不占 device 面积；cell 占 row 但泄放更直接。

**Q：Antenna cell 和插 buffer 一样吗？**

> 不一样。Buffer 为 **时序**；Antenna cell 为 **制造可靠性**，由 Antenna DRC 驱动。

---

### 16.4 ERC（Electrical Rule Check）

**DRC 查「形状」，ERC 查「电气接法是否合理」。** 有些问题 DRC 完全看不出来。

**常见 ERC 规则：**

| 检查 | 说明 | 后果 |
|------|------|------|
| **Floating gate** | MOS gate 悬空 | 状态随机、漏电 |
| **Floating net** | 中间 net 无 driver 无 load | 功能不确定 |
| **Shorted power/ground** | VDD 直接连 VSS | 芯片报废 |
| **Well bias** | NWELL 必须接 VDD、PWELL 接 VSS | latch-up 风险 |
| **Minimum area on diffusion** | 源漏区过小 | 工艺/可靠性问题 |
| **Gate without source/drain** | 只有 gate 没有 SD | 提取错误或非预期结构 |

**数字后端何时关心 ERC：**

- IO ring、ESD cell、level shifter 附近
- Tap cell / endcap / power switch 区域
- Analog macro 与 digital 交界
- 手动 ECO 改 metal 后

**修法：** 补 tie cell、补 tap、修 power 连接、删多余 floating metal。

**ERC vs LVS：**

| | **LVS** | **ERC** |
|---|---------|---------|
| 比对对象 | 版图 vs **源网表** | 版图 **自身电气属性** |
| 典型问题 | short/open/missing cell | floating、well 接错 |
| 能否发现 short | 能 | 部分能（如 power short） |

---

### 16.5 ESD（Electrostatic Discharge，静电放电）

**和 Antenna 的区别（常考）：**

| | **Antenna** | **ESD** |
|---|-------------|---------|
| **何时发生** | **制造**阶段（fab 工艺） | **封装后使用/测试**阶段 |
| **电荷来源** | 等离子刻蚀等 fab 步骤 | 人体、设备静电 |
| **保护对象** | Gate oxide | IO pad、内部电路 |
| **保护结构** | Antenna diode | ESD clamp、snapback device |

**ESD 要解决的问题：**

芯片引脚在搬运、测试、上板时可能遭遇 **kV 级静电**，若无保护，ESD 电流会击穿 gate oxide 或 junction。

**常见 ESD 保护结构：**

```
外部 Pin
    ↓
ESD Clamp（IO pad 旁）
    ├── 对 VDD 的保护路径
    └── 对 VSS 的保护路径
    ↓
内部 Core 逻辑（被保护）
```

| 结构 | 说明 |
|------|------|
| **ESD clamp cell** | 专用 IO cell，大 diode / SCR / snapback |
| **Power clamp** | VDD-VSS 之间的全局 ESD 保护 |
| **Secondary protection** | core 侧额外保护（先进工艺） |

**ESD 在 Signoff 里怎么查：**

| 项 | 说明 |
|----|------|
| **ESD rule check** | Foundry 规定 clamp 位置、间距、width、trigger 电压 |
| **ESD placement** | 每个 IO 是否有合法 ESD cell |
| **HBM / CDM / MM** | 不同 ESD 测试模型（人体模型等），foundry 给目标 |
| **Latch-up check** | 常与 ESD / ERC 一起，查 tap、well 间距 |

**后端工程师要做什么：**

- Floorplan / IO planning 阶段预留 **ESD cell 位置**（见 [17 - IO Position 入门](./17-io-position-入门.md)）
- 确保 IO ring 使用 foundry 认可的 **ESD IO cell**
- Signoff 跑 ESD rule deck，违例需换 cell 或调整 IO 布局

**ESD 不过：** 芯片可能功能正常，但 **ESD 测试 fail** → 无法量产出货。

---

### 16.6 五项检查的执行顺序（典型）

```
1. DRC（含 Density）        ← 几何先 clean
2. Antenna / Antenna DRC    ← 制造可靠性
3. ERC                      ← 电气合理性
4. LVS                      ← 拓扑一致性（有时与 ERC 并行）
5. ESD rule check           ← IO 保护（可在 IO 冻结后较早跑）
6. Metal fill 后 → 重跑 1–5
7. 全部 clean → Tape-out
```

**注意：** Fill 可能引入新 DRC/Antenna 违例；ECO 可能引入 LVS short。所以 PV 是 **闭环迭代**，不是跑一次就结束。

---

### 16.7 面试速答（五项版）

**Q：DRC 和 Antenna DRC 一样吗？**

> Antenna 规则形式上常在 DRC deck 里，查的是制造阶段 metal 对 gate 的天线比，不是普通 min spacing。口语叫 Antenna DRC，但机制和 spacing 类 DRC 不同。

**Q：Antenna 和 ESD 区别？**

> Antenna 是 **fab 制造**时 plasma 刻蚀积累的 charge 伤 gate；ESD 是 **封装后**外界静电通过 IO 打进芯片。保护结构和检查规则都不同。

**Q：LVS fail 但 DRC clean，可能吗？**

> 可能。DRC 只查几何，LVS 查连接。例如两根 signal 在 spacing 上合法但 short 在一起——DRC 过、LVS 不过。

**Q：ERC 和 LVS 区别？**

> LVS 拿版图和源网表比拓扑；ERC 只看版图自身电气是否合理（浮空、well 接法等），不需要和网表逐项比对 device 列表。

---

## 17. OpenLane 看报告示例（Sky130 / Magic + Netgen）

OpenLane 是开源后端流程，Signoff 级 PV 在 Sky130 上通常用 **Magic（DRC）** 和 **Netgen（LVS）**，不是 Calibre——但**报告读法思路相同**：先看 summary 有没有 error，再定位坐标/层/规则名。

环境搭建见 05 - OpenLane 环境搭建。

### 17.1 跑完 flow 后，run 目录在哪

以 `spm` 设计为例（OpenLane classic / `flow.tcl`）：

```bash
cd OpenLane
./flow.tcl -design spm

# 找最新一次 run
ls -dt designs/spm/runs/RUN_* | head -1
# 例：designs/spm/runs/RUN_2024.06.14_12.00.00
```

设环境变量方便后续命令：

```bash
export RUN=$(ls -dt designs/spm/runs/RUN_* | head -1)
export DESIGN=spm
echo $RUN
```

典型目录（与 PV 相关部分）：

```
$RUN/
├── reports/
│   ├── routing/              # Route 阶段 DRC（implementation 级）
│   │   └── drc.rpt
│   └── signoff/                # Signoff 级（重点看这里）
│       ├── drc.rpt             # Magic DRC 文本报告
│       ├── drc.klayout.xml     # KLayout 可打开的 DRC 标记
│       ├── lvs.rpt / lvs.lvs.rpt   # Netgen LVS 报告
│       └── ${DESIGN}.sta.summary   # STA（对照用，非 PV）
├── logs/signoff/
│   ├── drc.log                 # DRC 完整 log，debug 用
│   └── lvs.log                 # LVS 完整 log
└── results/final/gds/
    └── ${DESIGN}.gds           # 最终 GDS
```

快速列出 signoff 报告：

```bash
ls -la $RUN/reports/signoff/
ls -la $RUN/logs/signoff/
```

> **OpenLane 2** 目录命名可能不同（如 `runs/<design>/<run_id>/`），但 `reports/signoff/`、`logs/signoff/` 的思路一致。以你本地实际路径为准。

---

### 17.2 DRC 报告：怎么读、什么叫 clean

**一键看结论：**

```bash
# 看最后几行 summary
tail -20 $RUN/reports/signoff/drc.rpt

# 或直接搜 error 总数
grep -i "error" $RUN/reports/signoff/drc.rpt | tail -5
```

**DRC clean 示例（Teaching 用简化格式）：**

```text
Magic 8.3 revision ...
Tech: sky130A

DRC run on design "spm" ...

Count  ...  Rule name
-----  ---  ---------
    0        m1.1
    0        m1.2
    0        via1.1
    ...

Total DRC errors found: 0
```

**结论：`Total DRC errors found: 0` → DRC clean ✅**

**有违例时示例：**

```text
...
Error while reading cell "spm" (byte offset 123456):
    Metal1 spacing violation:
        m1.2: Metal1 spacing < 0.14 um
        ( 123.450um 456.780um ) to ( 123.520um 456.780um )

Total DRC errors found: 3
```

**怎么读违例行：**

| 字段 | 含义 |
|------|------|
| 规则名 `m1.2` | Metal1 间距规则（Sky130 DRM 编号） |
| 坐标 `(x y)` | 违例位置，可在 KLayout 里跳转 |
| `Total ... 3` | 共 3 个 DRC error，必须修到 0 |

**Route 阶段 vs Signoff 阶段：**

```bash
# Implementation 级（route 刚完）
tail -10 $RUN/reports/routing/drc.rpt

# Signoff 级（fill、final gds 之后）—— tape-out 前看这个
tail -10 $RUN/reports/signoff/drc.rpt
```

Route DRC clean 但 Signoff DRC fail 很常见（例如 metal fill 后出新违例）。

**在 KLayout 里看 DRC 标记：**

```bash
brew install --cask klayout   # macOS

# 同时打开 GDS + DRC 标记（路径以你 run 为准）
klayout -d $RUN/results/final/gds/$DESIGN.gds \
        -m $RUN/reports/signoff/drc.klayout.xml
```

KLayout 里违例会高亮显示，点选可看规则名和坐标。

**DRC fail 时查 log：**

```bash
less $RUN/logs/signoff/drc.log
grep -i "error\|violation" $RUN/logs/signoff/drc.log | head -20
```

---

### 17.3 LVS 报告：怎么读、什么叫 match

**一键看结论：**

```bash
tail -30 $RUN/reports/signoff/lvs.rpt
# 或
tail -30 $RUN/reports/signoff/lvs.lvs.rpt
```

**LVS clean 示例：**

```text
Netgen 1.5.x ...

Circuit 1: spm (layout)
Circuit 2: spm (schematic)

Circuit 1 contains 1523 devices.
Circuit 2 contains 1523 devices.

Net lists match.
Circuits match uniquely.
Property errors were found: 0

Total errors = 0
```

**结论：`Total errors = 0` 且 `Circuits match uniquely` → LVS clean ✅**

**LVS fail 示例：**

```text
...
Device mismatch:
    Circuit 1 device sky130_fd_sc__nand2_1 is missing in Circuit 2
    (or extra device in layout)

Net mismatch:
    Net _0123_ is connected differently

Total errors = 2
```

**常见 fail 与排查：**

| 报告关键词 | 可能原因 | 排查 |
|------------|----------|------|
| **missing device** | 版图少 cell | 检查 placement、GDS export |
| **extra device** | 多了 device | tap/filler 识别、LVS deck |
| **net mismatch / short** | 短路 | 查 route short，KLayout 看 metal |
| **net mismatch / open** | 开路 | 缺 via、断线 |
| **pin mismatch** | 端口不一致 | 网表 port vs pad |

**查 LVS log：**

```bash
grep -i "error\|mismatch\|match" $RUN/logs/signoff/lvs.log | tail -30
```

---

### 17.4 Antenna / ERC / ESD：OpenLane 里怎么看

Sky130 + OpenLane classic 的覆盖情况：

| 检查 | OpenLane / Sky130 | 报告位置 |
|------|-------------------|----------|
| **DRC（含 density）** | Magic signoff DRC | `reports/signoff/drc.rpt` |
| **LVS** | Netgen | `reports/signoff/lvs*.rpt` |
| **Antenna** | 部分 flow 合在 Magic DRC deck 或单独步骤 | 在 `drc.rpt` 里搜 `antenna` / `ANT` |
| **ERC** | 可选 **CVC**（`RUN_CVC: 1` in config） | `reports/signoff/cvc.rpt` |
| **ESD** | Sky130 开源 flow **通常不做** foundry 级 ESD signoff | 商业项目用 Calibre + foundry deck |

**在 DRC 报告里搜 Antenna 违例：**

```bash
grep -i "antenna\|ANT" $RUN/reports/signoff/drc.rpt
```

若有违例，会看到 antenna ratio 超限；修法通常是加 antenna diode 或改 route（见 §16.3）。

**CVC（类似 ERC）示例 — config 里 `"RUN_CVC": 1`：**

```bash
cat $RUN/reports/signoff/cvc.rpt
```

clean 时通常无 error；fail 时会列出 floating net、power 连接等问题。

---

### 17.5 一次 Run 的 PV 检查脚本（可复制）

```bash
#!/bin/bash
# pv-check.sh — 在 OpenLane 根目录执行
DESIGN=${1:-spm}
RUN=$(ls -dt designs/$DESIGN/runs/RUN_* 2>/dev/null | head -1)

if [ -z "$RUN" ]; then
  echo "No run found for design $DESIGN"
  exit 1
fi

echo "=== Run: $RUN ==="

echo "--- Signoff DRC ---"
grep -i "total drc errors" "$RUN/reports/signoff/drc.rpt" 2>/dev/null || echo "drc.rpt not found"

echo "--- Signoff LVS ---"
grep -i "total errors" "$RUN/reports/signoff/lvs.rpt" 2>/dev/null \
  || grep -i "total errors" "$RUN/reports/signoff/lvs.lvs.rpt" 2>/dev/null \
  || echo "lvs report not found"

echo "--- Routing DRC (impl) ---"
grep -i "total drc errors" "$RUN/reports/routing/drc.rpt" 2>/dev/null || echo "routing drc.rpt not found"

echo "--- STA (reference) ---"
cat "$RUN/reports/signoff/"*.sta.summary 2>/dev/null | grep -E "wns|tns" -i || true
```

用法：

```bash
chmod +x pv-check.sh
./pv-check.sh spm
```

---

### 17.6 学习笔记模板（OpenLane PV 版）

每次跑完 flow，建议记录：

```markdown
## Run: spm / RUN_2024-xx-xx

- **Signoff DRC**：Total errors = ? （clean / N violations）
- **Routing DRC**：Total errors = ?
- **LVS**：Total errors = ? （match / mismatch 类型）
- **Antenna**：drc.rpt 有无 ANT 违例
- **CVC**（若开启）：errors = ?
- **违例坐标/规则**：（例 m1.2 @ 123.45, 456.78）
- **修法**：（route repair / 改 density / 重跑 fill）
- **对照 STA**：WNS / TNS =
```

---

### 17.7 和 Calibre Signoff 的对应关系

| OpenLane（Sky130） | 商业 Signoff |
|--------------------|--------------|
| Magic `drc.rpt` | Calibre DRC report |
| Netgen `lvs.rpt` | Calibre LVS report |
| CVC `cvc.rpt` | Calibre ERC（部分） |
| `drc.klayout.xml` | Calibre RDB → KLayout |

**你要练的核心能力：** 不管工具名，都会看 **error count → 规则名 → 坐标 → 修法**。

---

## 15. 延伸阅读

| 资源 | 说明 |
|------|------|
| [33 - DRC Rule Deck 入门](./33-drc-rule-deck-入门.md) | DRC rule 文件类型、Calibre deck（本篇 §16.1 深入） |
| 04 - 后端流程与签核 | 全流程、Signoff 鸟瞰 |
| 20 - Signoff 入门 | Tape-out 全套检查 |
| [19 - DFM 入门](./19-dfm-入门.md) | DFM vs DRC、metal fill |
| [12 - P&R 入门](./12-pnr-入门.md) | Route、DRC clean |
| [21 - StarRC 入门](./21-starrc-入门.md) | PV/ECO 后重跑寄生 |
| 05 - OpenLane 环境搭建 | 环境搭建 + §8 PV 报告实操 |
