# 38 - Port、Terminal、Pin 入门

> 专题入门 · 约 25–35 分钟 · **转行后端必读** · 配合 [16 - Floorplan](./16-floorplan-入门.md)、[32 - Data Setup](./32-data-setup-入门.md)、[36 - 标准单元库](./36-standard-cell-library-入门.md) 阅读

[← Row 与 Site 入门](./37-row-site-入门.md) | [返回索引](./README.md) | [下一篇：Floorplan 入门 →](./16-floorplan-入门.md)

> 本文整理自吾爱IC社区「IC后端训练营」中 Port / Terminal / Pin 专题（2022-05-05），并结合本仓库学习路径重写。

---

## 学习目标

- 分清 **Port**、**Terminal**、**Pin** 三个易混概念
- 理解 Port 是 **逻辑接口**，Terminal 是 **物理金属形状**，Pin 是 **标准单元上的连接点**
- 知道 Floorplan 阶段为什么要「摆放 port、创建 terminal」
- 能在网表、版图工具、LEF 语境下正确使用这三个词

---

## 1. 一句话先记牢

| 概念 | 层级 | 是什么 | 人话 |
|------|------|--------|------|
| **Port** | **Block / 模块级** | 模块对外的逻辑输入/输出接口 | 黑盒子的「插头」——只有名字，没有物理坐标 |
| **Terminal** | **Block / 模块级** | 为 Port 创建的 **金属形状（metal shape）** | 给插头焊上一块铜，布线器才能连上去 |
| **Pin** | **Cell / 单元级** | 标准单元（如 INV、AOI、DFF）上的引脚 | 积木上的「脚」——LEF 里定义了具体位置和层 |

```
逻辑世界                    物理世界
────────                    ────────
Port（网表里的接口名）  →  Terminal（版图上的金属块）  →  Metal 连线
Cell 实例上的 Pin       →  LEF 里的 pin 坐标         →  Router 落线
```

---

## 2. Port（端口）—— Block 级的逻辑接口

### 2.1 定义

**Port** 是 **block level 模块** 的端口或接口信号——模块这个「黑盒子」对外的输入/输出。

![Block 级模块的 port_in 与 port_out 示意（以 cortexa7core 为例）](./assets/port-block-level.png)

上图中：

- 黄色方块 `cortexa7core` 代表一个设计模块（黑盒）
- 左侧 `port_in`：一组输入接口
- 右侧 `port_out`：一组输出接口

这些都是 **逻辑上的连接点**，描述「信号从哪进、从哪出」，此时还没有物理位置和金属形状。

### 2.2 在网表里怎么写

Port 在网表（Verilog）的 **module 端口列表** 里声明：

```verilog
module cortexa7core (
    CLKIN,
    ncoreporeset_i,
    biu_ar_active_o,
    scu_dr_valid_i,
    dcu_ac_ready_o,
    dbgnopwrdwn_o,
    // ... 更多 port
);
```

![网表中 module 端口列表：这些都是模块的 port，Floorplan 时要摆放](./assets/port-netlist-module.png)

对应关系：

```verilog
module design_name ( port1, port2, port3, ..., portn );
```

| 部分 | 含义 |
|------|------|
| `design_name` | 当前设计模块名 |
| `port1` … `portn` | 该模块的输入/输出端口（port） |

> **这些都是模块的 port**——在做 Floorplan 时，需要给它们分配物理位置。详见 [16 - Floorplan 入门](./16-floorplan-入门.md)、[17 - IO Position 入门](./17-io-position-入门.md)。

### 2.3 Port 的特点

| 特点 | 说明 |
|------|------|
| **逻辑存在** | 只在网表/约束里出现，是信号名和方向 |
| **无物理形状** | 不能直接与 metal 做物理连接 |
| **未摆放时** | 工具里常默认在原点 `(0, 0)` 堆在一起 |
| **Floorplan 任务** | 把 port 摆到芯片/block 边缘的合适位置 |

---

## 3. Terminal（端子）—— Port 的物理实现

### 3.1 为什么需要 Terminal

数字后端 **P&R（物理实现）** 要把逻辑连接变成 **金属连线（metal routing）**。

Port 只是逻辑名字，**无法直接与 metal 连接**。因此在 PR 阶段引入 **Terminal**：

> 在摆放 port 时，工具会在该 port 位置上 **create 一个 terminal**——一块 **metal shape（金属形状）**。

Terminal 与 Port **一一对应**：一个 port 对应一个 terminal。

### 3.2 Port 与 Terminal 对照

![未摆放的 port（黄三角）与为其创建的 terminal（红色金属块）](./assets/port-terminal-create.png)

图中标注说明：

| 图形 | 概念 | 说明 |
|------|------|------|
| **黄色三角** | **Port** | 逻辑 port；未摆放时默认在原点 |
| **红色斜线填充矩形** | **Terminal** | 为该 port 创建的金属形状 |
| 竖排信号名 | 如 `wrp_si[13]`、`edt_channels_out[5]` | 网表里的 port 名 |

### 3.3 Terminal 与 Metal 的连接

Terminal 创建后，布线工具通过 terminal 的 metal shape 做 **实际物理连接**：

![Port → Terminal → 与 terminal 连接的 metal 走线](./assets/port-terminal-metal.png)

数据流：

```
Port（逻辑）
    ↓ Floorplan：摆放位置 + create terminal
Terminal（金属块）
    ↓ Routing：从 terminal 拉出 metal
Metal 走线（物理连线进入 block 内部或连到 IO）
```

### 3.4 Terminal 的特点

| 特点 | 说明 |
|------|------|
| **物理存在** | 版图上有具体坐标、金属层、形状 |
| **与 Port 1:1** | 每个 port 有一个 terminal |
| **布线入口** | Router 从 terminal 开始/结束走线 |
| **常出现在 DEF** | 物理设计数据库里记录 terminal 位置 |

---

## 4. Pin（引脚）—— Cell 级的连接点

### 4.1 定义

**Pin** 是针对 **cell（标准单元）** 而言的——不是 block 边界上的 port，而是 **单个门/触发器** 上的输入输出引脚。

![AOI cell 的四个 pin：A2、B1、B2（输入）与 ZN（输出）](./assets/cell-pin-aoi.png)

上图为一块 **AOI cell**（And-Or-Invert 复合门）：

| Pin | 方向 | 说明 |
|-----|------|------|
| **A2** | 输入 | 数据输入脚 |
| **B1** | 输入 | 数据输入脚 |
| **B2** | 输入 | 数据输入脚 |
| **ZN** | 输出 | 输出脚 |

> AOI cell 有四个 pin，其中三个输入 pin、一个输出 pin。

### 4.2 Cell 的功能与 Pin 的关系

每个 cell 都有 **功能**（能干什么）——查标准单元库文档的 **真值表** 可知。

| 单元 | 功能 | Pin 角色 |
|------|------|----------|
| **Inverter（INV）** | 数据取反 | 通常有 `A`（输入）、`Y`（输出）两个 pin |
| **AOI** | 复合逻辑 | 多个输入 pin + 一个输出 pin |
| **DFF** | 边沿采样 | `D`、`CLK`、`Q` 等 pin |

**类比：** 人要有正常功能，必须有手有脚——cell 要发挥特定功能，就必须有对应的 **pin**。Pin 是 cell 与外部 net 连接的 **物理+逻辑接口**。

### 4.3 Pin 在哪里定义

| 来源 | 内容 |
|------|------|
| **网表** | `.A(e)`、`.Y(n6)` 里的 `A`、`Y` 是 pin 名 |
| **LEF** | pin 的坐标、金属层、形状、方向 |
| **.lib** | pin 的 delay arc、capacitance、constraint |

网表示例（见 [36 - 标准单元库入门](./36-standard-cell-library-入门.md)）：

```verilog
INVX0  U1 ( .A(e),  .Y(n6) );   // A、Y 是 INV 单元的 pin
NOR2X0 U2 ( .A(n6), .B(n7), .Y(n8) );
```

---

## 5. 三者对比总表

| | **Port** | **Terminal** | **Pin** |
|--|----------|--------------|---------|
| **层级** | Block / 模块 | Block / 模块 | Cell / 标准单元 |
| **本质** | 逻辑接口 | 物理金属形状 | 单元引脚 |
| **出现在** | 网表 module 端口列表 | 版图、DEF | 网表实例连接、LEF |
| **有无坐标** | 摆放前无 / 逻辑名 | 有物理坐标 | LEF 里固定相对坐标 |
| **谁创建** | 前端/综合（逻辑） | P&R 工具 create | 库团队（LEF） |
| **布线关系** | 不直接连线 | Router 连到 terminal | Router 连到 cell pin |
| **典型场景** | `module top (clk, rst, data_out)` | Floorplan 摆 IO、block pin | `INVX0 U1 (.A(in), .Y(out))` |

### 5.1 层级示意图

```
┌─────────────────────────────────────────────────────────┐
│  Block: cortexa7core                                     │
│                                                          │
│   port_in ──terminal──┐                                │
│                        │  metal                         │
│                        ▼                                 │
│              ┌─────┐      ┌─────┐                        │
│              │ AOI │      │ INV │   ← 每个 cell 有 pin   │
│              │A2 ZN│      │ A Y │                        │
│              └─────┘      └─────┘                        │
│                        ▲                                 │
│                        │  metal                         │
│   port_out ──terminal──┘                                │
└─────────────────────────────────────────────────────────┘
```

---

## 6. 在后端流程里何时出现

| 阶段 | Port | Terminal | Pin |
|------|------|----------|-----|
| **综合后** | 网表 module 端口 | — | 网表里 `.A()`、`.Y()` 连接 |
| **Floorplan** | 摆放 port 到 block 边缘 | create terminal | — |
| **Placement** | — | — | cell 摆到 row，pin 位置随 cell 移动 |
| **Routing** | — | 从 terminal 拉 metal | 从 cell pin 拉 metal |
| **Signoff** | SDC 约束 port 时序 | — | STA 沿 pin arc 算 delay |

---

## 7. 与相关文档的衔接

| 文档 | 关联 |
|------|------|
| [36 - 标准单元库入门](./36-standard-cell-library-入门.md) | 网表里 cell 实例与 pin 连接 |
| [37 - Row 与 Site 入门](./37-row-site-入门.md) | cell 摆放后 pin 落在 row 网格上 |
| [16 - Floorplan 入门](./16-floorplan-入门.md) | 摆放 port、IO pin assignment |
| [17 - IO Position 入门](./17-io-position-入门.md) | 芯片级 IO port 与 pad |
| [32 - Data Setup 入门](./32-data-setup-入门.md) | 逻辑网表 → 物理 DEF 的映射 |
| [31 - 后端关键文件](./31-backend-file-formats-入门.md) | LEF 里 pin、DEF 里 terminal |

---

## 8. 常见混淆

| 误区 | 正解 |
|------|------|
| 「Port 和 Pin 是一回事」 | Port 是 **模块边界**；Pin 是 **单元上** 的脚 |
| 「Port 可以直接布线」 | 要先 create **Terminal**，再连 metal |
| 「Terminal 是 cell 上的脚」 | Terminal 对应 **block port**；cell 上叫 **pin** |
| 「网表里的 `.A(e)` 的 A 是 port」 | `A` 是 **cell pin**；`e` 是 **net** |

---

## 9. 面试速答

**Q：Port 和 Terminal 有什么区别？**

> Port 是模块的逻辑输入/输出接口，在网表里声明；Terminal 是 PR 阶段为 port 创建的物理金属形状，供布线器连接。二者一一对应。

**Q：Pin 和 Port 有什么区别？**

> Port 是 block/module 级接口；Pin 是标准单元（cell）上的引脚。层级不同：port 在模块边界，pin 在 INV、AOI、DFF 等单元上。

**Q：Floorplan 为什么要摆 port？**

> Port 只有逻辑名，默认堆在原点；Floorplan 要给每个 port 分配物理位置并 create terminal，后续 Router 才能做真实 metal 连接。

---

## 10. 自检清单

- [ ] 能区分 Port（block 级）、Terminal（port 的金属形状）、Pin（cell 级）
- [ ] 能指出网表 `module` 端口列表里的是 port
- [ ] 能指出 `INVX0 U1 (.A(e), .Y(n6))` 里 `A`、`Y` 是 pin，`e`、`n6` 是 net
- [ ] 知道 Terminal 是 Port 的物理实现，与 Port 一一对应
- [ ] 知道 Floorplan 阶段要摆放 port 并创建 terminal

---

## 11. 延伸阅读

| 文档 | 说明 |
|------|------|
| [36 - 标准单元库入门](./36-standard-cell-library-入门.md) | Cell、LEF、网表示例 |
| [16 - Floorplan 入门](./16-floorplan-入门.md) | IO、macro、port 摆放 |
| [32 - Data Setup 入门](./32-data-setup-入门.md) | 逻辑到物理映射 |
| [31 - 后端关键文件](./31-backend-file-formats-入门.md) | LEF/DEF 中的 pin 与 terminal |

---

## 参考来源

- 吾爱IC社区 · IC后端训练营（第 29 期）· Port / Terminal / Pin 专题（2022-05-05）
