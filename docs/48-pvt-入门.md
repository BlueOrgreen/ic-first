# 48 - PVT 概念入门（Process / Voltage / Temperature）

> 专题入门 · 约 35–45 分钟 · **面试高频** · 配合 [39 - Setup/Hold](./39-setup-hold-入门.md)、[11 - Cell Delay](./11-cell-delay-and-input-transition.md)、[notes/Liberty 库 §5](./notes/01-lib-library-guide.md) 阅读

[← RC 模型入门](./47-rc-model-入门.md) | [返回索引](./README.md) | [下一篇：OCV 设计原理 →](./49-ocv-入门.md)

> 本文整理自吾爱IC社区「PVT 概念解析」专题（2022-03-30），结合工艺角示意图与 TSMC Corner 缩写图重写。**英文基础概念**在 §2 集中讲解。

---

## 学习目标

- 理解 **PVT** 三个字母各代表什么、为何影响芯片速度
- 掌握 **Process Corner** 五个缩写：TT、SS、FF、FS、SF
- 看懂 **V/T Corner** 缩写：BC、WC、TC、LT、WCL、ML
- 知道 **Setup 查慢角、Hold 查快角** 的原因（含 SS + 高温 + 低电压为何 delay 最大）
- 理解 **Operating Conditions（工作条件）** 在 `.lib` 与 STA 中的含义与用法
- 能读懂 `.lib` 文件头部的 **单位、阈值、nom_process/voltage/temperature** 字段
- 理解 Foundry 为何提供 **多套 .lib** 文件
- 能回答 PVT 相关面试题

---

## 1. PVT 是什么？

**PVT** = **P**rocess + **V**oltage + **T**emperature（工艺 + 电压 + 温度）

芯片造出来以后，每颗 die 的晶体管速度不会完全一样；工作时供电电压和环境温度也会变。**PVT 描述的就是这三类变化**——它们直接决定：

- 标准单元 **delay 快慢**
- **Setup / Hold** 裕量够不够
- **功耗、漏电** 高低

```
同一颗 NAND 门：
  典型条件（TT + 标称 Vdd + 25°C）→ delay = 0.05ns
  慢角（SS + 低 Vdd + 125°C）    → delay = 0.08ns  ← Setup 最怕这个
  快角（FF + 高 Vdd + -40°C）    → delay = 0.03ns  ← Hold 最怕这个
```

**后端为什么要学 PVT？** STA 签核必须在 **最坏 corner** 下证明时序仍满足——不能只在一个「舒服」条件下算 timing。

---

## 2. 英文基础概念速查

### 2.1 PVT 三个词

| 英文 | 中文 | 人话 |
|------|------|------|
| **Process** | 工艺 | 流片制造带来的晶体管参数偏差（快慢） |
| **Voltage** | 电压 | 供电 VDD 相对标称值的高低（如 ±10%） |
| **Temperature** | 温度 | 芯片结温（如 -40°C ~ 125°C） |

### 2.2 Process 相关

| 英文 | 中文 | 说明 |
|------|------|------|
| **Corner** | 角 / 工艺角 | P、V、T 组合下的极端或典型工作点 |
| **Process Corner** | 工艺角 | 仅指 Process（P）维度的快慢组合 |
| **Typical** | 典型 | 工艺参数居中，大多数合格芯片落在此附近 |
| **Slow** | 慢 | 晶体管开关慢（沟道偏长、氧化层偏厚等制造偏差） |
| **Fast** | 快 | 晶体管开关快 |
| **NMOS / PMOS** | N 沟道 / P 沟道 MOS | 数字门里两种互补晶体管，工艺偏差可独立变化 |
| **Qualified chips** | 合格芯片 | 通过测试、工艺参数落在规格范围内的芯片 |

### 2.3 Corner 五字母缩写（Process 维）

| 缩写 | 全称 | 中文 | 含义 |
|------|------|------|------|
| **TT** | Typical-Typical | 典型-典型 | NMOS 典型 + PMOS 典型 |
| **SS** | Slow-Slow | 慢-慢 | NMOS 慢 + PMOS 慢 → **整体最慢** |
| **FF** | Fast-Fast | 快-快 | NMOS 快 + PMOS 快 → **整体最快** |
| **FS** | Fast-Slow | 快-慢 | NMOS 快 + PMOS 慢 |
| **SF** | Slow-Fast | 慢-快 | NMOS 慢 + PMOS 快 |

> 第一个字母对应 **NMOS**，第二个对应 **PMOS**（业界常见记法）。

### 2.4 Voltage / Temperature 相关

| 英文 | 中文 | 说明 |
|------|------|------|
| **Vdd** / **VDD** | 电源电压 | 芯片核心供电，如 0.9V、1.0V |
| **Nominal Vdd** | 标称电压 | 设计目标电压，如 1.0V |
| **Vdd +10% / -10%** | 电压容差 | 供电在标称值上下浮动（IR Drop、LDO 精度等） |
| **Junction Temperature** | 结温 | 芯片内部实际工作温度 |
| **Room Temperature** | 室温 | 通常指 25°C |

### 2.5 V/T Corner 缩写（TSMC 风格）

| 缩写 | 全称 | 中文 | 典型条件 |
|------|------|------|----------|
| **BC** | Best Case | 最好情况（最快） | 高 Vdd + 低温 |
| **WC** | Worst Case | 最坏情况（最慢） | 低 Vdd + 高温 |
| **TC** | Typical Case | 典型情况 | 标称 Vdd + 25°C |
| **LT** | Low Temperature | 低温角 | 高 Vdd + 极低温（如 -40°C） |
| **WCL** | Worst Case Low temperature | 最坏低温 | 低 Vdd + 极低温 |
| **ML** | Max Leakage | 最大漏电 | 高 Vdd + 高温（漏电最大） |

> 各 Foundry 命名略有差异，**以该工艺 Signoff 文档为准**。上图来自 TSMC 培训材料。

### 2.6 STA 相关

| 英文 | 中文 | 说明 |
|------|------|------|
| **Setup** | 建立时间 | 数据须在捕获时钟沿**之前**稳定足够久 |
| **Hold** | 保持时间 | 数据须在捕获时钟沿**之后**保持足够久 |
| **Signoff** | 签核 | Tape-out 前最终必须通过的分析 |
| **Multi-corner STA** | 多角时序分析 | 在多个 PVT corner 下分别跑 STA |
| **OCV** | On-Chip Variation | 片内偏差，同一 die 上不同单元也有快慢差 |

---

## 3. Process Corner 详解（图 1）

![Process Corner 示意图：NMOS/PMOS 工艺范围与 TT、SS、FF、FS、SF 五个角](./assets/pvt-process-corner-diagram.png)

### 3.1 怎么读这张图？

| 轴 | 含义 |
|----|------|
| **纵轴** | NMOS 工艺范围：slow（慢）→ typical（典型）→ fast（快） |
| **横轴** | PMOS 工艺范围：slow → typical → fast |
| **矩形区域** | **合格芯片的工艺波动范围** — 通过测试的 die，其 NMOS/PMOS 速度落在此框内 |

制造不可能让每颗晶体管完全一致。Foundry 规定：只要落在这个范围内，就是 **合格品（Qualified chips）**。

### 3.2 五个 Process Corner

```
                    PMOS fast
                        ↑
           FS          │          FF
      (NMOS快,PMOS慢)  │    (NMOS快,PMOS快)
                        │
    PMOS slow ───────── TT ─────────→ PMOS fast
                        │
           SS          │          SF
      (NMOS慢,PMOS慢)  │    (NMOS慢,PMOS快)
                        ↓
                    PMOS slow
```

| Corner | NMOS | PMOS | 速度 | 典型用途 |
|--------|------|------|------|----------|
| **TT** | Typical | Typical | 中等 | 参考、典型功耗/性能评估 |
| **SS** | Slow | Slow | **最慢** | **Setup 签核**（路径 delay 最大） |
| **FF** | Fast | Fast | **最快** | **Hold 签核**（路径 delay 最小） |
| **FS** | Fast | Slow | 混合 | 某些路径的额外检查 |
| **SF** | Slow | Fast | 混合 | 某些路径的额外检查 |

### 3.3 为什么 SS 最慢、FF 最快？

CMOS 门的速度取决于 NMOS 和 PMOS 谁更「拖后腿」：

- **SS**：两个都慢 → 上拉下拉都弱 → **整体最慢**
- **FF**：两个都快 → **整体最快**
- **FS / SF**：一快一慢 → 介于中间，某些门（NAND vs NOR）可能对某一角更敏感

---

## 4. V/T Corner 详解（图 2）

![PVT Corner Abbreviations：Vdd 与 Temperature 组合的 BC、WC、TC、LT、WCL、ML](./assets/pvt-corner-abbreviations-tsmc.png)

### 4.1 怎么读这张图？

| 轴 | 含义 |
|----|------|
| **纵轴** | Vdd：从 Vdd-10%（低）→ 标称 Vdd → Vdd+10%（高） |
| **横轴** | Temperature：从 -40°C → 0°C → 25°C → 125°C |

Process（P）不画在这张图上，但每个 V/T 点都会 **叠加** 一个 Process 角（如 SS 或 FF），形成完整的 **PVT corner**。

### 4.2 六个 V/T Corner 位置

| Corner | Vdd | 温度 | 直觉 |
|--------|-----|------|------|
| **BC**（Best Case） | +10% | 0°C | 电压高、温度低 → 晶体管**最快** |
| **WC**（Worst Case） | -10% | 125°C | 电压低、温度高 → 晶体管**最慢** |
| **TC**（Typical Case） | 标称 | 25°C | 日常参考工作点 |
| **LT**（Low Temperature） | +10% | -40°C | 极低温 + 高电压 → 极快，**Hold 重点** |
| **WCL**（Worst Case Low） | -10% | -40°C | 低电压 + 极低温 → 先进工艺可能存在的**温度反转**区域 |
| **ML**（Max Leakage） | +10% | 125°C | 高电压 + 高温 → **漏电最大** |

### 4.3 温度对速度的影响（经典 vs 先进工艺）

| 温度 | 经典工艺直觉 | 先进工艺（如 FinFET）注意 |
|------|-------------|-------------------------|
| **高温 125°C** | 迁移率降低 → **变慢** | 仍偏慢，Setup 关键 |
| **低温 -40°C** | 迁移率升高 → **变快** | 可能出现 **Temperature Inversion（温度反转）**：某些 cell 在低温反而变慢 → 需 **WCL** 角 |

这就是为什么 Signoff 不只查 WC，有时还要查 **LT、WCL**。

---

## 5. P + V + T 如何组合成完整 Corner？

实际 Signoff 的 corner 名 = **Process + Voltage + Temperature** 三者组合：

```
示例（各厂命名格式不同）：
  ss_0p81v_125c     → SS 工艺 + Vdd-10% + 125°C   → Setup 最坏
  ff_0p99v_m40c     → FF 工艺 + Vdd+10% + -40°C   → Hold 最坏
  tt_0p9v_25c       → TT 工艺 + 标称 Vdd + 25°C  → 典型参考
```

Foundry 会提供一张 **Signoff Corner List**，规定 Tape-out 前必须在哪些 corner 下通过 STA、PI、EM 等。

```mermaid
flowchart TB
    P["Process<br/>TT / SS / FF / FS / SF"]
    V["Voltage<br/>Vdd ±10%"]
    T["Temperature<br/>-40°C ~ 125°C"]
    C["完整 PVT Corner"]
    LIB["对应 .lib 文件"]
    STA["Multi-corner STA"]

    P --> C
    V --> C
    T --> C
    C --> LIB
    LIB --> STA
```

---

## 6. 为什么 delay 最大时，STA 要查 Setup？（深入）

> 你常听到的组合：**SS 工艺 + Temperature 最大 + Voltage 最小** → 路径 **delay 最大** → **Setup 签核** 用这个 corner。  
> 本节用「人话 + 公式 + 签核逻辑」把原因讲透。Setup/Hold 公式基础见 [39 - Setup 与 Hold 入门](./39-setup-hold-入门.md)。

### 6.1 Setup 到底在检查什么？

Setup（建立时间）问的是一句话：

> **数据能不能在 Capture FF 的采样沿到来之前，稳定到达？**

一条典型时序路径：

```
Launch FF ──→ [CLK→Q + 组合逻辑 + 连线] ──→ Capture FF 的 D 端
     │                                              ↑
  Launch 沿                                    Latch 沿（下一个时钟沿）
```

STA 用 **Slack（余量）** 判断：

```
Arrival Time  = Launch 时钟到达 + CLK→Q + 数据路径 delay
Required Time = Capture 时钟到达 + T_period − T_setup

Setup Slack = Required Time − Arrival Time
```

- **Slack > 0** ✅ 满足时序，芯片能跑目标频率  
- **Slack < 0** ❌ Setup 违例，这条路径「来不及」

**Setup 的本质：怕数据「到得太晚」。**

---

### 6.2 为什么 delay 越大，Setup 越难满足？

把 Setup 想成一场赛跑：

| 角色 | 谁 | 干什么 |
|------|-----|--------|
| **选手** | 数据 | 从 Launch FF 出发，经组合逻辑跑到 Capture FF |
| **终点线** | Latch 沿 | 采样沿到来前必须到达 |
| **跑道长度** | 数据路径 delay | CLK→Q + 门延迟 + 连线延迟 |

**delay 越大 → 数据跑得越慢 → 越容易赶不上终点 → Setup Slack 越小 → 越容易违例。**

反过来，delay 越小，数据越早到达，Setup 只会更宽松。

所以 STA 签核要选 **「整条路径 delay 最大」** 的条件来查 Setup：

```
若在「最慢、最倒霉」的情况下 Setup 仍满足
→ 在更快、更正常的 corner 下，delay 更短，Setup 一定更安全
→ 芯片在全部合格工作条件下都能跑目标频率
```

这就是 **Worst-Case Analysis（最坏情况分析）** 的思想。

---

### 6.3 SS + 高温 + 低电压：为什么 delay 最大？

完整 PVT corner = **Process + Voltage + Temperature** 三者叠加。你提到的条件对应 **最慢工作点（WC 方向）**：

| 因素 | 典型 Signoff 值 | 对晶体管/电路的影响 | delay 趋势 |
|------|------------------|---------------------|------------|
| **Process** | **SS**（NMOS 慢 + PMOS 慢） | 驱动能力最弱，门开关最慢 | ↑ 变大 |
| **Voltage** | **min**（如 Vdd−10%） | 电流减小，充放电变慢 | ↑ 变大 |
| **Temperature** | **max**（如 125°C） | 经典工艺下迁移率降低 | ↑ 变大 |

三者 **同向叠加** → cell delay、slew、连线 RC 都偏大 → **路径 delay 达到最大**。

```
示例（同一 NAND 门，数值仅作直觉）：
  TT + 标称 Vdd + 25°C   →  delay = 0.05 ns
  SS + 低 Vdd + 125°C    →  delay = 0.08 ns  ← Setup 签核用这个
  FF + 高 Vdd + −40°C    →  delay = 0.03 ns  ← Hold 签核用这个
```

**命名对应关系（别混）：**

| 说法 | 含义 |
|------|------|
| **SS** | Process 维度的「双慢」工艺角 |
| **WC**（Worst Case） | V/T 维度的「低电压 + 高温」 |
| **Setup 签核 corner** | 通常是 **SS + WC**，如 `ss_0p81v_125c` |

---

### 6.4 「时钟路径也变慢了，为什么还要查慢角？」

常见疑问：慢角下 Launch/Capture **时钟路径** 也变慢，会不会和 data path 变慢「抵消」？

**不会简单抵消，原因如下：**

1. **Lib 是成套标定的**  
   每个 corner 的 `.lib` 里，cell delay、setup/hold 约束、transition 表都是在该 PVT 下仿真/实测得到的。STA 用 **同一 corner 的完整模型** 一起算，不是只改 data path。

2. **Setup 的瓶颈通常在数据路径**  
   典型路径里组合逻辑级数多，**Tdata（数据 path delay）** 占大头。慢角下数据 path 拉长最明显，是 Setup 违例的主因。

3. **Clock skew 与 path 长度不同**  
   Launch/Capture 时钟树路径长度、缓冲器级数不同，skew 在慢角下的变化 **不等于** data path delay 的同比例变化。

4. **签核要证明的是「芯片在最慢条件下仍达标」**  
   即使某些 corner 下 slack 看起来「差不多」，Signoff 必须在 Foundry 规定的 **最慢 corner** 下 WNS ≥ 0，才能 tape-out。

**工程结论：** 不在 TT（典型角）上赌 Setup，而在 **SS + min V + max T** 上签核。

---

### 6.5 Setup 与 Hold：为什么查相反的 corner？

| 检查 | 签核 corner | delay 大小 | 怕什么 | 一句话 |
|------|-------------|------------|--------|--------|
| **Setup** | **最慢**（SS + 低 V + 高温） | **最大** | 数据**太晚**到 | 「来得及吗？」 |
| **Hold** | **最快**（FF + 高 V + 低温） | **最小** | 数据**太早**到 | 「会不会被下一拍冲掉？」 |

**Hold 的直觉：**

```
Latch 沿 ──→ [Th 窗口] ──→ 下一拍数据到达
```

delay **最小** → 下一拍数据**来得特别早** → 可能在 hold 窗口内就变化 → Hold 违例。  
Hold **与时钟频率无关**（降频救不了 Hold），所以要在 **最快 corner** 签核。

```
Setup 思维：「芯片最慢的时候，数据还能不能及时赶到？」
Hold  思维：「芯片最快的时候，旧数据会不会被新数据太早冲掉？」
```

---

### 6.6 与 Setup 公式的联系（进阶）

[39 篇](./39-setup-hold-入门.md) 中的 Setup 关系（简化）：

```
Tsetup_slack = Tc + Tdelta − T1 − Ts（要求）

T1 = Tco + Tdata   ← 数据路径总 delay
```

| PVT 变化 | 对 Setup 的影响 |
|----------|-----------------|
| 进入 **慢角** | T1 ↑、Tco ↑、Tdata ↑ → slack ↓ → **Setup 变紧** |
| 进入 **快角** | T1 ↓ → slack ↑ → Setup 变松（但 Hold 变紧） |
| **降频**（Tc ↑） | Setup slack ↑ → 只救 Setup，不救 Hold |

因此：**Setup 决定最高工作频率 Fmax**，必须在 delay 最大的 corner 证明 `Tsetup_slack ≥ 0`。

---

### 6.7 签核 Corner 速查

| 检查类型 | 要找什么 corner？ | 为什么 |
|----------|------------------|--------|
| **Setup** | **最慢**（SS + 低 Vdd + 高温，WC 方向） | 路径 delay **最大**，数据最晚到达 |
| **Hold** | **最快**（FF + 高 Vdd + 低温，BC/LT 方向） | 路径 delay **最小**，数据最早变化 |
| **Leakage** | **ML** 或高温高电压角 | 漏电最大，评估功耗上限 |

详见 [39 - Setup 与 Hold 入门](./39-setup-hold-入门.md)、[22 - STA 检查类型](./22-sta-checks-入门.md)。

---

## 7. Operating Conditions 与 STA 分析

**Operating Conditions（工作条件，常缩写 OC）** 是 Liberty 库和 STA 工具用来描述 **「当前时序计算在什么 PVT 环境下进行」** 的一组参数。  
可以把它理解成：**给 STA 告诉「现在芯片是在什么温度、什么电压、什么工艺偏差下工作」**。

### 7.1 Operating Conditions 是什么？

| 英文 | 中文 | 含义 |
|------|------|------|
| **Operating Conditions** | 工作条件 | 一次 STA 计算所采用的 P、V、T 组合 |
| **Process** | 工艺偏差 | 相对典型工艺的缩放因子（1.0 = 典型） |
| **Voltage** | 工作电压 | 当前计算用的 Vdd（如 0.81V、0.9V） |
| **Temperature** | 工作温度 | 当前计算用的结温（如 25°C、125°C） |

**PVT corner** 是 Foundry 规定的 **签核场景**；**Operating Conditions** 是 `.lib` 和 STA 工具里的 **具体数值载体**。  
通常：**一个 corner 对应一套 `.lib`，库里定义一组 operating_conditions**。

```
PVT Corner（签核场景）          Operating Conditions（库内/脚本里的数值）
─────────────────────          ─────────────────────────────────────
ss_0p81v_125c          →       process=慢, voltage=0.81V, temp=125°C
ff_0p99v_m40c          →       process=快, voltage=0.99V, temp=−40°C
tt_0p9v_25c            →       process=典型, voltage=0.9V, temp=25°C
```

---

### 7.2 `.lib` 里的 Operating Conditions

Foundry 提供的 Liberty 文件头部会声明 **nominal（标称）** 工作条件，并可能包含多个 **operating_conditions** 块：

```text title="Liberty 中的工作条件（教学简化）"
library (ss_0p81v_125c) {
  delay_model : table_lookup;

  /* 该 .lib 文件所表征的标称 PVT */
  nom_process     : 1.0;
  nom_voltage     : 0.81;
  nom_temperature : 125.0;

  operating_conditions (WC) {
    process     : 1.0;
    voltage     : 0.81;
    temperature : 125.0;
  }

  /* 该 corner 下每个 cell 的 delay / setup / hold 查表 ... */
  cell (INV_X1) { ... }
}
```

| 字段 | 含义 |
|------|------|
| `nom_process` | 该库对应的工艺缩放（慢角库通常 process > 1 或按 foundry 定义） |
| `nom_voltage` | 该库标称电压 |
| `nom_temperature` | 该库标称温度 |
| `operating_conditions (...)` | 命名的工作条件组，供 STA 引用 |

**要点：** 不同 corner 的 `.lib` 里，**同名字单元**（如 `INV_X1`）的 delay 表 **数值不同** —— STA 换 corner = 换 `.lib` = 换整套 delay/setup/hold。

详见 [notes/Liberty 库 §4](./notes/01-lib-library-guide.md)、[11 - Cell Delay §8](./11-cell-delay-and-input-transition.md#8-corner-与延迟变化)。

---

### 7.2.1 课件图：`library (smic13_tt)` 头部逐行解读

![Liberty 库头部：smic13_tt 的单位、阈值与 nom PVT](./assets/liberty-library-header-smic13-tt-slide.png)

课件给出一段真实的 **Liberty（`.lib`）文件头部**。这是 STA 读库时最先遇到的「全局规则」——后面每个 cell 的 delay 查表，都建立在下面这些定义之上。

**完整片段（与课件一致）：**

```text title="Liberty 库头部 — smic13_tt（SMIC 0.13µm 典型角）"
library ( smic13_tt ) {
  delay_model : table_lookup ;
  time_unit : "1ns" ;
  voltage_unit : "1V" ;
  current_unit : "1uA" ;
  pulling_resistance_unit : "1kohm" ;
  leakage_power_unit : "1nW" ;
  capacitive_load_unit ( 1,pf ) ;
  slew_lower_threshold_pct_fall : 10.00 ;
  slew_upper_threshold_pct_fall : 90.00 ;
  slew_lower_threshold_pct_rise : 10.00 ;
  slew_upper_threshold_pct_rise : 90.00 ;
  input_threshold_pct_fall : 50.00 ;
  input_threshold_pct_rise : 50.00 ;
  output_threshold_pct_fall : 50.00 ;
  output_threshold_pct_rise : 50.00 ;
  nom_process : 1 ;
  nom_voltage : 1.2 ;
  nom_temperature : 25 ;
  /* 后续：lu_table_template、cell (...) ... */
}
```

#### ① 库名：`library ( smic13_tt )`

| 部分 | 含义 |
|------|------|
| `smic13` | SMIC（中芯国际）**0.13 µm** 工艺 |
| `_tt` | **Typical-Typical** 工艺角（NMOS 典型 + PMOS 典型） |

**人话：** 这是一套 **典型 corner** 的标准单元时序库。若换成慢角签核，文件名/库名会变成类似 `smic13_ss`，且 `nom_voltage`、`nom_temperature` 会变为低 V、高温。

#### ② 延迟模型：`delay_model : table_lookup`

| 值 | 含义 |
|----|------|
| `table_lookup` | **NLDM**（Non-Linear Delay Model）：用二维查表（input slew × output load）得到 cell delay |

STA 不在这份文件里跑 SPICE，而是 **查表 + 插值**。先进节点还可能有 `ccs`（Composite Current Source）模型，见 [40 - 延迟计算模型](./40-delay-calculation-models-入门.md)。

#### ③ 物理单位（Units）

| 字段 | 单位 | STA 用途 |
|------|------|----------|
| `time_unit : "1ns"` | 纳秒 | 所有 delay、slew、setup/hold **数值的单位** |
| `voltage_unit : "1V"` | 伏特 | 电压相关参数 |
| `current_unit : "1uA"` | 微安 | 电流、功耗计算 |
| `pulling_resistance_unit : "1kohm"` | 千欧 | 上/下拉电阻建模 |
| `leakage_power_unit : "1nW"` | 纳瓦 | 漏电功耗 |
| `capacitive_load_unit ( 1,pf )` | 皮法 | pin 电容、output load 的单位 |

**人话：** 读 `.lib` 里 `cell_rise` 表若看到 `0.05`，在本库中表示 **0.05 ns**，不是 ps 或 µs。

#### ④ 阈值定义（Threshold）—— delay / slew 怎么量？

STA 必须统一「从哪到哪算 delay」。Liberty 用 **电源电压的百分比** 定义测量点：

**Slew（转换时间 / Transition）—— 10% ↔ 90%**

| 字段 | 值 | 含义 |
|------|-----|------|
| `slew_lower_threshold_pct_rise/fall` | **10.00** | 上升/下降沿：**10% Vdd** 处为起点 |
| `slew_upper_threshold_pct_rise/fall` | **90.00** | 上升/下降沿：**90% Vdd** 处为终点 |

```
Slew（本库定义）= 信号从 10% Vdd 变到 90% Vdd 所花的时间

     Vdd ─────────────┐
                      │╲
   90% ─ ─ ─ ─ ─ ─ ─ ─│─╲──  ← slew 终点
                      │  ╲
   50% ─ ─ ─ ─ ─ ─ ─ ─│───╲─  ← delay 测量点（见下）
                      │    ╲
   10% ─ ─ ─ ─ ─ ─ ─ ─│─────╲ ← slew 起点
                      └────────→ time
```

**Cell Delay（传播延迟）—— 50% ↔ 50%**

| 字段 | 值 | 含义 |
|------|-----|------|
| `input_threshold_pct_rise/fall` | **50.00** | 输入 pin：到 **50% Vdd** 的时刻算「输入到达」 |
| `output_threshold_pct_rise/fall` | **50.00** | 输出 pin：到 **50% Vdd** 的时刻算「输出到达」 |

**人话：**

- **Cell delay** = 输入到达 50% Vdd → 输出到达 50% Vdd 的时间差  
- **Slew** = 10% Vdd → 90% Vdd 的时间（本库标准）

上一级输出的 **slew** + 这一级的 **load** → 查 delay 表 → 得到本 cell delay → 累加成路径 delay。详见 [51 - 后端术语 §10](./51-backend-glossary-入门.md#10-延迟与时序分析基础)、[11 - Cell Delay](./11-cell-delay-and-input-transition.md)。

> 不同 Foundry/库的阈值可能是 20/80 或 30/70，**必须以当前 `.lib` 头部定义为准**，否则跨库对比 delay 会失真。

#### ⑤ 标称工作条件（Nominal PVT）—— Operating Conditions 的核心

| 字段 | 课件值 | 含义 |
|------|--------|------|
| `nom_process : 1` | 1 | **典型工艺**（process 缩放因子 = 1，即 TT 角） |
| `nom_voltage : 1.2` | 1.2 V | 该库 characterized 时的 **标称供电电压** |
| `nom_temperature : 25` | 25°C | 该库 characterized 时的 **标称结温** |

这三行就是本 `.lib` 文件所代表的 **Operating Conditions（工作条件）**：

```
smic13_tt  = SMIC 0.13µm + TT 工艺 + 1.2V + 25°C
```

**与 PVT Corner 的对应：**

| 库名后缀 | nom_process | nom_voltage | nom_temperature | 典型用途 |
|----------|-------------|-------------|-----------------|----------|
| `_tt`（本图） | 1 | 1.2 V | 25°C | 典型参考、综合优化 |
| `_ss` | 慢 | 更低（如 1.08V） | 更高（如 125°C） | **Setup 签核** |
| `_ff` | 快 | 更高（如 1.32V） | 更低（如 −40°C） | **Hold 签核** |

**人话：** 课件这张图的库是 **典型角 TT**。同工艺还会另有 `smic13_ss.lib`、`smic13_ff.lib`，头部 `nom_*` 不同，里面每个门的 delay 表数值也不同。STA 做 Multi-corner 分析时 **换库 = 换整套 PVT 环境**。

#### ⑥ 头部字段与 STA 的关系（总览）

```
.lib 头部
  ├── delay_model     → 用什么方式算 delay（查表 / CCS）
  ├── *_unit          → 数值单位（ns、V、pf…）
  ├── slew_*_threshold → 怎么量 transition（10%→90%）
  ├── input/output_threshold → 怎么量 cell delay（50%→50%）
  └── nom_process / nom_voltage / nom_temperature
                        → 本库对应的 Operating Conditions（PVT）
                              ↓
                    PrimeTime / DC 读库后按此环境查 delay 表
                              ↓
                    累加得到路径 Arrival Time → 算 Setup/Hold Slack
```

| 你在 STA 里看到的 | 来自 `.lib` 头部的哪里 |
|-------------------|------------------------|
| 报告里的 `Operating Condition: …` | `nom_*` 或 `operating_conditions (...)` 块 |
| `transition` / `slew` 数值 | 按 10%/90% 阈值定义测量 |
| `incr` cell delay | 按 50%/50% 阈值 + delay 表 |
| corner 切换 | 换 `.lib`（`nom_voltage/temperature` 变） |

---

### 7.3 STA 里如何设置 Operating Conditions

综合（DC）和签核（PrimeTime）通过 Tcl 命令指定当前分析的工作条件：

```tcl
# 读入对应 corner 的库
read_liberty ss_0p81v_125c.lib

# 设置当前 operating condition（名称需与 .lib 内定义一致）
set_operating_conditions -max WC -min WC
# 或直接指定 PVT 数值（部分流程）
# set_operating_conditions -max_library ss_0p81v_125c -max WC ...
```

| 命令/概念 | 作用 |
|-----------|------|
| `read_liberty` / `set link_path` | 加载对应 corner 的时序库 |
| `set_operating_conditions -max` | 指定 **Setup（max path）** 分析用的 OC |
| `set_operating_conditions -min` | 指定 **Hold（min path）** 分析用的 OC |
| `-max` / `-min` | STA 对 setup 用 max delay 角、对 hold 用 min delay 角 |

**常见 Signoff 配置：**

```tcl
# Setup 用慢角库 + 慢 OC
set_operating_conditions -max ss_wc -max_library slow.lib

# Hold 用快角库 + 快 OC
set_operating_conditions -min ff_bc -min_library fast.lib
```

各 Foundry 脚本模板不同，**以 Signoff Corner List 为准**。

---

### 7.4 Multi-Corner STA：Operating Conditions 如何参与分析

Signoff 不是只跑一个 corner，而是 **Multi-corner STA** —— 在 Foundry 规定的多个 OC 下分别计算时序：

```mermaid
flowchart LR
    NET["网表 + SDC + SPEF"]
    LIB_SS["ss_0p81v_125c.lib<br/>OC: WC"]
    LIB_FF["ff_0p99v_m40c.lib<br/>OC: BC"]
    LIB_TT["tt_0p9v_25c.lib<br/>OC: TC"]
    PT["PrimeTime STA"]
    RPT["各 corner 的<br/>Setup/Hold 报告"]

    NET --> PT
    LIB_SS --> PT
    LIB_FF --> PT
    LIB_TT --> PT
    PT --> RPT
```

| 阶段 | Operating Conditions 用法 |
|------|---------------------------|
| **综合（DC）** | 典型 OC 优化 + 部分慢角验证 |
| **Pre-route STA** | 典型 + 慢角预估 slack |
| **Post-route Signoff** | **全部** required corners，逐 corner 加载对应 `.lib` + OC |
| **ECO** | 在 **违例 corner** 下修 timing，不能只在 TT 修完就 signoff |

**Signoff 输入公式：**

```
Post-route Signoff STA
  = 网表 + SDC + SPEF
  + 各 corner 的 .lib（含对应 Operating Conditions）
  + OCV/POCV 等 Foundry 策略（可选）
```

详见 [21 - STA 输入文件](./21-sta-input-files-入门.md)、20 - Signoff 入门。

---

### 7.5 不同 STA 检查与 Operating Conditions 的对应

| STA 检查 | Path Type | 用的 OC 方向 | 典型 corner 示例 |
|----------|-----------|--------------|------------------|
| **Setup** | max | 最慢（delay 最大） | SS + min V + max T |
| **Hold** | min | 最快（delay 最小） | FF + max V + min T |
| **Recovery / Removal** | max / min | 依复位路径而定 | 常随 setup/hold 角 |
| **Clock Gating Setup** | max | 慢角 | 同 Setup |
| **Clock Gating Hold** | min | 快角 | 同 Hold |
| **Leakage 评估** | — | 高温高电压 | ML 角 |

PrimeTime 报告里会标明当前 **Operating Condition** 和 **Corner**，读 report 时务必确认：

```
Operating Conditions: WC
Process: 1.00  Voltage: 0.81  Temperature: 125.00
Path Type: max (setup)
```

---

### 7.6 Operating Conditions 与 OCV / SPEF / IR Drop 的关系

Operating Conditions 解决的是 **「全局 PVT corner」**；Signoff 还会叠加其他因素：

| 机制 | 与 OC 的关系 | 作用 |
|------|--------------|------|
| **SPEF** | 与 OC **独立** | 提供 **连线 RC**，算 wire delay（Post-route 必须） |
| **OCV / AOCV / POCV** | 在 OC 基础上 **加 margin** | 模拟同 die 内 cell 之间的快慢差异 |
| **CPPR / CRPR** | 与 OC 配合 | 移除时钟路径上的过度悲观 |
| **IR Drop** | 使局部 **实际 Vdd 低于 OC 设定** | 等效更「慢」，可能需额外 corner 或 derate |

```
完整 Arrival Time 计算 ≈
  Operating Conditions（选哪套 .lib delay 表）
  + SPEF（wire delay）
  + OCV derate（片内偏差 margin）
  − CPPR（时钟悲观移除，若启用）
```

详见 [49 - OCV 入门](./49-ocv-入门.md)、[46 - IR Drop 入门](./46-ir-drop-入门.md)、[50 - CRPR 入门](./50-crpr-入门.md)。

---

### 7.7 从 Data Setup 到 Signoff：OC 在流程中的位置

```
① Foundry 发布
   ├── ss_0p81v_125c.lib  （含 OC: WC）
   ├── ff_0p99v_m40c.lib  （含 OC: BC）
   └── Signoff Corner List（规定必须跑哪些 OC）

② 后端 Data Setup
   ├── 加载全部 required .lib
   └── 配置 set_operating_conditions -max / -min

③ 综合 / P&R / CTS / Route

④ StarRC 提取 SPEF

⑤ PrimeTime Multi-corner STA
   ├── corner 1: ss + WC → Setup 报告
   ├── corner 2: ff + BC → Hold 报告
   └── ... 全部 corner WNS/TNS 达标 → Signoff 通过
```

| 角色 | 与 OC 相关的职责 |
|------|------------------|
| **Foundry** | 提供各 corner 的 `.lib` 和 Signoff 规范 |
| **后端工程师** | Data Setup 配对库、跑全 corner STA、在违例 corner ECO |
| **PrimeTime/DC** | 按 OC 查 delay 表，输出 slack 报告 |

---

### 7.8 Operating Conditions 常见误区

| 误区 | 正确理解 |
|------|----------|
| 「TT 过了就能 tape-out」 | Signoff 必须在 **全部 required corners**（含 SS/WC、FF/BC 等）通过 |
| 「换 OC 只影响 cell，不影响 setup 要求」 | `.lib` 里 **delay 和 setup/hold 约束** 都随 corner 变化 |
| 「Operating Conditions = PVT corner 名字」 | Corner 是场景名；OC 是库/脚本里的 **P、V、T 数值**（通常一一对应） |
| 「Pre-route 不用管 OC」 | 迭代阶段也应按目标 corner 预估，否则 signoff 阶段大量返工 |
| 「电压低只影响功耗」 | **低 Vdd 显著增大 delay**，是 Setup 签核关键 |

---

## 8. 与 .lib 和后端流程的关系

### 8.1 多套 .lib

每个 PVT corner 对应一套 **Liberty 时序库**（`.lib`）：

| 文件示例 | 内容 |
|----------|------|
| `ss_0p81v_125c.lib` | 慢角下每个 cell 的 delay、slew、setup/hold |
| `ff_0p99v_m40c.lib` | 快角下的时序参数 |
| `tt_0p9v_25c.lib` | 典型角参考 |

**同一单元、同一输入条件，不同 corner 的 delay 不同** — STA 工具按 corner 选对应 `.lib` 查表。详见 [11 - Cell Delay §8](./11-cell-delay-and-input-transition.md#8-corner-与延迟变化)、[notes/Liberty 库 §5](./notes/01-lib-library-guide.md)。

### 8.2 流程中的 Multi-corner STA

| 阶段 | 用什么 corner |
|------|--------------|
| **综合** | 通常典型角 + 部分慢角优化 |
| **Pre-route STA** | 典型 + 慢角预估 |
| **Post-route Signoff** | Foundry 规定的**全部** Signoff corners |
| **ECO** | 在违例 corner 下修 timing |

```
Signoff STA 输入：
  网表 + SDC + 多套 .lib（按 corner 切换）+ SPEF
```

详见 [21 - STA 输入文件](./21-sta-input-files-入门.md)、20 - Signoff 入门。

### 8.3 与 IR Drop 的交叉

实际芯片上 Vdd 并非恒定标称值 — **IR Drop** 会让局部 Vdd 更低，等效于更「慢」的电压 corner。见 [46 - IR Drop 入门](./46-ir-drop-入门.md)。

---

## 9. 后端工程师要做什么？

| 工作 | 与 PVT 的关系 |
|------|--------------|
| **读 Timing Report** | 看清当前是哪个 corner、WNS/TNS 多少 |
| **Signoff STA** | 跑完全部 required corners，setup 在慢角、hold 在快角 |
| **选 .lib** | Data Setup 时加载正确 corner 列表 |
| **ECO** | 修 timing 要在**违例 corner** 下验证，不能只在 TT 修 |
| **与前端沟通** | 频率目标是否在 SS/WC 下仍可达 |

---

## 10. 面试速答

**Q：`.lib` 头部的 nom_process、nom_voltage、nom_temperature 是什么？**

> 该库 characterized 时的标称 **Operating Conditions**（工艺、电压、温度）。例如课件 `smic13_tt` 表示 TT 工艺、1.2V、25°C。换 corner 要换对应 `.lib`，这些值和 delay 表一起变。

**Q：Liberty 里 slew 和 cell delay 怎么定义？**

> 由头部 threshold 字段规定。课件示例：slew = 10% Vdd 到 90% Vdd；cell delay = 输入 50% Vdd 到输出 50% Vdd。不同库可能用 20/80 等，以当前 `.lib` 为准。

**Q：Operating Conditions 是什么？和 PVT corner 什么关系？**

> Operating Conditions 是 `.lib` 和 STA 里描述当前 P、V、T 工作条件的参数（process、voltage、temperature）。一个 Signoff corner（如 ss_0p81v_125c）通常对应一套 `.lib` 和一组 OC。Multi-corner STA 就是逐 corner 加载对应库和 OC 分别算时序。

**Q：为什么 SS + 高温 + 低电压要查 Setup？**

> 这三者叠加使路径 delay 最大，数据最晚到达 Capture 端，Setup 最容易违例。在最慢 corner 签核通过，则所有更快 corner 下 Setup 更安全。

**Q：PVT 是什么？**

> Process（工艺偏差）、Voltage（供电电压）、Temperature（温度）。三者影响晶体管速度，进而影响 cell delay 和 setup/hold。

**Q：TT、SS、FF 分别是什么？**

> TT = NMOS/PMOS 都典型；SS = 都慢（最慢角）；FF = 都快（最快角）。还有 FS、SF 混合角。

**Q：Setup 和 Hold 分别查哪个 corner？**

> Setup 查最慢 corner（SS + 低 Vdd + 高温）；Hold 查最快 corner（FF + 高 Vdd + 低温）。

**Q：BC 和 WC 是什么？**

> Best Case / Worst Case，从电压和温度维度定义的快/慢工作点。BC 偏高电压低温；WC 偏低电压高温。

**Q：为什么 Foundry 提供多套 .lib？**

> 每个 PVT corner 下 cell 的 delay、约束不同，STA 需要对应 corner 的时序模型才能准确签核。

**Q：ML corner 干什么用？**

> Max Leakage，高电压高温下漏电最大，用于评估芯片最坏功耗/漏电。

**Q：合格芯片的工艺波动范围是什么意思？**

> 制造偏差导致每颗 die 的 NMOS/PMOS 速度不同，只要在 Foundry 规定的矩形范围内就是合格品；Corner 分析覆盖这个范围的极端点。

---

## 11. 自检清单

- [ ] 能说出 P、V、T 各代表什么
- [ ] 能解释 TT、SS、FF、FS、SF 的含义
- [ ] 能说出 BC、WC、TC、LT、WCL、ML 各指什么条件
- [ ] 能用「人话」解释：**delay 最大 → Setup 最难满足 → 查慢角**
- [ ] 能区分 Setup（怕晚到）与 Hold（怕早到）的签核 corner
- [ ] 能说出 `nom_process / nom_voltage / nom_temperature` 在 `.lib` 里的含义
- [ ] 能解释 slew 用 10%→90%、cell delay 用 50%→50% 测量（以库头定义为准）
- [ ] 知道 `set_operating_conditions -max/-min` 分别用于 Setup/Hold 分析
- [ ] 知道每个 corner 对应一套 `.lib`
- [ ] 知道 Signoff 要跑 Multi-corner STA
- [ ] 知道先进工艺可能有温度反转（WCL）
- [ ] 能区分 Process Corner 图与 V/T Corner 图

---

## 12. 延伸阅读

| 文档 | 说明 |
|------|------|
| [39 - Setup 与 Hold 入门 §12](./39-setup-hold-入门.md#12-pvt-corner-与-setuphold-签核) | Setup/Hold 公式与 PVT corner 的对应 |
| [39 - Setup 与 Hold 入门](./39-setup-hold-入门.md) | Setup Slack 公式、Launch/Latch 沿 |
| [21 - STA 输入文件 §6](./21-sta-input-files-入门.md#6-signoff-额外配置常在脚本里非单独文件) | Multi-corner、OCV 等 Signoff 配置 |
| [11 - Cell Delay §8](./11-cell-delay-and-input-transition.md#8-corner-与延迟变化) | Corner 与 delay 变化 |
| [49 - OCV 设计原理入门](./49-ocv-入门.md) | OCV/AOCV/POCV、CPPR 专题 |
| [48 - PVT §7.2.1](./48-pvt-入门.md#721-课件图library-smic13_tt-头部逐行解读) | `.lib` 头部：单位、阈值、nom PVT 逐行解读 |
| [notes/Liberty 库 §4](./notes/01-lib-library-guide.md) | library → cell → pin → timing 结构 |
| [31 - 后端文件 §6.3](./31-backend-file-formats-入门.md#63-corner工艺角) | Corner 与 .lib 速查 |
| [22 - STA 检查类型](./22-sta-checks-入门.md) | Setup/Hold/Recovery 等 |
| [46 - IR Drop 入门](./46-ir-drop-入门.md) | 实际 Vdd 低于标称 |
| 20 - Signoff 入门 | Signoff 全流程 |
| [43 - PMOS 与 CMOS](./43-pmos-cmos-入门.md) | NMOS/PMOS 基础 |

---

## 参考来源

- 吾爱IC社区 · IC后端训练营（第 29 期）· PVT 概念解析专题（2022-03-30）
- TSMC · PVT Corner Abbreviations 培训示意图
