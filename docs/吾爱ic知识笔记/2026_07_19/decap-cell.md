# Decap Cell（去耦电容单元）是什么

> 日期：2026-07-19  
> 来源：学习问答整理

---

## 问题

讲一下 Decap Cell。

---

## 解答

**Decap Cell（去耦电容单元）** 是 Physical Only Cell：无逻辑功能，在 **VDD 与 VSS 之间**做成 MOS 电容，给附近标准单元当「本地充电宝」，用来缓冲瞬间大电流、减轻 **Dynamic IR Drop**。

但是Decap会有leackage（漏电问题）

术语速查：

> VDD 与 GND 之间的电容 C。逻辑汲取大电流时提供额外电荷；不汲取时被充至最大。带 metal 层，建议 routing 全部结束后再加，之后再加不带 metal 的普通 filler。


> 面试回答： Decap cell：在 VDD 和 VSS 之间的去耦电容单元，主要用于缓存瞬间大电流和减轻动态 IR Drop
---

## 1. 它在解决什么问题

标准单元在时钟沿同时翻转时，会突然从电源抽一大股电流：

```
clk 上升沿 → 大量 FF/逻辑同时充放电
    ↓
局部电流 surge（尖峰）
    ↓
电源线有电阻 → VDD 瞬间掉下来（Dynamic IR Drop）
    ↓
cell 变慢 → setup 可能违例
```

**Decap** 就在旁边存着电荷：

```
电流尖峰到来 → 本地 Decap 先「借」电荷给 cell
    ↓
缓冲 VDD 瞬间跌落
    ↓
等电源网从远处补电时，再把 Decap 充满
```

---

## 2. 和 Powerplan / IR Drop 的关系

| | Power Ring / Stripe | Decap |
|--|---------------------|-------|
| 解决什么 | 把电从 Pad **送到** core（降 R） | 在本地 **暂存电荷**（应对瞬时 I） |
| 主要改善 | Static / 整体 IR Drop | **Dynamic IR Drop** |
| 类比 | 水管、水塔主管道 | 楼下小水箱 |

Powerplan 把路修好；Decap 是路口的应急水箱。两者常一起用。

---

## 3. 什么时候加、怎么加

| 阶段 | 做法 |
|------|------|
| Placement 后 / ChipFinish | 和 Filler 一起插，填 row 空隙时优先用 Decap |
| Route 后 / Signoff ECO | 看 IR Drop 热点，在高翻转区（时钟树、总线旁）补 Decap |

```tcl
# Innovus：filler 列表里带上 DECAP
addFiller -cell {FILL1 FILL2 FILL4 DECAP1 DECAP2} -prefix FILL
```

带 metal 的 Decap **建议 routing 结束后再加**；之后空隙再用普通（可不带 metal）filler 填。

热点区（时钟缓冲密集、宽总线）要多插；空白区可少插。

---

## 4. 为什么填空隙时「优先用 Decap」？

空隙反正要填（否则 **VDD/VSS rail**、well/扩散连续性可能出问题），候选主要是 **Filler** 或 **Decap**——都能对齐 site、接上 rail。

| | **普通 Filler** | **Decap** |
|--|-----------------|-----------|
| 填缝、接 rail | ✅ | ✅ |
| VDD–VSS 电容 | ❌ | ✅ |
| 对 Dynamic IR Drop | 几乎无帮助 | **本地电荷缓冲** |

空隙是「白占的版图资源」。同样占这个位置：

- 插 Filler → 只完成物理填缝  
- 插 Decap → **填缝 + 去耦**，减轻时钟沿同时翻转时的电源抖动  

所以策略是：

> **能插 Decap 的空隙优先插 Decap；插不下合适宽度的 Decap，再用 FILL1/2/4 补齐。**

`addFiller` 列表里常 **先写 DECAP、再写 FILL**，工具按宽度组合填缝时会优先匹配 Decap。

注意：不是处处越多越好——

- **带 metal 的 Decap** 常建议 **route 后再加**，避免挡布线  
- Decap 有漏电 / 面积 / 密度代价，低翻转空白区可少插  
- IR 热点（时钟树、宽总线旁）更值得优先 Decap  

一句话：填缝反正要做；优先 Decap 是在保证 rail 连续的前提下多带去耦电容，比纯 Filler 更划算。

---

## 5. 和 Tap / Endcap / Filler 别混

| 单元 | 作用 | 一句话 |
|------|------|--------|
| **Tapcell** | Well / Substrate 偏置 | 防 **Latch-up** |
| **Endcap** | Row / macro 边界 | 工艺环境一致 |
| **Filler** | 填空隙、接续 rail | 保证电源轨不断 |
| **Decap** | VDD–VSS 电容 | 降 **Dynamic IR Drop** / 电源噪声 |

口诀：

> Tap 管闩锁安全；Filler 管 rail 连续；**Decap 管电源抖动**。

---

## 6. 面试一句话

> Decap Cell 是插在 VDD/VSS 之间的去耦电容单元，无逻辑功能；在 cell 瞬间翻转抽电流时提供本地电荷，平滑电压波动，主要改善 Dynamic IR Drop。常在 Placement 后或 Signoff 时与 filler 一起插入高翻转区域；填 row 空隙时优先用 Decap，是因为同样填缝还能顺带去耦。

---

## 延伸阅读

- [本目录 · Tapcell 与 Latch-up](./tapcell-latchup.md)
- [46 - IR Drop 入门 · Decap](../../46-ir-drop-入门.md)
- [51 - 后端术语速查 · DECAP Cell](../../51-backend-glossary-入门.md)
- [03 - PnR 物理概念 · Decap Cell](../../面试汇总/03-pnr-physical-concepts-die-to-stripe.md)
- [Powerplan 任务清单](../floorplan/powerplan-tasks.md)
- [吾爱 IC 培训笔记（三）§3.1](../2026_07_13/three-2026-07-13.md)
