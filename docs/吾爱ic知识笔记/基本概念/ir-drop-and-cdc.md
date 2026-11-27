# IR Drop 与 CDC

> 日期：2026-09-22  
> 来源：学习问答整理  
> 阶段：基本概念 · 电源完整性（IR Drop）/ 跨时钟设计（CDC）

---

## 先分清：一个物理问题，一个逻辑问题

| | **IR Drop** | **CDC** |
|---|-------------|---------|
| 领域 | 物理 / 电源完整性 | 逻辑 / 跨时钟设计 |
| 本质 | I × R 电压降 → cell 拿到的 VDD 变低 | 相位关系不定 → 亚稳态（metastability） |
| 后果 | cell 变慢 → setup 违例，严重则功能失效 | 数据丢失 / 撕裂 → 功能错误 |
| 解决在 | **后端**：mesh 规划、decap、RedHawk/Voltus 签核 | **前端**：RTL 加同步器 / FIFO / 格雷码；STA 只配例外 |
| 与 STA 关系 | 不修则 STA **偏乐观**（VDD 假设偏高） | 正常 STA **查不了**，须设例外 + CDC 工具单独扫 |

---

## IR Drop：电送不到，门变慢

### 定义

**IR Drop（电源压降）** = 电流 `I` 流过电源网络电阻 `R` 产生的电压下降：

```
V_drop = I × R
单元实际 VDD = VDD_nominal − IR_drop
```

电流从 IO Pad 灌入，经 ring、粗金属 stripe/mesh 分到每一行 cell，路径上每段金属和 via 都有电阻，**末端电压必然 ≤ Pad 电压**：

```
IO Pad (1.0V) → Ring → Mesh/Stripe → Row Rail → std cell
                └── 每段金属/via 都有 R，越走越低 ──┘
                                    ↓
                    cell 实际可能只有 0.92V（掉 80mV）
```

### Static vs Dynamic

| 分量 | 来源 | 特点 |
|------|------|------|
| **Static IR Drop** | 平均电流 × 网络 R | 稳态、一直存在 |
| **Dynamic IR Drop** | 瞬间大量翻转（时钟沿同时打一排 FF）冲击 | 局部、瞬态，往往更严重；靠 **decap** 就地补电荷 |

### 影响链（为什么后端必须管）

```
高翻转区域 → 大电流 I ＋ 稀疏电源网 → 大电阻 R
        ↓
IR Drop 大 → cell 实际 VDD 偏低
        ↓
.lib 延迟按标称 VDD 标注 → cell 变慢、delay 被低估
        ↓
setup 违例（报告过了、硅片慢）；严重时逻辑阈值漂移 → 功能错误
```

### 怎么修、在哪些阶段

| 阶段 | 动作 |
|------|------|
| **Floorplan** | 规划 power ring / mesh 密度与宽度 |
| **Post-route** | RedHawk / Voltus 做 IR Drop 仿真签核（与 DRC/LVS/STA 并列的物理签核项） |
| **修复手段** | mesh 加密加粗、多打 via、插 **decap**、高翻转逻辑摊开、必要时降频 |

---

## CDC：两个钟对不上，采到亚稳态

### 定义

**CDC（Clock Domain Crossing）** = 数据从一个时钟域进入另一个与之**无固定相位关系**的时钟域。若不处理，捕获 FF 会进入**亚稳态**——输出在 0/1 之间「悬」一段时间，后级不同分支读到不同值，状态机跳飞、总线撕裂。

```
CLKA 域 FF ──信号──→ CLKB 域 FF
  300MHz                100MHz   ← 独立振荡器，边沿相位随机

数据正好在 CLKB 采样沿附近变化
        ↓
捕获 FF 违反 setup/hold → 输出亚稳态
        ↓
后级不同分支读到不同值 → 状态机跳飞 / 总线撕裂
```

### 关键区分：同步多时钟 ≠ 异步 CDC

| 场景 | 时钟关系 | 处理方式 |
|------|----------|----------|
| **同步多时钟**（如 CLKP 4 分频出 CLKM） | 有固定相位，可推算 | STA 枚举 launch/capture 沿配对（Setup1–4），正常查 |
| **异步 CDC** | 无固定相位（独立 PLL/晶振） | **时序上无解**，必须电路解决 + STA 设为例外 |

### 解法在 RTL 电路层，不在 STA 层

| 场景 | 方案 |
|------|------|
| 单 bit 信号 | **两级同步器（2FF）**——第一级允许亚稳、给一拍时间衰减，第二级输出稳定 |
| 多 bit 总线 | 各 bit 到达时间不同，不能各自 2FF → **握手（req/ack）**或**异步 FIFO** |
| 计数器 / 地址 | **格雷码**（相邻值只变 1 bit），采样错也只错一位 |

### STA 侧配套

```tcl
# CDC 路径声明为例外，避免假违例
set_clock_groups -asynchronous -group {clk_a} -group {clk_b}
# 或 set_false_path -from [get_clocks clk_a] -to [get_clocks clk_b]
```

再用 **CDC 检查工具**（SpyGlass CDC、Questa CDC、Meridian）扫 RTL：跨域没加同步器、同步器前有组合逻辑、reconvergence 等——这类问题 STA 抓不到（false path 后就不查了），要靠专门工具。

---

## 一句话

> **IR Drop 是「电送到 cell 时电压掉了、门变慢」，后端电源网络问题，用加粗 mesh/decap 修，RedHawk/Voltus 签核；CDC 是「数据跨到无关时钟域可能采到亚稳态」，RTL 同步问题，用 2FF/FIFO/格雷码修，STA 只负责把这类路径设为例外。**

---

## 面试速答

**Q：IR Drop 是什么？为什么影响 timing？**
> 电流流过电源网络电阻产生 I×R 压降，cell 实际 VDD 偏低、MOS 驱动变弱、cell 变慢；而 .lib 按标称 VDD 标 delay，所以 STA 偏乐观，硅片可能 setup 挂。修法：mesh 加密、多 via、插 decap、摊开高翻转逻辑。

**Q：CDC 是什么？怎么处理？**
> 数据跨到无固定相位关系的时钟域，捕获 FF 可能亚稳态。单 bit 用两级同步器，多 bit 用握手或异步 FIFO，计数器用格雷码；STA 侧 set_clock_groups -asynchronous 设例外，再用 SpyGlass 等 CDC 工具扫 RTL。

**Q：两者有什么本质区别？**
> 一个物理一个逻辑：IR Drop 是后端电源完整性问题，影响 delay；CDC 是前端跨时钟设计问题，影响功能正确性。前者后端修，后者 RTL 修。

---

## 相关文档

- [46 - IR Drop 入门](../../46-ir-drop-入门.md) —— 系统版：供电路径、Static/Dynamic、修法
- [27 - Power Integrity 入门](../../27-power-integrity-入门.md) —— PG 网络、功耗、EM
- [61 - 特殊时序检查·多时钟](../../61-特殊时序检查-多时钟-入门.md) —— 同步快→慢 Setup1–4 vs 异步 CDC
- [22 - STA 检查 §11 CDC](../../22-sta-checks-入门.md)
- 03 - 时序基础 §6 CDC
- [面试 · Decap 与 Filler](../../面试汇总/11-decap-vs-filler.md) —— Dynamic IR Drop 就地补电荷
- 20 - Signoff 入门 —— IR Drop 在签核体系中的位置
