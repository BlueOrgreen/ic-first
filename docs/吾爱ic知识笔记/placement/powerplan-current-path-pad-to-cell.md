# Powerplan 电流导入原理：IO Pad → Ring → …

> 日期：2026-08-03  
> 来源：学习问答整理  
> 存放：Placement 阶段笔记（供电与摆放衔接）

---

## 问题

Powerplan 里电流怎么导入？从 **IO Pad → Power Ring（电源环）** 之后还怎么走？

---

## 解答

电流不是「Pad 一下就到 cell」，而是沿 **PDN（Power Delivery Network）** 从外到内逐级送电：

```
封装 / PCB
    ↓
IO Power Pad（VDD / VSS）          ← 电流入口
    ↓
Power Ring（电源环，绕 core）      ← 引进来、沿四周铺开
    ↓
Power Stripe / Mesh（电源条带）    ← 送进 core 内部
    ↓  Power Via 堆栈（高层 → 低层）
Power Rail（常为 M1，沿 std cell row）
    ↓  sroute / follow-pin
Std Cell / Macro 的 PG pin         ← 单元真正取电
    ↓
单元内部晶体管
```

口诀：**Pad 进门 → Ring 圈边 → Stripe 送中 → Via 下落 → Rail 贴行 → sroute 进脚。**

---

## 1. IO Pad：电流从哪进来

| 项 | 说明 |
|----|------|
| 是什么 | 封装连到 die 的 **电源/地 Pad**（芯片级 Power Pin） |
| 作用 | 整颗芯片的电流入口；VDD、VSS 通常多 pad 分散布置 |
| 注意 | 只靠几个 pad「从角灌」→ 边缘 IR Drop 大，所以后面要 Ring 先摊开 |

---

## 2. Power Ring：Pad 之后第一站

**Power Ring** = 沿 **core 边界** 的粗金属环（VDD 一圈、VSS 一圈，常多层）。

| 作用 | 说明 |
|------|------|
| 汇流 | 把四周多个 Pad 的电流先接到环上 |
| 均流 | 电流沿环四周分布，再往里送 |
| 边界 | 圈住 core，给内部 Stripe 提供「边沿电源总线」 |

> Ring：**引进来、先铺开**；还不负责送到每一行 cell。

---

## 3. Ring 之后：完整后续链路

### 3.1 Power Stripe / Mesh（送进内部）

- 从 Ring **伸进 core** 的粗电源主干（常高层 metal，纵/横成网）
- 把电流从边缘送到芯片中心，降低中心 **IR Drop**
- 相对 Ring：Ring 在边，Stripe 在「肚子」里

### 3.2 Power Via（层间下落）

- Stripe 多在 **高层**，std cell 电源轨多在 **M1**
- 用 **via 堆栈** 把高层电源接到低层 Rail
- 缺 via / via 太稀 → 局部供不上电、IR/EM 变差

### 3.3 Power Rail（贴每一行）

- 通常 **M1** 上沿 **Standard Cell Row** 的 VDD/VSS 轨
- 和 std cell 的 PG pin 高度对齐，整行共享
- 有空隙未填 filler 时，rail 可能断 → cell 取不到电

### 3.4 sroute / follow-pin（最后一跳）

- 把每个 std cell 的 **PG pin** 接到本行 Rail
- 这是供电的「焊到脚上」一步；Stripe/Rail 铺好但没 sroute，cell 仍可能浮空

### 3.5 Macro / Memory

- Macro 常有自己的 PG pin，接到 Stripe / 专用电源，不一定走 std cell 那套 follow-pin
- 摆 macro 时要预留供电通道（与 Placement / Halo 相关）

---

## 4. 一张图串起来

```
┌─ IO Pad (VDD/VSS) ─────────────────────────────┐
│         ↓                                      │
│    Power Ring（绕 core）                        │
│         ↓                                      │
│    ┌──── Stripe / Mesh（穿过 core）────┐       │
│    │            ↓ Via                  │       │
│    │     M1 Power Rail（沿 Row）        │       │
│    │            ↓ sroute               │       │
│    │     Std Cell PG pin → 管子取电     │       │
│    └───────────────────────────────────┘       │
└────────────────────────────────────────────────┘
```

---

## 5. 和 Placement 的关系（为何放在本目录）

| 阶段 | 和供电的关系 |
|------|----------------|
| **Powerplan** | 建好 Pad→Ring→Stripe→Via→Rail→sroute 的物理路径 |
| **Placement** | std cell 摆进 row，PG pin 必须能落到 Rail 上取电 |
| 验收相关 | density / congestion 过挤会挤占布线与插 buffer 空间；供电不足则表现为 IR Drop（后续分析） |

没有健全的 PDN，Placement 再好看，单元也可能 **电供不稳 / 局部 IR 差**。

---

## 6. 一句话总结

> **电流：IO Pad 进入 → Power Ring 沿 core 均流 → Stripe 送入内部 → Via 落到 M1 Rail → sroute 进 PG pin。**  
> Ring 只是第二段；后面还有 Stripe / Via / Rail / sroute 才算供到每个 cell。

---

## 相关文档

- [创建物理的供电路径](../powerplan/physical-power-path.md)
- [Ring / Stripe / Pin / Rail](../2026_07_16/powerplan-ring-stripe-pin-rail.md)
- [Follow Pin 与 M8/M9](../powerplan/follow-pin-m1-m8-m9.md)
- [sroute](../2026_07_21/sroute-special-route.md)
- [M1 pin 与 PG pin](../floorplan/m1-pin-and-pg-pin.md)
- [Placement 任务](./placement-task.md)
