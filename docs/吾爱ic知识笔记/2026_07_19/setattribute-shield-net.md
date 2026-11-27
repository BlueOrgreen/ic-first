# Innovus：`setAttribute` / `getAttribute` 与 shield_net

> 日期：2026-07-19  
> 来源：学习问答整理

---

## 问题

解析图片中的两条 Innovus 指令，说明其内容与各参数含义。

---

## 现象截图

![setAttribute -shield_net / getAttribute 查询](./images/setattribute-shield-net.png)

```tcl
innovus 3> setAttribute -net DTMF_INST/TDSP_CORE_INST/read_data -shield_net VDD
innovus 4> getAttribute -net DTMF_INST/TDSP_CORE_INST/read_data
```

---

## 解答概要

| 序号 | 命令 | 作用 |
|------|------|------|
| 1 | `setAttribute ... -shield_net VDD` | 给指定 **net** 设置屏蔽网属性为 **VDD** |
| 2 | `getAttribute ...` | **查询**该 net 当前属性，用来确认是否设成功 |

这是 **SI（信号完整性）** 相关操作：为敏感信号指定用电源网做 **shielding（屏蔽）**，减轻 crosstalk。

---

## 1. 第一条：`setAttribute`

```tcl
setAttribute -net DTMF_INST/TDSP_CORE_INST/read_data -shield_net VDD
```

### 1.1 命令本身

| 部分 | 含义 |
|------|------|
| `setAttribute` | 给设计对象**设置属性/约束** |
| 对象类型 | 本例是 net（线网） |

### 1.2 参数拆解

| 参数 | 值 | 含义 |
|------|-----|------|
| `-net` | `DTMF_INST/TDSP_CORE_INST/read_data` | 目标对象是这条 **层次化 net** |
| `-shield_net` | `VDD` | 指定用哪条网做 **屏蔽网** |

### 1.3 Net 名字怎么读

```
DTMF_INST / TDSP_CORE_INST / read_data
    │              │              │
 顶层实例      子模块实例      信号名（如读数据总线）
```

| 段 | 含义 |
|----|------|
| `DTMF_INST` | 顶层下的 DTMF 模块实例 |
| `TDSP_CORE_INST` | 其内部 TDSP core 实例 |
| `read_data` | 该模块里的 `read_data` 信号网 |

层次名必须和网表/设计里一致，写错则设属性失败或设到错误对象上。

### 1.4 `-shield_net VDD` 在做什么

**Shielding（屏蔽）**：在敏感信号两侧（或旁边）走一条稳定的电源/地线，隔离邻居 aggressor，减小 **Cc 耦合 / crosstalk**。

| 项 | 本例 |
|----|------|
| 被保护的 net | `.../read_data`（信号） |
| 屏蔽用的 net | **`VDD`**（电源，电位相对稳定） |

也可用 `VSS` / `GND` 做 shield，视库规则与电源规划而定。

注意：

- `setAttribute` 通常是 **声明意图**（告诉 router：这条线要带 shield）  
- 真正的屏蔽金属往往要在后续 **route / shield 相关步骤** 里生成  
- 设完应用 `getAttribute` 或 GUI 确认  

---

## 2. 第二条：`getAttribute`

```tcl
getAttribute -net DTMF_INST/TDSP_CORE_INST/read_data
```

### 2.1 命令本身

| 部分 | 含义 |
|------|------|
| `getAttribute` | **查询**对象已有属性 |
| `-net ...` | 查询的对象仍是同一条 net |

### 2.2 参数

| 参数 | 值 | 含义 |
|------|-----|------|
| `-net` | `DTMF_INST/TDSP_CORE_INST/read_data` | 要查询的 net（与上条相同） |

本例未再跟 `-shield_net` 等单项开关，一般是 **列出该 net 相关属性**（具体输出随 Innovus 版本/属性集而定），用来核对刚才是否已带上 `shield_net = VDD`。

成对用法：

```
setAttribute  →  写入属性
getAttribute  →  读回确认
```

---

## 3. 两条命令的关系与场景

```
发现 read_data 易受串扰 / SI 报告有问题
        ↓
setAttribute -net .../read_data -shield_net VDD   ← 指定用 VDD 屏蔽
        ↓
getAttribute -net .../read_data                   ← 确认属性已生效
        ↓
后续 route / shield 流程按属性真正布出屏蔽线
```

| 场景 | 说明 |
|------|------|
| SI / Crosstalk 修复 | 保护关键总线、时钟旁信号、长平行线 |
| 与 DFM/SI 文档呼应 | shielding 是 SI 缓解手段之一（见 [DFM 与 SI](./dfm-and-si.md)） |

---

## 4. 和相近命令别混

| 命令 | 作用 |
|------|------|
| `setAttribute` | **写**属性 |
| `getAttribute` | **读**属性 |
| `set_db` / `get_db` | 新版 Innovus 更常用的属性接口（类似目标） |
| `dbGet` / `dbSet` | 另一套 DB 访问命令 |

本截图用的是经典 **`setAttribute` / `getAttribute`** 风格。

---

## 5. 面试一句话

> `setAttribute -net <hier_net> -shield_net VDD` 给信号网指定用 VDD 做屏蔽，减轻串扰；`getAttribute -net <hier_net>` 查询该网属性以确认设置是否成功。

---

## 延伸阅读

- [本目录 · DFM 与 SI](./dfm-and-si.md)
- [SI Analysis：Crosstalk](../2026_07_14/si-analysis-crosstalk.md)
- [Powerplan：Ring / Stripe / Pin / Rail](../2026_07_16/powerplan-ring-stripe-pin-rail.md)（VDD 网络）
- [面试汇总 · Instance / Cell / Leaf Name](../../面试汇总/02-instance-cell-leaf-name.md)（层次名）
