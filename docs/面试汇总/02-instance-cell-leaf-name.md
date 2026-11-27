# 02 - Instance Name / Cell Name / Leaf Name

> 面试向 · 约 20–30 分钟 · 配合 [59 - Synopsys Tcl](../59-synopsys-tcl-入门.md)、[34 - Tcl Design Object](../34-tcl-入门.md) 阅读

[← 后端项目经历指标](./01-后端项目经历指标.md) | [面试汇总目录](./README.md) | [下一篇：PnR 物理概念 →](./03-pnr-physical-concepts-die-to-stripe.md)

---

## 原始问题

> 什么 inst name，什么 cell name，什么是 leaf name？

---

## 一句话总览

这三个词在 EDA（DC / PrimeTime / Innovus）里经常出现，但 **「cell name」最容易混**。

| 术语 | 通常指什么 | 一句话 |
|------|------------|--------|
| **Instance Name** | 设计里 **某一个具体实例** 的名字 | 「这一个反相器叫 U123」 |
| **Cell Name** | 多数场合 = **单元类型名**（`ref_name`） | 「它是 INVD1 这种单元」 |
| **Leaf Name** | 层次路径的 **最后一段**（= `base_name`） | `cpu/alu/U123` → `U123` |

---

## 一、用 Verilog 网表建立直觉

综合后的门级网表大概长这样：

```verilog
module cpu ( ... );
    module alu ( ... );
        INVD1   U123 ( .A(n45), .ZN(n46) );   // 标准单元实例
        DFFQX1  U124 ( .D(n46), .CK(clk), .Q(n47) );
    endmodule
endmodule
```

对 **U123** 这一个「框」来说：

| 你听到的词 | 通常指什么 | 本例 |
|------------|------------|------|
| **Instance Name** | 这一个具体实例叫什么 | `U123` 或 `cpu/alu/U123` |
| **Cell Name / ref_name** | 它是什么类型的单元 | `INVD1` |
| **Leaf Name** | 层次路径的最后一段 | `U123` |

### 类比编程

| 数字设计 | 编程 |
|----------|------|
| Cell Name / ref_name (`INVD1`) | 类名 `class Inv` |
| Instance Name (`U123`) | 对象名 `obj1` |
| 层次 Instance (`cpu/alu/U123`) | `package.module.obj1` |
| Leaf Name (`U123`) | 路径最后一段 `obj1` |

延伸阅读：[59 - Synopsys Tcl §4.2 Reference vs Instance](../59-synopsys-tcl-入门.md)

---

## 二、Instance Name（实例名 / inst name）

**是什么：** 网表里 **每一个实例的唯一名字**——「这一个反相器叫 U123，那一个叫 U124」。

```verilog
INVD1 U123 (...);   // Instance Name = U123
INVD1 U124 (...);   // Instance Name = U124  ← 同类型，不同实例
```

### 短名 vs 全路径

| 写法 | 例子 | 什么时候用 |
|------|------|------------|
| **短名（base）** | `U123` | 当前层次下唯一时 |
| **全路径（full / hierarchical）** | `cpu/alu/U123` | 大设计、跨层次查询 |

PrimeTime 属性：

```tcl
get_attribute [get_cells cpu/alu/U123] full_name   ;# → cpu/alu/U123
get_attribute [get_cells cpu/alu/U123] base_name   ;# → U123
```

**`get_cells` 默认查的是 Instance Name**，不是类型名：

```tcl
get_cells U123          ;# ✅ 查实例 U123
get_cells INVD1         ;# ❌ 通常查不到（除非真有实例叫 INVD1）
```

---

## 三、Cell Name（单元名）——最容易混

**「Cell name」在不同场合指不同东西**，听到要先问：说的是 **实例** 还是 **类型**？

### 含义 A：库单元名 / Reference Name（更标准）

也叫 **ref_name**，是标准单元库里定义的名字：

```
.lib / .db 里：cell(INVD1) { ... }
网表里：       INVD1 U123 ( ... );
               ↑
          Cell Name / ref_name
```

| 例子 | 含义 |
|------|------|
| `INVD1` | 1 倍驱动反相器 |
| `NAND2_X2` | 2 输入 NAND，X2 驱动 |
| `DFFQX1` | D 触发器 |

查法：

```tcl
get_attribute [get_cells U123] ref_name           ;# → INVD1
get_cells * -filter "ref_name == INVD1"           ;# 找所有 INVD1 实例
```

### 含义 B：口语里把 Instance Name 也叫 cell name

报表里一列写 `cell`，实际填的是 `U123`（实例名）—— **不严谨但常见**。

**初学者记法：**

> 工具属性里：**cell name ≈ ref_name = 单元类型**  
> 报表列名含糊时：看内容是 `U123` 还是 `INVD1` 来判断。

---

## 四、Leaf Name（叶子名）

这里有两个 **相关但不同** 的概念：

### 含义 A：层次名的最后一段（= base_name）

```
完整路径：cpu/alu/U123
Leaf Name：U123          ← 只要最后一段
```

PrimeTime 里 **`base_name` = leaf name**：

```tcl
get_attribute [get_cells cpu/alu/U123] base_name   ;# → U123
```

Pin、Net 同理：

```
Pin full_name:  cpu/alu/U124/D
Pin base_name:  D
```

### 含义 B：Leaf Cell（叶子单元）= 最底层标准单元

层次设计里：

```
cpu          ← 层次模块（hierarchical cell）
 └── alu      ← 层次模块
      └── U123 (INVD1)  ← leaf cell（标准单元，不能再展开）
```

| 类型 | 是什么 | 属性 |
|------|--------|------|
| **Hierarchical cell** | 子模块，里面还有东西 | `is_hierarchical == true` |
| **Leaf cell** | 标准单元，到底了 | `is_hierarchical == false` |

查所有叶子单元：

```tcl
get_cells -hierarchical * -filter "is_hierarchical == false"
```

| | Leaf Name | Leaf Cell |
|--|-----------|-----------|
| **是什么** | 名字：路径最后一段 | 结构：最底层单元 |
| **例子** | `cpu/alu/U123` → `U123` | `INVD1`、`DFFQX1`，不是子模块 |

---

## 五、总对照表

以 `cpu/alu/U123`，类型 `INVD1` 为例：

| 术语 | Synopsys 属性 | 值 | 一句话 |
|------|---------------|-----|--------|
| **Instance Name（全路径）** | `full_name` | `cpu/alu/U123` | 实例在整颗芯片里的完整地址 |
| **Leaf Name / Base Name** | `base_name` | `U123` | 完整路径的最后一段 |
| **Cell Name / Reference** | `ref_name` | `INVD1` | 这是什么类型的单元 |
| **Leaf Cell** | `is_hierarchical == false` | 是叶子 | 不能再展开的标准单元 |

---

## 六、与 Design Object 的关系

```
Design（模块 cpu）
  └── Cell / Instance（U123）     ← Instance Name
        ├── ref_name = INVD1     ← Cell Name（类型）
        └── Pin（U123/A, U123/ZN）
```

| Design Object | 名字举什么例子 | Tcl |
|---------------|----------------|-----|
| **Cell** | `U123` 或 `cpu/alu/U123` | `get_cells U123` |
| **Reference** | `INVD1` | `filter ref_name == INVD1` |
| **Pin** | `U123/A`、`cpu/alu/U124/D` | `get_pins U124/D` |
| **Net** | `n45`、`cpu/alu/n46` | `get_nets n45` |

延伸阅读：[34 - Tcl §Design Object](../34-tcl-入门.md)、[38 - Port/Pin](../38-port-terminal-pin-入门.md)

---

## 七、报表里怎么认

**PrimeTime `report_timing` 片段：**

```
Startpoint: cpu/alu/U124 (rising edge-triggered flip-flop DFFQX1)
                              ↑ Instance 全路径          ↑ ref_name（类型）
```

| 报表写法 | 对应概念 |
|----------|----------|
| `cpu/alu/U124` | Instance `full_name` |
| `U124` | Leaf name / `base_name` |
| `DFFQX1` | Cell name / `ref_name` |

---

## 八、面试速答

**Q：Instance name 和 cell name 区别？**

> Instance name 是设计里某一个具体实例的名字，如 `U123`；cell name（ref_name）是单元类型，如 `INVD1`。同类型可有多个实例。

**Q：Leaf name 是什么？**

> 层次路径的最后一段。`cpu/alu/U123` 的 leaf name 是 `U123`。PT 里对应 `base_name` 属性。

**Q：Leaf cell 呢？**

> 层次上最底层的单元，通常是标准单元，不能再展开；对应 `is_hierarchical == false`。

**Q：`get_cells INVD1` 为什么经常不对？**

> `get_cells` 按 **实例名** 查，不是按 ref_name。应使用 `-filter "ref_name == INVD1"`。

---

## 九、自检清单

- [ ] 能区分 Instance Name 与 ref_name（Cell Name）
- [ ] 能解释 `full_name` 与 `base_name`（Leaf Name）
- [ ] 能区分 Leaf Name 与 Leaf Cell
- [ ] 知道 `get_cells` 查的是实例名，按类型要用 filter
- [ ] 能在 timing 报告里认出 Startpoint 的层次名和单元类型

---

## 十、延伸阅读

| 文档 | 内容 |
|------|------|
| [59 - Synopsys Tcl §4](../59-synopsys-tcl-入门.md) | `get_cells`、ref_name vs instance name |
| [34 - Tcl §Design Object](../34-tcl-入门.md) | Port/Pin/Net/Cell 七类对象 |
| [38 - Port、Terminal、Pin](../38-port-terminal-pin-入门.md) | 逻辑 port 与物理 pin |
| [54 - 标准单元命名](../54-standard-cell-naming-入门.md) | INVD1、DFFQX1 等 ref_name 怎么读 |
| [31 - 后端关键文件](../31-backend-file-formats-入门.md) | 网表与 .lib 的分工 |

---

## 参考来源

- Synopsys PrimeTime `get_attribute`：`full_name`、`base_name`、`ref_name`
- 学习问答整理 · Instance / Cell / Leaf 命名体系
