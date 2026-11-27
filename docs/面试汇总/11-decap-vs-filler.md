# 11 - Decap 与 Filler：优先级与区别

> 面试向 · 配合 [Decap Cell](../吾爱ic知识笔记/2026_07_19/decap-cell.md)、[ChipFinish](../吾爱ic知识笔记/chipFinish/what-is-chipfinish.md)、[03 - PnR 特殊单元](./03-pnr-physical-concepts-die-to-stripe.md)

[← 面试汇总目录](./README.md) | [返回文档索引](../README.md)

---

## 题目 / 常问题法

1. **填充 Decap 和 Filler，哪个优先级高？**
2. **这两个 cell 分别是什么？有什么区别？**

一句话答案（可背）：

> **优先级：Decap > Filler。** 空隙要填满时优先插 Decap（顺带去耦），剩缝再用 Filler 保证 rail/well 连续。

---

## 考查点

- 二者都是 **Physical-only**，无逻辑功能
- **Filler** 管制造/rail 连续；**Decap** 管 **Dynamic IR Drop**
- 知道 `addFiller` 列表里 **DECAP 写在 FILL 前面**
- 带 metal 的 Decap 常在 **Route 之后** 再加

---

## 解答 1：优先级 —— Decap 更高

填 std cell row 空隙时：

```
能塞合适宽度的 Decap  →  先塞 Decap
插不下 / 剩余缝隙      →  再用 Filler（FILL1/2/4…）补齐
```

Innovus 常见写法（**DECAP 在前**，工具优先匹配）：

```tcl
addFiller -cell {DECAP8 DECAP4 DECAP2 FILL4 FILL2 FILL1} -prefix FILL
```

| 为何 Decap 优先 | 说明 |
|----------------|------|
| 缝反正要填 | Filler 只保证连续；Decap 填缝 + 电容，更划算 |
| IR 有收益 | 高翻转区本地储能，减轻电源抖动 |
| 列表顺序 | `-cell {…}` 里靠前的类型更易被优先选用 |

注意：

- **带 metal 的 Decap** 建议 **routing 结束后** 再加，避免挡信号布线  
- 加完再用普通（可不带 metal）Filler 填剩余空隙  
- 不是处处越多越好：有漏电/面积代价；IR 热点、时钟树旁多插，空白区可少插  

---

## 解答 2：这两个 Cell 分别是什么

| | **Decap** | **Filler** |
|--|-----------|------------|
| 全称 | Decoupling Capacitor cell | Filler / FILL cell |
| 内部 | VDD–VSS 之间做成 **MOS 电容** | 基本只有 **rail / well 连通** |
| 主要作用 | 本地「充电宝」，减 **Dynamic IR Drop** / 电源噪声 | **填缝**，保证 **VDD/VSS rail、well 连续** |
| 不做的事 | 不传逻辑 | 几乎不改善 IR |
| 多插位置 | 高翻转区：时钟树、总线旁、IR 热点 | **所有剩余空隙**都必须填满 |

### Decap（去耦电容单元）

```
clk 沿 → 大量 cell 同时翻转 → 电流尖峰
        ↓
局部 VDD 瞬间掉（Dynamic IR Drop）→ delay 变差
        ↓
旁边 Decap 先放电荷 → 缓和跌落 → PDN 再从远处补电
```

和 Powerplan 对比：Stripe/Ring 是「把电送来」；Decap 是「本地应急水箱」。

### Filler（填充单元）

Std cell 宽度拼不齐 site → 行里留缝。不填则 **rail/well 可能断**，DRC/制造不过。  
Filler = 专门堵缝的「空壳」，多种宽度（1×/2×/4× site）组合填满。

### 和 Tap / Endcap 别混

| 单元 | 一句话 |
|------|--------|
| **Tap** | Well/substrate 偏置，防 **Latch-up** |
| **Endcap** | 行端封闭，满足边界 DRC |
| **Filler** | 填缝，保证 **rail 连续** |
| **Decap** | VDD–VSS 电容，管 **电源抖动** |

口诀：**Tap 管闩锁；Filler 管连续；Decap 管抖动。**

---

## 面试口述模板（30 秒）

> Chip Finish 填空隙时 Decap 优先级高于 Filler：能插 Decap 先插，剩下用 FILL 补齐，`addFiller` 列表也是 DECAP 写前面。  
> Decap 是 VDD–VSS 去耦电容，减动态 IR Drop；Filler 只保证电源轨和 well 不断。  
> 带金属的 Decap 一般 route 后再加，避免挡布线。

---

## 相关笔记

- [Decap Cell 详解](../吾爱ic知识笔记/2026_07_19/decap-cell.md)
- [ChipFinish 是什么](../吾爱ic知识笔记/chipFinish/what-is-chipfinish.md)
- [03 - Tap / Endcap / Filler / Decap / Spare](./03-pnr-physical-concepts-die-to-stripe.md)
- [Course · Chip Finish](../吾爱ic知识笔记/2026_08_08/course.md)
