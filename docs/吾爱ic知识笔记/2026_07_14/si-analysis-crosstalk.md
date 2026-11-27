# SI Analysis：Crosstalk 串扰

> 日期：2026-07-14  
> 来源：课件解析 + 学习问答整理

---

## 问题

解析 SI Analysis（Crosstalk）课件，讲解涉及的基础概念。

---

## 课件图

![SI Analysis — Crosstalk](./images/01-si-analysis-crosstalk.png)

---

## 解答

标题是 **SI Analysis（信号完整性分析）**，核心是讲 **Crosstalk（串扰）**：相邻金属线之间通过耦合电容互相「串音」，进而影响功能和时序。

课件定义：

> **Crosstalk** = 多条正在翻转的线（**aggressors**）通过 **耦合电容 Cc**，把电压跳变传递到另一条静止或翻转中的线（**victim**）上。

---

## 1. 图中间结构

```
  net1 ──[buffer]── 正在翻转  → Aggressor（攻击者）
           │
          Cc  ← 两条平行 metal 之间的寄生耦合电容
           │
  net2 ──[buffer]── 被影响     → Victim（受害者）
```

| 术语 | 含义 |
|------|------|
| **Aggressor Net** | 正在切换、制造干扰的 net |
| **Victim Net** | 被干扰的 net |
| **Cc** | 耦合电容 —— 两条相邻走线形成的寄生电容，是串扰的物理桥梁 |

课件下方强调：角色是**相对**的——每条 net 既可能是别人的 aggressor，也可能同时被很多 aggressor 攻击。因此分析必须是 **iterative（迭代）** 的。

---

## 2. 两个关键后果

### 2.1 Victim 本来静止 → Glitch（功能噪声）

Victim 本应保持恒定电平（0 或 1），Aggressor 翻转时，通过 Cc 在 Victim 上「抠」出一个尖峰：

- 尖峰够大 → 可能被当成假时钟 / 假数据沿
- 结果：**功能性错误（glitch）**

### 2.2 Victim 也在翻转 → Delta Delay（时序噪声）

双方同时切换时，耦合会让 Victim 边沿变快或变慢。课件手写 **delta** 即指 **Delta Delay（串扰引起的延迟增量）**。

| 相对方向 | 效果（直觉） | 时序影响 |
|----------|--------------|----------|
| 同向翻转 | 边沿被「推一把」，往往变快 | Hold 更危险、或 setup 留量变化 |
| 反向翻转 | 边沿被「拖一把」，往往变慢 | Setup 更危险 |

| 类型 | Victim 状态 | 主要风险 |
|------|-------------|----------|
| **Glitch / Noise** | 静态 | 功能错误 |
| **Delta Delay** | 同步翻转 | Setup / Hold 违例 |

---

## 3. 相关基础概念

### 3.1 SI（Signal Integrity）

关注信号波形是否「干净、可预期」：有没有毛刺、边沿是否被拖慢/加快、噪声会不会被下游错认。  
Crosstalk 是后端 SI 里最常见的一项。

### 3.2 Cc（耦合电容）

同层相邻走线之间产生。直觉公式（见 [47 - RC 模型 §4](../../47-rc-model-入门.md#4-耦合电容-cc同层相邻走线)）：

```
Cc ∝ T / S
```

| 变化 | 对 Cc 的影响 |
|------|-------------|
| **S（间距）增大** | Cc **减小** → 串扰减弱 |
| **T（线厚）增大** | Cc **增大** |

这也是 **NDR（加宽、加间距）** 常用于 clock 的原因：在物理层压 Cc，减小时钟上的串扰和 delay 不确定性。详见 [NDR 与时钟树综合](../2026_07_13/ndr-in-cts.md)。

### 3.3 Aggressor / Victim 多对多

| 角色 | 含义 |
|------|------|
| Aggressor | 噪声源：自己在切换 |
| Victim | 受害端：被耦合进来的能量改变电压/延迟 |

一对邻居可以互为对方的 aggressor/victim；工具要枚举「谁影响谁」，所以课件强调 **Analysis is iterative!**。

### 3.4 工具与命令

课件底部 Tcl（PrimeTime 一类 STA）：

```tcl
report_delay_calculation -from <point> -to <point> -crosstalk
```

用来看某段 path 的 delay 计算里，**有多少来自串扰**。  
寄生 Cc 来自布线后提取（如 StarRC → SPEF），再交给 SI-aware STA。

---

## 4. 和后端流程的关系

```
Route 完成
  → 抽寄生（含 Cc）
  → SI / Crosstalk 分析（glitch + delta delay）
  → 违例则修：加大间距、shield、改层、NDR、调整 cell 驱动……
  → 迭代到 Signoff clean
```

工艺越先进，线越密、层间越薄，**Cc 相对越显著**，SI 就越不可忽视。

常见缓解手段：

| 手段 | 效果 |
|------|------|
| **加大 S**（spacing） | Cc 减小 → 串扰减弱 |
| **Shielding（屏蔽线）** | 敏感信号两侧夹 GND/VSS |
| **NDR** | 时钟等关键 net 加宽加距 |
| **Post-route SI 分析** | 检查 crosstalk delay / glitch |

---

## 5. 一句话总结

**相邻线通过 Cc 相互耦合 = Crosstalk；翻转的叫 Aggressor，被影响的叫 Victim；静止 victim 出 glitch，翻转 victim 出 delta delay；角色多对多，分析必须迭代。**

---

## 相关文档

- [47 - RC 模型入门 §4 耦合电容 Cc](../../47-rc-model-入门.md#4-耦合电容-cc同层相邻走线)
- [21 - StarRC 入门](../../21-starrc-入门.md)
- 20 - Signoff 入门
- [NDR 与时钟树综合](../2026_07_13/ndr-in-cts.md)
