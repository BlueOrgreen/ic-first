# 33 - DRC Rule Deck 入门（设计规则检查文件）

> 专题入门 · 约 30–45 分钟 · 配合 [25 - Physical Verification 入门](./25-physical-verification-入门.md) 与 20 - Signoff 入门 阅读

[← Data Setup 入门](./32-data-setup-入门.md) | [返回索引](./README.md) | [下一篇：STA 输入文件 →](./21-sta-input-files-入门.md)

---

## 学习目标

- 理解 DRC Rule Deck 是什么、从哪来
- 掌握常见 DRC rule 文件类型（DRC / Antenna / Density / ERC / LVS）
- 能区分 P&R 内置 DRC 与 Signoff DRC deck
- 知道 DRC deck 与 Technology file、DRM 的关系
- 能读懂 DRC 报告中的规则名（Width、Spacing、Via 等）

---

## 1. 一句话定义

| 概念 | 一句话 |
|------|--------|
| **DRC** | Design Rule Check，检查版图几何是否满足制造工艺规则 |
| **DRC Rule Deck** | 把 Foundry 制造规则写成 EDA 工具可执行的检查脚本 |
| **DRM** | Design Rule Manual，Foundry 提供的规则文档（人读） |

```
Foundry DRM（PDF，人读）
        ↓
DRC Rule Deck（.drc / runset，工具执行）
        ↓
GDS + Rule Deck  →  Calibre  →  DRC Report
```

---

## 2. DRC Rule 文件有哪些？

### 2.1 按用途分类

| 类型 | 常见扩展名/名称 | 谁提供 | 检查什么 |
|------|-----------------|--------|----------|
| **DRC Rule Deck** | `.drc`、`.rs`（runset） | Foundry + EDA | 线宽、间距、Via、面积… |
| **Antenna Rule Deck** | 合在 DRC deck 或单独 runset | Foundry | 天线效应（制造阶段伤 gate） |
| **Density Rule** | 常在 DRC 或 DFM deck 内 | Foundry | 金属密度上下限 |
| **ERC Rule Deck** | `.erc` | Foundry | 电气规则（短路、浮空） |
| **LVS Rule Deck** | `.lvs`、`.rs` | Foundry | 版图 vs 网表（严格说不算 DRC） |
| **DFM Rule Deck** | `.dfm` | Foundry | 可制造性优化规则 |
| **ESD Rule Deck** | 专用 runset | Foundry/IP | IO 静电保护 |

**口语里的「DRC rule 文件」** 主要指 **DRC Rule Deck**；Antenna、Density 有时合在里面，有时单独跑。

### 2.2 按工具厂商分类

| 工具 | Rule 文件形式 | 说明 |
|------|---------------|------|
| **Calibre** | `.drc`、`.lvs`、SVRF/RSF、runset | Signoff 事实标准 |
| **IC Validator (ICV)** | Synopsys rule deck | Synopsys 流 |
| **Pegasus** | Cadence 格式 | Cadence 流 |
| **Magic**（开源 Sky130） | `magic.drc` | OpenLane 常用 |
| **KLayout** | `.lydrc` | 开源 DRC 脚本 |

商业流片 Signoff 几乎都用 **Foundry 官方 Calibre DRC deck**（需 NDA 获取）。

---

## 3. 规则从哪来？

```mermaid
flowchart LR
    DRM["Foundry DRM<br/>Design Rule Manual"]
    DECK["DRC Rule Deck<br/>.drc / runset"]
    GDS["GDS 版图"]
    TOOL["Calibre / ICV"]
    RPT["DRC Report"]

    DRM --> DECK
    GDS & DECK --> TOOL --> RPT
```

| 层级 | 内容 | 读者 |
|------|------|------|
| **DRM** | 工艺厂 PDF 文档，定义所有制造规则 | 工程师查阅 |
| **Rule Deck** | DRM 的可执行版本 | Calibre 等 PV 工具 |
| **DRC Report** | 违例列表（坐标、规则名、层） | 后端工程师 debug |

---

## 4. DRC Deck 里包含哪些规则？

| 规则类别 | 典型规则名 | 检查什么 | 后端常见违例场景 |
|----------|------------|----------|------------------|
| **Width（线宽）** | `M1.W.1` | Metal1 最小宽度 | Route 太挤 |
| **Spacing（间距）** | `M2.S.1` | 两根线最小距离 | Congestion 区域 |
| **Enclosure（包围）** | `VIA12.EN.1` | Via 被金属包住的最小尺寸 | Row 边界、macro pin |
| **Area（面积）** | `POLY.A.1` | 最小多边形面积 | 细 jog 碎片 |
| **Density（密度）** | `M3.DEN.1` | 局部金属密度上下限 | Fill 前后 |
| **Notch / Jog** | 各厂自定义 | 尖锐缺口、细缝 | 局部绕线 |
| **Off-grid** | — | 坐标在制造格点上 | 坐标对齐问题 |
| **Antenna** | `ANT.*` | 天线比超限 | 长 metal 连 gate |

详见 [25 - PV §16.1](./25-physical-verification-入门.md#161-drcdesign-rule-check)。

---

## 5. Signoff 时怎么用？

### 5.1 输入输出

```
输入：
  GDS（或 OASIS）           ← 版图几何
  DRC Rule Deck (.drc)      ← 检查规则
  （可选）Layer map 文件     ← 层名映射

输出：
  DRC Report (.rpt / .rdb)  ← 违例：坐标、规则名、层
```

### 5.2 与其他 PV deck 的配合

| 检查 | Rule Deck | 额外输入 |
|------|-----------|----------|
| **DRC** | DRC deck | GDS |
| **LVS** | LVS deck | GDS + Source Netlist `.v` |
| **Antenna** | DRC deck 内 Antenna 章或单独 | GDS |
| **ERC** | ERC deck | GDS |

```
Signoff PV 全套：
  GDS + DRC deck  →  DRC clean
  GDS + LVS deck + netlist  →  LVS clean
  GDS + Antenna rules  →  Antenna clean
```

详见 20 - Signoff §4.2。

---

## 6. P&R 内置 DRC vs Signoff DRC Deck

| | P&R 内置 DRC | Signoff DRC Deck |
|---|--------------|------------------|
| **规则完整度** | 简化子集 | Foundry 完整 deck |
| **能否 tape-out** | ❌ 不能作最终依据 | ✅ 必须过 |
| **工具** | ICC2 / Innovus 内置 | Calibre / ICV |
| **规则文件** | 工具内置或简化 tech | Foundry 官方 `.drc` |

**关键直觉：** P&R 里 DRC clean ≠ Signoff DRC clean。流片前必须用 **完整 rule deck 在 Calibre 上重跑**。

---

## 7. 与 Technology File 的区别

在 [32 - Data Setup §4.4](./32-data-setup-入门.md#44-technology-file工艺文件) 里提到的 Technology file 与 DRC rule deck 有关但不同：

| | Technology File | DRC Rule Deck |
|---|-----------------|---------------|
| **内容** | 层定义、RC 参数、部分几何参数 | 完整可制造性检查规则 |
| **主要用于** | P&R、StarRC 提取 | Calibre Signoff PV |
| **格式** | tf / itf / qrc tech | `.drc` / runset |
| **谁读** | ICC2、StarRC | Calibre |

```
Technology file  →  P&R 知道有几层金属、RC 多少
DRC rule deck    →  Signoff 知道线宽间距能不能流片
```

---

## 8. DRC vs DFM vs Antenna

| | DRC | DFM | Antenna |
|---|-----|-----|---------|
| **本质** | 几何硬规则 | 可制造性/良率优化 | 制造过程可靠性 |
| **不过后果** | **不能流片** | 可能降良率 | 长期可靠性风险 |
| **规则文件** | DRC deck | DFM deck（或 DRC 子集） | 常在 DRC deck 内 |
| **例子** | min spacing | metal fill 密度 | 天线比 |

详见 [19 - DFM 入门](./19-dfm-入门.md)。

> **Antenna DRC：** 口语里把 Antenna 规则叫 Antenna DRC，规则名常为 `ANT.*`，机制是制造阶段 charge 损伤 gate，不是普通 spacing 规则。

---

## 9. 开源 vs 商业举例

| 工艺 | DRC Rule 来源 | 工具 |
|------|---------------|------|
| **TSMC / Samsung 等** | Foundry Calibre deck（NDA） | Calibre |
| **Sky130（OpenLane）** | 开源 PDK `magic.drc` | Magic / KLayout |
| **GF180** | 开源 PDK KLayout/Magic rules | KLayout |

OpenLane 跑完后可在 run 目录看到 `drc.rpt`、`drc.klayout.xml` 等报告。

---

## 10. DRC 违例怎么修？

后端最常见违例与修法：

| 违例类型 | 常见根因 | 修法 |
|----------|----------|------|
| **Min spacing** | 拥塞、绕线挤 | Route repair → ECO route |
| **Via enclosure** | macro/row 边界 | 手动补 via、改 route |
| **Min area / sliver** | 细 jog | Route opt、删碎片 |
| **Density** | fill 不足/过多 | Metal fill 调整 |
| **Antenna** | 长 metal 连 gate | 插 diode、改 route 层 |

```
Route repair（自动修）
    ↓ 不行
ECO route（改局部 metal）
    ↓ 还不行
改 floorplan / 加 routing layer / spread cells
```

---

## 11. 面试速答

**Q：DRC rule 文件从哪来？**

> 来自 Foundry 的 Design Rule Manual（DRM），转成 Calibre 等工具可执行的 rule deck（`.drc`、runset）。

**Q：DRC rule 和 LVS rule 一样吗？**

> 不一样。DRC rule 检查几何制造规则；LVS rule 检查版图提取网表与逻辑网表是否一致。

**Q：P&R DRC 过了能流片吗？**

> 不能。必须用 Foundry 完整 Calibre DRC deck 做 Signoff PV。

**Q：Antenna 算 DRC 吗？**

> 形式上常在 DRC deck 里，规则名 `ANT.*`，口语叫 Antenna DRC，但机制不同于 min spacing。

**Q：DRC 和 DFM 区别？**

> DRC 是硬规则，不过不能流片；DFM 偏良率和可制造性，如 metal fill、via redundancy。

---

## 12. 自检清单

- [ ] 能解释 DRC Rule Deck 是什么、从 DRM 而来
- [ ] 能列举 DRC / Antenna / LVS / ERC / DFM 等 rule 文件类型
- [ ] 能区分 P&R 内置 DRC 与 Signoff Calibre deck
- [ ] 能区分 Technology file 与 DRC rule deck
- [ ] 能说出 Width、Spacing、Enclosure、Density 等规则类别
- [ ] 知道 Signoff DRC 的输入是 GDS + DRC deck

---

## 13. 延伸阅读

| 资源 | 说明 |
|------|------|
| [25 - Physical Verification 入门](./25-physical-verification-入门.md) | DRC/LVS/Antenna 详解 |
| 20 - Signoff 入门 | DRC 在 Signoff 中的位置 |
| [19 - DFM 入门](./19-dfm-入门.md) | DRC vs DFM |
| [32 - Data Setup 入门](./32-data-setup-入门.md) | Technology file 与 DRC 关系 |
| [26 - GDS 入门](./26-gds-入门.md) | GDS 是 DRC 的输入 |
| 05 - OpenLane 环境搭建 | 开源 DRC 实操 |
| [07 - 面试题 Q20](./07-interview-questions.md) | DRC/LVS 面试题 |
