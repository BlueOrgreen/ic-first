# ChipFinish 后 DIODMY_L / OD.S.14 能否忽略

> 日期：2026-07-14  
> 来源：学习问答整理 · 排查记录  
> 阶段：ChipFinish 之后 Calibre DRC

---

## 问题

工具 ChipFinish 之后，DRC 报了下面这两个错误，能忽略吗？

---

## 现象截图

![ChipFinish 后 Calibre DRC：DIODMY_L:WARNING（1）与 OD.S.14（40）](./images/chipfinish-drc-diodmy-ods14.png)

| 项 | 内容 |
|----|------|
| Filter | Show Not Waived |
| 结果概况 | cortexa/core，41 of 65 Results |
| Check 1 | `DIODMY_L:WARNING`，Results = 1，Waived = 0 |
| Check 2 | `OD.S.14`，Results = 40，均在 cell `cortexa7core`，Waived = 0 |

---

## 解答

**培训/作业语境下：这两类一般可以先放下，不当作必须清零的阻塞错误。正式 Tape-out 不能随便忽略。**

| Check | 数量 | 含义（常见） | 培训里通常怎么处理 |
|--------|------|--------------|-------------------|
| **DIODMY_L:WARNING** | 1 | Diode **dummy 标记层**相关，名字本身带 WARNING | 多数情况可先忽略或按 deck/IP 说明 waive |
| **OD.S.14** | 40 | **OD（有源区）间距**类规则，常见于 filler/OD dummy 不足、macro/空白区过大 | 常被当成「假象/中间态」，真正流片前靠 OD dummy fill 或顶层补 fill 处理 |

### 为什么 ChipFinish 后还会看到它们

ChipFinish 主要插 **std filler / ECO** 等，**不等于**把工艺要求的 **OD dummy fill** 全部做完。

`OD.S.14` 往往是因为局部 OD 间距不满足，而空白区的 OD dummy 很多项目要在 **顶层/专用 fill 流程**（或 Foundry 后道）补，所以 **block 级 chipfinish 后仍会报**，并不一定是布线搞坏了。

`DIODMY_L` 更偏 **标记/dummy diode 相关 WARNING**，一般不是金属短路那种 hard error。

### 建议怎么判断

1. **点进 `OD.S.14` 看坐标**：是集中在 macro 缝、边缘空白，还是落在标准单元连片区域？
   - 空白/边界 → 培训里常见「可先不管」
   - 落在 cell 内部异常几何 → 要排查 placement/filler，不能盲忽略
2. **确认 deck/实验指导或讲师说明**里是否写明这两项可 ignore/waive。
3. **若目标是真流片**：没有官方 waive，就不能当「没问题」；要补 OD dummy、查 IP release note，或走正式 waiver。

### 一句话总结

练题/过流程阶段，这两个（尤其 `DIODMY_L:WARNING` + 空白区 `OD.S.14`）通常**可以先放**；真签核/Tape-out 时**不能默认忽略**，要核实位置和 waive 依据。

---

## 相关文档

- [25 - Physical Verification 入门](../../25-physical-verification-入门.md)
- [33 - DRC Rule Deck 入门](../../33-drc-rule-deck-入门.md)
- [19 - DFM 入门](../../19-dfm-入门.md)（density / dummy fill）
