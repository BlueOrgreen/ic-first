# Powerplan：Power Ring / Stripe / Power Pin / Power Rail

> 日期：2026-07-16  
> 来源：学习问答整理

---

## 问题

讲解 Powerplan 中的 Power Ring、Stripe、Power Pin、Power Rail。

---

## 解答

这四个词不是并列的四种独立结构，而是 **同一套 PDN（Power Delivery Network）里不同层级**。按 **「电流从哪进 → 怎么送到每个 cell」** 来记。

口诀：**Pin 进门 → Ring 圈边 → Stripe 送中 → Rail 贴行 → Cell 取电**。

---

## 1. 总图：从外到内

```
封装/PCB
    ↓
Power Pin（IO Pad 上的 VDD/VSS）
    ↓
Power Ring（绕 core 一圈）
    ↓
Power Stripe / Strap（穿过 core 的粗电源主干）
    ↓  via 堆栈
Power Rail（M1 上每行 std cell 的电源轨）
    ↓
Std Cell 的 PG pin（VDD/VSS 引脚）
```

Powerplan 的目标：**供上电、供足电**——既要每个 cell 接到 VDD/VSS，又要控制 **IR Drop** 和 **EM**。

---

## 2. Power Pin（电源引脚）

在 Powerplan 语境里，**Power Pin** 通常指两层：

| 层级 | 是什么 | 作用 |
|------|--------|------|
| **芯片级** | IO Pad 上的 **VDD / VSS** pad | 电流从封装进入 die 的入口 |
| **单元级** | Std cell / Macro 上的 **PG pin** | 单元从 rail 或局部电源取电 |

芯片级 power pin 排在 **IO Ring** 最外圈，是整条 PDN 的源头。  
单元级 PG pin 在 LEF 里定义，摆到 row 上后要和 **Power Rail** 对齐连接（靠 `sroute` / follow-pin）。

---

## 3. Power Ring（电源环）

**物理上：** 沿 **core 边界** 的一圈粗金属线，VDD 一圈、VSS 一圈，像护城河把 core 圈起来。

**作用：**

- 把边缘多个 **VDD/VSS pad** 的电流先汇到 core 四周  
- 再均匀分给内部的 stripe  
- 避免电流只从某一个角灌进去

```
┌─────────────────────────┐
│  VDD Ring ═══════════   │  ← 沿 core 上/下/左/右
│  ║                    ║  │
│  ║      Core Area     ║  │
│  ║                    ║  │
│  VSS Ring ═══════════   │
└─────────────────────────┘
```

**人话：** Ring 负责 **「引进来、先铺开」**，不负责送到每个 cell。

---

## 4. Power Stripe（电源条带）

**物理上：** 高层金属（如 M3/M4/M5/M8/M9）上 **周期性穿过 core** 的粗电源线，纵/横交叉成网。

**为什么需要：**  
M1 上的 rail 很细（常见约 0.5μm 级），从 pad 流到 core 中心 **IR Drop** 会很大。Stripe 是 **主干道**，把大电流从 ring 送到 core 内部。

| 参数 | 典型范围 |
|------|----------|
| 宽度 | 2–10μm（按电流/EM 算） |
| 间距 | 50–200μm（工艺/面积权衡） |
| 方向 | 相邻层交叉（一层横、一层纵） |

和 **Strap** 的关系：实务里 stripe / strap 常混用，都指 **比 rail 粗、比 ring 细的 core 内主干**；严格分层时可记：

```
Ring（最外圈）→ Stripe（最粗主干）→ Strap（分配到各行）→ Rail（M1 细轨）
```

**人话：** Stripe 负责 **「从边缘送到中心」**。

---

## 5. Power Rail（电源轨）

**物理上：** **M1** 上沿每一行 std cell 的细电源线——通常一行 **上面 VDD、下面 VSS**。

```
Row N:   ═══ VDD rail ═══ [cell][cell][cell]...
         ─── VSS rail ───
Row N+1: ═══ VDD rail ═══ [cell][cell]...
         ─── VSS rail ───
```

**特点：**

- 在 **std cell LEF** 里就定义好了，cell 的 PG pin 贴在这条轨上  
- 相邻 cell **abut** 后，rail 首尾相接，形成贯穿整行的电源轨  
- 行与行之间靠 **via + stripe/strap** 纵向连通

**Follow Pin / Sroute：**  
Placement 后，工具用 `sroute`（follow-pin）把 cell 的 PG pin **自动接到** 本行 rail 上——这是 rail 和 cell 之间的「最后一跳」。

**人话：** Rail 是 **「最后一百米」**，每个 std cell 直接从这里取电。

---

## 6. 四者怎么配合（3D 视角）

培训笔记里的供电路径：

```
Pads（Power Pin）
    ↓
Power Ring（绕 core）
    ↓
Power Stripe（高层粗线穿过 core）
    ↓  Power Via 堆栈
Power Rail / Sroute（M1）
    ↓
Std Cell PG pin
```

高层宽 stripe 通过 **via 堆栈** 落到 M1 rail，再给标准单元供电。  
没有 stripe，只有 rail → 中心区域电压掉得厉害（IR Drop）；没有 rail，cell 没有直接取电点。

俯视示意：

```
芯片边缘
┌── VDD Pad ── VSS Pad ── VDD Pad ─────────────────┐
│  ╔════════════════ Power Ring ════════════════╗  │
│  ║  ═════ VDD Stripe（高层粗线）═════         ║  │
│  ║  │ │ │  VSS 竖向 stripe（与 VDD 交叉成网） ║  │
│  ║  ─── Row0 VDD rail ─ [cell][cell][cell]   ║  │
│  ║  ─── Row0 VSS rail ─────────────────────   ║  │
│  ╚═══════════════════════════════════════════╝  │
└──────────────────────────────────────────────────┘
```

---

## 7. 规划时要权衡什么

| 结构 | 加粗/加密的好处 | 代价 |
|------|----------------|------|
| **Ring** | 边缘供电均匀 | 占 core 边界金属 |
| **Stripe** | 中心 IR Drop 小 | 占高层金属 → **信号绕线拥塞** |
| **Rail** | 由库/row 决定，一般不改 | M1 被占后信号可用 track 少 |

原则：**先保证 Ring + 基本 Stripe 通全 chip**，再根据 IR 报告在 hotspot **局部加粗**；不要一开始就把 mesh 拉满。

两个硬指标：

| 指标 | 含义 |
|------|------|
| **IR Drop** | 电压掉太多 → cell 变慢 → setup 违例 |
| **EM** | 某段金属电流过大 → 可靠性风险 |

---

## 8. 面试速答

**Q：Ring 和 Stripe 有什么区别？**

> Ring 沿 core 边界引入并分布电流；Stripe 穿过 core 内部把电送到中心。Ring 负责「引进来」，Stripe 负责「送进去」。

**Q：Rail 和 Stripe 有什么区别？**

> Rail 是 M1 上贴 std cell 的细轨，cell 直接取电；Stripe 是高层粗金属主干道，通过 via 连到 rail。

**Q：Power Pin 指什么？**

> 芯片级是 IO Pad 的 VDD/VSS；单元级是 std cell/macro 的 PG pin，通过 rail/sroute 接入 PDN。

---

## 延伸阅读

- [吾爱 IC 培训笔记（三）§4 Powerplan](../2026_07_13/three-2026-07-13.md)
- [16 - Floorplan 入门 · Power Mesh / Power Plan](../../16-floorplan-入门.md)
- [28 - VDD/VSS 入门](../../28-vdd-vss-入门.md)
- [62 - A7 Powerplan 教程](../../62-a7-powerplan-教程.md)
- [03 - PnR 物理概念 · Stripe / Ring / Rail](../../面试汇总/03-pnr-physical-concepts-die-to-stripe.md)
- [本目录 · Floorplan 相关](../floorplan/floorplan-tasks.md)
