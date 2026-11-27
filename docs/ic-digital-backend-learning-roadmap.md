# IC 数字后端工程师入门学习路线

> 面向互联网 TS 全栈工程师转行指南

## 专题文档

本路线已拆分为以下专题，建议按顺序学习：

| 文档 | 主题 |
|------|------|
| [文档索引](./README.md) | 全部文档导航 |
| 01 - 数字逻辑基础 | 组合/时序逻辑、FSM、CMOS |
| 02 - Verilog 入门与首个项目 | 语法、testbench、计数器 + FIFO |
| 03 - RTL 综合与时序基础 | 综合、SDC、STA、CDC |
| 04 - 后端流程与签核 | Floorplan → P&R → Signoff |
| [35 - 数字 IC 设计全流程入门](./35-digital-ic-design-flow-入门.md) | 前端/后端分界、流程原图（转行首读） |
| [36 - 标准单元库入门](./36-standard-cell-library-入门.md) | 组合/时序单元、建库规则、LEF 与 .lib |
| [37 - Row 与 Site 入门](./37-row-site-入门.md) | Site、Row、snap、flip、tech LEF |
| [38 - Port、Terminal、Pin 入门](./38-port-terminal-pin-入门.md) | 逻辑 port、物理 terminal、cell pin |
| 05 - OpenLane 环境搭建 | macOS Docker 实操 |
| 06 - 按周学习计划 | 12 周详细计划 |
| [07 - 面试基础题](./07-interview-questions.md) | 25 道常考题 |
| [08 - 学习资源与求职建议](./08-resources-and-career.md) | 书籍、开源、转行路径 |

---

## 一、先搞清楚：数字后端是做什么的

芯片设计大致分两段：

```mermaid
flowchart LR
    A[规格 Spec] --> B[前端 Frontend]
    B --> C[RTL 代码]
    C --> D[后端 Backend]
    D --> E[可流片 GDSII]

    subgraph 前端
        B
        C
    end

    subgraph 后端
        D
    end
```

| 阶段 | 做什么 | 类比（软件） |
|------|--------|--------------|
| **前端** | 架构、RTL（Verilog/SystemVerilog）、功能验证 | 写业务逻辑 + 单测 |
| **后端** | 综合 → 布局布线 → 时序/功耗/面积收敛 → 签核 | 编译优化 + 性能调优 + 上线前检查 |

**数字后端工程师**的核心工作：

1. **综合（Synthesis）**：RTL → 门级网表
2. **布局规划（Floorplan）**：芯片面积、电源、宏单元摆放
3. **布局（Placement）**：标准单元摆放
4. **时钟树（CTS）**：保证时钟到时序一致
5. **布线（Routing）**：连线，满足 DRC
6. **时序收敛（Timing Closure）**：满足 setup/hold
7. **签核（Signoff）**：STA、功耗、DRC/LVS、IR Drop 等

目标：**在 PPA（Performance / Power / Area）约束下，把设计做成可制造的 GDSII**。

---

## 二、你的优势与缺口

### 已有优势

- **脚本能力**：后端大量 Tcl / Python / Perl 自动化（和写 build 脚本很像）
- **调试思维**：log 分析、回归、问题定位
- **工程化**：Git、CI、文档、协作流程
- **抽象思维**：状态机、流水线、并发（对理解 CPU/SoC 有帮助）

### 需要补的

- 电路与器件（MOS、延迟、功耗）
- 硬件语言（Verilog / SystemVerilog）
- 时序概念（setup/hold、时钟域）
- 半导体工艺与物理约束
- EDA 工具链（Synopsys / Cadence 等，多为商业工具）

---

## 三、学习路线（约 6–12 个月入门）

### Phase 0：基础打底（4–6 周）

#### 1. 数字逻辑

- 布尔代数、组合逻辑、时序逻辑
- 锁存器 vs 触发器、FSM
- 推荐：《数字设计和计算机体系结构》*Harris & Harris*

#### 2. Verilog 入门

- 模块、always、assign
- 可综合写法 vs 仿真写法
- 做小项目：计数器、FIFO、简单 UART

```verilog
// 可综合 D 触发器示例
always @(posedge clk or negedge rst_n) begin
  if (!rst_n)
    q <= 1'b0;
  else
    q <= d;
end
```

#### 3. 计算机体系结构（浅尝）

- CPU 流水线、Cache、总线
- 有助于理解后端在优化什么

#### 工具

- **Icarus Verilog** + **GTKWave**（免费仿真）
- **Yosys**（开源综合，可先体验 RTL → 网表）

---

### Phase 1：RTL + 验证基础（6–8 周）

| 主题 | 内容 |
|------|------|
| SystemVerilog | interface、assertion、简单 class |
| 验证 | testbench、UVM 概念（不必一开始就精通） |
| 综合概念 | 什么写法能综合、面积/时序 trade-off |
| 时序基础 | setup/hold、时钟偏斜、多周期路径 |

**实践**

- 在 GitHub 找开源 RISC-V（如 PicoRV32）读 RTL
- 自己写一个小模块并做仿真 + 简单综合

**推荐**

- 《SystemVerilog for Verification》*Chris Spear*（验证向）
- HDLBits（在线 Verilog 练习）

---

### Phase 2：后端流程与概念（8–10 周）— 核心

这是转行的主战场。

#### 必懂概念

| 概念 | 含义 |
|------|------|
| **Liberty (.lib)** | 单元时序、功耗模型 |
| **LEF/DEF** | 物理库与布局交换格式 |
| **SDC** | 时序约束（类似"性能 SLA"） |
| **STA** | 静态时序分析 |
| **DRC/LVS** | 制造规则与版图一致性检查 |
| **OCV/AOCV** | 工艺偏差下的时序裕量 |

#### 典型工具（先懂流程，工具可后学）

- 综合：Design Compiler / Genus
- 布局布线：ICC2 / Innovus
- 签核：PrimeTime、Calibre

#### 学习路径

1. 看完整 ASIC 流程视频/文章（B 站、知乎专栏不少）
2. 用开源流程体验：**OpenROAD** + **SkyWater 130nm**
3. 理解：约束怎么写、违例怎么读、怎么迭代收敛

#### OpenROAD 入门（强烈推荐）

- 免费、可跑通 RTL → GDS
- GitHub: [The-OpenROAD-Project/OpenROAD](https://github.com/The-OpenROAD-Project/OpenROAD)
- 配合 OpenLane 跑一个小设计

---

### Phase 3：专项深入（持续）

按岗位方向选 1–2 个深挖：

- **时序**：STA、约束、ECO、时钟域
- **物理**：Floorplan、CTS、布线策略
- **低功耗**：UPF、电源门控、多电压域
- **先进工艺**：7nm/5nm 的 signoff 与收敛技巧

---

## 四、知识体系导图

```
数字后端工程师
├── 数字电路基础
│   ├── 组合/时序逻辑
│   ├── CMOS 基础
│   └── 时序分析（setup/hold）
├── HDL & 前端理解
│   ├── Verilog/SystemVerilog
│   ├── 综合可推断性
│   └── 约束（SDC）从哪来
├── 物理设计
│   ├── Floorplan / Power Plan
│   ├── Placement & CTS
│   └── Routing
├── 签核 Signoff
│   ├── STA
│   ├── DRC / LVS / Antenna
│   └── IR Drop / EM
└── 工程能力
    ├── Tcl / Python 自动化
    ├── 版本管理与回归
    └── 问题定位与收敛方法论
```

---

## 五、和软件开发的类比（帮助建立直觉）

| 软件 | 数字后端 |
|------|----------|
| 高级语言源码 | RTL |
| 编译器优化 | 综合 + 物理优化 |
| 性能 Profiling | STA 报告 |
| 内存/CPU 瓶颈 | 关键路径、面积、功耗 |
| Linter | DRC |
| 集成测试 | LVS、形式验证 |
| 部署上线 | Tape-out（流片） |
| 回滚 hotfix | ECO（工程变更，成本很高） |

后端的核心差异：**错误成本极高、物理世界约束强、迭代周期长**，很多决策是 PPA 三角权衡。

---

## 六、入门实践清单（按顺序做）

1. **HDLBits** 完成组合 + 时序题
2. 用 **Icarus + GTKWave** 仿真一个 8-bit 计数器 + FIFO
3. 用 **Yosys** 综合上述模块，看网表变化
4. 跑通 **OpenLane + PicoRV32**（或更小设计）
5. 读一份 **STA 报告**，标出 setup/hold 违例路径
6. 写一份 **学习笔记**：从 RTL 到 GDS 的数据流

---

## 七、学习资源

| 类型 | 资源 |
|------|------|
| 书籍 | 《数字设计和计算机体系结构》《CMOS VLSI Design》 |
| 视频 | B 站「数字 IC」「后端设计」相关课程 |
| 开源 | OpenROAD、OpenLane、SkyWater PDK |
| 练习 | HDLBits、ChipVerify |
| 社区 | 知乎 IC 专栏、EETOP、半导体行业公众号 |

---

## 八、求职与现实建议

1. **岗位名称**：Digital Backend / Physical Design / APR / STA Engineer
2. **学历**：很多公司偏好 EE/CS 硕士，但有项目 + 开源经验也能敲门
3. **作品集**：OpenROAD 完整 flow + 笔记 + 问题复盘，比空简历有用
4. **路径选择**：
   - 社招转行：难，需要 1–2 个能讲清楚的项目
   - 读研再入：更常见、更稳
   - 先 Verification 再转 Backend：也有人走这条路
5. **行业**：国内后端岗位相对前端/验证少，但资深工程师缺口仍在

---

## 九、建议的 3 个月起步计划

| 月份 | 目标 |
|------|------|
| **第 1 月** | Verilog + 数字逻辑；HDLBits；仿真小模块 |
| **第 2 月** | 读 RISC-V RTL；Yosys 综合；理解 SDC/STA 概念 |
| **第 3 月** | OpenLane 跑通一个小设计；写 flow 笔记；能讲清后端各阶段 |

---

## 十、专题深入学习

以下内容已拆分为独立文档，点击直达：

1. 按周学习计划（12 周）
2. OpenLane 环境搭建（macOS Docker）
3. Verilog 入门与首个项目（含 testbench）
4. [面试常问的后端基础题](./07-interview-questions.md)
