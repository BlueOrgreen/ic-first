# Powerplan 阶段：要做哪些 Verify，以及查 DRC 的目的和重要性

> 日期：2026-07-21  
> 来源：学习问答整理

---

## 问题

1. 做完 Powerplan 要做哪些 verify 检查？  
2. 其中检查 DRC 的目的是什么？为什么重要？

---

## 解答概要

做完打 PG 后，至少按 **「断 → 短 → 规则」** 做完实现侧三件套，再补电气粗验；流片前还要用 **Calibre** 做 DRC 验收。

一句话（DRC）：

> **Powerplan 的 DRC = 给物理供电路径做「工艺合格证」初检。**

---

## 1. Powerplan 后要做哪些 Verify

### 1.1 必做三件套

| 顺序 | 检查 | 命令 / 工具 | 查什么 |
|------|------|-------------|--------|
| 1 | **连通性** | `verifyConnectivity -type special -net VDD/VSS…` | 该通的通了吗（有无 floating / 开路） |
| 2 | **PG 短路** | `verify_PG_short …` | 不该通的碰到了吗（VDD↔VSS 等） |
| 3 | **实现 DRC** | `verify_drc` | 线宽、间距、via 等几何规则 |

```
打完 Ring / Stripe / Via / Rail / sroute
    ↓
verifyConnectivity（special）  → 有没有断
        ↓
verify_PG_short                → 有没有短
        ↓
verify_drc                     → 几何规则过不过
        ↓
通过后再 Place / Route …
```

| 检查 | 过了只说明 |
|------|------------|
| Connectivity | 该通的通了 |
| PG short | 没和地网短在一起 |
| **DRC** | 线宽/间距等 **foundry 规则** 也过了 |

例如：两根线间距小于最小值——可能还没短路，但 **DRC 已挂**，制造/可靠性不过。

命令详解：

- [verifyConnectivity](../../命令集合/verify-connectivity-special-vdd.md)
- [verify_PG_short](../../命令集合/verify-pg-short.md)
- [verify_drc](../../命令集合/verify-drc.md)

相关概念：[Net Floating](./net-floating.md)

### 1.2 电气是否「够」（建议做）

| 检查 | 目的 |
|------|------|
| **IR Drop**（早期粗估） | 压降是否超项目门限 |
| **EM** | stripe/via 电流密度是否过大 |
| **覆盖均匀性** | 中心、角落、Macro 旁是否供电偏弱 |

这是「供足电」；§1.1 三件套偏「供上电 + 几何合法」。

### 1.3 验收层（实现 DRC 不能替代）

| 检查 | 工具 | 说明 |
|------|------|------|
| **Signoff DRC** | **Calibre**（或项目指定 PV） | 验收工具，最终 DRC clean 通常以它为准 |

Innovus `verify_drc` = 实现阶段快速收敛；**Calibre = 验收**。详见 [verify_drc · 为何还要 Calibre](../../命令集合/verify-drc.md)。

### 1.4 多电源时别漏

- 分别查各电源网：`VDD`、`VSS`、`VDD_LOCAL` 等  
- 域与域、always-on 与可关断域不要错接、误短  

见：[VDD 和 VDD_LOCAL](./vdd-and-vdd-local.md)

### 1.5 和后续阶段的 Verify（对照）

| 阶段 | 常见 verify |
|------|-------------|
| **Powerplan 后** | Connectivity + PG short + `verify_drc` + IR/EM 粗验 |
| Route 后 | 更全的 DRC、antenna、连通（含信号） |
| Signoff | PT 时序、Calibre DRC/LVS、IR Signoff 等 |

---

## 2. 查 DRC 的目的是什么

打完 PG 后跑 DRC，主要想确认：

| 目的 | 具体在验什么 |
|------|----------------|
| **几何合法** | 电源金属线宽、间距、via enclosure 等是否满足工艺 |
| **结构可制造** | 不是只「电连上了」，而是 **画出来的 shape 能做出来** |
| **早发现、早改** | PG 还在改得动的时候修，避免 Place/Route 后再推倒电源网 |
| **和连通/短路互补** | Connectivity 查断、PG short 查短，**DRC 查规则** |

> **Powerplan 的 DRC = 给物理供电路径做「工艺合格证」初检。**

---

## 3. 为什么重要

### 3.1 PG 占的是高层、粗线，违例代价大

Stripe / Ring 又宽又密，最容易踩：

- 间距不够  
- via 阵列不合规  
- 线宽 / 密度规则  

这类问题若拖到后期，改的是 **整片电源骨架**，比改一根信号线贵得多。

### 3.2 后面 Placement / Route 都建在这张网上

```
Powerplan（含 DRC 收敛）
    ↓
Placement（cell 靠 rail 取电）
    ↓
Route（信号绕开 / 钻过电源金属）
```

电源几何若不合规：

- sroute、rail 连续会出问题  
- 信号绕线空间被「歪」的 PG 挤乱  
- 后期为修 DRC 挪 stripe → 时序、拥塞一起抖

### 3.3 「通了」≠「合法」

连通和不短路只回答电气对错；**DRC 回答工艺能不能做**。三者缺一不可。

相关：[物理供电路径](./physical-power-path.md)

### 3.4 实现 DRC 是收敛手段，不是最终验收

| | **Innovus `verify_drc`** | **Calibre DRC** |
|--|-------------------------|-----------------|
| 阶段 | Powerplan / 实现中快速迭代 | 流片前 **验收 / 签核** |
| 作用 | 早收敛 PG 违例 | 最终「DRC clean」通常以它为准 |

Powerplan 阶段不先收敛，Signoff 会被大量 PG 违例淹没。

---

## 4. 不查会怎样（典型后果）

- 电源 spacing / via 违例堆到 post-route 才爆 → **大改 PDN**  
- 为改善 IR 加粗 stripe 又引入新 DRC → 反复横跳  
- Calibre 验收阶段才发现系统性 PG 违例 → **进度风险最高**  

---

## 5. 面试一句话

> Powerplan 后至少做 Connectivity（断）、PG short（短）、`verify_drc`（规则），并建议做 IR/EM 粗验；流片前用 Calibre 验收。查 DRC 是为了在供电网刚建好时确认几何合工艺，违例越晚改代价越大，「连通/不短路」代替不了设计规则检查。

---

## 延伸阅读

- [Powerplan「创建物理的供电路径」](./physical-power-path.md)
- [Powerplan 要做哪些事情](../floorplan/powerplan-tasks.md)
- [命令集合 · verify_drc](../../命令集合/verify-drc.md)
- [命令集合 · verify_PG_short](../../命令集合/verify-pg-short.md)
- [命令集合 · verifyConnectivity](../../命令集合/verify-connectivity-special-vdd.md)
- [Net Floating](./net-floating.md)
- [VDD 和 VDD_LOCAL](./vdd-and-vdd-local.md)
- [25 - Physical Verification 入门](../../25-physical-verification-入门.md)
