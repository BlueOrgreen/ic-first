# Powerplan 要做哪些事情

> 日期：2026-07-16  
> 来源：学习问答整理

---

## 问题

Powerplan 要做哪些事情？

---

## 解答

**Powerplan（电源规划）** 是 Floorplan 之后的独立一步：在摆标准单元之前，把 **VDD/VSS 从 Pad 送到每个 std cell / macro** 的供电网络建好。

目标就两句：**供上电、供足电**。

```
Floorplan（定骨架）
        ↓
   Powerplan  ← 建电网（ring/stripe/mesh/via/sroute）
        ↓
   Placement → CTS → Routing
```

**和 Floorplan 的边界：** Floorplan 定 die、macro、IO、约束；**Ring / Stripe / Mesh / Via / Sroute 属于 Powerplan**。两步相邻、常一起迭代，但概念上要分开。详见 [Floorplan 要做哪些事情](./floorplan-tasks.md)。

---

## 1. Powerplan 主要要做的事

按常见实操顺序：

| 步骤 | 做什么 | 一句话 |
|------|--------|--------|
| 1 | **确认供电入口** | VDD/VSS **IO Pad** 位置、数量是否够 |
| 2 | **建 Power Ring** | 沿 core 边界一圈 VDD/VSS 环，把 pad 电流引进 core |
| 3 | **建 Power Stripe / Strap / Mesh** | 高层粗金属穿过 core，把电送到内部 |
| 4 | **打 Power Via** | 高层 stripe 通过 via 堆栈落到 M1 / row rail |
| 5 | **Sroute / Follow Pin** | 把 std cell 的 PG pin 接到本行 **Power Rail** |
| 6 | **Macro 供电** | 大 IP 的 VDD/VSS pin 接到 ring/stripe（常需局部加粗） |
| 7 | **校验与权衡** | 估 IR Drop / EM，调 stripe 宽度与间距 |

培训笔记 Powerplan 清单（§4）：

- 芯片供电网络  
- 标准：**供上电、供足电**  
- 常见打法：**Power Ring / Power Stripe / Follow Pin / Sroute / Power via**

---

## 2. 供电路径（从外到内）

```
Power Pin（IO Pad 的 VDD/VSS）
    ↓
Power Ring（绕 core）
    ↓
Power Stripe / Mesh（高层粗线穿过 core）
    ↓  Power Via
Power Rail（M1 每行电源轨）
    ↓  Sroute / Follow Pin
Std Cell / Macro 的 PG pin
```

| 结构 | 层级 | 作用 |
|------|------|------|
| **Power Pin** | 芯片级 / 单元级 | Pad 入口；cell 的 PG pin 取电点 |
| **Power Ring** | 沿 core 边界 | 「引进来、先铺开」 |
| **Power Stripe** | 高层金属穿过 core | 「从边缘送到中心」 |
| **Power Rail** | M1 每行细轨 | 「最后一百米」，cell 直接取电 |
| **Sroute** | M1 连接 | cell PG pin 自动贴到 rail |

---

## 3. 规划时要算 / 要权衡什么

Powerplan 不是画几根线就完，核心是 **电流能不能送到位**：

| 指标 | 关心什么 | 做法 |
|------|----------|------|
| **IR Drop** | 电压掉太多 → cell 变慢 → setup 违例 | stripe **加宽、加密** |
| **EM** | 电流密度过大 → 金属长期损坏 | 每条 stripe **足够宽** |
| **供电均匀性** | 芯片中心电压最低 | 合理定 stripe **数量与间距** |
| **布线资源** | stripe 占高层金属 | 太密 → 信号 route 拥塞 |

手算流程（见 [62 - A7 Powerplan 教程](../../62-a7-powerplan-教程.md)）：

```
功耗 P → 电流 I → 每边电流 I_side
    → EM 要求的最小线宽
    → IR Drop 要求的最小线宽
    → 取较大值 → 定 stripe 宽度、条数、间距
```

### 电源网 vs 布线资源的权衡

| 加粗/加密电源 | 好处 | 代价 |
|---------------|------|------|
| 更多 stripe / 更密 mesh | IR Drop 小、供电稳 | 占 M4/M5 等层 → **信号布线拥塞** |

原则：**先保证 Ring + 基本 Stripe 通全 chip**，再根据 IR 报告在 hotspot **局部加粗**；不要一开始就把 mesh 拉满。

---

## 4. 与 Floorplan 怎么衔接

```
Floorplan（定骨架）
    → 摆 Macro（定通道）
    → 分配 IO（含 VDD/VSS Pad）
    → Powerplan（建 Ring / Stripe / Mesh）  ← 本阶段
    → 反查 Die Size（电源占金属、macro 占面积 → 不够就加大或调利用率）
```

联动关系：

| 联动 | 说明 |
|------|------|
| **IO Pad → Ring** | VDD/VSS pad 应沿边缘**均匀分布**，避免某一侧供电弱 |
| **Macro → Stripe** | 大 macro 抽电流猛，旁侧常需**局部加粗 stripe** |
| **Stripe → 布线** | stripe 越密，高层金属被占越多 → 信号 route 拥塞 |
| **Stripe → Die Size** | 电源太弱要加密 stripe → 可能需扩大 die 或调整利用率 |

口诀：**先定有多大 → 大块放哪 → 信号从哪进出 →（Powerplan）电怎么送到每个 cell**；Floorplan 与 Powerplan 通常要迭代 2–3 轮。

---

## 5. 还会顺带考虑的（进阶）

- **多电源域**：voltage island、独立 ring/stripe、level shifter 区域  
- **Macro 特殊供电**：模拟 IP、SRAM 的 VDD/VSS 可能需独立网络  
- **Decap 规划**：高翻转区后期加 decap 缓冲电源噪声（常在 route 后，但 Powerplan 阶段可预留区域）  
- **Signoff 预估**：Floorplan/Powerplan 阶段靠经验估 IR；正式分析用 RedHawk / Voltus  

---

## 6. 面试一句话

> **Powerplan** 在 Floorplan 之后，为标准单元和 macro 建供电网络：ring 引进电流，stripe/mesh 送到 core 内部，via 落到 M1 rail，sroute 把 cell PG pin 接上；目标是**供上电、供足电**，控制 IR Drop 和 EM。

**为什么要在 Placement 前做：** PG 网络此时建立，后期难大改；电源太弱会导致 IR Drop 大、cell 变慢、时序违例。

---

## 延伸阅读

- [Floorplan 要做哪些事情](./floorplan-tasks.md)
- [Powerplan：Ring / Stripe / Pin / Rail](../2026_07_16/powerplan-ring-stripe-pin-rail.md)
- [吾爱 IC 培训笔记（三）§4 Powerplan](../2026_07_13/three-2026-07-13.md)
- [16 - Floorplan 入门 · Power Mesh](../../16-floorplan-入门.md)
- [62 - A7 Powerplan 教程](../../62-a7-powerplan-教程.md)
- [46 - IR Drop 入门](../../46-ir-drop-入门.md)
- [28 - VDD/VSS 入门](../../28-vdd-vss-入门.md)
- [M1 pin 与 PG pin](./m1-pin-and-pg-pin.md)
- [Powerplan「创建物理的供电路径」](../powerplan/physical-power-path.md)
