# 55 - MOSFET 体效应（Body Effect）入门

> 专题入门 · 约 20–30 分钟 · **CMOS 理论基础** · 配合 [44 - MOS 终端与 N-Well](./44-mos-gate-sd-nwell-入门.md)、[43 - PMOS 与 CMOS](./43-pmos-cmos-入门.md) 阅读

[← MOS 终端与 N-Well 入门](./44-mos-gate-sd-nwell-入门.md) | [返回索引](./README.md) | [下一篇：沟道长度调制效应 →](./56-mos-channel-length-modulation-入门.md)

> 本文整理自 CMOS 理论基础 Part 3「MOSFET 的体效应」课件，结合截面图重写。

---

## 学习目标

- 理解 **体效应（Body Effect）** 是什么、由什么引起
- 知道体效应如何导致 **阈值电压 Vt 升高**、电路变慢
- 掌握 **NMOS 衬底接 VSS、PMOS 衬底接 VDD** 的设计原则
- 建立体效应与 **Well Tap、标准单元、多 Vt 库** 的后端关联

---

## 1. 一句话定义

**体效应（Body Effect）**，也叫 **衬底偏置效应（Substrate Bias Effect）**：当 MOS 管的 **源极与衬底（Body/Bulk）之间电压不为零**（\(V_{SB} \neq 0\)）时，**阈值电压 Vt 会随衬底偏置变化**，导致晶体管开关特性偏离理想值。

**设计原则：要避免产生体效应！**

| 晶体管 | 衬底接法 |
|--------|----------|
| **NMOS** | 衬底（P-substrate）接 **VSS** |
| **PMOS** | 衬底（N-Well）接 **VDD** |

---

## 2. NMOS 截面结构（先建立画面）

![MOSFET 体效应：NMOS 截面、VB 衬底偏置、Vt 增加与衬底接法](./assets/mos-body-effect-diagram.png)

以 **NMOS** 为例，截面从左到右包含：

| 结构 | 标注 | 说明 |
|------|------|------|
| **P-substrate** | 橙色区域，底部 **VB** | P 型衬底，即 NMOS 的 **Body（体端）** |
| **N+ Source** | 左侧绿色 **S**，接 **VSS** | 源极，低电位端 |
| **N+ Drain** | 右侧绿色 **D**，接 **VD** | 漏极，输出/信号端 |
| **Gate** | 灰色 **G**，接 **VG** | 栅极，通过氧化层控制沟道 |
| **Metal Oxide** | Gate 下方黄色层 | 栅氧化层，隔离 Gate 与沟道 |

四个电极电位：**VG**（栅）、**VD**（漏）、**VSS**（源）、**VB**（衬底）。

> Gate / S / D / NWELL 基础见 [44 - MOS 终端与 N-Well 入门](./44-mos-gate-sd-nwell-入门.md)。

---

## 3. 体效应的因果链

课件中的逻辑链条（自上而下）：

```
V_B < 0
   ↓
阈值电压增加（V_t ↑）
   ↓
要避免产生体效应！！！
   ↓
NMOS：衬底接 VSS    PMOS：衬底接 VDD
```

### 3.1 条件：\(V_B < 0\) 是什么意思？

对 **NMOS** 而言，源极 S 通常接 **VSS（0 V）**。若衬底电位 **VB 比源更低**（\(V_B < V_{S}\)），则源-衬底电压：

\[
V_{SB} = V_S - V_B > 0
\]

课件用 **\(V_B < 0\)** 表达「衬底比源更负」这一典型情况——本质是 **\(V_{SB} \neq 0\)**。

| 情况 | 体效应 |
|------|--------|
| **VB = VSS，S 也接 VSS** | \(V_{SB} = 0\) → **无体效应** ✅ |
| **VB 低于 VSS（或 S 抬高而 VB 未跟随）** | \(V_{SB} > 0\) → **有体效应** ❌ |

### 3.2 后果：阈值电压 Vt 增加

当 \(V_{SB} > 0\) 时：

1. 源与衬底之间的 **PN 结反偏**
2. 衬底一侧 **耗尽层（Depletion Region）变宽**
3. 要在栅下形成足够强的 **反型层（沟道）**，需要 **更高的栅压**
4. 表现为 **阈值电压 Vt 升高**

| 影响 | 工程含义 |
|------|----------|
| **更难开启** | 同样 VG，晶体管更「难导通」 |
| **电流变小** | 导通时驱动能力下降 |
| **延迟变大** | 标准单元 **变慢**，时序变差 |
| **Vt 不稳定** | 不同 S 电位 → 不同 Vt → 时序难预测 |

阈值电压 Vt 也是多 Vt 库（HVT/SVT/LVT）的核心参数，见 [54 - 标准单元命名 §2.1](./54-standard-cell-naming-入门.md#21-各字段详解)、[notes/Liberty 库 §3.3](./notes/01-lib-library-guide.md)。

### 3.3 PMOS 的对称情况

PMOS 做在 **N-Well** 里，源极 S 通常接 **VDD**：

| 条件 | 体效应 |
|------|--------|
| **N-Well（VB）= VDD，S = VDD** | \(V_{SB} = 0\) → 无体效应 ✅ |
| **N-Well 电位低于 VDD** | \(V_{SB} \neq 0\) → Vt 变化 ❌ |

因此 **PMOS 的 N-Well 必须接 VDD**，与 [44 - §3.2 NWELL 必须正确偏置](./44-mos-gate-sd-nwell-入门.md#32-nwell-必须正确偏置) 一致。

---

## 4. 为什么要「避免体效应」？

### 4.1 对数字电路的影响

| 层面 | 说明 |
|------|------|
| **单元延迟** | Vt ↑ → 同样尺寸管子 **更慢** → Data Path delay 增大 |
| **驱动能力** | 同样 VG 下 Ion 减小 → 扇出能力变差 |
| **时序收敛** | Setup 余量被吃掉，后端需 upsize cell 或降频 |
| **一致性** | 若不同管子 VSB 不同，**同一库 cell 行为不一致** |

### 4.2 与后端的关系

标准单元库设计时，已假定：

- 所有 NMOS 的 Body 与 **VSS** 等电位
- 所有 PMOS 的 Body（NWELL）与 **VDD** 等电位

若版图/工艺违反这一假设（NWELL 悬空、substrate 偏置错误），不仅体效应，还可能触发 **Latch-up**。见 [44 - Latch-up 详解](./44-mos-gate-sd-nwell-入门.md#4-latch-up闩锁详解)。

---

## 5. 如何避免体效应？—— 衬底偏置规则

课件给出的 **硬性规则**：

```
┌─────────────────────────────────────────┐
│  NMOS：衬底（P-substrate）接 VSS          │
│  PMOS：衬底（N-Well）    接 VDD          │
└─────────────────────────────────────────┘
```

### 5.1 在芯片里怎么实现？

| 措施 | 说明 |
|------|------|
| **P-substrate 接 VSS** | 整片芯片基底在工艺上接最低电位 |
| **NWELL 接 VDD** | 每个 PMOS 所在 N 阱通过金属/Well Tap 连到 VDD |
| **Well Tap Cell** | 定期插入，把 VDD 打到 NWELL、VSS 打到 substrate，保持等电位 |
| **标准单元规则** | 库内 NMOS/PMOS 的 Body 已按上述规则画好，后端不单独处理 |

```
VDD ──────┬──── NWELL (PMOS Body)
          │
       [ PMOS ]
          │
信号 ── [ NMOS ] ──
          │
VSS ──────┴──── P-substrate (NMOS Body)
```

### 5.2 什么时候会「意外」产生体效应？

| 场景 | 风险 |
|------|------|
| **多电压域** | 低压域 NMOS 的 S 不是 0V，而 Body 仍接全局 VSS → \(V_{SB} \neq 0\) |
| **模拟/IO 电路** | 源极不接电源轨，衬底未跟随 |
| **NWELL 偏置不足** | Well Tap 太少 → NWELL 电位漂移 |
| **三阱工艺配置错误** | 不同阱偏置接错 |

数字标准单元 **Core 逻辑** 通常无此问题；**Level Shifter、ISO Cell** 等多电压单元需专门设计。见 [54 - LVL/ISO Cell](./54-standard-cell-naming-入门.md#52-special-cell特殊功能)。

---

## 6. 体效应公式（了解即可）

经典近似公式（NMOS）：

\[
V_t = V_{t0} + \gamma \left( \sqrt{2\phi_F + V_{SB}} - \sqrt{2\phi_F} \right)
\]

| 符号 | 含义 |
|------|------|
| \(V_{t0}\) | \(V_{SB}=0\) 时的阈值电压 |
| \(V_{SB}\) | 源-衬底电压 |
| \(\gamma\) | 体效应系数（工艺相关） |
| \(\phi_F\) | 费米势相关项 |

**直觉：** \(V_{SB}\) 越大 → \(V_t\) 越大。工程上令 \(V_{SB}=0\) 是最简单可靠的做法。

---

## 7. 与相邻概念对比

| 概念 | 关注点 | 关系 |
|------|--------|------|
| **体效应** | S 与 Body 电位差 → Vt 变化 | 衬底偏置问题 |
| **Latch-up** | 寄生 SCR 导通大电流 | 阱/衬底偏置错误可加剧 |
| **Well Proximity Effect (WPE)** | 阱边缘离子浓度梯度 → Vt 偏移 | 布局距离问题，非偏置 |
| **多 Vt 库 (HVT/LVT)** | 工艺掺杂不同 → 不同 \(V_{t0}\) | 有意制造不同 Vt，非体效应 |

---

## 8. 面试速答

**Q：什么是 MOSFET 体效应？**

> 源极与衬底电压 \(V_{SB}\) 不为零时，耗尽层变宽，阈值电压 Vt 升高，管子更难开启、变慢。数字设计要避免它。

**Q：如何避免体效应？**

> NMOS 衬底接 VSS，PMOS 衬底（N-Well）接 VDD，使 \(V_{SB}=0\)。通过 Well Tap 保证整片阱/衬底等电位。

**Q：体效应会让电路变快还是变慢？**

> **变慢**。Vt 升高 → 需要更高栅压才能导通 → 延迟增大。

**Q：和 Latch-up 有关系吗？**

> 有关但不同。二者都强调阱/衬底必须正确接 VDD/VSS；偏置错误既引发体效应，也可能触发 Latch-up。

---

## 相关文档

| 主题 | 文档 |
|------|------|
| Gate / S / D / NWELL | [44 - MOS 终端与 N-Well 入门](./44-mos-gate-sd-nwell-入门.md) |
| 沟道长度调制（CLM） | [56 - 沟道长度调制效应入门](./56-mos-channel-length-modulation-入门.md) |
| PMOS / CMOS 基础 | [43 - PMOS 与 CMOS 入门](./43-pmos-cmos-入门.md) |
| VDD / VSS | [28 - VDD 与 VSS 入门](./28-vdd-vss-入门.md) |
| 阈值电压与 HVT/LVT | [54 - 标准单元命名](./54-standard-cell-naming-入门.md) |
| WPE 效应 | [51 - 术语速查](./51-backend-glossary-入门.md) |

---

## 自测

1. 体效应的根本原因是什么（哪个电压不为零）？
2. 课件中 \(V_B < 0\) 对 NMOS 意味着什么？
3. 体效应使 Vt 升高还是降低？对 delay 有何影响？
4. NMOS 和 PMOS 的衬底分别应接什么电位？
5. Well Tap Cell 与防止体效应有什么关系？

<details>
<summary>参考答案（先自测再展开）</summary>

1. **源-衬底电压 \(V_{SB} \neq 0\)**。
2. 衬底比源（VSS）**更负**，即 \(V_{SB} > 0\)，产生反偏 PN 结和体效应。
3. **Vt 升高**；delay **增大**（管子更难开启、更慢）。
4. NMOS 衬底接 **VSS**；PMOS 衬底（N-Well）接 **VDD**。
5. Well Tap 定期把 VDD/VSS 打到 NWELL/substrate，维持 **\(V_{SB}=0\)**，避免阱电位漂移产生体效应。

</details>
