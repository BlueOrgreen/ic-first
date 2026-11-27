# Floorplan 加 Tapcell 是为了防止 Latch-up —— 这句话怎么理解

> 日期：2026-07-19  
> 来源：学习问答整理

---

## 问题

「在 Floorplan 阶段加 Tapcell 是为了防止 Latch-up」——解析这句话的意思。

---

## 解答

先纠正用词：口语里的「家 tapcell」应是「**加** tapcell」。

整句拆开看：

> **在 Floorplan 阶段加 Tapcell，是为了防止 Latch-up。**

这句话方向正确：Floorplan 时就把阱/衬底偏置接点插好，保证 N-Well 接 VDD、P-Substrate 接 VSS，防止闩锁。

---

## 1. 这句话在说三件事

| 片段 | 含义 |
|------|------|
| **Floorplan 阶段** | 什么时候做：布局规划阶段（摆 std cell 之前，定物理骨架时） |
| **加 Tapcell** | 做什么：往 row 里周期性插入 Well Tap 单元 |
| **防止 Latch-up** | 为什么做：避免 CMOS 寄生 SCR 闩锁，芯片内部「短路」烧毁 |

---

## 2. Tapcell 是什么

**Tapcell（Well Tap Cell）** 是 **Physical Only Cell**：没有逻辑功能，不做与或非运算。

它做的是：

- 把 **N-Well（PMOS 阱）** 通过低阻通路接到 **VDD**  
- 把 **P-Substrate（NMOS 衬底）** 接到 **VSS**  

也叫 **well tie / substrate tie**。

现代库多为 **Tapless** std cell：标准单元本身不带 tap，面积更省，所以要在 Floorplan/Placement 阶段按规则单独插 Tapcell。

培训笔记常见说法：按最大间距周期插入（例：每隔约 **58 μm**）。

> 面试回答： `Tap Cell` 摆放在 Row 上的物理单元，用来将 VDD跟N-Well 连接起来、将VSS跟 P-Substrate连接起来（用来连接电源轨），防止 latch up

---

## 3. Latch-up 是什么（为什么要防）

**Latch-up（闩锁，读音：shuān suǒ）** 是 CMOS 工艺里的寄生结构问题，和数字里的 **Latch 单元** 完全不是一回事。

粗略理解：

```
CMOS 里寄生出一对 BJT，组成 SCR 结构
    ↓
若 Well / Substrate 偏置不好（悬空或阻抗大）
    ↓
寄生 SCR 被触发 → 大电流通路
    ↓
芯片内部相当于「短路」→ 可能烧毁
```

所以必须让：

- N-Well **牢牢接 VDD**  
- P-Substrate **牢牢接 VSS**  

Tapcell 就是在版图上周期性提供这些低阻抗偏置点。

### 「组成 SCR」是什么意思

这句话是在讲 Latch-up 的物理来源：CMOS 版图里「本来没打算做 BJT」，但 **阱、衬底、源漏掺杂** 凑出来的结构 **等效出** 两个双极型晶体管；把它们交叉耦合后，就像 **可控硅（SCR）**。

| 词 | 含义 |
|----|------|
| **寄生** | 不是主动画的器件，而是掺杂结构意外形成的 |
| **BJT** | 双极结型晶体管（一对：通常 **PNP + NPN**） |
| **SCR** | Silicon Controlled Rectifier（可控硅）：一旦触发就 **正反馈锁死导通** |

典型 P 衬底 + N-Well CMOS 里，Well / Substrate / Source-Drain 区域之间多层 PN 结，可等效出 **一个 PNP + 一个 NPN**。把这两个寄生 BJT 的基极、集电极 **交叉耦合**，就等效成经典 SCR：

```
        VDD
         │
      ┌──┴──┐
      │ PNP │────┐
      └──┬──┘    │
         │       │  （交叉耦合）
         │    ┌──┴──┐
         └────│ NPN │
              └──┬──┘
                 │
                VSS
```

SCR 的特点：

1. **平时截止**（阱、衬底偏置正确、没有强触发时）  
2. **一旦被触发**（噪声、过压、阱电位漂等）→ 一个管导通，给另一个管提供基极电流  
3. **正反馈** → 两个都猛导 → **VDD 到 VSS 低阻大电流**  
4. 往往要断电才恢复 → 像被「锁住」→ **Latch-up**

因此「组成 SCR 结构」= **这对寄生 BJT 互相咬住，形成可控硅式闩锁通路**。Tapcell 把 N-Well 接牢 VDD、P-Sub 接牢 VSS，就是为了让这个寄生 SCR **难触发、难维持**。

更细图解见：[44 - Latch-up 详解](../../44-mos-gate-sd-nwell-入门.md#4-latch-up闩锁详解)

---

## 4. 为什么说「在 Floorplan 阶段」加

培训流程里，Floorplan 任务清单通常包含 Endcap + Tapcell。原因：

| 原因 | 说明 |
|------|------|
| **要占 row 位置** | Tap 按间距插在标准单元行上，需尽早规划 |
| **有最大间距规则** | 工艺规定两 tap 间距不能超过某值，否则 latch-up 风险 |
| **Placement 前就位** | 后面摆 std cell 时已知道哪些 site 被 tap 占用 |

实务上有的 flow 在 Floorplan 后、Placement 时用 `addTapCell` / `addWellTap` 插入；概念上仍归「Floorplan 阶段的物理单元准备」。

---

## 5. 和相近单元别混

| 单元 | 作用 | 防 latch-up？ |
|------|------|----------------|
| **Tapcell** | Well / Substrate 偏置 | **是** |
| **Endcap** | Row / macro 边界封口、工艺一致性 | 否（边界/DRC） |
| **Filler** | 填缝，保证 rail 连续 | 否 |
| **Decap** | 去耦电容，降电源噪声 | 否 |

口诀：**Tap 管安全（防闩锁）；Filler 管电源轨不断。**

---

## 6. 这句话对不对

**对，方向正确。**  
Floorplan 阶段加 Tapcell 的主要目的就是 **防 Latch-up**（well/substrate 偏置）。

补充两点更严谨：

1. Tap 还有助于维持阱电位稳定，减轻 **Body Effect** 漂移，但教材/面试主答仍是 **防 Latch-up**。  
2. 具体插入命令可能在 Floorplan 脚本末尾或 Placement 前，但任务归属仍是 Floorplan 物理准备。

---

## 7. 面试一句话

> Floorplan 阶段会插入 Tapcell（Well Tap）。现代 tapless 库的 std cell 不自带 tap，需要按工艺最大间距周期插入，把 N-Well 接到 VDD、P-Substrate 接到 VSS，防止 CMOS 寄生 SCR 触发 Latch-up。

---

## 延伸阅读

- [Floorplan 要做哪些事情](../floorplan/floorplan-tasks.md)
- [吾爱 IC 培训笔记（三）§3.1 TapCell](../2026_07_13/three-2026-07-13.md)
- [培训笔记（二）· Tapcell](../2026_07_10/two-2026-07-10.md)
- [44 - Latch-up / Well Tap 详解](../../44-mos-gate-sd-nwell-入门.md)
- [03 - PnR 物理概念 · Tap Cell](../../面试汇总/03-pnr-physical-concepts-die-to-stripe.md)
