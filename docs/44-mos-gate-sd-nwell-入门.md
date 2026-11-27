# 44 - MOS 终端与 N-Well 入门（Gate / S / D / NWELL）

> 专题入门 · 约 25–35 分钟 · **转行必读** · 配合 [43 - PMOS 与 CMOS](./43-pmos-cmos-入门.md)、[28 - VDD/VSS](./28-vdd-vss-入门.md) 阅读

[← PMOS 与 CMOS 入门](./43-pmos-cmos-入门.md) | [返回索引](./README.md) | [下一篇：MOSFET 体效应 →](./55-mos-body-effect-入门.md)

---

## 学习目标

- 理解 MOS 管三个终端：**Gate（栅）、Source（源 S）、Drain（漏 D）**
- 知道 **N-Well（NWELL）** 是什么、为什么 PMOS 需要它
- 理解 **Latch-up** 机理与 **Well Tap Cell** 的作用
- 建立与 **DRC / LVS / Antenna** 的后端关联直觉
- 能回答面试中 Gate/S/D/NWELL 基础题

---

## 1. 四个名词分别是什么

| 名词 | 英文 | 层级 | 一句话 |
|------|------|------|--------|
| **Gate** | 栅极 | MOS **终端** | 控制端，决定管是否导通 |
| **S** | Source，源极 | MOS **终端** | 电流的「来源」一端 |
| **D** | Drain，漏极 | MOS **终端** | 电流的「去向」一端 |
| **N-Well** | NWELL，N 阱 | **工艺结构** | 在 P 衬底上挖出的 N 型区域，给 **PMOS** 做「家」 |

> **Gate / S / D** 是单个晶体管上的三个电极；**N-Well** 是芯片里一块掺杂区域，不是第四个电极，但 PMOS 必须做在 NWELL 里。

---

## 2. Gate、Source、Drain（G / S / D）

### 2.1 三个终端长什么样

```
              Gate（栅，控制端）
                 │
                 │  氧化层（Oxide，很薄）
                 ▼
    Source ══════╪══════ Drain
       S         沟道          D
    （源）                   （漏）
```

| 终端 | 符号 | 作用 |
|------|------|------|
| **Gate** | G | 加电压控制沟道形成/消失 → **开关** |
| **Source** | S | 载流子从这里进入沟道（NMOS 常接 VSS，PMOS 常接 VDD） |
| **Drain** | D | 载流子从这里离开沟道 → 往往连到输出节点 |

### 2.2 Gate：控制端

| 要点 | 说明 |
|------|------|
| **功能** | 像水龙头阀门：电压够高/低 → 沟道导通或关断 |
| **结构** | 通过 **薄氧化层（Gate Oxide）** 与沟道隔离，几乎不直流漏电 |
| **脆弱性** | 氧化层极薄，制造/ESD/Antenna 电荷过大易 **击穿损坏** |
| **后端关联** | Antenna 规则保护的就是 **Gate**；见 [25 - Physical Verification 入门](./25-physical-verification-入门.md) |

### 2.3 Source 与 Drain：S 和 D

NMOS 和 PMOS 导通时，电流从 **S → D**（PMOS 空穴方向可理解为 S→D，习惯上仍标 S、D）。

**数字 CMOS 里的典型接法（反相器）：**

```
        VDD
         │
      S [ PMOS ] D ──┐
         G ← A       ├── Y（输出）
      S [ NMOS ] D ──┘
         G ← A
         │
        VSS
```

| 晶体管 | S 接什么 | D 接什么 | G 接什么 |
|--------|----------|----------|----------|
| **PMOS** | **VDD** | 输出 Y | 输入 A |
| **NMOS** | **VSS** | 输出 Y | 输入 A |

### 2.4 S 和 D 能互换吗？

| 情况 | 说明 |
|------|------|
| **对称结构** | 理论上 S/D 可互换，由 **电位高的一端** 决定谁是 D |
| **数字设计** | 库单元已固定：PMOS 的 S 接 VDD，NMOS 的 S 接 VSS |
| **后端** | LEF/LVS 里 S、D 有固定 pin 名，不能随意对调 |

**记忆：** 数字 CMOS 里 **S 接电源轨侧**（PMOS→VDD，NMOS→VSS），**D 接信号/输出侧**。

---

## 3. N-Well（NWELL）是什么

### 3.1 为什么需要阱（Well）

CMOS 工艺要同时做 **NMOS** 和 **PMOS**，但两者需要的衬底类型 **相反**：

| 晶体管 | 沟道 | 需要建在什么衬底上 |
|--------|------|-------------------|
| **NMOS** | N 型沟道 | **P 型** 衬底/阱 |
| **PMOS** | P 型沟道 | **N 型** 衬底/阱 |

典型 **P-substrate（P 衬底）** 工艺：

```
┌─────────────────────────────────────────┐
│  P-Substrate（P 衬底，芯片基底）          │
│  ┌─────────────┐    ┌─────────────┐     │
│  │   NWELL     │    │   NWELL     │     │  ← N 阱（N 型掺杂区）
│  │  [ PMOS ]   │    │  [ PMOS ]   │     │
│  └─────────────┘    └─────────────┘     │
│  [ NMOS ]  [ NMOS ]  [ NMOS ] ...       │  ← 直接做在 P 衬底上
└─────────────────────────────────────────┘
         PWELL（可选，N 阱里的 P 阱，做 NMOS）
```

| 结构 | 英文 | 作用 |
|------|------|------|
| **P-Substrate** | P 衬底 | 整片芯片基底，通常接 **VSS** |
| **N-Well（NWELL）** | N 阱 | 挖在 P 衬底里的 N 型区域，**PMOS 做在里面** |
| **P-Well（PWELL）** | P 阱 | 在 NWELL 内再挖的 P 区，做 **NMOS**（双阱/三阱工艺） |

> 日常口语 **「N-well」** 多指 **NWELL**——给 PMOS 用的 N 型阱。

### 3.2 NWELL 必须正确偏置

| 规则 | 原因 |
|------|------|
| **NWELL → VDD** | PMOS 的衬底（体端 Body）电位需正确，否则管行为异常或漏电 |
| **P-Substrate / PWELL → VSS** | NMOS 衬底接低电位 |

偏置不对 → 可能触发 **Latch-up（闩锁）**。机理与防护见 [§4 Latch-up](#4-latch-up闩锁详解)；Well Tap Cell 见 [§5](#5-well-tap-cell阱接触单元详解)。

### 3.3 NWELL 在后端长什么样

后端不画晶体管，但会在物理验证里检查：

| 检查 | 内容 |
|------|------|
| **DRC** | NWELL 间距、NWELL 与 active 规则 |
| **LVS** | NWELL 连接是否与网表/原理图一致 |
| **ERC** | NWELL 是否接 VDD、substrate 是否接 VSS |
| **Well Tap Cell** | 定期把 VDD 连到 NWELL、VSS 连到 substrate（见 §5） |

Floorplan 阶段会规划 **Well Tap / Endcap** 插入。详见 [16 - Floorplan 入门](./16-floorplan-入门.md)。

---

## 4. Latch-up（闩锁）详解

### 4.1 是什么

**Latch-up（闩锁）** 是 CMOS 芯片里一种 **寄生效应**：芯片内部意外形成类似 **可控硅（SCR）** 的结构，一旦被触发，会在 **VDD 与 VSS 之间** 形成 **低阻大电流通路**，像「锁死」一样持续导通。

```
正常：各 MOS 独立开关
Latch-up 触发后：VDD ═══════════════ VSS  （大电流，芯片过热/烧毁）
```

| 后果 | 说明 |
|------|------|
| **功能失效** | 逻辑电平被拉垮 |
| **电流暴增** | 从电源轨直灌到地 |
| **永久损坏** | 严重时烧毁金属/ junction |
| **间歇故障** | 未完全烧毁时，表现为随机、难复现的 bug |

> **注意：** 这里的 Latch-up **不是** RTL 里的 **Latch（锁存器）** 单元，两者完全不同。

### 4.2 寄生 SCR 从哪来

CMOS 里天然存在 **NPN + PNP** 寄生双极管，可等效成 **SCR（Silicon Controlled Rectifier）**：

```
        VDD
         │
    ┌────┴────┐
    │  NWELL  │  ← 寄生 PNP 的一部分
    └────┬────┘
         │
    P-Substrate  ← 寄生 NPN 的基区
         │
        VSS
```

简化理解：

| 结构 | 角色 |
|------|------|
| **NWELL 与 P-substrate 的 PN 结** | 寄生器件的一部分 |
| **相邻 NMOS / PMOS** | 触发点附近的注入源 |
| **SCR 正反馈** | 一个管导通 → 注入更多电流 → 另一个管也导通 → **锁死** |

### 4.3 什么会触发 Latch-up

| 触发因素 | 说明 |
|----------|------|
| **Well / Substrate 偏置错误** | NWELL 没接 VDD、P-sub 没接 VSS |
| **Tap 间距过大** | 阱/衬底电位被 IR drop 拉偏 |
| **外部过压 / ESD / 噪声** | 向 substrate 注入过量载流子 |
| **Hot carrier / 辐射** | 极端环境（可靠性领域） |

数字后端最常见根因：**NWELL / substrate 没有通过 Well Tap 可靠接到 VDD / VSS**。

### 4.4 怎么防 Latch-up

| 手段 | 谁做 | 说明 |
|------|------|------|
| **Well Tap Cell** | 后端 P&R | 周期性把 VDD→NWELL、VSS→substrate |
| **Foundry 设计规则** | DRC | NWELL 间距、tap 最大间距、guard ring |
| **Guard Ring** | 版图/模拟 | 在敏感区域围一圈 tap，隔离噪声 |
| **ERC / Latch-up check** | Signoff | 查 well bias、tap 密度 |
| **正确电源规划** | Floorplan | Power mesh 降低 IR drop，间接稳定 well 电位 |

**后端口诀：** **NWELL 接 VDD，P-sub 接 VSS，Tap 不能稀，Signoff 要过 ERC。**

---

## 5. Well Tap Cell（阱接触单元）详解

### 5.1 是什么

**Well Tap Cell**（常简称 **Tap Cell**、**Well Tap**）是标准单元库里的一类特殊 cell，作用只有一个：

> **用 metal 把 VDD / VSS 电源轨，可靠地连到 NWELL 和 P-substrate（PWELL）上。**

也叫：

| 名称 | 含义 |
|------|------|
| **Well Tap** | 强调「连到 well」 |
| **Tap Cell** | 后端工具/文档常用 |
| **N-tap / P-tap** | N 阱接 VDD 的 tap、P 衬底接 VSS 的 tap |
| **Substrate contact** | 衬底接触（工艺文档用语） |
| **Tie Cell** | 某些 foundry/工具里与 tap 类似或合并称呼（以 deck 为准） |

### 5.2 为什么需要 Tap：光有 Power Rail 不够

标准单元 row 上虽然有 **VDD / VSS rail**，但那是给 **cell 内部 MOS 的 S 端** 供电的。

**NWELL 和 P-substrate 是「体（Body）」**，在物理上是 **扩散/阱区域**，不能假设「离 power rail 近就会自动等电位」——必须通过 **专门的 tap diffusion + contact + metal** 连上去。

```
Row 上的 VDD rail ═══════════════════════
       │              │              │
   [Std Cell]    [Well Tap Cell]  [Std Cell]
       │              │              │
    MOS S 接 VDD   VDD → NWELL     MOS S 接 VDD
                   VSS → P-sub
```

若两个 Tap 之间距离太远：

```
NWELL 电位在这里被拉高/拉偏 ──→ 寄生 SCR 易被触发 ──→ Latch-up
        ↑                              ↑
   远离 tap 的 PMOS              噪声 / 切换注入
```

Foundry 会在 DRC deck 里规定 **Maximum tap spacing**（tap 最大间距）。

### 5.3 Tap Cell 长什么样（概念）

Tap cell 通常 **没有逻辑功能**，高度与 std cell 相同，可以摆在 row 里：

```
  ═════════ VDD rail ═════════
  ┌─────────────────────────┐
  │  Tap Cell               │
  │  VDD pin ──→ NWELL contact │
  │  VSS pin ──→ Sub contact   │
  └─────────────────────────┘
  ═════════ VSS rail ═════════
```

| 类型 | 连接 |
|------|------|
| **N-well tap** | VDD → NWELL |
| **P-substrate tap** | VSS → P-substrate / PWELL |
| **Double tap** | 同一 cell 里同时做 N-tap + P-tap（常见） |

### 5.4 何时、谁插入 Tap

| 阶段 | 做什么 |
|------|--------|
| **Floorplan** | 规划 tap 策略、与 endcap 一起考虑 |
| **Placement 后** | 工具 `addWellTap` / `addTapCell` 等命令批量插入 |
| **ECO** | 改 row 密度或切 row 后 **补 tap** |
| **Signoff ERC** | 检查 tap 是否够、well 是否 floating |

典型规则（数值因工艺而异，**以 foundry deck 为准**）：

```
每 XX μm 必须有一个 tap
Row 两端常放 endcap + tap
Macro 周围加 guard ring / 额外 tap
```

### 5.5 Tap Cell vs 其他特殊 Cell

| Cell | 作用 | 防 Latch-up？ |
|------|------|---------------|
| **Well Tap Cell** | VDD/VSS → NWELL/substrate | ✅ **是** |
| **Endcap** | Row 端部封口、满足 DRC | 有时含 tap 功能 |
| **Filler** | 填 placement 空隙，满足 density | ❌ 一般不是 |
| **Antenna Cell** | 制造时保护 Gate 氧化层 | ❌ 不是 |
| **Decap Cell** | 去耦电容，稳 VDD | ❌ 不是（但改善 IR drop） |

详见 [16 - Floorplan §7.5](./16-floorplan-入门.md#75-tap-cell--endcap--filler)、[25 - PV 入门](./25-physical-verification-入门.md)。

### 5.6 LVS 里的 Tap

Tap cell 在 LVS 中有时会被识别为 **额外 device**（如 parasitic diode），属于正常现象。若 LVS 报 **extra device**，需确认是 tap/filler 而非真 short。详见 [25 - PV § LVS extra device](./25-physical-verification-入门.md)。

---

## 6. 一张总图：反相器里的 G/S/D + NWELL + Tap

```
                    VDD
                     │
              NWELL ─┼─ NWELL 必须接 VDD（经 tap）
                     │
         S ──[ PMOS ]── D ──────┐
                G ← A           │
                                ├── Y
         S ──[ NMOS ]── D ──────┘
                G ← A
                     │
              P-Substrate（接 VSS，经 tap）
                     │
                    VSS
```

| 元素 | 在图中的角色 |
|------|--------------|
| **G** | 两个管的栅，共接输入 A |
| **S** | PMOS 的 S 接 VDD；NMOS 的 S 接 VSS |
| **D** | 两个管的 D 共接输出 Y |
| **NWELL** | PMOS 所在的 N 型区域，接 VDD |

---

## 7. 与 Gate 相关的后端问题（Antenna）

Gate 氧化层很薄。布线时若 **很长 metal 先连到 Gate**，制造刻蚀积累的电荷无处泄放 → **损伤 Gate**。

```
[Driver] ──── 很长 M1 ────────────→ [FF 的 Gate]   ← 天线效应风险
```

| 手段 | 说明 |
|------|------|
| **Antenna diode** | 制造时先导 charge 到 substrate |
| **Antenna cell** | 插在长 wire 与 gate 之间 |
| **改 routing 层/顺序** | 先连 SD，再连 Gate |

Antenna 规则查的是 **metal 与 Gate 面积比**，不是普通 spacing DRC。详见 [25 - PV 入门 § Antenna](./25-physical-verification-入门.md)。

---

## 8. 名词对照表

| 缩写 | 全称 | 中文 | 类型 |
|------|------|------|------|
| **G** | Gate | 栅极 | MOS 终端 |
| **S** | Source | 源极 | MOS 终端 |
| **D** | Drain | 漏极 | MOS 终端 |
| **B / Body** | Bulk / Body | 体端/衬底端 | MOS 第四端（常接 well 电位） |
| **NWELL** | N-Well | N 阱 | 工艺结构 |
| **PWELL** | P-Well | P 阱 | 工艺结构 |
| **Substrate** | P-Substrate | P 衬底 | 芯片基底 |

> 严格说 MOS 有 **四个** 端：G、S、D、**Body（体）**。数字后端常把 Body 通过 NWELL/substrate 接到 VDD/VSS，不显式出现在网表里。

---

## 9. 与后端工程师的关系

| 你做什么 | 和 G/S/D/NWELL 的关系 |
|----------|----------------------|
| **Floorplan / Placement** | 插 **Well Tap Cell**，满足 max tap spacing |
| **Routing** | 注意 Antenna：长 wire 到 Gate 的顺序 |
| **Signoff DRC** | NWELL 间距、active 规则 |
| **Signoff LVS** | 版图 S/D/G 与 schematic 一致 |
| **Signoff ERC** | NWELL→VDD、substrate→VSS |
| **读标准单元 LEF** | pin 是逻辑 pin；G/S/D 在晶体管级，不直接出现在 LEF |

后端工程师 **不画** G/S/D，但必须知道：**Gate 脆弱、NWELL 要接 VDD、Well Tap 不能省、Latch-up 是真实风险**。

---

## 10. 面试速答

**Q：MOS 管有哪几个端？**

> Gate（栅，控制）、Source（源）、Drain（漏）。体端 Body 接 well。数字 CMOS 里 PMOS 的 S 常接 VDD，NMOS 的 S 常接 VSS，D 接输出/信号。

**Q：N-Well 是干什么的？**

> 在 P 衬底工艺里，PMOS 需要建在 N 型区域上，这块区域叫 NWELL。NWELL 必须偏置到 VDD，否则 PMOS 异常或 latch-up 风险。

**Q：Gate 和后端 Antenna 什么关系？**

> Gate 有薄氧化层，制造时长 metal 连 Gate 会积累 charge 损伤栅氧。Antenna 规则限制 metal/Gate 面积比，或要求先连 diode/SD 再连 Gate。

**Q：Latch-up 是什么？怎么防？**

> CMOS 寄生 SCR 被触发，VDD 与 VSS 间形成大电流通路，芯片可能烧毁。防护靠 NWELL 接 VDD、substrate 接 VSS，周期性插 Well Tap Cell，并满足 foundry 的 tap 间距与 ERC 规则。

**Q：Well Tap Cell 和 Filler 区别？**

> Well Tap 把 VDD/VSS 连到 NWELL/substrate，防 latch-up。Filler 只是填 row 空隙、满足 metal density，一般不承担 well 偏置。

**Q：Tap Cell 干什么？**

> 把 VDD/VSS 通过 contact 连到 NWELL 和 substrate，维持阱/衬底正确偏置，防止 latch-up。Placement 后按 foundry 规则周期性插入。

---

## 11. 自检清单

- [ ] 能说出 Gate、S、D 各自作用
- [ ] 知道 PMOS 的 S 接 VDD、NMOS 的 S 接 VSS
- [ ] 能解释 NWELL 为什么存在、必须接 VDD
- [ ] 知道 PWELL / P-substrate 与 NMOS 的关系
- [ ] 能解释 Latch-up 的 SCR 机理和后果
- [ ] 知道 Well Tap Cell 的作用与插入时机
- [ ] 能区分 Well Tap / Filler / Endcap / Antenna cell
- [ ] 知道 foundry 对 max tap spacing 有 DRC 要求
- [ ] 知道 Tap Cell、Latch-up、Antenna 与 Gate/NWELL 的关联
- [ ] 能区分「MOS 终端」与「NWELL 工艺结构」

---

## 12. 延伸阅读

| 文档 | 说明 |
|------|------|
| [43 - PMOS 与 CMOS 入门](./43-pmos-cmos-入门.md) | PMOS/NMOS、反相器、PUN/PDN |
| [55 - MOSFET 体效应入门](./55-mos-body-effect-入门.md) | Body Effect、Vt 升高、衬底接 VSS/VDD（本篇 §3.2 深入） |
| [56 - 沟道长度调制效应入门](./56-mos-channel-length-modulation-入门.md) | CLM、有效沟道 L'、饱和区 I-V |
| [28 - VDD 与 VSS 入门](./28-vdd-vss-入门.md) | NWELL→VDD、Tap Cell |
| [16 - Floorplan 入门](./16-floorplan-入门.md) | Tap / Endcap |
| [25 - Physical Verification 入门](./25-physical-verification-入门.md) | Antenna、ERC、Latch-up |
| [33 - DRC Rule Deck 入门](./33-drc-rule-deck-入门.md) | NWELL、Antenna 规则 |
