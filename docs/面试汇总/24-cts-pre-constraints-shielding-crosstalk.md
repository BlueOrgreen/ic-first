# 24 - CTS 前约束、Shielding 与串扰

> 面试向 · 配合 [CTS Pre 准备](../吾爱ic知识笔记/cts/cts-task.md)、[SI / Crosstalk](../吾爱ic知识笔记/2026_07_14/si-analysis-crosstalk.md)、[NDR 与 CTS](../吾爱ic知识笔记/2026_07_13/ndr-in-cts.md)、[RC 与 Cc](../47-rc-model-入门.md)

[← 面试汇总目录](./README.md) | [上一篇：输入文件 / LEF / GDS](./23-input-lef-gds.md) | [下一篇：Setup / Hold Corner](./25-setup-hold-corners.md) | [返回文档索引](../README.md)

---

## 题目 / 常问题法

1. **CTS 前会设置哪些约束？**
2. **加 shielding 单边与双边的区别？**
3. **为什么加 shielding？为什么常挂到 VSS？**
4. **加 shielding 有什么影响、在什么阶段加？**
5. **串扰有什么影响？插 buf 为什么能解串扰？**
6. **加 shielding 是只加在 clock net 上吗？**

一句话答案（可背）：

> CTS 前先定时钟定义、uncertainty、树例外、NDR、时钟单元与目标。Shielding 用稳定电位（常 **VSS**）夹敏感线压 Cc；**时钟最常用，但不限时钟**。串扰出 glitch / delta delay；插 buf 靠切段+强驱动间接缓解。

---

## 考查点

- PreCTS：**ideal 时钟**下要把哪些约束/例外设齐
- Shield：单边 vs 双边、为何 VSS、代价（轨道/拥塞）
- 阶段：CTS 时钟布线 / Route·SI / ECO，不是 Place 乱加
- Crosstalk：aggressor / victim、功能 vs 时序
- 纠正误解：shield **优先 clock，不等于只能 clock**

---

## 解答 1：CTS 前会设哪些约束

| 类别 | 典型内容 |
|------|----------|
| **时钟定义** | `create_clock` / `create_generated_clock`（root、分频/门控） |
| **时序 margin（ideal）** | `set_clock_uncertainty`（PreCTS 偏大）；`set_clock_latency` / `set_clock_transition` |
| **时钟树例外** | `dont_touch` / `stop_pin` / float、指定 max/min skew·delay |
| **NDR** | 时钟加宽、加间距（降阻、抗串扰；常与 shield 一起） |
| **时钟单元** | 允许 CLKBUF/CLKINV；`dont_use` 普通 buf |
| **目标属性** | `target_skew`、`target_max_trans`、insertion delay 等 |
| **Sink / MMMC** | FF / Memory / ICG 作 sink；多 mode/corner 一起满足 |

口诀：**先定时钟与例外，再定 NDR/单元/目标，最后才建树。**

---

## 解答 2：Shielding 单边 vs 双边

```
单边：  … Aggressor | Shield(VSS) | Victim …
双边：  … Shield | Victim | Shield …   （两侧都夹地）
```

| | **单边** | **双边** |
|--|----------|----------|
| 结构 | 只在一侧夹屏蔽线 | 两侧都夹（常见 GND–信号–GND） |
| 抗扰 | 只挡一侧邻居 | **两侧**都挡，更彻底 |
| 代价 | 占轨少 | **占轨多**、拥塞↑ |
| 用法 | 一侧已是 PG、或资源紧 | 时钟干线、特别敏感信号 |

---

## 解答 3：为什么加 shielding；为何挂 VSS

**为什么加：** 敏感线旁有快速翻转的 data → 经 **Cc** 耦合 → glitch / delta delay。Shield 用**稳定电位金属**夹在中间，让 victim 主要对着地，而不是对着乱翻的 aggressor。

**为何常挂 VSS：**

| 原因 | 说明 |
|------|------|
| 电位稳 | VSS≈0，不随数据翻转 |
| 回流好 | 地网密，耦合电荷易被吸收 |
| 习惯 | 很多 flow 默认 `shield_net = VSS`（也有用 VDD，地更常见） |

挂到会翻转的 signal 上当「盾」没有意义。

---

## 解答 4：影响与阶段

| 利 | 弊 |
|----|----|
| 降串扰、稳时钟边沿/latency | **多占金属轨道** → congestion↑ |
| SI / timing 更干净 | 负载略变；runtime↑ |

| 阶段 | 何时 |
|------|------|
| **CTS / 时钟布线** | 时钟 NDR + shield（最常见） |
| **Route / postRoute SI** | SI 违例的关键 net 定点加 |
| **ECO** | Signoff 仍爆 crosstalk 时局部补 |

一般 **不在 Place 乱加**（金属未定）。

---

## 解答 5：串扰影响；插 buf 为何解串扰

| 类型 | Victim 状态 | 后果 |
|------|-------------|------|
| **Glitch** | 本该静止 | 假沿、功能错 |
| **Delta delay** | 也在翻转 | 边沿变快/变慢 → setup/hold 变差 |

同向常「推快」（偏 hold 风险），反向常「拖慢」（偏 setup 风险）。

**插 buf 不是消掉 Cc，而是：**

1. **切长线** → 平行耦合长度 ↓  
2. **重驱动、修 slew** → victim 更「硬」、耦合窗口变短  
3. 可顺带改拓扑/层/邻居关系  

| 手段 | 治什么 |
|------|--------|
| Shield / 加大间距 / NDR | 直接压 Cc |
| 插 buf | 切段 + 强驱动，**间接**减弱串扰影响 |

---

## 解答 6：Shielding 是否只加在 clock 上

**不完全是。** 最常见、最值得加的是 **clock net**，但 **不限时钟**。

| 对象 | 说明 |
|------|------|
| **Clock（主战场）** | 全局共享、翻转频繁、skew/transition 敏感 |
| **其它敏感 net** | 模拟/高速、关键控制、SI 爆的长 data 等，可定点加 |

口诀：**时钟默认优先 NDR + shield；data 一般靠间距/层/插 buf，只有 SI 真违例或特别敏感才加 shield。**

---

## 面试口述模板（约 40 秒）

> CTS 前要把时钟、uncertainty、树例外、NDR 和时钟单元设好。Shielding 是用 VSS 等稳定线夹住敏感 net，压耦合电容；双边更强但更费轨，多在 CTS 或 Route/SI 加。串扰会出 glitch 和 delta delay。插 buffer 靠切段和强驱动间接缓解。Shield **优先加在 clock，但不是只能加 clock**。

---

## 相关文档

- [CTS 任务与 Pre-CTS 准备](../吾爱ic知识笔记/cts/cts-task.md)
- [SI Analysis：Crosstalk](../吾爱ic知识笔记/2026_07_14/si-analysis-crosstalk.md)
- [NDR 与时钟树综合](../吾爱ic知识笔记/2026_07_13/ndr-in-cts.md)
- [47 - RC 模型 · 耦合电容 Cc](../47-rc-model-入门.md)
- [14 - Launch/Capture · 时钟布线特殊要求](../14-launch-capture-path-入门.md)
