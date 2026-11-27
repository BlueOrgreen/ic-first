# Block Halo（Placement Blockage）：Floorplan 阶段就要加

> 日期：2026-09-17  
> 来源：课件截图整理（吾爱IC · TSMC12nm A55 后端训练营）  
> 阶段：T12nm · Floorplan  
> 设计：`ananke_core`

---

## 原图

![Block Halo / Placement Blockage](./images/block-halo-placement-blockage.jpg)

课件问题：**Floorplan 阶段加还是 Placement 阶段加？**

---

## 一句话

> **Placement Blockage / Block Halo 在 Floorplan 阶段就要加。**  
> 目的：在 placer 动手前先占住通道与隔离带，避免 std cell 贴死 Macro，后面再拆拥塞 / DRC 成本高。

---

## 什么时候加

| 阶段 | 是否加 | 原因 |
|------|--------|------|
| **Floorplan** | **要加** | Macro / 通道格局已定；全局摆放前就把「不许摆」画进约束 |
| **Placement** | 可微调，但不该首次才想起来 | 此时引擎已按无 blockage 塞满；再加往往要 re-place / 局部大挪 |

课件左右对比（直觉）：

- **左**：模块上色后，L 形 Macro 周围仍可能被 std cell 贴紧  
- **右**：同一 Macro 外围出现 **斜线填充的 Placement Blockage / Halo**，明确禁摆区

---

## 为什么要加 Placement Blockage

| 原因 | 说明 |
|------|------|
| **Pin 出线 / 布线通道** | Macro 边沿 pin 密，贴死 std cell → 局部 congestion、escape 困难 |
| **引导全局 Placement** | 早定禁区，placer 从一开始就绕开；比 Place 后再「挖空」稳 |
| **Base / 间距类风险** | L 形、缺角、窄缝里硬塞 cell，易踩 spacing / base layer 相关规则 |
| **电源与 physical cell** | 给 tap、stripe 落点、macro 周边供电/隔离留空，避免和逻辑抢地 |
| **与 Halo 配合** | Halo 随 Macro 移动；固定坐标的 hard/partial blockage 管通道与占座（类型细节见通用笔记） |

---

## 和 Macro 摆放的关系

1. 先按原则摆 Macro（靠边、pin 朝 core、Poly 一致）→ 见 [Macro 摆放](./macro-placement.md)  
2. **立刻**在 Macro 周围加 Block Halo / Placement Blockage  
3. 再进 Placement，让 std cell 在剩余合法区域里收敛 congestion / density  

---

## 和项目的关系

| 项 | 对应 |
|----|------|
| 设计 | T12nm **A55 `ananke_core`** |
| Macro 摆放 | [Macro 摆放](./macro-placement.md) |
| 尺寸 / CutBox / PD_PSO | [Floorplan 大小指定](./floorplan-size-cutbox-pd-pso.md) |
| Hard / Soft / Partial / Halo 分类 | [Blockage 类型与 Halo](../../吾爱ic知识笔记/floorplan/blockage-types-and-halo.md) |
| Base Layer DRC | [Base Layer DRC 与 checkPlace](../../吾爱ic知识笔记/drc/floorplan-base-layer-drc-checkplace.md) |

---

## 面试速答

**Q：Block Halo / Placement Blockage 在 Floorplan 加还是 Placement 加？为什么要加？**  
> **Floorplan 就要加。** 用来在 Macro 周围预留通道与隔离带，防止 std cell 贴死导致 congestion、pin escape 差、窄缝 DRC；早加才能正确引导全局摆放。
