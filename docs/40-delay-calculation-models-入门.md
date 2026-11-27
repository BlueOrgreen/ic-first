# 40 - 延迟计算模型入门（Cell Delay & Interconnect Delay）

> 专题入门 · 约 35–45 分钟 · **面试高频** · 配合 [11 - Cell Delay](./11-cell-delay-and-input-transition.md)、[18 - Cell Delay 白话](./18-cell-delay-slew-load-入门.md)、[21 - StarRC](./21-starrc-入门.md) 阅读

[← Setup 与 Hold 入门](./39-setup-hold-入门.md) | [返回索引](./README.md) | [下一篇：RC 模型入门 →](./47-rc-model-入门.md)

> 本文整理自吾爱IC社区「延迟计算模型」专题（2022-03-30），结合对比表重写。原理了解即可，**优缺点与面试答法**需掌握。

---

## 学习目标

- 知道 STA 中 delay 分为 **Cell Delay** 和 **Interconnect Delay（Net Delay）**
- 能列举两类 delay 各自常用的计算模型
- 理解各模型的**优缺点**与适用场景（面试重点）
- 明白 delay 参数多以 **Lookup Table** 形式存在 `.lib` / 工艺文件中
- 知道这些模型对理解 EDA 工具 timing 计算有帮助

---

## 1. 为什么需要 Delay Calculation

STA 要沿 timing path 累加延迟，但真实电路远比「每个门固定 0.1ns」复杂。Delay calculation 要处理：

| 因素 | 说明 |
|------|------|
| **复杂 Input Capacitance** | 负载电容随扇出、布线变化 |
| **Voltage Drop（IR Drop）** | 供电跌落影响单元实际速度 |
| **Voltage Islands** | 多电压域、电平转换 |
| **High Impedance Nets** | 高阻网络、长线 RC 效应 |

因此工业界用多种 **Delay Model** 来近似计算，而不是跑 SPICE 仿真每条路径。

**数据存储形式：** delay calculation 的参数多以 **Lookup Table（查表）** 格式存放在 `.lib`、工艺文件、Wire Load Model 等文件中。

---

## 2. 两大类 Delay Model

```
Delay Models
├── Interconnect Delay Models（互连线 / Net Delay）
│   ├── Lumped RCL Delay Models
│   ├── Wire Load Delay (WLD) Model
│   ├── Elmore Delay Model
│   └── Arnoldi Delay Model
│
└── Cell Delay Models（标准单元延迟）
    ├── Non-Linear Delay Model (NLDM)
    ├── Scalable Polynomial Delay Model (SPDM)
    ├── Effective Current Source Model (ECSM)
    └── Composite Current Source (CCS) Delay Model
```

| 类型 | 算什么 | 典型阶段 |
|------|--------|----------|
| **Cell Delay** | 信号穿过标准单元的时间 | 综合、STA（查 `.lib`） |
| **Interconnect Delay** | 金属线上的 RC 延迟 | Pre-route 估算 / Post-route 提取（SPEF） |

详见 [18 - Cell Delay、Slew 与 Load 入门](./18-cell-delay-slew-load-入门.md)、[21 - StarRC 入门](./21-starrc-入门.md)。

---

## 3. Interconnect Delay Models（互连线延迟模型）

![Interconnect Delay Models：Wire Load、Elmore、Arnoldi 对比](./assets/interconnect-delay-models.png)

### 3.1 Wire Load Delay (WLD) Model

| 要点 | 说明 |
|------|------|
| **估算方式** | 根据驱动 cell 的 **fanout（扇出）** 估算 net 长度 |
| **工艺参数** | 工艺文件提供单位电阻 R、单位电容 C |
| **查表数据** | Fanout vs. Net Length 记录在 **Wire Load Models (WLM)** |
| **计算** | 知道 net 长度后，用 R、C 计算 delay |

**特点：** 综合早期、布线前常用；快但粗糙，不反映真实布线。

### 3.2 Elmore Delay Model

| 要点 | 说明 |
|------|------|
| **估算方式** | 基于脉冲响应的 **一阶矩（first moment）** |
| **适用** | 需要较快计算、又不能完全忽略 wire delay 的场景 |
| **精度 vs 速度** | 比简单模型精度高；对**很短 net** 精度够用、运行快 |
| **电感** | 本身不处理电感效应，但可扩展 |
| **局限** | 更高精度需要高阶矩 |
| **应用** | 互连优化（interconnect optimization）中尤其有用 |

### 3.3 Arnoldi Delay Model

| 要点 | 说明 |
|------|------|
| **精度** | 比 Elmore **更准** |
| **速度** | 运行时间 **更长** |
| **适用场景** | 驱动电阻远小于网络对地阻抗时——如 **强驱动器 + 高阻网络** |

### 3.4 Lumped RCL Delay Models

将互连线简化为 **集总 R、C、L** 元件网络，用电路方程求 delay。是 Elmore、Arnoldi 等模型的基础思路之一。Post-route 用 **SPEF** 提取真实 RC 后，STA 基于此做更精确计算。R、Cc、Cs 公式与 `net delay ≈ 3RC` 直觉见 [47 - RC 模型入门](./47-rc-model-入门.md)。

### 3.5 互连模型对比小结

| 模型 | 速度 | 精度 | 典型用途 |
|------|------|------|----------|
| **Wire Load** | 最快 | 最低 | 综合早期、无布线信息 |
| **Elmore** | 较快 | 中等 | 互连优化、短线 |
| **Arnoldi** | 较慢 | 较高 | 强驱 + 高阻网 |
| **SPEF + RC** | 取决于提取 | 最高 | Post-route Signoff STA |

---

## 4. Cell Delay Models（单元延迟模型）

![Cell Delay Models：NLDM、ECSM、SPDM、CCS 对比](./assets/cell-delay-models.png)

### 4.1 Non-Linear Delay Model (NLDM)

| 要点 | 说明 |
|------|------|
| **建模** | 线性电压斜坡 + 串联电阻 |
| **查表** | **Input slew + Output load** 二维表；中间值 **插值** |
| **负载假设** | 纯电容负载 |
| **精度** | 相对较旧模型，variation 约 **5%–10%** |
| **速度** | **运行快**，综合/STA 默认多年 |
| **IR Drop** | 需线性 k-factor 处理 IR-drop 与 delay |
| **Transition** | 输出 transition 是 input slew 与 output load 的函数 |

**面试一句话：** NLDM = slew + load 查表，简单高效，工业界用了几十年。

详见 [11 - Cell Delay 与 Input Transition](./11-cell-delay-and-input-transition.md)。

### 4.2 Effective Current Source Model (ECSM)

| 要点 | 说明 |
|------|------|
| **建模** | 每个 **电压-温度组合** 有独立数据集 |
| **精度** | 比 NLDM **更准** |
| **表征** | 易于表征，但 **表征工作量增加** |
| **插值** | 平滑非线性插值/外推 |
| **局限** | 不能用于 memory 或复杂 cell 表征 |
| **IR Drop** | **非线性** 建模 IR Drop |
| **Corner** | 针对三个电压 corner 表征数据 |

### 4.3 Scalable Polynomial Delay Model (SPDM)

| 要点 | 说明 |
|------|------|
| **建模** | delay、slew 作为 **电压和温度** 的多项式函数 |
| **本质** | 多项式抽象 |
| **精度** | **较低** |
| **速度** | 比简单模型 **更慢** |
| **表征** | 需额外 setup，表征时间增加 |
| **外推** | 外推 **不可靠** |
| **曲线拟合** | 需精细 curve fitting 才准确 |

### 4.4 Composite Current Source (CCS) Delay Model

| 要点 | 说明 |
|------|------|
| **建模** | 时变电流源的 **电流波形（current waveform）** |
| **精度** | **更准**；适合深亚微米工艺效应 |
| **速度** | **运行最慢** |
| **表征** | 需额外 setup |
| **库大小** | CCS 库 **体积很大** |
| **Signoff** | 28nm 以下 increasingly 用于 signoff STA |

**面试一句话：** CCS 用 pin 电流曲线建模，对低电压、SI、crosstalk 更友好。

### 4.5 单元模型对比小结

| 模型 | 精度 | 速度 | 库大小 | 典型用途 |
|------|------|------|--------|----------|
| **NLDM** | 中 | 快 | 小 | 综合、传统 STA |
| **ECSM** | 较高 | 中 | 中 | 多 corner、IR Drop |
| **SPDM** | 低 | 慢 | 中 | 较少主流使用 |
| **CCS** | 高 | 慢 | **大** | 先进节点 Signoff |

---

## 5. Cell vs Interconnect：在 Timing Path 里怎么拼

```
Launch FF CLK→Q          ← Cell Delay（NLDM/CCS 查 .lib）
      ↓
组合逻辑门                ← Cell Delay
      ↓
金属互连线                ← Interconnect Delay（WLM / Elmore / SPEF）
      ↓
Capture FF D              ← Cell Delay + Setup/Hold
```

| 阶段 | Cell Delay | Interconnect Delay |
|------|------------|-------------------|
| **综合后 / Pre-route** | NLDM 查 `.lib` | Wire Load Model 估算 |
| **Post-route** | NLDM/CCS 查 `.lib` | SPEF 提取 RC + Elmore/Arnoldi 等 |

---

## 6. 初学者怎么学这部分

| 层次 | 建议 |
|------|------|
| **必须掌握** | 两类 delay 区分；NLDM、CCS、Wire Load 的名字与优缺点 |
| **面试够用** | 能对比 NLDM vs CCS；知道 Elmore 比 Wire Load 准但慢 |
| **原理深挖** | 参考《Static Timing Analysis for Nanometer Designs》等 STA 专著 |
| **不必背** | 各模型数学推导、Arnoldi 阶数细节 |

---

## 7. 面试速答

**Q：STA 里 delay 分哪两大类？各用什么模型？**

> Cell delay 用 NLDM/CCS 等查 `.lib`；Interconnect delay 用 Wire Load（早期）、Elmore/Arnoldi（优化）或 Post-route SPEF 提取的 RC。

**Q：NLDM 和 CCS 区别？**

> NLDM 用 input slew + output load 二维表，快、库小，综合默认。CCS 用电流波形建模，更准、库大、更慢，先进节点 signoff 常用。

**Q：Wire Load Model 是什么？**

> 布线前根据 fanout 查表估 net 长度，再用单位 R/C 算互连 delay。快但不准，Post-route 要用 SPEF 替代。

**Q：为什么需要这么多模型？**

> 精度与速度权衡。综合要跑成千上万次，用快的 NLDM + WLM；Signoff 要准，用 CCS + SPEF。

---

## 8. 自检清单

- [ ] 能区分 Cell Delay 与 Interconnect Delay
- [ ] 能列举至少 3 种 Interconnect 模型（WLM、Elmore、Arnoldi）
- [ ] 能列举至少 3 种 Cell 模型（NLDM、ECSM、CCS）
- [ ] 知道 NLDM 查 slew + load，CCS 用电流波形
- [ ] 知道 Wire Load 用于 pre-route，SPEF 用于 post-route
- [ ] 能说出 NLDM 快/库小，CCS 准/库大/慢

---

## 9. 延伸阅读

| 文档 | 说明 |
|------|------|
| [18 - Cell Delay、Slew 与 Load 入门](./18-cell-delay-slew-load-入门.md) | Cell delay 白话入门 |
| [11 - Cell Delay 与 Input Transition](./11-cell-delay-and-input-transition.md) | NLDM 查表、`.lib` 字段 |
| [notes/Liberty 库详解](./notes/01-lib-library-guide.md) | `.lib` 全貌、NLDM vs CCS |
| [47 - RC 模型入门](./47-rc-model-入门.md) | R/Cc/Cs 公式、net delay 估算 |
| [21 - StarRC 入门](./21-starrc-入门.md) | SPEF 寄生提取 |
| [21 - STA 输入文件入门](./21-sta-input-files-入门.md) | `.lib`、SPEF 在 STA 中的角色 |
| [39 - Setup 与 Hold 入门](./39-setup-hold-入门.md) | Tco、Tdata 与 delay 累加 |

---

## 参考来源

- 吾爱IC社区 · IC后端训练营（第 29 期）· 延迟计算模型专题（2022-03-30）
- 《Static Timing Analysis for Nanometer Designs》— 原理深入可参考
