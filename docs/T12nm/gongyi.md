# FinFET：FEOL / MEOL / BEOL 与工具如何「对设计透明」

> 日期：2026-09-15（补充 FinFET Process 挑战）  
> 来源：课件截图整理  
> 阶段：T12nm / 工艺基础

---

## 原图 1：FinFET 分层与工具透明化

![FinFET：BEOL DPT；StarRC/HSPICE 与 foundry](./images/finfet-beol-meol-feol-tools.png)

---

## 一句话

**FinFET** 把制造分成 **FEOL → MEOL → BEOL**；EDA 与 foundry 协作，把 **DPT、三维器件寄生** 等复杂度尽量做成对设计团队 **transparent**（设计师不必手管每一层工艺细节）。

---

## 三层结构（图中自上而下）

```
BEOL（后道互连）  ← 金属层堆叠
        ↓
MEOL（中道）      ← 接触 / 插塞，连上金属与下器件
        ↓
FEOL（前道）      ← FinFET：Fin + Gate 包覆 + S/D + Oxide，在 Silicon Substrate 上
```

| 段 | 图示 | 内容 |
|----|------|------|
| **BEOL** | 上层密排竖线（金属） | 互连金属层；规则复杂，含 **DPT**（Double Patterning） |
| **MEOL** | T 形接触结构 | 连接上层金属与下层器件 |
| **FEOL** | 三维 FinFET | **Gate** 包住绿色 **Fin**；标有 Source / Drain / Oxide；底为 **Silicon Substrate** |

相关概念：[FEOL 与 BEOL](../吾爱ic知识笔记/2026_07_13/feol-beol-basic-concepts.md)

---

## 工具协作（课件两点）

### 1. BEOL：ICC / ICV + DPT（蓝线下划）

> ICC/ICV collaborations for rules development  
> make **DPT** as transparent as possible to design teams

| 要点 | 说明 |
|------|------|
| **ICC / ICV** | 实现 / 验证侧与 foundry 规则协作（课件口径） |
| **DPT** | Double Patterning：先进节点金属/图形需双重曝光一类工艺 |
| **transparent** | 规则与分解尽量由工具+工艺卡消化，设计少直接碰 DPT 细节 |

### 2. MEOL / FEOL：StarRC、HSPICE（蓝圈）

> **StarRC, HSPICE** collaborations with foundries make adoption of FinFET transparent to design teams

| 工具 | 角色 |
|------|------|
| **StarRC** | 寄生抽取（RC）；FinFET 三维结构 + 互连，靠 foundry 模型卡对接 |
| **HSPICE** | 电路级仿真；器件模型与 foundry 协作，让设计按标准流程用 FinFET |

> 对后端：抽 SPEF、做 STA 时，**不必自己建模 Fin 几何**——StarRC + 工艺 nxtgrd/规则卡已把 FinFET 接进抽取流程。见 [StarRC 任务](../吾爱ic知识笔记/starrc/starrc-task.md)。

---

## 和 T12nm 的关系

12nm 等 **FinFET** 节点：前道是 Fin+Gate 包覆，后道金属带 **DPT / 密 pitch**；设计侧靠 **ICC·ICV（规则/DPT）** 与 **StarRC·HSPICE（器件+寄生）** 与 foundry 对齐，把工艺复杂度挡在工具链后面。落在实现上，就是下节说的规则暴涨 + color-aware 间距。


`这个项目 FinFET 值是 0.048`

---

## 原图 2：FinFET Process 挑战

![FinFET Process 挑战：规则数量与 multi-patterning](./images/finfet-process-challenges-dpt-rules.png)

### 一句话

> FinFET 节点下，**工艺制程**变难，冲击 **Physical Implementation / Timing Signoff / Physical Signoff**；规则数随节点飙升，后道还要懂 **same-mask / diff-mask** 的 color 间距。

### 冲击哪些阶段（左栏）

课件在 **工艺制程**（蓝线下划）下列出：

| 阶段 | 为何更难 |
|------|----------|
| **Physical Implementation** | 实现时就要满足海量 DRC / color 规则 |
| **Timing Signoff** | 寄生、corner、SI 与工艺模型更复杂 |
| **Physical Signoff** | Calibre 等签核规则量暴涨 |

手写 **N12**：把挑战落在 **12nm** 一带（图中 16/14～7nm 复杂度陡升区）。

### Design Rule Count（中栏柱状图）

| 节点 | 趋势（按图） |
|------|----------------|
| 65 → 40 → 28nm | 规则数缓增 |
| **20/22nm** 起（进 FinFET） | 开始陡升 |
| **16/14nm → 7nm** | 规则数指数级上涨 |

> 节点越先进，工具要查的 rule 越多 → 实现与签核成本上去；N12 正处于这条陡升曲线上。

### Multi-Patterning / Color 规则（右栏）

一层金属（如 **M1**）拆到多张 mask（**mask1Color / mask2Color**）：

| 情形 | 间距要求（课件） |
|------|------------------|
| 同色两图形（都是 mask1） | 间距 **≥ Same-mask spacing** |
| 异色两图形（mask1 与 mask2） | 允许 **Diff-mask spacing < Same-mask spacing**（更近也能印） |
| 三图形：mask1–mask2–mask1 | 异色之间 ≥ Diff-mask；两块同色 mask1（中间隔着 mask2）仍须 **> Min Same-mask spacing** |

图注：

> Three shapes trigger different rules!

这就是前面说的 **DPT / coloring**：同层线不只看「几何间距」，还看 **分到哪张 mask（什么 color）**。

### 目前主流 Double Pattern Process（课件清单）

![主流 Double Pattern 工艺节点](./images/double-pattern-process-nodes.png)

课件对比节点：**N7 / N16 / N12 / N22 / N28**（并列出 N28 vs N22、N16 vs N12、N7 vs S8）。

**目前主流 Double Pattern Process：**

| Foundry | 工艺（课件原文） | 备注 |
|---------|------------------|------|
| **TSMC** | TN16 FF+/FFC、**TN12 FFC**、TN07、TN05 | 图中对 TN12 / TN07 / TN05 有勾选标注 |
| **Samsung** | LN14LPP、LN11LPP、LN8LPP | |
| **SMIC** | SMIC14、SMIC12 | |
| **GF** | 22FDSOI | |

> 与本目录 **T12nm** 直接相关：TSMC **TN12 FFC** 已在主流 DPT 名单里 → 实现/签核要面对 **same-mask / diff-mask spacing** 等 color-aware DRC（见上节）。

---

## 一句话（可背）

> **FinFET = FEOL 三维管 + MEOL 接触 + BEOL 金属；DPT 靠 ICC/ICV 透明化，寄生/器件靠 StarRC/HSPICE。挑战是规则数陡升 + same/diff-mask color 间距，砸在实现与 Timing/Physical Signoff 上（N12 也在陡升区）。**

---

## 原图 3：标准反相器 INV（版图 + 电路）

![标准反相器 INV：layout 与 schematic](./images/std-inverter-inv-layout-schematic.jpg)

| 侧 | 内容 |
|----|------|
| **左 · Layout** | Cell outline；顶 **VDD bus** / 底 **Ground bus**；上半 PMOS、下半 NMOS；**n+ well tie**、**p+ substrate tie**；竖向 poly 作 **IN**，金属 **OUT**；方块为 contact |
| **右 · Schematic** | CMOS 反相器：上 PMOS（源接 VDD）、下 NMOS（源接 GND），栅接 **IN**，漏共接 **OUT** |

与前文关系：FEOL 里的管就长在这类 **OD + Poly** 上；BEOL 的 VDD/VSS rail、金属脚再接到上层互连。先进节点上 poly/金属密间距仍可能触发 **DPT / same-mask spacing** 一类规则。
