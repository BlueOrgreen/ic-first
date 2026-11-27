# 41 - STA Step 1：Timing Paths 入门（四种时序路径）

> 专题入门 · 约 25–35 分钟 · **STA 入门首读** · 配合 03 - 时序基础、[13 - Data Path](./13-data-path-入门.md) 阅读

[← 特殊时序检查·多时钟](./61-特殊时序检查-多时钟-入门.md) | [返回索引](./README.md) | [下一篇：Data Path 入门 →](./13-data-path-入门.md)

> 课件来源：Coachip · Introduction to Static Timing Analysis · **Step 1: Timing Paths**  
> STA/CLK 零基础请先读 [60 - STA 与时钟 CLK 小白读懂](./60-sta-clk-入门.md)

---

## 学习目标

- 理解 STA 第一步：**把设计拆成 timing paths 集合**
- 掌握 PrimeTime 中 **4 种路径类型** 的名称与含义
- 能对照电路图指出 In2Reg、Reg2Reg、Reg2Out、In2Out 各自走哪
- 知道 Reg-to-Reg 是后端最常分析的路径
- 明白 Step 1（路径分类）与 Step 2（Cell Delay 查表）的关系

---

## 1. STA 在做什么（Step 1）

**Static Timing Analysis（静态时序分析）** 不跑仿真，而是：

1. **Step 1**：把设计拆成一条条 **timing path（时序路径）**
2. **Step 2 及以后**：对每条 path 累加 delay，检查 setup/hold 是否满足

课件 **Step 1** 的核心两句话：

| 要点 | 说明 |
|------|------|
| **PrimeTime 拆路径** | PrimeTime（Synopsys STA 工具）把设计分解成 **path 的集合** |
| **4 种路径** | 所有 path 都可归入下面四类之一 |

![STA Step 1: Timing Paths — PrimeTime 四种路径类型示意](./assets/sta-step1-timing-paths.png)

---

## 2. 四种 PrimeTime 路径类型

| PrimeTime 名称 | 全称含义 | 中文常见叫法 | 路径描述 |
|----------------|----------|--------------|----------|
| **In2Reg** | Input port → Register | Input-to-Reg | 输入 port → … → FF 的 D |
| **Reg2Reg** | Register → Register | Reg-to-Reg | Launch FF 的 Q → … → Capture FF 的 D |
| **Reg2Out** | Register → Output port | Reg-to-Output | FF 的 Q → … → 输出 port |
| **In2Out** | Input port → Output port | Input-to-Output | 输入 port → 纯组合 → 输出 port |

> 课件原文写 **In2Outs**（复数），与 **In2Out** 同义，指 **不经寄存器** 的输入到输出组合路径。

---

## 3. 对照电路图读四条路径

课件右侧电路包含：

| 元件 | 说明 |
|------|------|
| **A** | 输入 port |
| **Z** | 输出 port |
| **CLK** | 时钟，接到 FF1、FF2 的时钟端 |
| **FF1、FF2** | 两个 D 触发器（D、Q、CLK） |
| **椭圆块** | 组合逻辑 |

### Path 1 — In2Reg（蓝线）

```
A ──→ [组合逻辑] ──→ FF1.D
```

- **起点**：输入 port **A**
- **终点**：**FF1** 的数据端 D
- **含义**：外部信号进入芯片后，要在某个时钟沿之前稳定到达 FF1

**SDC 相关：** 常配合 `set_input_delay` 约束。

### Path 2 — Reg2Reg（蓝线）

```
FF1.Q ──→ [组合逻辑] ──→ FF2.D
```

- **起点**：**FF1.Q**（Launch FF 输出）
- **终点**：**FF2.D**（Capture FF 输入）
- **含义**：最典型的 **寄存器到寄存器** 路径；后端 **80%+** 精力在这里

**分析时要拼三条子路径：** Launch Path（时钟到 FF1）+ Data Path + Capture Path（时钟到 FF2）。详见 [13 - Data Path](./13-data-path-入门.md)、[14 - Launch/Capture Path](./14-launch-capture-path-入门.md)。

### Path 3 — Reg2Out（蓝线）

```
FF2.Q ──→ [组合逻辑] ──→ Z
```

- **起点**：**FF2.Q**
- **终点**：输出 port **Z**
- **含义**：内部寄存器的数据要按时到达芯片输出

**SDC 相关：** 常配合 `set_output_delay` 约束。

### Path 4 — In2Out（绿线）

```
A ──→ [底部组合逻辑，绕过 FF] ──→ Z
```

- **起点**：输入 port **A**
- **终点**：输出 port **Z**
- **特点**：**不经过任何 FF**，纯组合逻辑
- **出现频率**：相对少见；可能有异步 bypass、纯组合接口

**注意：** 没有 Launch/Capture FF，setup/hold 分析方式与 Reg2Reg 不同，有时用 `set_max_delay` 等约束。

---

## 4. 示意图（文字版）

```
        CLK ──────→ FF1.CLK
                      │
        A ──→ logic ──→ FF1.D
                      │
                      Q ──→ logic ──→ FF2.D     ← Reg2Reg
                      │              │
        CLK ──────────┼──────────────┼──→ FF2.CLK
                      │              │
                      │              Q ──→ logic ──→ Z   ← Reg2Out
                      │
        A ════════════ logic（底部）════════════ Z   ← In2Out（纯组合）
             ↑
          In2Reg（到 FF1.D）
```

| 颜色（课件） | 路径 |
|--------------|------|
| 蓝色箭头 | In2Reg、Reg2Reg、Reg2Out |
| 绿色长箭头 | In2Out（绕过 FF） |

---

## 5. 与 STA 后续步骤的关系

```
Step 1: Timing Paths     ← 本篇：路径分哪几类
    ↓
Step 2: Cell Delay       ← 每条 path 上每个 cell 怎么算 delay（见 18 §8）
    ↓
Setup / Hold Check       ← 每条 path 是否满足时序（见 39）
    ↓
Signoff Report           ← WNS/TNS、违例 path 列表
```

| 步骤 | 文档 |
|------|------|
| Step 1 路径分类 | **本篇**、13、09 |
| Step 2 Cell Delay | [18 - Cell Delay §8–§9](./18-cell-delay-slew-load-入门.md#8-课件图cell-delay-的两因素timing-arc-与-trtf) |
| Setup/Hold | [39 - Setup 与 Hold 入门](./39-setup-hold-入门.md) |
| 延迟模型 | [40 - 延迟计算模型入门](./40-delay-calculation-models-入门.md) |

---

## 6. 四条路径对比总表

| 类型 | 起点 | 终点 | 有无 FF | 后端关注度 | 典型 SDC |
|------|------|------|---------|------------|----------|
| **In2Reg** | Input port | FF.D | 有 Capture FF | 中（IO 时序） | `set_input_delay` |
| **Reg2Reg** | FF.Q | FF.D | Launch + Capture | **最高** | `create_clock` |
| **Reg2Out** | FF.Q | Output port | 有 Launch FF | 中（IO 时序） | `set_output_delay` |
| **In2Out** | Input port | Output port | 无 | 低 | `set_max_delay` 等 |

---

## 7. 面试速答

**Q：PrimeTime 有哪几种 timing path？**

> In2Reg、Reg2Reg、Reg2Out、In2Out 四类。Reg2Reg 最常见，是后端 timing closure 的主战场。

**Q：Reg2Reg 和 In2Out 区别？**

> Reg2Reg 跨两个 FF，有 Launch/Capture 时钟沿；In2Out 是纯组合，不经过寄存器。

**Q：STA 第一步做什么？**

> 把设计拆成 timing path 集合，每条 path 归入四类之一，再逐条算 delay 查 setup/hold。

---

## 8. 自检清单

- [ ] 能说出 PrimeTime 四种 path 名称
- [ ] 能对照电路图指出 Reg2Reg、In2Out 走哪
- [ ] 知道 Reg2Reg 是后端最常优化的路径
- [ ] 能区分 In2Reg / Reg2Out 与 IO 约束的关系
- [ ] 知道 Step 1（路径）与 Step 2（cell delay）的先后关系

---

## 9. 延伸阅读

| 文档 | 说明 |
|------|------|
| [13 - Data Path 入门](./13-data-path-入门.md) | 四种路径下的 Data Path 细节 |
| [14 - Launch/Capture Path 入门](./14-launch-capture-path-入门.md) | 时钟路径、skew |
| [09 - 触发器与时序路径](./09-flip-flop-timing-check-and-path.md) | 完整 timing path 深入 |
| [18 - Cell Delay §8–§9](./18-cell-delay-slew-load-入门.md#8-课件图cell-delay-的两因素timing-arc-与-trtf) | Load/Slew/Tr/Tf + STA Step 2 查表 |
| [39 - Setup 与 Hold 入门](./39-setup-hold-入门.md) | Setup/Hold 公式 |
| [15 - SDC 入门](./15-sdc-入门.md) | input/output delay 约束 |
| [22 - STA 检查类型入门](./22-sta-checks-入门.md) | Setup/Hold 检查分类 |

---

## 参考来源

- Coachip · Introduction to Static Timing Analysis · Step 1: Timing Paths
