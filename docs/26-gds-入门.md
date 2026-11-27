# 26 - GDS 入门（版图交付格式）

> 专题入门 · 约 20–30 分钟 · 配合 04 - 后端流程 与 [25 - Physical Verification 入门](./25-physical-verification-入门.md) 阅读

[← Physical Verification 入门](./25-physical-verification-入门.md) | [返回索引](./README.md) | [下一篇：Power Integrity 入门 →](./27-power-integrity-入门.md)

---

## 学习目标

- 理解 GDS / GDSII 是什么、在后端流程中的位置
- 知道 GDS 里包含什么、不包含什么
- 能区分 GDS 与 DEF、网表、SDC 的分工
- 知道 GDS 的用途：Signoff PV、Tape-out、KLayout 查看
- 能在 OpenLane run 目录找到最终 GDS 文件

---

## 1. 一句话定义

| 概念 | 一句话 |
|------|--------|
| **GDS / GDSII** | IC 版图的 **标准文件格式**，记录芯片每一层 **图形长什么样** |
| **核心作用** | 交给 Foundry 的 **最终施工图纸**，Signoff 物理验证的主输入 |
| **常见扩展名** | `.gds`、`.gds2`；先进 flow 也常见 **OASIS**（同类用途） |

**类比：** 网表像「电路原理图上的连接关系」；**GDS 像竣工后的建筑平面图 polygon**——厂照着它做光刻掩膜。

---

## 2. GDS 在 RTL → 流片流程中的位置

```
RTL + SDC
    ↓ 综合
门级网表 (.v)          ← 逻辑连接，无物理形状
    ↓ Floorplan → Placement → CTS → Routing
DEF                    ← 坐标、cell 位置、走线（P&R 中间/交付格式）
    ↓ 导出 + Signoff
GDS (.gds)             ← 完整版图几何
    ↓ Tape-out
Foundry 制造
```

后端常说的 **RTL → GDS**，即把设计从代码做到 **可流片版图文件**。

完整流程见 04 - 后端流程 §1。

```mermaid
flowchart LR
    RTL["RTL"] --> NET["网表 .v"]
    NET --> DEF["DEF\nP&R 结果"]
    DEF --> GDS["GDS\n最终几何"]
    GDS --> PV["DRC / LVS / Antenna"]
    GDS --> FAB["Foundry 流片"]
    PV -->|clean| FAB
```

---

## 3. GDS 里有什么

| 内容 | 说明 |
|------|------|
| **Layer（层）** | 每层对应工艺层：Poly、Contact、M1、Via1、M2… |
| **Geometry（几何）** | 矩形、多边形、path——metal 与 device 的真实形状 |
| **Structure（结构）** | 按 cell 组织：标准单元、macro、顶层 chip |

打开 KLayout 看到的彩色方块和线条，底层就是 GDS 里一层层 polygon。

---

## 4. GDS 里通常没有什么

| 不包含 / 不全包含 | 谁负责 |
|-------------------|--------|
| 逻辑功能、行为 | RTL / 仿真 |
| 时序约束 | SDC |
| 单元 delay 模型 | `.lib` |
| 连接关系「表」 | 网表 `.v`；LVS 需从 GDS **提取** 再比对 |

**记忆：** GDS 回答「**长什么样**」，不直接回答「**逻辑是什么**」「**够不够快**」。

---

## 5. GDS vs DEF vs 网表

| | **网表 (.v)** | **DEF** | **GDS** |
|---|---------------|---------|---------|
| **层次** | 逻辑 | 物理布局（抽象+坐标） | 物理几何（polygon） |
| **主要内容** | cell 实例、net 连接 | cell 坐标、pin、route 结果 | 每层图形 |
| **主要使用者** | 综合、STA、LVS | P&R 工具互传 | Calibre、Magic、**Foundry** |
| **能否流片** | 否 | 否（中间格式） | **是** |
| **类比** | 电路连接表 | 施工坐标表 | 竣工图 |

### 数据流（与 04 一致）

```
RTL → 综合 → 网表
网表 + LEF → DEF（布局布线）
DEF → DRC/LVS（也可直接用 DEF 做部分 PV）
DEF → GDS
GDS → Signoff DRC / LVS / Antenna → Tape-out
```

详见 04 - 后端流程 §3。

---

## 6. GDS 用来干什么

| 用途 | 说明 |
|------|------|
| **Tape-out** | 提交给 foundry，开始流片制造 |
| **DRC / LVS / Antenna** | Signoff 物理验证的主输入（见 [25 - PV 入门](./25-physical-verification-入门.md)） |
| **查看版图** | KLayout、Virtuoso 等打开 `.gds` |
| **寄生提取** | StarRC 等从 layout 提取 SPEF，供 STA（见 [21 - StarRC 入门](./21-starrc-入门.md)） |
| **归档 / 版本管理** | 每 tape-out 版本的「黄金交付物」 |

```
GDS + DRC deck     →  DRC report
GDS + Netlist      →  LVS report
GDS                →  Foundry 制掩膜
```

---

## 7. 和软件开发的类比

| 软件 | IC 后端 |
|------|---------|
| 源码 | RTL |
| 编译产物 | 门级网表 |
| 链接 / 加载布局 | P&R（DEF） |
| **可部署的最终二进制** | **GDS** |
| 上线前 QA | Signoff（STA + PV） |

---

## 8. OpenLane 里 GDS 在哪

跑通 flow 后（以 `spm` 为例）：

```bash
export DESIGN=spm
export RUN=$(ls -dt designs/$DESIGN/runs/RUN_* | head -1)

ls $RUN/results/final/gds/
# 例：spm.gds
```

**用 KLayout 打开：**

```bash
brew install --cask klayout   # macOS
klayout $RUN/results/final/gds/$DESIGN.gds
```

环境搭建见 05 - OpenLane 环境搭建 §7。

---

## 9. GDS 与 Signoff 的关系

Tape-out 前典型要求：

| 检查 | 是否依赖 GDS |
|------|-------------|
| **STA Signoff** | 主要用 网表 + SDC + SPEF（SPEF 从 layout 提取，layout 来自 DEF/GDS） |
| **DRC / LVS / Antenna** | **直接用 GDS** |
| **DFM / Metal fill** | GDS 或 DEF，最终以 GDS signoff |

**后端交付物：** 常见说法是 **「GDS clean + STA signoff clean」** 才能流片。

---

## 10. 面试速答

**Q：GDS 是什么？**

> 版图几何的标准文件格式（GDSII），记录每层 polygon，是 P&R 最终输出，用于 DRC/LVS 和交给 foundry 流片。

**Q：GDS 和 DEF 区别？**

> DEF 是 P&R 的布局布线描述（cell 坐标、net 走线）；GDS 是最终制造级 polygon 几何。DEF 偏工具交换，GDS 偏制造和 signoff。

**Q：GDS 和网表区别？**

> 网表是逻辑连接；GDS 是物理形状。LVS 从 GDS 提取连接，再和网表比对是否一致。

**Q：RTL → GDS 是什么意思？**

> 从 RTL 经综合、P&R、Signoff，最终产出可流片的 GDS 版图，是数字后端整条链路的交付目标。

---

## 11. 一句话总结

| 概念 | 一句话 |
|------|--------|
| **GDS** | 芯片版图的最终几何文件 |
| **产生** | P&R 收尾导出（ChipFinish / write GDS） |
| **用途** | Signoff PV + Tape-out |
| **查看** | KLayout |
| **与 DEF** | DEF 是中间/工具格式，GDS 是制造格式 |

---

## 12. 自检清单

- [ ] 能解释 GDS 是什么
- [ ] 能区分 GDS、DEF、网表各自管什么
- [ ] 知道 GDS 用于 DRC/LVS 和流片
- [ ] 知道 GDS 不直接描述时序（那是 SDC + STA）
- [ ] 能在 OpenLane run 里找到 `results/final/gds/*.gds`

---

## 13. 延伸阅读

| 资源 | 说明 |
|------|------|
| 04 - 后端流程与签核 | 全流程、文件格式表 |
| [25 - Physical Verification 入门](./25-physical-verification-入门.md) | GDS 作为 PV 输入 |
| 20 - Signoff 入门 | Tape-out 检查清单 |
| [21 - StarRC 入门](./21-starrc-入门.md) | 从 layout 提取 SPEF |
| 05 - OpenLane 环境搭建 | 跑通 RTL → GDS |
