# Innovus：`get_clocks ck_gclkt` 找不到时钟

> 日期：2026-07-15  
> 来源：学习问答整理 · 排查记录  
> 阶段：Innovus / SDC 约束加载

---

## 问题

Innovus 里执行 `set_clock_uncertainty` 时报错，分析截图中的内容、涉及的基础概念，以及编程语句的含义。

---

## 现象截图

![Innovus：set_clock_uncertainty 对 ck_gclkt 报 TCLCMD-513 / TCLCMD-917](./images/innovus-set-clock-uncertainty-ck-gclkt.png)

| 项 | 内容 |
|----|------|
| 工具 | Cadence Innovus |
| 命令 51 | `set_clock_uncertainty -setup 0.1000 [get_clocks ck_gclkt]` |
| 命令 52 | `set_clock_uncertainty -hold 0.0400 [get_clocks ck_gclkt]` |
| 警告 | `TCLCMD-513`：pattern `ck_gclkt` 找不到匹配对象 |
| 错误 | `TCLCMD-917`：找不到名为 `ck_gclkt` 的 clocks；随后因目标为空再次报错 |

---

## 解答

**失败原因不是 uncertainty 数值写错，而是当前设计数据库里不存在名为 `ck_gclkt` 的时钟对象（或名字不一致）。**

两条命令意图分别是：

| 命令 | 意图 |
|------|------|
| 51 | 给时钟 `ck_gclkt` 设 **Setup uncertainty = 0.1 ns** |
| 52 | 给同一时钟设 **Hold uncertainty = 0.04 ns** |

---

## 1. 语句逐段拆开（Tcl + SDC）

### Tcl 方括号：先算里面，再当参数

```tcl
set_clock_uncertainty -setup 0.1000 [get_clocks ck_gclkt]
#                       └─外层命令─┘   └───先执行，结果替入───┘
```

执行顺序：

1. 先跑 `get_clocks ck_gclkt`，期望返回时钟对象集合  
2. 再跑 `set_clock_uncertainty ... <上面的返回值>`  

第 1 步为空 → 外层必然失败（嵌套查询链断裂）。

### `get_clocks ck_gclkt`

- 类型：SDC/EDA 的 **object query**（查询对象）
- 含义：在当前设计里找名字叫 `ck_gclkt` 的 **clock 对象**
- 注意：找的是已用 `create_clock` / `create_generated_clock` 定义过的时钟，不是随意一个 port/net 名

### `set_clock_uncertainty`

| 片段 | 含义 |
|------|------|
| `set_clock_uncertainty` | 给指定时钟加时序裕量（uncertainty） |
| `-setup 0.1000` | 只作用于 **Setup** 分析，裕量 0.1 ns |
| `-hold 0.0400` | 只作用于 **Hold** 分析，裕量 0.04 ns |
| 目标集合 | 必须是有效的 clock 对象 |

等价写法（一次设两个值）：

```tcl
set_clock_uncertainty -setup 0.1 -hold 0.04 [get_clocks ck_gclkt]
```

---

## 2. 涉及的基础概念

### Clock Uncertainty（时钟不确定性）

STA 中为非理想因素预留的裕量，常见组成：

| 阶段 | Uncertainty 大致组成 |
|------|----------------------|
| **PreCTS** | skew 预算 + jitter + margin |
| **PostCTS** | 多为 jitter + margin（真实 skew 已由时钟树 delay 体现） |

作用直觉：

- **Setup**：uncertainty 吃掉可用周期 → 约束更严  
- **Hold**：uncertainty 作为额外 margin → hold 更难过  

截图中 setup **100ps**、hold **40ps**，是常见工程配法。

### 约束依赖链：先建时钟，再挂 uncertainty

```
Port/Pin（物理端点）
   └─ create_clock / create_generated_clock  →  Clock 对象（period、波形、名字）
         └─ set_clock_uncertainty / set_clock_latency / ...
```

**port 叫 `ck_gclkt` ≠ clock 一定叫 `ck_gclkt`。** 例如：

```tcl
create_clock -name gclk -period 10 [get_ports ck_gclkt]
# clock 名是 gclk；port 名才是 ck_gclkt
```

此时 `get_clocks ck_gclkt` 会失败，应写 `get_clocks gclk`。

### 与 PreCTS / Skew / RC 的关系

- PreCTS：树未建好，uncertainty 中含 **skew 预算**  
- PostCTS：真实路径 delay（含 **RC**）进入后，通常下调 uncertainty 里的 skew 部分  
- 截图两条命令就是在给时钟贴这类裕量；贴不上是因为 **对象层未建好或名字对不上**

---

## 3. 排查步骤

按概率从高到低：

1. 还没执行 `create_clock`（或 SDC 未 `source` 进来）
2. 名字写错 / 大小写不对（Tcl 区分大小写）
3. `-name` 与 port 名不一致
4. 实际是 generated clock，需先有 `create_generated_clock`

先确认现有时钟：

```tcl
all_clocks
get_clocks *
report_clocks
```

成功路径示例：

```tcl
# 名字按设计实际来
create_clock -name ck_gclkt -period 10.0 [get_ports ck_gclkt]

set_clock_uncertainty -setup 0.1000 [get_clocks ck_gclkt]
set_clock_uncertainty -hold  0.0400 [get_clocks ck_gclkt]
```

---

## 4. 一句话总结

截图是在给时钟 `ck_gclkt` 分别施加 **setup 100ps / hold 40ps** 的 `set_clock_uncertainty`；`[get_clocks ...]` 是 Tcl 嵌套查询，必须先有由 `create_clock` 等定义的时钟对象。报错说明 **当前 session 里没有这个时钟名**，约束挂不上去。

---

## 相关文档

- [PreCTS 与 PostCTS](../2026_07_14/prects-postcts.md)
- [Skew 与 RC](../2026_07_14/skew-and-rc.md)
- [34 - Tcl 入门](../../34-tcl-入门.md)
- [51 - IC 后端术语速查](../../51-backend-glossary-入门.md)
- [52 - Clock Skew 入门](../../52-clock-skew-入门.md)
