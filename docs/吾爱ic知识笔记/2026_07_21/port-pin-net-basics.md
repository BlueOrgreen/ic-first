# Port、Pin、Net 等后端基本概念解析

> 日期：2026-07-21  
> 来源：学习问答整理

---

## 问题

后端经常听到 **port、pin、net**，以及 instance、cell、terminal 等词，容易混。请系统讲清楚它们分别是什么、彼此怎么连。

---

## 解答

先记一张总图，再逐个拆开。

```
模块边界（Block）
┌─────────────────────────────────────────────┐
│  Port（逻辑接口名）──► Terminal（物理金属块） │
│         │                    │              │
│         └──── Net / Wire ────┘              │
│                    │                        │
│              ┌─────┴─────┐                  │
│              ▼           ▼                  │
│         Cell Pin A   Cell Pin Y             │
│         （单元引脚）   （单元引脚）            │
│              │           │                  │
│         ┌────┴────┐  ┌───┴───┐              │
│         │ Instance │  │ Inst. │              │
│         │ (U123)   │  │(U124) │              │
│         │ Cell=INV │  │ Cell= │              │
│         └──────────┘  └───────┘              │
└─────────────────────────────────────────────┘
```

一句话：

> **Port** 是模块对外的「门」；**Pin** 是单元身上的「脚」；**Net** 是把门/脚连在一起的「线」；**Instance** 是摆进设计里的「某一个具体单元」。

---

## 1. Port（端口）

**定义：** 当前设计模块（block / top module）对外的 **逻辑输入/输出接口**。

| 项 | 说明 |
|----|------|
| 层级 | **Block / 模块级** |
| 来源 | Verilog `module (...)` 端口列表 |
| 本质 | 信号名 + 方向（in/out/inout），**本身没有几何形状** |
| 工具命令 | `get_ports`、`set_input_delay [get_ports ...]` |

```verilog
module cortexa7core (
    CLKIN,              // ← 这些都是 Port
    ncoreporeset_i,
    biu_ar_active_o,
    ...
);
```

| 特点 | 含义 |
|------|------|
| 只有逻辑名 | 未摆放时工具常堆在原点 |
| Floorplan 要摆 | 把 port 放到 block 边缘合适位置 |
| 物理落地靠 Terminal | Port  alone 不能直接被 metal 连上 |

人话：**黑盒子外面的插头名字**。

---

## 2. Terminal（端子）—— Port 的物理化

**定义：** 为某个 Port 创建的 **金属形状（metal shape）**，让 Router 能真正连线。

| 项 | 说明 |
|----|------|
| 与 Port | **1:1**（一个 port ↔ 一个 terminal） |
| 何时出现 | Floorplan 摆放 port 时 create |
| 作用 | 布线起点/终点：从 terminal 拉 metal |

```
Port（逻辑名）
    ↓ Floorplan：摆位置 + create terminal
Terminal（金属块）
    ↓ Routing
Metal 走线
```

人话：**给插头焊上一块铜，线才能焊上去。**

延伸：[38 - Port / Terminal / Pin 入门](../../38-port-terminal-pin-入门.md)

---

## 3. Pin（引脚）

**定义：** **Cell / Instance** 上的连接点——标准单元或 macro 的输入、输出、时钟、电源脚。

| 项 | 说明 |
|----|------|
| 层级 | **Cell / 单元级**（挂在某个 instance 上） |
| 来源 | Liberty（电气）+ LEF（层、形状、坐标） |
| 工具命令 | `get_pins`，如 `get_pins U123/A` |
| 命名 | 通常 `instance名/pin名`，如 `cpu/alu/U123/ZN` |

常见 pin 类型：

| 类型 | 例子 | 作用 |
|------|------|------|
| 信号输入 | `A`、`D`、`SI` | 进数据/控制 |
| 信号输出 | `ZN`、`Q`、`Y` | 出数据 |
| 时钟 | `CK`、`CP` | CTS 的挂接点 |
| 电源/地 | `VDD`、`VSS` | 接 power rail |

```
INVD1 U123 (.A(n45), .ZN(n46));
              ↑         ↑
           pin A     pin ZN
```

人话：**积木上的脚**；Router 从 pin 上进出线。

> 易混点：口语有时把 block 的 port 也叫「pin」。严谨后端语境：
> - **Port** → 模块边界  
> - **Pin** → cell / instance 上的脚  

---

## 4. Net（网络 / 线网）

**定义：** 把若干 **port / pin** 电气连在一起的 **逻辑连接关系**；物理实现后对应一段（或多段）metal 走线与过孔。

| 项 | 说明 |
|----|------|
| 逻辑 | 网表里的线名：`wire n45;`、`assign`、端口连接 |
| 物理 | 布线后的 metal shapes + via（寄生进 SPEF） |
| 工具命令 | `get_nets`，如 `get_nets n45` |
| 属性 | fanout、capacitance、resistance、是否 clock net 等 |

一张网通常连接：

```
驱动端：某个 output pin（或 input port）
    │
    └── Net ──┬── 负载 input pin 1
              ├── 负载 input pin 2
              └── ...（fanout）
```

| 相关词 | 关系 |
|--------|------|
| **Wire** | 常与 net 混用；Verilog 里 `wire` 声明，物理上常指金属线 |
| **Netlist** | 全部 instance + net 的连接关系表 |
| **SPEF** | 布线后每根 net 的 RC 寄生 |

人话：**谁和谁必须等电位、连在一起**——先是名字上的连，后是金属上的连。

---

## 5. 一起出现时的对照

| 概念 | 属于谁 | 有没有物理形状 | 典型命令 |
|------|--------|----------------|----------|
| **Port** | 当前模块边界 | 无（先逻辑） | `get_ports` |
| **Terminal** | 某个 Port | 有（metal） | Floorplan / DEF |
| **Pin** | 某个 Instance | 有（LEF 定义） | `get_pins` |
| **Net** | 连接关系 | 逻辑有名；布线后有金属 | `get_nets` |
| **Instance** | 设计中的一个具体单元 | Place 后有坐标 | `get_cells` / `get_db insts` |
| **Cell（类型）** | 库单元型号 | LEF 外形模板 | `ref_name` / cell name |

一张网表小例子串起来：

```verilog
module top (clk, din, dout);          // Port: clk, din, dout
  wire n1;                            // Net: n1
  INVD1  U1 (.A(din), .ZN(n1));       // Inst U1；Pin A/ZN；连 Port din 与 Net n1
  DFFQX1 U2 (.D(n1), .CK(clk), .Q(dout));
endmodule
```

| 对象 | 本例 |
|------|------|
| Port | `clk`、`din`、`dout` |
| Instance | `U1`、`U2` |
| Cell 类型 | `INVD1`、`DFFQX1` |
| Pin | `U1/A`、`U1/ZN`、`U2/D`、`U2/CK`、`U2/Q` |
| Net | `n1`（以及与 port 同名的连接） |

---

## 6. Instance / Cell（常一起考）

| 术语 | 含义 | 例子 |
|------|------|------|
| **Cell name / ref_name** | 单元**类型**（类名） | `INVD1` |
| **Instance name** | 设计里**某一个**具体摆放（对象名） | `U123`、`cpu/alu/U123` |
| **Leaf name** | 层次路径最后一段 | `cpu/alu/U123` → `U123` |

类比：Cell = 类，Instance = 对象。详见 [面试汇总 · Instance / Cell / Leaf](../../面试汇总/02-instance-cell-leaf-name.md)。

---

## 7. 和流程的关系（为什么后端天天说这些）

| 阶段 | Port / Terminal | Pin | Net |
|------|-----------------|-----|-----|
| **综合** | 模块 port 进网表 | 映射后出现 cell pin | 生成逻辑 net |
| **Floorplan** | 摆 port、建 terminal | Macro pin 位置影响布线 | — |
| **Place** | — | 标准单元 pin 落在 row 上 | — |
| **CTS** | — | 连到 flip-flop 的 **clock pin** | 建 clock net / 树 |
| **Route** | 从 terminal 进出 | 从 signal pin 进出 | 实现物理 net |
| **STA / PT** | `get_ports` + I/O delay | path 经 pin 到 pin | 用 net 延迟 / SPEF |
| **SDC** | `set_input_delay [get_ports ...]` | `set_false_path` 等常点到 pin | clock 定义在 port/pin |

---

## 8. 面试一句话版

| 问 | 答 |
|----|----|
| Port 是什么？ | 模块对外的逻辑接口，先有名，物理靠 terminal |
| Pin 是什么？ | 单元实例上的引脚，Router 和 STA 的连接点 |
| Net 是什么？ | 把 port/pin 连在一起的线网；逻辑连接 + 物理金属 |
| Port 和 Pin 差在哪？ | Port 在模块边界；Pin 在 cell 身上 |
| Terminal 干嘛用？ | 给 Port 做金属落地，否则布不了线 |

---

## 延伸阅读

- [38 - Port、Terminal、Pin 入门](../../38-port-terminal-pin-入门.md)（含图、Floorplan 细节）
- [面试汇总 · Instance / Cell / Leaf Name](../../面试汇总/02-instance-cell-leaf-name.md)
- [34 - Tcl Design Object](../../34-tcl-入门.md)
- [31 - 后端关键文件](../../31-backend-file-formats-入门.md)（LEF pin / DEF）
- [15 - SDC 入门](../../15-sdc-入门.md)
- [本目录 · SDC 定义与组成](./sdc-definition-and-composition.md)
