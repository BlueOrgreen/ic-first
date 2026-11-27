# 22 - 低功耗设计有哪些、Power Domain 是什么

> 面试向 · 配合 [51 - 术语速查](../51-backend-glossary-入门.md)、[ICG](../吾爱ic知识笔记/2026_07_13/icg-clock-gating.md)、[PnR 物理概念 · UPF↔PDN](./03-pnr-physical-concepts-die-to-stripe.md)

[← 面试汇总目录](./README.md) | [上一篇：高层走线](./21-high-layer-routing-pros-cons.md) | [下一篇：输入文件 / LEF / GDS](./23-input-lef-gds.md) | [返回文档索引](../README.md)

---

## 题目 / 常问题法

1. **低功耗的设计有哪些？**
2. **Power Domain 是什么？常见有哪些？**
3. **UPF 和物理 PDN 什么关系？跨域要注意什么？**

一句话答案（可背）：

> 低功耗：关时钟（ICG）、降漏电（Multi-Vt）、关电源（power gating）、多电压/DVFS，外加 ISO/level shifter。  
> **Power domain** = 同一供电策略的区域，常见 always-on、可关断、retention、不同电压/Memory/IO；UPF 描述逻辑，PDN 落地物理。

---

## 考查点

- 分清 **动态功耗** vs **静态漏电** 各自手段
- 能说出 **ICG / Multi-Vt / power gating / MSMV** 等关键词
- 知道 **Power Domain** 类型与跨域 **Isolation / Level shifter**
- 能把 **UPF** 和 **PDN（ring/stripe/rail）** 对应上

---

## 解答 1：常见低功耗设计手段

### A. 动态功耗（\(P \propto CV^2f\alpha\)）

| 手段 | 做什么 |
|------|--------|
| **Clock gating（ICG）** | 空闲时关时钟，少翻转（最常用） |
| **Operand isolation / 逻辑优化** | 少无效运算 |
| **Multi-Vt** | 非关键用 HVT 降漏电，关键 LVT（也偏静态） |
| **Sizing / 减电容** | downsize、缩短高翻转 net |
| **Memory / IO 策略** | 少访问、低功耗宏模式 |
| **DVFS** | 按负载降频降压 |

### B. 静态 / 漏电

| 手段 | 做什么 |
|------|--------|
| **Multi-Vt / 厚氧** | HVT 降 leakage |
| **Power gating（PSO）** | 整块断电，漏电≈0 |
| **Bias / body bias**（视工艺） | 调 Vt |

### C. 电压 / 电源架构（MSMV）

| 手段 | 做什么 |
|------|--------|
| **多电压域** | 不同模块不同 VDD |
| **Voltage scaling / DVFS** | 动态改电压频率 |
| **Level shifter** | 跨电压域信号电平转换 |
| **Isolation cell** | 关断域输出钳位，防浮空冲 always-on |

### D. 可关断与保持

| 手段 | 做什么 |
|------|--------|
| **Power Shut Off（PSO）** | 关电源开关（header/footer） |
| **SRPG / Retention** | 关电时用 retention flop 保状态 |
| **Always-on island** | 唤醒逻辑、时钟、部分控制常开 |

术语速查：[51 · MSMV / PSO / SRPG](../51-backend-glossary-入门.md#14-cdc-与低功耗)

---

## 解答 2：Power Domain 是什么

**Power Domain（电源域）** = 共享同一套 **供电意图** 的逻辑集合：同一主电源网、能否关断、电压档等。

逻辑上用 **UPF / CPF** 定义；物理上用 **独立或共享的 PDN**（ring/stripe/rail）+ 电源开关实现。

| UPF 逻辑 | 物理 PDN |
|----------|----------|
| always-on 域 | 常供电网 |
| switched 域 | 可关断的独立供电 |

> **UPF** = 逻辑上告诉工具这个域怎么供电；**PDN** = 物理上真的把电送到每个 cell。

---

## 解答 3：常见 Power Domain 类型

| 类型 | 特征 | 典型用途 |
|------|------|----------|
| **Always-on（AO）** | 永不关电 | 唤醒、RTC、部分时钟/控制、ISO 控制 |
| **Switchable / PSO 域** | 可断电 | 大块功能、暂时不用的 IP |
| **Retention 域** | 关主电但留 retention 供电 | 睡眠后要快恢复状态 |
| **不同电压域** | 不同 VDD（如 0.8V / 1.0V） | CPU 高性能核 vs 外设 |
| **Memory 域** | 常单独供电/电压 | SRAM 阵列与外围 |
| **IO / Analog 域** | 不同电压、特殊供电 | Pad、模拟 IP |

示意：

```
┌──────────── Always-on (PD_TOP) ────────────┐
│  唤醒 / ISO 控制 / 部分时钟                  │
│     ┌──────── PD_SW（可关断）────────┐      │
│     │  大逻辑 / 暂时不用的模块         │      │
│     │  ← power switch ← 受 AO 控制   │      │
│     └────────────────────────────────┘      │
│     ┌──────── PD_MEM / 另一电压 ──────┐      │
│     │  Memory / 低压核 …              │      │
│     └────────────────────────────────┘      │
└─────────────────────────────────────────────┘
```

跨域要点：

- **AO → 关断域**：控制电源开关、ISO enable
- **关断域 → AO / 其它域**：必须 **Isolation**（关电时输出不能浮空）
- **不同电压之间**：**Level shifter**
- 后端还要：power switch 单元、AO buffer、按域的 `globalNetConnect` / UPF 实现

---

## 解答 4：和后端流程怎么挂钩

| 阶段 | 低功耗相关 |
|------|------------|
| 架构 / RTL | clock gating、多电压、可否关电 |
| 综合 | ICG、Multi-Vt、读 UPF |
| Floorplan / Powerplan | 按 domain 分区、独立 PDN、switch 位置 |
| Place / CTS / Route | AO 约束、跨域 cell、ICG 进时钟树 |
| Signoff | 功耗、IR（开关瞬间）、UPF 一致性 |

---

## 面试速答

**Q：低功耗设计有哪些？Power Domain 呢？**  
> 关时钟（ICG）、降漏电（Multi-Vt）、关电源（power gating）、多电压/DVFS；跨域用 Isolation / Level shifter。Power domain 是同一供电策略的区域：always-on、可关断、retention、不同电压/Memory/IO；UPF 定义，PDN 落地。

---

## 相关文档

- [ICG 时钟门控](../吾爱ic知识笔记/2026_07_13/icg-clock-gating.md)
- [51 - 后端术语：MSMV / PSO / SRPG](../51-backend-glossary-入门.md)
- [03 - PnR 物理概念：UPF ↔ PDN](./03-pnr-physical-concepts-die-to-stripe.md)
- [阈值电压 LVT/RVT](../吾爱ic知识笔记/2026_09_05/threshold-voltage-lvt-rvt.md)
- [项目经历指标 · Clock gating](./01-后端项目经历指标.md)
