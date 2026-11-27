# Powerplan「创建物理的供电路径」是什么意思

> 日期：2026-07-21  
> 来源：学习问答整理

---

## 问题

培训/笔记里说：

> Powerplan 创建物理的供电路径。

这句话怎么理解？「物理」相对什么？「供电路径」具体指什么？

---

## 解答

这句话是在强调：Powerplan 不是在 RTL/SDC 里「声明有个 VDD」，而是在版图上 **真正画出（创建）一整条从芯片外到每个单元的金属+过孔通路**，让电流能流过去。

一句话：

> **逻辑上知道要供电不够；Powerplan 负责把「电从哪进、经哪层金属、落到哪根轨、进哪个 PG pin」在物理几何上建出来。**

---

## 1. 先拆开读这句话

| 片段 | 含义 |
|------|------|
| **Powerplan** | 电源规划阶段：打 PG（Ring / Stripe / Via / Rail / sroute…） |
| **创建** | 在设计数据库里生成金属形状、via、special net 连接（不是口头约定） |
| **物理的** | 有层、有坐标、有宽度的 **版图几何**；可提寄生、可查 IR/EM |
| **供电路径** | 电流从 **Pad → … → Cell PG pin** 的连续通路 |

对比「非物理」的说法：

| 层面 | 例子 | 算不算 Powerplan 建的「物理路径」 |
|------|------|-----------------------------------|
| 逻辑 / 约束 | 网表有 `VDD`、UPF 写 power domain | 否，只是「要供电」的意图 |
| 库描述 | LEF 里 cell 有 PG pin 形状 | 否，只是单元自己的脚 |
| **Powerplan** | Ring、Stripe、Via、Rail、sroute 连上 | **是**，整条路径被创建出来 |

---

## 2. 「供电路径」具体长什么样

标准路径（从外到内）：

```
封装 / PCB
    ↓
Power Pin（IO Pad 上的 VDD/VSS）     ← 电流入口
    ↓
Power Ring（绕 core 的粗金属环）     ← 引进来、先铺开
    ↓
Power Stripe / Mesh（穿过 core）     ← 送到内部各处
    ↓  Power Via 堆栈
Power Rail（通常 M1，沿 row）         ← 贴到每一行
    ↓  sroute / follow-pin
Std Cell / Macro 的 PG pin            ← 单元真正取电
    ↓
单元内部晶体管
```

Powerplan「创建」的，就是把上面每一段 **变成可连接的物理结构**，并保证段与段之间导通。

口诀：**Pin 进门 → Ring 圈边 → Stripe 送中 → Via 下落 → Rail 贴行 → sroute 进脚。**

详见：[Ring / Stripe / Pin / Rail](../2026_07_16/powerplan-ring-stripe-pin-rail.md)、[M1 pin 与 PG pin](../floorplan/m1-pin-and-pg-pin.md)、[sroute](../2026_07_21/sroute-special-route.md)

---

## 3. 为什么强调「物理」

因为后端里还有很多「看起来像电源、但还不是路径」的东西：

| 概念 | 说明 |
|------|------|
| **逻辑电源网名** | `VDD`/`VSS` 在 netlist 里存在 |
| **globalNetConnect** | 把同名 pin 绑到同一条 PG net（连接关系），几何可能尚未完备 |
| **物理供电路径** | 有足够宽的金属 + via + rail + sroute，电流真能流、压降可控 |

所以：

- 只 connect、不打 stripe → 可能「逻辑上连了、物理上供不动」  
- Powerplan 的目标是：**供上电、供足电**（通路存在 + IR/EM 可接受）

---

## 4. 和 Floorplan、信号布线的边界

| 阶段 | 创建什么「路径」 |
|------|----------------|
| **Floorplan** | Die/core、Macro、IO 位置等 **骨架**；一般不建完整 PDN |
| **Powerplan** | **电源/地的物理路径（PDN）** |
| **Route（信号）** | 数据/时钟等 **信号** 金属路径，不是供电主干 |

口语「打 PG」≈ 做 Powerplan、创建这条物理供电路径。  
「打 global」（信号 Global Route）是另一回事。

任务清单见：[Powerplan 要做哪些事情](../floorplan/powerplan-tasks.md)

---

## 5. 「路径」还隐含哪些工程要求

不只是「连上」一条细线，物理供电路径还要满足：

| 要求 | 含义 |
|------|------|
| **连续性** | Pad 到每个 PG pin 不断开 |
| **足够截面积** | Stripe/via 够粗、够密 → 控 **IR Drop**、**EM** |
| **分层合理** | 高层送大电流，底层贴 rail 进 cell |
| **覆盖均匀** | 别让角落 cell 离 stripe 太远 |
| **Macro 特殊处理** | Hard IP 的 PG pin 也要接到物理网络 |

因此「创建路径」= **拓扑连通 + 电气可承载**，不是画根线了事。

---

## 6. 用类比记

| 城市供电 | 芯片 Powerplan |
|----------|----------------|
| 变电站进线 | Power Pad |
| 环城高压 | Power Ring |
| 主干道电缆 | Power Stripe / Mesh |
| 分线箱 / 楼层总线 | Via → Rail |
| 入户电线接到电器 | sroute → PG pin |

**Powerplan = 把整座城的电网在地图（版图）上铺出来。**

---

## 7. 面试一句话

> Powerplan 创建的是 **物理供电路径（PDN）**：从 VDD/VSS Pad 经 Ring、Stripe、Via、Rail、sroute 到每个 cell/macro 的 PG pin；强调的是版图上真实金属通路，而不只是逻辑上有电源名。目标是供上电、供足电。

---

## 延伸阅读

- [Powerplan 要做哪些事情](../floorplan/powerplan-tasks.md)
- [Powerplan：Ring / Stripe / Pin / Rail](../2026_07_16/powerplan-ring-stripe-pin-rail.md)
- [M1 pin 与 PG pin](../floorplan/m1-pin-and-pg-pin.md)
- [sroute（Special Route）](../2026_07_21/sroute-special-route.md)
- [命令集合 · verifyConnectivity special VDD](../../命令集合/verify-connectivity-special-vdd.md)
- [Verify Net Floating](./net-floating.md)
- [VDD 和 VDD_LOCAL](./vdd-and-vdd-local.md)
- [Powerplan 阶段检查 DRC 的目的和重要性](./powerplan-drc-purpose.md)
- [46 - IR Drop 入门](../../46-ir-drop-入门.md)
- [28 - VDD 与 VSS 入门](../../28-vdd-vss-入门.md)
- [62 - A7 Powerplan 教程](../../62-a7-powerplan-教程.md)
