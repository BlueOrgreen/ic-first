# Crosstalk 与 Noise（串扰与噪声）

> 日期：2026-07-25  
> 来源：学习问答整理

---

## 问题

给我讲讲 **crosstalk** 和 **noise**。

---

## 解答概要

在数字后端 / SI（Signal Integrity）语境里：

| 概念 | 中文 | 一句话 |
|------|------|--------|
| **Crosstalk** | 串扰 | 相邻信号线通过 **耦合电容（及互感）**「串台」，攻击线翻转时在受害线上感应出噪声或改变 delay |
| **Noise** | 噪声 | 受害线上不该有的电压扰动；串扰是数字 IC 里最常见的噪声来源之一 |

关系：

```
Aggressor（攻击线）翻转
        ↓ 耦合（Cc 等）
Victim（受害线）上出现 Noise bump / 延迟变化
        ↓
功能风险（误翻转）或 时序风险（setup/hold 变差）
```

**Crosstalk = 机制；Noise = 在受害线上看到的现象（之一）。**  
SI 分析常同时看：噪声是否超阈值、串扰对 delay 的影响（delta delay）。

---

## 1. Crosstalk（串扰）是什么

深亚微米后，线间距变小、线侧面变「高瘦」，**线间耦合电容 Cc** 相对地电容变大 → 并行布线时串扰明显。

```
        Metal N
   ═══════════════  Aggressor（攻击者，正在 0→1 或 1→0）
         ↕ Cc（耦合）
   ═══════════════  Victim（受害者，本应保持或按自己节奏翻）
        Metal N（同层相邻）或上下层
```

| 角色 | 含义 |
|------|------|
| **Aggressor** | 翻转「有劲」的那根线，把能量耦出去 |
| **Victim** | 被耦合影响的那根线 |

### 两类主要后果

| 类型 | 现象 | 风险 |
|------|------|------|
| **Noise（功能性）** | Victim 上出现电压尖峰 / 凹陷（noise bump） | 超过接收门阈值 → **逻辑误翻转** |
| **Delay 变化（时序性）** | 同向/反向翻转改变等效负载 | Victim delay 变快或变慢 → **setup/hold 违例** |

口诀：**串扰既可能「吵出噪声」，也可能「拖慢/加快时序」。**

---

## 2. Noise（噪声）是什么

**Noise** = 信号上叠加的、非理想的电压扰动。

数字后端常说的 noise，多数指 **SI noise**，尤其是：

| 来源 | 说明 |
|------|------|
| **Crosstalk noise** | 邻线耦合引起（本文重点） |
| 电源噪声 | IR Drop、同时开关噪声（SSN）等（属 PI，常分开谈） |
| 地弹等 | 封装/IO 相关 |

对 Victim 上的 **noise bump**：

```
理想：Victim 保持高/低电平
实际：被 Aggressor 耦合 → 出现尖峰
若 tip > 噪声容限 / 阈值窗口 → 功能 fail
```

STA / SI 工具会报 noise violation（如 bump 高度、宽度相对阈值）。

---

## 3. Crosstalk 与 Noise 的关系（怎么记）

| | Crosstalk | Noise |
|--|-----------|-------|
| 层级 | **耦合机制 / 分析类别** | **波形上的扰动结果** |
| 包含 | 噪声效应 + delay 效应 | 电压 bump/dip 等 |
| 口语 | 「有 crosstalk」 | 「noise 太大 / noise fail」 |

```
Crosstalk analysis
  ├── Noise analysis     → bump 会不会导致误翻转
  └── Timing with SI     → delta delay 后 setup/hold 还过不过
```

所以培训里常把 **SI / Crosstalk / Noise** 放在一起讲：Route 后、Signoff 前要收敛。

---

## 4. 什么时候严重

| 因素 | 为何加重串扰 |
|------|----------------|
| **长并行走线** | 耦合长度长，Cc 大 |
| **间距小、同层紧挨** | Cc 大 |
| **Aggressor 多、翻转猛** | 能量大（强驱动、快 slew） |
| **Victim 弱驱动 / 高阻** | 更容易被「带跑」 |
| **先进节点** | 线更密，SI 更关键 |

---

## 5. 后端怎么应对（手段直觉）

| 手段 | 作用 |
|------|------|
| **拉开间距 / 换层** | 减小 Cc |
| **插 shield（屏蔽线，常接 VSS/VDD）** | 隔开 aggressor 与 victim |
| **NDR（非默认线规）** | 关键线加宽、加倍间距 |
| **调整驱动 / buffer** | 增强 victim 或缓和 aggressor slew |
| **避免长并行** | 布线策略、层分配 |
| **SI-aware timing / 修复** | PT-SI、Innovus 等修 delta delay 与 noise |

相关：[DFM 与 SI](../2026_07_19/dfm-and-si.md)、[setAttribute shield](../2026_07_19/setattribute-shield-net.md)

---

## 6. 和流程的关系

```
Route
  ↓
SI / Crosstalk / Noise 分析（常与 post-route timing 一起）
  ↓
修线、shield、upsizing…
  ↓
Signoff：Timing（含 SI）+ Noise 达标
```

Placement 阶段 congestion 主要看绕不绕得通；**细致 crosstalk/noise 多在有真实金属寄生之后**（post-route / 正式 SPEF）。

---

## 7. 面试一句话

> **Crosstalk** 是邻线耦合导致的串扰机制；**Noise** 是受害线上看到的电压扰动。串扰既会造成功能噪声违例，也会改变 delay 影响 setup/hold。先进节点 Route 后必须做 SI 分析与修复。

---

## 延伸阅读

- [DFM 与 SI 详解](../2026_07_19/dfm-and-si.md)
- [Net Shielding / setAttribute shield](../2026_07_19/setattribute-shield-net.md)
- [47 - RC 模型入门](../../47-rc-model-入门.md)
- [27 - Power Integrity](../../27-power-integrity-入门.md)（电源噪声，与 SI 对照）
- [面试汇总 · Timing 分析](../../面试汇总/06-timing-analysis-problematic-paths.md)
