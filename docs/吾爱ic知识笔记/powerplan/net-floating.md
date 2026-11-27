# Verify Net Floating 是什么意思

> 日期：2026-07-21  
> 来源：学习问答整理

---

## 问题

Verify net floating 是什么意思？

---

## 解答

**Verify net floating** = 检查设计里有没有 **浮空（floating）的 net**：逻辑上有这条网，但物理/电气上 **没接完整**，一端或整段悬空。

一句话：

> **查有没有「该通却不通」的网络**；Powerplan 场景下重点是电源地有没有接到每个该接的地方。

---

## 1. Floating 是什么

| 状态 | 含义 |
|------|------|
| **正常连通** | Driver ↔ 负载（或 Pad ↔ PG 结构 ↔ pin）形成完整通路 |
| **Floating** | 某条 net / 某个 pin **该连的没连上**，电位悬空或开路 |

常见表现：

- 某个 **pin 未接到任何金属**  
- 电源网一段 Ring/Stripe **断掉**，后面的 rail/cell 供不上电  
- 信号网只布了一截，另一端开路  
- 多电源域里接到了 **错误的空网**

---

## 2. 和 `verifyConnectivity` 的关系

跑连通性检查时，报告里常出现 **floating / unconnected / open** 一类项，口语就说：

> 在 verify **有没有 net floating**。

Powerplan 后典型命令（只查电源网 VDD）：

```tcl
verifyConnectivity -type special -noAntenna -noWeakConnect -noUnroutedNet \
  -error 1000 -warning 50 -net VDD
```

对 PG 来说：验的是 **VDD/VSS 会不会有一段浮着、cell PG pin 会不会没接到电**——也就是「供上电」有没有断点。

命令详解：[verifyConnectivity special VDD](../../命令集合/verify-connectivity-special-vdd.md)

---

## 3. 和相近说法的区别

| 说法 | 大致意思 |
|------|----------|
| **Net floating** | 网/连接悬空、开路（该通不通） |
| **Unrouted net** | 还没布线（可能故意未布，或漏布） |
| **Weak connect** | 连上了但偏弱（过细等） |
| **Short** | 不该连的连在一起（如 VDD 碰到 VSS） |

PG 短路专用命令：[verify_PG_short](../../命令集合/verify-pg-short.md)

| 对比 | Floating | Short |
|------|----------|-------|
| 问题 | 开路、悬空 | 错误短路 |
| 电源后果 | 供不上电 | 电源地短接，更严重 |

截图命令里的 `-noUnroutedNet`、`-noWeakConnect` 表示本次先不查「未布线」「弱连接」，但仍可报出 floating 等连通问题（以工具报告为准）。

---

## 4. 在 Powerplan 流程里的位置

```
创建物理供电路径（Ring / Stripe / Via / Rail / sroute）
        ↓
verifyConnectivity（special net）
        ↓
看有无 floating / open / unconnected PG
        ↓
有 → 修 PG；无 → 再结合 IR/EM 等看「供足电」
```

相关：[物理供电路径](./physical-power-path.md)、[Powerplan 要做哪些事情](../floorplan/powerplan-tasks.md)

---

## 5. 面试一句话

> Net floating = 网络电气悬空、未接完；verify net floating 就是查开路。Powerplan 后重点查 VDD/VSS 等 special net，避免「打了 PG 却有一段是浮的」。

---

## 延伸阅读

- [Powerplan「创建物理的供电路径」](./physical-power-path.md)
- [命令集合 · verifyConnectivity special VDD](../../命令集合/verify-connectivity-special-vdd.md)
- [sroute（Special Route）](../2026_07_21/sroute-special-route.md)
- [M1 pin 与 PG pin](../floorplan/m1-pin-and-pg-pin.md)
- [46 - IR Drop 入门](../../46-ir-drop-入门.md)
