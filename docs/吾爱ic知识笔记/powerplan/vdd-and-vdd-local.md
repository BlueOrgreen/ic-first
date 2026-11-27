# VDD 和 VDD_LOCAL 是什么意思

> 日期：2026-07-21  
> 来源：学习问答整理

---

## 问题

解释一下 **VDD** 和 **VDD_LOCAL**。

---

## 解答

二者都是 **电源网名**，差别在 **谁一直有电、谁可以被关掉**。

| 网名 | 含义 |
|------|------|
| **VDD** | 主电源 / 常开电源（always-on），从 Pad 进来的「真电源」 |
| **VDD_LOCAL** | **局部 / 被开关后的电源**（常叫 virtual VDD），只给某一块可关断逻辑供电 |

命名因项目而异：`VDD_LOCAL`、`VVDD`、`VDD_SW`、`VDD_core_gated` 等，意思一类。

一句话：

> **VDD = 总闸前面的电；VDD_LOCAL = 总闸后面、只给这一片逻辑用的电。**

---

## 1. 有 Power Switch 时的关系

```
Pad / Ring / Stripe
        │
        ▼
      VDD（常开）
        │
   ┌────┴────┐
   │ Power   │  ← 电源开关 cell（header/footer）
   │ Switch  │
   └────┬────┘
        ▼
  VDD_LOCAL（局部电源）
        │
        ▼
  可关断域里的 std cell PG pin
```

| 开关状态 | 结果 |
|----------|------|
| **打开** | VDD → VDD_LOCAL，这块逻辑正常工作 |
| **关掉** | VDD_LOCAL 掉电，漏电大减；VDD 上 always-on 逻辑仍可工作（保留寄存器、隔离等） |

Power Switch 负责通断；Power Stripe 负责送电金属，二者不是一类东西。Stripe 见：[Ring / Stripe / Pin / Rail](../2026_07_16/powerplan-ring-stripe-pin-rail.md)。

---

## 2. 对比表

| | **VDD** | **VDD_LOCAL** |
|--|---------|----------------|
| 角色 | 全局 / 常开供电 | 域内局部供电 |
| 来源 | Pad → Ring / Stripe | 经 **Power Switch** 从 VDD 下来 |
| 能否关断 | 一般不关（或整芯片关机） | **可以**（power gating） |
| 谁接 | Always-on cell、switch 输入侧 | 可关断域里的普通逻辑 cell |
| Powerplan | 常有完整 Ring / Stripe | 域内另有 stripe / rail，接在 switch **之后** |

---

## 3. 没有开关时

若设计只有单一电源、没有 power gating，可能 **只有 VDD**，没有 `VDD_LOCAL`。

出现 `VDD_LOCAL` 通常说明：做了 **多电源域 / 可关断域**。

---

## 4. 和 VSS 的关系

地网往往仍是共享的 **VSS**（或分域地）；开关多做在 **电源侧（header）**，所以常见是「VDD vs VDD_LOCAL」，而不是两套地。

连通性检查时要对实际网名分别 verify，例如：

```tcl
verifyConnectivity -type special ... -net VDD
verifyConnectivity -type special ... -net VDD_LOCAL
```

相关：[Net Floating](./net-floating.md)、[verifyConnectivity](../../命令集合/verify-connectivity-special-vdd.md)

---

## 5. 面试一句话

> VDD 是 always-on 主电源；VDD_LOCAL 是经 power switch 之后的局部电源，可随域关断。Powerplan 要分别建/接到这两套（或两段）物理供电路径。

---

## 延伸阅读

- [Powerplan「创建物理的供电路径」](./physical-power-path.md)
- [Net Floating](./net-floating.md)
- [M1 pin 与 PG pin](../floorplan/m1-pin-and-pg-pin.md)
- [Powerplan：Ring / Stripe / Pin / Rail](../2026_07_16/powerplan-ring-stripe-pin-rail.md)
- [28 - VDD 与 VSS 入门](../../28-vdd-vss-入门.md)
- [16 - Floorplan · 多电源 / power switch](../../16-floorplan-入门.md)
