# 47 - RC 模型入门（绕线电阻、电容与 Net Delay）

> 专题入门 · 约 30–40 分钟 · **面试常考** · 配合 [40 - 延迟计算模型](./40-delay-calculation-models-入门.md)、[46 - IR Drop](./46-ir-drop-入门.md)、[21 - StarRC](./21-starrc-入门.md) 阅读

[← 延迟计算模型](./40-delay-calculation-models-入门.md) | [返回索引](./README.md) | [下一篇：PVT 概念入门 →](./48-pvt-入门.md)

> 本文整理自吾爱IC社区「RC 模型」专题（2022-03-30）。介绍如何用 **R、C 参数**估算 **Net Delay**，以及 R/C 与几何尺寸的关系。

---

## 学习目标

- 看懂绕线截面的 **W、T、S、D** 各指什么
- 掌握 **线电阻 R**、**耦合电容 Cc**、**表面电容 Cs** 的计算公式与直觉
- 理解 `net delay ≈ 3 × R × C` 的近似含义
- 知道 **高层 metal 打 power plan** 为何能减小 IR Drop
- 知道 **耦合电容** 与 **串扰（Crosstalk）** 的关系

---

## 1. 为什么需要 RC 模型？

STA 沿 timing path 累加延迟时，除了 **Cell Delay**（穿过标准单元），还有 **Net Delay**（信号在金属线上传播的时间）。

Net Delay 来自金属线的 **寄生电阻 R** 和 **寄生电容 C**。要估算 Net Delay，先要会算 R 和 C——这就是 **RC 模型** 的核心。

```
Timing Path Delay = Σ Cell Delay + Σ Net Delay
                              ↑
                         RC 模型算这部分
```

详见 [40 - 延迟计算模型 §3](./40-delay-calculation-models-入门.md#3-interconnect-delay-models互连线延迟模型)、[14 - Launch/Capture Path](./14-launch-capture-path-入门.md)。

---

## 2. 绕线模型示意图

下图是金属绕线的截面模型（METAL3 / METAL4 / METAL5）：

![绕线模型示意图：METAL3/4/5 截面，标注 W、T、S、D 及耦合电容 Cc、表面电容 Cs](./assets/rc-wire-routing-model.png)

### 2.1 几何参数

| 符号 | 英文 | 含义 |
|------|------|------|
| **W** | Width | 走线**宽度** |
| **T** | Thickness | 走线**厚度**（金属层高度） |
| **S** | Spacing | **同层**相邻两条走线之间的**间距** |
| **D** | Distance | **相邻两层** metal 之间的**垂直间距** |

### 2.2 两类寄生电容

| 符号 | 名称 | 位置 |
|------|------|------|
| **Cc** | Coupling Capacitance（耦合电容） | **同层**相邻两条走线之间 |
| **Cs** | Surface Capacitance（表面电容） | **相邻两层**平行走线之间（走线与上下层金属） |

---

## 3. 线电阻 R

![线电阻 R 计算公式](./assets/rc-line-resistance-formula.png)

### 3.1 公式

```
R = ρ × L / (W × T) = ρ / (W × T)    （单位长度 L = 1）
```

| 符号 | 含义 |
|------|------|
| **R** | 线电阻 |
| **ρ** | 电阻率（材料固有属性，工艺给定） |
| **L** | 绕线长度（单位长度建模时取 L = 1） |
| **W × T** | 走线**横截面积** |

### 3.2 直觉

| 变化 | 对 R 的影响 | 原因 |
|------|------------|------|
| **W 增大** | R ↓ | 横截面积变大 |
| **T 增大** | R ↓ | 横截面积变大 |
| **L 增大** | R ↑ | 电阻与长度成正比 |

### 3.3 与 IR Drop、Power Plan 的关系

IR Drop 公式 `V_drop = I × R`——**R 越小，压降越小**。

所以 Floorplan 打 **Power Plan** 时常用 **高层 metal**（如 M4/M5）：

| 原因 | 说明 |
|------|------|
| **T 更大** | 高层金属通常更厚 → 横截面积大 → **R 小** |
| **可做得更宽** | 电源 stripe 允许更宽的 W → **R 更小** |
| **结果** | 同样电流下 IR Drop 更小 |

详见 [46 - IR Drop 入门](./46-ir-drop-入门.md)、[16 - Floorplan §6 Power Mesh](./16-floorplan-入门.md#6-power-mesh--power-plan电源规划)。

---

## 4. 耦合电容 Cc（同层相邻走线）

![耦合电容 Cc 计算公式](./assets/rc-coupling-capacitance-formula.png)

### 4.1 公式

```
Cc = ε × L × T / S = ε × T / S    （单位长度 L = 1）
```

| 符号 | 含义 |
|------|------|
| **Cc** | 耦合电容 |
| **ε** | 介电常数（绝缘层材料属性） |
| **T** | 走线厚度 |
| **S** | 同层相邻走线间距 |

### 4.2 直觉

| 变化 | 对 Cc 的影响 |
|------|-------------|
| **S 增大**（间距拉远） | Cc **减小** |
| **T 增大**（线更厚） | Cc **增大** |

### 4.3 与串扰（Crosstalk）的关系

**串扰的罪魁祸首就是耦合电容 Cc。**

```
Net A 翻转 → 通过 Cc 耦合到相邻 Net B → B 上出现噪声毛刺（Glitch）
```

| 后端手段 | 效果 |
|----------|------|
| **加大 S**（spacing） | Cc 减小 → 串扰减弱 |
| **Shielding（屏蔽线）** | 敏感信号两侧夹 GND/VSS |
| **Post-route SI 分析** | 检查 crosstalk delay / glitch |

布线完成后，StarRC 从版图提取真实 **Cc**，写入 SPEF 供 Signoff STA 使用。详见 [21 - StarRC 入门](./21-starrc-入门.md)。

---

## 5. 表面电容 Cs（相邻两层走线）

![表面电容 Cs 计算公式](./assets/rc-surface-capacitance-formula.png)

### 5.1 公式

```
Cs = ε × L × W / D = ε × W / D    （单位长度 L = 1）
```

| 符号 | 含义 |
|------|------|
| **Cs** | 表面电容（对地/对相邻层电容） |
| **ε** | 介电常数 |
| **W** | 走线宽度 |
| **D** | 相邻两层 metal 的垂直间距 |

### 5.2 直觉

| 变化 | 对 Cs 的影响 |
|------|-------------|
| **W 增大**（走线更宽） | Cs **增大** |
| **D 增大**（层间距更大） | Cs **减小** |

表面电容代表走线与上下层金属（或衬底）之间的电容，是 Net 总电容的重要组成部分。

---

## 6. R、C 汇总对比

| 参数 | 公式（单位长度） | W↑ | T↑ | S↑ | D↑ |
|------|-----------------|-----|-----|-----|-----|
| **R** | `ρ / (W×T)` | R↓ | R↓ | — | — |
| **Cc** | `ε×T / S` | — | Cc↑ | Cc↓ | — |
| **Cs** | `ε×W / D` | Cs↑ | — | — | Cs↓ |

**设计权衡：**

- 电源线：**宽 + 厚** → R 小 → IR Drop 小（但占布线资源）
- 信号线：**宽** → Cs 大 → 负载电容大 → delay 大
- 敏感信号：**加大 S** → Cc 小 → 串扰小

---

## 7. 从 RC 到 Net Delay

### 7.1 近似公式

知道了 R 和 C，可以估算 **Net Delay**：

```
net delay ≈ 3 × R × C
```

| 要点 | 说明 |
|------|------|
| **R × C 越大** | Net Delay **越大** |
| **系数 3** | 简化 RC 链模型的经验系数（非严格 Elmore，但量级正确） |
| **适用** | 入门直觉、面试速答；精确值由 STA 工具按 SPEF 计算 |

### 7.2 影响链

```
走线更长（L↑）→ R↑ → delay↑
走线更宽（W↑）→ Cs↑、R↓ → 综合效果取决于哪项主导
负载扇出大   → 总 C↑ → delay↑
```

### 7.3 与工业界模型的关系

| 阶段 | 怎么算 Net Delay |
|------|-----------------|
| **综合早期** | Wire Load Model 按 fanout 估长度，再套 R、C |
| **布线前** | Elmore Delay Model（RC 树的一阶矩） |
| **布线后** | StarRC 提取 SPEF → STA 精确 RC 计算 |

本文的 `3×R×C` 是 **最简直觉**；工业级用 Elmore、Arnoldi 或 SPEF 精确求解。详见 [40 - 延迟计算模型 §3](./40-delay-calculation-models-入门.md#3-interconnect-delay-models互连线延迟模型)。

---

## 8. 完整计算流程（人话版）

```
1. 从工艺文件得到 ρ、ε，以及各层 W/T/D 规则
2. 知道走线的 W、T、S、层号 → 算单位长度 R、Cc、Cs
3. 乘以实际长度 L → 得到总 R、总 C
4. net delay ≈ 3 × R × C
5. 累加到 timing path 上，与 cell delay 一起参与 STA
```

Post-route 时步骤 2–4 由 **寄生提取 + STA 工具**自动完成，工程师主要看 report 和违例。

---

## 9. 与后端工程师的关系

| 场景 | RC 模型的作用 |
|------|--------------|
| **Floorplan / Power Plan** | 选高层粗 metal → R 小 → IR Drop 小 |
| **Placement / CTS** | 估算线长，预判 net delay |
| **Route** | spacing 影响 Cc → 串扰 |
| **Signoff STA** | SPEF 里每个 net 的 R、C 决定最终 net delay |
| **ECO** | 换层、加 buffer、改 routing 修 timing |

---

## 10. 面试速答

**Q：线电阻 R 怎么算？什么因素让 R 变小？**

> `R = ρ×L/(W×T)`。增大宽度 W 或厚度 T（横截面积变大）可减小 R。所以 power plan 用高层厚 metal。

**Q：耦合电容 Cc 怎么算？和串扰什么关系？**

> `Cc = ε×T/S`。间距 S 越大 Cc 越小；线越厚 T 越大 Cc 越大。Cc 是串扰的根源——一条线翻转通过 Cc 干扰相邻线。

**Q：表面电容 Cs 怎么算？**

> `Cs = ε×W/D`。走线越宽 Cs 越大；层间距 D 越大 Cs 越小。

**Q：如何用 RC 估算 net delay？**

> 近似 `net delay ≈ 3×R×C`。R×C 越大 delay 越大。精确值布线后用 SPEF 提取，STA 工具计算。

**Q：为什么高层 metal 适合打电源？**

> 高层金属更厚（T 大），允许更宽（W 大），横截面积大 → 电阻 R 小 → 同样电流下 IR Drop 小。

---

## 11. 自检清单

- [ ] 能说出 W、T、S、D 各指什么
- [ ] 能写出 R、Cc、Cs 三个公式
- [ ] 知道 W/T 增大使 R 减小
- [ ] 知道 S 增大使 Cc 减小（串扰减弱）
- [ ] 知道 W 增大使 Cs 增大
- [ ] 能写出 `net delay ≈ 3×R×C`
- [ ] 知道高层 metal 打 power plan 减小 IR Drop 的原因
- [ ] 知道 Post-route 用 SPEF 做精确 RC 计算

---

## 12. 延伸阅读

| 文档 | 说明 |
|------|------|
| [40 - 延迟计算模型入门](./40-delay-calculation-models-入门.md) | Wire Load、Elmore、Arnoldi 等工业模型 |
| [11 - Cell Delay 与 Input Transition](./11-cell-delay-and-input-transition.md) | Cell Delay 深入 |
| [18 - Cell Delay、Slew 与 Load 入门](./18-cell-delay-slew-load-入门.md) | input transition + output load |
| [21 - StarRC 入门](./21-starrc-入门.md) | 从 GDS/DEF 提取 R、C 到 SPEF |
| [46 - IR Drop 入门](./46-ir-drop-入门.md) | R 与 IR Drop 的关系 |
| [16 - Floorplan §6](./16-floorplan-入门.md#6-power-mesh--power-plan电源规划) | Power Mesh 与金属层选择 |
| [14 - Launch/Capture Path](./14-launch-capture-path-入门.md) | Data Path 上的 net delay |
