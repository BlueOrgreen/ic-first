# Hold 报告有 Violation，需要 optDesign

> 日期：2026-07-19  
> 来源：学习问答整理

---

## 问题

这张图是针对 Hold 的 check。从图中可以看出有 hold violation，需要进行 `optDesign`。结合图片整理知识点。

---

## 现象截图

![Innovus Hold 时序汇总：WNS 负、有 Violating Paths](./images/hold-wns-tns.png)

| 项 | all | reg2reg | default |
|----|-----|---------|---------|
| **WNS (ns)** | **-1.976** | **-1.976** | 4.574 |
| **TNS (ns)** | **-112.526** | **-112.526** | 0.000 |
| **Violating Paths** | **72** | **72** | 0 |
| All Paths | 228 | 219 | 9 |

其他：

| 项 | 内容 |
|----|------|
| Hold view | `dtmf_view_hold` |
| Density | 48.766% |
| Routing Overflow | 0.02% H / 0.00% V（几乎无拥塞） |
| 报告目录 | `timingReports` |

---

## 解答概要

这是 **Hold mode** 的时序汇总。和之前 Setup 已收敛不同：

- **WNS = -1.976 ns** → 最差路径 hold **违例**  
- **TNS = -112.526 ns** → 违例总量很大  
- **72 条 Violating Paths**，全部在 **reg2reg**  

结论：**存在 Hold violation，需要做 hold 优化（常见 `optDesign -hold` / postCTS hold opt）**；拥塞和密度看起来还健康，问题主要在时序，不是绕不通。

---

## 1. Hold Check 在查什么

Hold 检查：数据路径是否 **太快**，导致捕获触发器在保持时间内被新数据冲掉。

| | Setup | Hold |
|--|-------|------|
| 担心什么 | 数据来 **太晚** | 数据来 **太早** |
| Slack < 0 | 降频或许还能跑 | **功能可能直接错**，必须修 |
| 常见修法 | 加速 data path / 调 skew | 插 delay cell、缓冲、hold buffer |

Hold 违例通常不能靠「降频」解决，所以看到负 WNS 就要认真修。

---

## 2. 怎么读这张 Hold 表

### WNS / TNS（Hold 语境）

| 指标 | 本图 | 含义 |
|------|------|------|
| **WNS** | **-1.976 ns** | 最差 hold 路径差 **1.976 ns**（最紧的那个坑） |
| **TNS** | **-112.526 ns** | 所有负 hold slack 之和，违例面较广 |
| **Violating Paths** | **72** | 有 72 条路径 hold 不过 |

对比 Setup 那张（WNS 正、TNS=0、Violating=0）：Setup 过了，**Hold 还没过**——PR 里很常见，尤其 PreCTS/PostCTS 阶段。

### 分组怎么看

| 列 | 本图 | 解读 |
|----|------|------|
| **reg2reg** | WNS/TNS/72 违例与 all 相同 | **问题全在寄存器到寄存器** |
| **default** | WNS 正、TNS=0、0 违例 | IO/默认组 hold **没问题** |

所以优化重点盯 **reg2reg hold**，不是 IO。

### Density / Overflow

Density ~49%、Overflow 几乎为 0 → floorplan/placement **布线资源够**；不必先为 hold 去大改 die，优先 **时序优化插 delay/buffer**。

---

## 3. 为什么说要做 optDesign

Innovus 里修 hold 的常用手段是带 hold 选项的优化，例如：

```tcl
# 视阶段选用，常见写法：
optDesign -hold
# 或 postCTS / postRoute 阶段：
# optDesign -postCTS -hold
# optDesign -postRoute -hold
```

作用直觉：

```
Hold 违例（data path 太快）
    ↓
optDesign -hold
    ↓
插 delay cell / 调 buffer / 局部重摆
    ↓
拉长过快的 data path → hold slack 变正
```

注意：

| 注意 | 说明 |
|------|------|
| **别只看 Setup** | Setup 过了不代表 Hold 过；要分别看 setup/hold 报告 |
| **阶段要对** | PreCTS / PostCTS / PostRoute 用对应的 `optDesign` 选项 |
| **修 hold 可能伤 setup** | 插 delay 会加长路径，修完要再跑 setup/hold 两边检查 |
| **先分析再盲 opt** | 若是 clock 结构、false path、约束问题，光 opt 可能治不好 |

本图典型下一步：

1. 看 `timingReports` 里最差 hold path（WNS 对应那条）  
2. 跑 `optDesign -hold`（或当前阶段对应命令）  
3. 再 `timeDesign` 看 WNS/TNS/Violating Paths 是否收敛  

---

## 4. 和 Setup 图对照（同一设计）

| | Setup（上一篇） | Hold（本图） |
|--|-----------------|--------------|
| WNS | **+0.109** | **-1.976** |
| TNS | 0 | **-112.526** |
| Violating | 0 | **72（全是 reg2reg）** |
| 状态 | Setup 收敛 | **Hold 未收敛 → 需 opt** |

口诀：**Setup 过了只算一半；Hold 也要 WNS≥0、Violating=0。**

---

## 5. 面试一句话

> Hold 报告里 WNS/TNS 为负、Violating Paths > 0 表示存在 hold 违例。本例 reg2reg WNS=-1.976 ns、72 条违例，需用 `optDesign -hold` 等手段优化；修完必须再查 setup，避免顾此失彼。

---

## 延伸阅读

- [本目录 · Setup 的 WNS / TNS](./setup-wns-tns.md)
- [本目录 · timeDesign -preCTS](./timedesign-prects.md)
- [39 - Setup 与 Hold 入门](../../39-setup-hold-入门.md)
- [吾爱 IC 培训笔记（三）· optDesign / timeDesign](../2026_07_13/three-2026-07-13.md)
