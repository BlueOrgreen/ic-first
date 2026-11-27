# Innovus：`generateRCFactor` 命令详解

> 日期：2026-07-19  
> 来源：学习问答整理

---

## 问题

解释下面这条 Innovus 命令的含义（要求详细）：

```tcl
generateRCFactor -preroute true -postroute medium \
  -reference externalSpef -spefMapFile spef.map
```

---

## 现象截图

![Innovus 命令行：generateRCFactor ...](./images/generate-rc-factor.png)

| 项 | 内容 |
|----|------|
| 工具提示符 | `innovus 5>` |
| 完整命令 | `generateRCFactor -preroute true -postroute medium -reference externalSpef -spefMapFile spef.map` |

---

## 解答概要

**`generateRCFactor`** 用来根据 **外部「金标准」寄生（通常是 SPEF）**，算出一套 **RC 缩放系数（RC Factor）**，让 Innovus 内部在 Pre-Route / Post-Route 阶段估 delay 时，更接近外部提取工具（StarRC / Quantus）的结果。

一句话：

> **拿外部 SPEF 当尺子，给 Innovus 内部 RC 估计算「校准系数」。**

---

## 1. 为什么需要 RC Factor

P&R 流程里，时序分析用到的线 delay 来自 **互连寄生 R/C**：

| 阶段 | 寄生从哪来 | 特点 |
|------|------------|------|
| Placement / CTS / 早期 opt | Innovus **内建** RC 模型（虚拟/粗估） | 快，但不够准 |
| Route 后、Signoff | **StarRC / Quantus** 抽 **SPEF** → PT 等工具 | 慢，但更接近硅上真实 |

两边数字往往对不齐：同样一条 net，Innovus 内部估的 R/C 和 SPEF 里的 R/C 有偏差。若偏差大：

- 工具以为 timing 过了，Signoff 却爆违例  
- 或者工具过度优化，浪费面积/功耗  

**RC Factor** 就是一组缩放倍数，大致形如：

```
R_used  ≈ R_internal × R_factor
C_used  ≈ C_internal × C_factor
```

（实际可能按层、按 preroute/postroute、按长度区间等分得更细，由工具生成表。）

`generateRCFactor` 的工作就是：**对比内部提取 vs 外部 SPEF，统计出这套系数并写进设计/配置，供后续 timing 使用。**

---

## 2. 整句命令拆解

```tcl
generateRCFactor \
  -preroute true \
  -postroute medium \
  -reference externalSpef \
  -spefMapFile spef.map
```

| 部分 | 含义 |
|------|------|
| `generateRCFactor` | 生成 RC 缩放系数的命令 |
| `-preroute true` | **生成 Pre-Route 阶段**用的 RC factor |
| `-postroute medium` | **生成 Post-Route 阶段**用的 RC factor，effort 为 **medium** |
| `-reference externalSpef` | 以 **外部 SPEF** 作为参考（金标准） |
| `-spefMapFile spef.map` | 用 `spef.map` 做 **设计 net ↔ SPEF net** 的名字映射 |

---

## 3. 各选项详解

### 3.1 `-preroute true`

**Pre-Route** = 正式 Detail Route 之前（Placement、CTS、early opt 等）。

此时还没有最终金属几何，Innovus 用 **预估/虚拟绕线** 相关的 RC 模型。  
`-preroute true` 表示：**也要为这个阶段算出校准系数**，让 PreCTS / Placement 时序更接近将来 SPEF 的尺度。

设为 `false` 则通常只关心 postroute 侧（视版本/默认而定）。本命令显式打开 preroute。

### 3.2 `-postroute medium`

**Post-Route** = 布线之后，有真实走线形状，内部也会做 post-route 提取。

`-postroute` 后面的取值一般是 **effort / 模式**，常见直觉：

| 取值（示意） | 含义 |
|--------------|------|
| `true` / `false` | 是否生成 postroute factor |
| `low` / `medium` / `high` | 统计/比对的精细程度或工作量 |

本命令用 **`medium`**：在速度和精度之间折中，生成 post-route 用的 RC factor。

Pre-route 和 Post-route 系数通常 **分开**：因为两个阶段内部模型不同，不能共用一套倍数。

### 3.3 `-reference externalSpef`

指定 **参考源 = 外部 SPEF 文件**（由 StarRC / Quantus 等抽出）。

流程直觉：

```
外部工具（StarRC/Quantus）
    → SPEF（较准的 R/C）
    → generateRCFactor 拿它和 Innovus 内部 RC 做对比
    → 得到 RC Factor
    → 后续 Innovus STA/opt 乘上这些系数
```

没有可靠的外部 SPEF，这条命令就失去「校准」意义。

### 3.4 `-spefMapFile spef.map`

SPEF 里的 net 名和 Innovus 设计里的 net 名有时不完全一致（层级前缀、转义、电源网命名等）。

**`spef.map`** 是一张映射表，告诉工具：

> SPEF 里的某某网 = 设计里的某某网  

这样比对 R/C 时才对得上号。映射错了，生成的 factor 会偏，甚至报大量 unmapped net。

---

## 4. 在流程中什么时候用

典型位置（概念上）：

```
已有一版较准的 SPEF（常来自某次 post-route 提取）
        ↓
准备 spef.map（如需要）
        ↓
generateRCFactor ... -reference externalSpef -spefMapFile spef.map
        ↓
Innovus 后续 place/cts/route/opt 的 timing 使用校准后的 RC
        ↓
最终仍以 Signoff SPEF + PT 为准
```

注意：

| 点 | 说明 |
|----|------|
| **不是 Signoff 本身** | Factor 是让 **PR 工具内部**更准；签核仍要用最新 SPEF + STA |
| **SPEF 要代表目标工艺/corner** | 用错 corner 的 SPEF，会把 factor 校歪 |
| **改工艺/改 metal stack 要重做** | 寄生模型变了，旧 factor 失效 |
| **大改 floorplan/route 后宜重生成** | 布线形态变了，统计关系可能变 |

---

## 5. 和相关概念的关系

| 概念 | 关系 |
|------|------|
| **SPEF** | 外部寄生交换格式；本命令的 reference |
| **StarRC / Quantus** | 产生 SPEF 的提取工具 |
| **Innovus 内建 extractRC** | 内部快速 RC；被 factor 缩放 |
| **set_rc / setExtractRCMode 等** | 另一类直接设 RC 参数的命令；`generateRCFactor` 是「对比生成」 |
| **timeDesign / optDesign** | 使用（已校准的）RC 做时序分析与优化 |

类比：

> StarRC 的 SPEF 是实验室精密秤；Innovus 内部是厨房秤。  
> `generateRCFactor` = 用精密秤标定厨房秤该乘多少。

---

## 6. 读命令时的完整语义（复述）

对本条命令可以这样说：

1. 打开 **Pre-Route** RC factor 生成（`-preroute true`）  
2. 以 **medium** effort 生成 **Post-Route** RC factor（`-postroute medium`）  
3. 参考数据来自 **外部 SPEF**（`-reference externalSpef`）  
4. 用 **`spef.map`** 对齐 SPEF 与设计中的 net 名（`-spefMapFile spef.map`）  

目的：缩小 Innovus 内部时序与外部提取结果的差距，减少「PR 里看起来过了、Signoff 却爆」的情况。

---

## 7. 面试 / 学习一句话

> `generateRCFactor` 根据外部 SPEF 生成 Pre/Post-Route 的 RC 缩放系数，校准 Innovus 内部寄生估计；`-spefMapFile` 负责 net 名映射。它服务 PR 阶段时序可信度，不能替代最终 SPEF Signoff。

---

## 延伸阅读

- [21 - StarRC 入门](../../21-starrc-入门.md)
- [21 - STA 输入文件入门](../../21-sta-input-files-入门.md)
- [47 - RC 模型入门](../../47-rc-model-入门.md)
- [Skew 与 RC](../2026_07_14/skew-and-rc.md)
- [本目录 · timeDesign -preCTS](./timedesign-prects.md)
