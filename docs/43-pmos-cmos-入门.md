# 43 - PMOS 与 CMOS 入门

> 专题入门 · 约 25–35 分钟 · **转行必读** · 配合 01 - 数字逻辑基础、[28 - VDD/VSS](./28-vdd-vss-入门.md)、[36 - 标准单元库](./36-standard-cell-library-入门.md) 阅读

← 数字逻辑基础 | [返回索引](./README.md) | [下一篇：MOS 终端与 N-Well →](./44-mos-gate-sd-nwell-入门.md)

---

## 学习目标

- 分清 **PMOS**（一种晶体管）与 **CMOS**（PMOS + NMOS 组合技术）
- 理解 NMOS / PMOS 各自擅长「拉 0」还是「拉 1」
- 知道反相器、NAND 等标准单元底层的 CMOS 结构
- 建立与 **延迟、功耗、VDD/VSS** 相关的物理直觉
- 能回答面试中 PMOS / CMOS 基础题

---

## 1. 先分清两个概念

| | **PMOS** | **CMOS** |
|--|----------|----------|
| 是什么 | **P 沟道 MOS 晶体管**（一种器件） | **Complementary MOS**，互补 MOS **电路技术** |
| 范围 | 单个晶体管 | PMOS + NMOS **组合成门** |
| 日常说法 | 「PMOS 管」 | 「CMOS 工艺」「CMOS 门」「CMOS 标准单元」 |

> **PMOS 是积木里的一种块；CMOS 是用 PMOS 和 NMOS 搭出来的整套数字电路方法。**

---

## 2. MOS 管基础（NMOS 与 PMOS 的共同祖先）

**MOS（Metal-Oxide-Semiconductor）** 是数字 IC 最基本的 **开关元件**。

| 部分 | 作用 |
|------|------|
| **Gate（栅）** | 控制端，决定导通/关断 |
| **Source（源）** | 电流一端 |
| **Drain（漏）** | 电流另一端 |

Gate / S / D 与 NWELL 详解见 [44 - MOS 终端与 N-Well 入门](./44-mos-gate-sd-nwell-入门.md)。

栅极与沟道之间有 **氧化层（Oxide）**，因此叫 MOS。数字电路里，MOS 管本质是 **0/1 电控开关**。

按沟道类型分为两种：

| | **NMOS** | **PMOS** |
|--|----------|----------|
| 沟道 | N 型 | P 型 |
| 载流子 | 电子 | 空穴 |
| 记忆口诀 | **传 0 强** | **传 1 强** |

「传 0 强 / 传 1 强」= 哪种电平能 **低阻、快速** 驱动到输出。

---

## 3. PMOS 详解

**PMOS（P-channel MOS）** = P 沟道 MOS 管。

### 3.1 结构直觉

```
        VDD
         │
      [ PMOS ]  ← Gate 接输入
         │
        OUT
```

| 要点 | 说明 |
|------|------|
| **源极 Source** | 通常接 **VDD** |
| **Gate = 0** | PMOS **导通** → 输出被 **拉高** 到接近 VDD（逻辑 1） |
| **Gate = 1** | PMOS **关断** | 

### 3.2 特点

| | 说明 |
|--|------|
| **强项** | 把输出 **拉高（写 1）** |
| **弱项** | 单独用它 **拉低（写 0）** 又慢又差 |
| **在 CMOS 中** | 组成 **PUN（Pull-Up Network，上拉网络）** |

---

## 4. NMOS 详解（对照理解 PMOS）

**NMOS（N-channel MOS）** 与 PMOS **互补**。

```
        OUT
         │
      [ NMOS ]  ← Gate 接输入
         │
        VSS
```

| 要点 | 说明 |
|------|------|
| **源极 Source** | 通常接 **VSS（地）** |
| **Gate = 1** | NMOS **导通** → 输出被 **拉低** 到接近 VSS（逻辑 0） |
| **Gate = 0** | NMOS **关断** |

| | 说明 |
|--|------|
| **强项** | 把输出 **拉低（写 0）** |
| **弱项** | 单独拉高很弱 |
| **在 CMOS 中** | 组成 **PDN（Pull-Down Network，下拉网络）** |

---

## 5. CMOS 是什么

**CMOS = Complementary MOS（互补 MOS）**

核心思想：**PMOS 负责上拉，NMOS 负责下拉**，两者互补配合，构成完整逻辑门。

### 5.1 反相器（INV）—— 最基本 CMOS 门

```
        VDD
         │
      [ PMOS ]  ←── A（输入）
         │
         Y  （输出 = ~A）
         │
      [ NMOS ]  ←── A（输入）
         │
        VSS
```

| 输入 A | PMOS | NMOS | 输出 Y |
|--------|------|------|--------|
| **0** | 导通 | 关断 | **1**（VDD 拉高） |
| **1** | 关断 | 导通 | **0**（VSS 拉低） |

→ **1 个 PMOS + 1 个 NMOS = 反相器**，是所有 CMOS 标准单元的起点。

### 5.2 复杂门：PUN + PDN

NAND、NOR、AND 等由多个 PMOS / NMOS 组成：

```
        VDD
         │
    [ PUN：PMOS 网络 ]   ← 上拉，负责输出为 1
         │
         Y
         │
    [ PDN：NMOS 网络 ]   ← 下拉，负责输出为 0
         │
        VSS
```

| 网络 | 晶体管 | 作用 |
|------|--------|------|
| **PUN** | PMOS | 需要输出为 1 时，经低阻连到 VDD |
| **PDN** | NMOS | 需要输出为 0 时，经低阻连到 VSS |

标准单元库里的 INV、NAND、NOR、DFF 等，底层都是 **静态互补 CMOS**。详见 [36 - 标准单元库入门 §4.2](./36-standard-cell-library-入门.md#42-表-2-5组合逻辑两大实现类型)。

### 5.3 为什么 CMOS  dominate 数字 IC

| 优点 | 原因 |
|------|------|
| **静态低功耗** | 稳态时 PMOS、NMOS 只有一个导通，无 VDD→VSS 直流通路 |
| **噪声容限好** | 输出要么接近 VDD，要么接近 VSS |
| **可规模化** | 适合做成标准单元库，供综合/P&R 自动映射 |

### 5.4 切换时的充放电（动态功耗来源）

```
输出 0 → 1：VDD → PMOS → 输出电容充电
输出 1 → 0：输出电容 → NMOS → VSS 放电
```

只有 **翻转** 时才显著耗电 → **动态功耗** ∝ α · C · V² · f。详见 01 - 数字逻辑 §5。

---

## 6. PMOS vs NMOS vs CMOS 总表

| | **NMOS** | **PMOS** | **CMOS** |
|--|----------|----------|----------|
| 是什么 | 一种晶体管 | 一种晶体管 | PMOS + NMOS **组合技术** |
| 源极常接 | VSS | VDD | 两者配合 |
| 擅长 | 拉低（0） | 拉高（1） | 完整 0/1 驱动 |
| 单独做数字门 | 早期 NMOS 工艺（已少见） | 几乎不用 | **现代数字 IC 主流** |

---

## 7. 与后端工程师的关系

不必手画晶体管，但要有以下直觉：

| 现象 | CMOS 物理原因 |
|------|---------------|
| **Cell delay** | 输出电容充/放电速度取决于 MOS 驱动能力与 load |
| **扇出越大越慢** | 要驱动更多输入电容 + 连线电容 |
| **NAND 常比 NOR 快** | 电子迁移率 > 空穴 → PDN 往往比 PUN 快；综合偏好 NAND |
| **必须有 VDD/VSS** | 每个 CMOS 门的工作基础 |
| **Row 上下电源轨** | 单元 PMOS 接 VDD rail，NMOS 接 VSS rail |
| **IR Drop 影响时序** | VDD 降低 → MOS 驱动变弱 → cell 变慢 |
| **Multi-Vt（HVT/LVT）** | 同一逻辑不同阈值电压 → 速度/漏电权衡 |

详见 [28 - VDD 与 VSS 入门](./28-vdd-vss-入门.md)、[18 - Cell Delay 入门](./18-cell-delay-slew-load-入门.md)、[27 - Power Integrity 入门](./27-power-integrity-入门.md)。

---

## 8. 从 CMOS 到标准单元库

```
CMOS 晶体管级电路
    ↓ 库团队设计、表征
标准单元（INV、NAND2、DFF…）+ LEF + .lib
    ↓ 综合映射
门级网表（INVX0、NAND2X1…）
    ↓ P&R
芯片物理实现
```

后端看到的是 **标准单元** 和 **.lib delay 表**，底层物理是 CMOS。详见 [36 - 标准单元库入门](./36-standard-cell-library-入门.md)。

---

## 9. 面试速答

**Q：PMOS 和 CMOS 有什么区别？**

> PMOS 是 P 沟道 MOS 晶体管，源极接 VDD，擅长把输出拉高。CMOS 是互补 MOS 技术，用 PMOS 组成上拉网络、NMOS 组成下拉网络，构成 INV、NAND 等门，是现代数字 IC 的基础。

**Q：NMOS 和 PMOS 分别擅长什么？**

> NMOS 传 0 强（下拉）；PMOS 传 1 强（上拉）。CMOS 把两者互补组合，实现完整逻辑功能且静态低功耗。

**Q：反相器怎么搭？**

> 一个 PMOS 源接 VDD、一个 NMOS 源接 VSS，栅极共接输入 A，漏极共接输出 Y。A=0 时 PMOS 导通 Y=1；A=1 时 NMOS 导通 Y=0。

**Q：为什么 CMOS 静态功耗低？**

> 稳态时输出为 0 或 1，PMOS 和 NMOS 只有一个导通，没有从 VDD 到 VSS 的直流通路；功耗主要在开关翻转时的充放电。

---

## 10. 自检清单

- [ ] 能区分 PMOS（器件）与 CMOS（技术）
- [ ] 能说出 NMOS 传 0 强、PMOS 传 1 强
- [ ] 能画出反相器的 PMOS + NMOS 结构
- [ ] 知道 PUN / PDN 是什么
- [ ] 知道 CMOS 切换时充放电与动态功耗的关系
- [ ] 能关联 VDD/VSS、cell delay、标准单元库

---

## 11. 延伸阅读

| 文档 | 说明 |
|------|------|
| 01 - 数字逻辑基础 §5 | CMOS 延迟、功耗直觉 |
| [44 - MOS 终端与 N-Well 入门](./44-mos-gate-sd-nwell-入门.md) | Gate/S/D、NWELL（本篇姊妹篇） |
| [28 - VDD 与 VSS 入门](./28-vdd-vss-入门.md) | PMOS/NMOS 与电源轨 |
| [36 - 标准单元库入门](./36-standard-cell-library-入门.md) | PUN/PDN、NAND/NOR |
| [18 - Cell Delay 入门](./18-cell-delay-slew-load-入门.md) | load 与 delay |
| [27 - Power Integrity 入门](./27-power-integrity-入门.md) | IR Drop、功耗 |
