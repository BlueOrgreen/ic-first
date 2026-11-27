# 15 - SDC 入门（时序约束）

> 专题入门 · 约 30 分钟 · 配合 03 - 时序基础 §4 阅读

← 时序基础 | [返回索引](./README.md) | [下一篇：STA 与时钟 CLK 小白读懂 →](./60-sta-clk-入门.md)

---

## 学习目标

- 用白话理解 SDC 是什么、为什么需要它
- 知道 SDC 在回答哪 4 个核心问题
- 能读懂最小 SDC 文件里的 4 条命令
- 理解 **`create_clock` 四要素**：时钟源、周期、占空比、边沿时刻（`-waveform`）
- 知道 **Primary Clock（CLKP）** 与 **Generated Clock（分频 ÷4）** 的区别及 `create_generated_clock`
- 理解 **快→慢时钟域** 的 Setup1–Setup4，以及 **Setup4 为何最严格**
- 知道不同路径类型需要哪些 SDC 命令
- 理解 SDC 和 STA 的关系

---

## 1. 先忘掉命令名，只记一件事

**芯片造好了，工具怎么知道你的设计「算快还是算慢」？**

它不知道你脑子里的想法，你必须写一份 **说明书** 告诉它。  
这份说明书，就是 **SDC**。

**SDC（Synopsys Design Constraints）** = 一套 Tcl 格式的时序约束文件（`.sdc`），是综合和 STA 的 **「合同」**。Tcl 语法入门见 [34 - Tcl 脚本入门](./34-tcl-入门.md)；Synopsys `get_ports` 等对象查询见 [59 - Synopsys Tcl 入门](./59-synopsys-tcl-入门.md)。

---

## 2. 用「班车」来理解（全文就记这个例子）

想象你的芯片是一家 **物流中转站**：

```
外面货车 → 进站卸货 → 站内分拣 → 装车出站 → 外面收货
   ↑           ↑           ↑           ↑
 输入        第一级      中间处理      输出
```

**班车（时钟）** 每隔固定时间发一班，比如 **每 10 分钟一班**。

规则是：

> **货物必须在下一班班车出发前，完成当前这段路程。**

这就是 **setup** 要查的事——**来不来得及**。

---

## 3. 没有 SDC，工具就像「没规则的裁判」

| 工具不知道的事 | 后果 |
|----------------|------|
| 班车几分钟一班？ | 不知道 deadline，没法算来不来得及 |
| 外地货车几点到站？ | 不知道货什么时候开始进站 |
| 出站后还要多久送到客户手里？ | 不知道出站 deadline |
| 哪些是消防通道不用排队？ | 不该查的路径也硬查，乱报警 |

**SDC = 给裁判的完整规则手册**，让它按你的真实设计来判 pass / fail。

SDC 在哪些阶段用：

```
RTL + SDC → 综合（按 SDC 优化时序）
网表 + SDC → STA（检查 setup/hold）
P&R 后 + SDC → Signoff STA
```

---

## 4. SDC 其实就在回答 4 个问题

不用一次记很多命令，**先记 4 个问题**：

| # | 问题 | SDC 在说什么 |
|---|------|--------------|
| 1 | 班车多久一班？ | 时钟多快 |
| 2 | 外地货几点到站？ | 输入延迟 |
| 3 | 出站后客户几点要收货？ | 输出延迟 |
| 4 | 哪条路不用排队检查？ | 例外路径 |

---

## 5. 问题 1：班车多久一班？→ `create_clock`

**人话：** 你的主时钟 **100MHz = 每 10ns 一个周期**，工具必须知道这个数。

```tcl
create_clock -name clk -period 10 [get_ports clk]
```

| 部分 | 含义 |
|------|------|
| `-name clk` | 时钟名字 |
| `-period 10` | 10ns 一班（= 100MHz） |
| `[get_ports clk]` | 从芯片的 `clk` 引脚进来 |

**没有这条** → 工具不知道「下一班什么时候发」→ **FF→FF 路径完全没法查**。

这是 SDC 里 **最重要的一条**。

---

### 5.1 课件图：定义时钟需要哪四件事？（Specifying Clocks）

![Specifying Clocks：create_clock 四要素与 SYSCLK 波形（Figure 7-2）](./assets/sdc-specifying-clocks-slide.png)

课件 **「Specifying Clocks」** 说明：在 STA 里声明一个时钟，必须交代 **4 项信息**——对应 `create_clock` 的参数。

#### 四要素对照

| # | 英文 | 中文 | SDC 里怎么写 |
|---|------|------|--------------|
| **i** | **Clock source** | 时钟源 | `[get_ports SCLK]` 或 `[get_pins ...]` |
| **ii** | **Period** | 周期 | `-period 20` |
| **iii** | **Duty cycle** | 占空比 | 由 `-waveform` 隐含决定 |
| **iv** | **Edge times** | 边沿时刻 | `-waveform {0 5}` |

**人话：**

- **时钟源**：时钟从哪来——芯片 **port**（外部晶振/PLL 输入）或内部 **pin**（分频、门控后）
- **周期**：一个完整时钟循环多长（如 20 ns = 50 MHz）
- **占空比**：高电平时间 ÷ 整个周期（如 5/20 = 25%）
- **边沿时刻**：第一个上升沿、第一个下降沿在周期内的绝对时间

---

#### 课件 SDC 示例（逐行读）

```tcl
create_clock -name SYSCLK -period 20 \
  -waveform {0 5} [get_ports SCLK]
```

| 部分 | 含义 |
|------|------|
| `create_clock` | 创建时钟对象，供 STA 做 setup/hold 检查 |
| `-name SYSCLK` | 时钟在工具里的名字（报告、脚本里引用） |
| `-period 20` | **周期 = 20**（单位与 `.lib` 一致，通常为 ns） |
| `-waveform {0 5}` | **边沿时刻**：`0` = 第一个上升沿；`5` = 第一个下降沿 |
| `[get_ports SCLK]` | **时钟源** = 顶层 port `SCLK` |

> 课件原文 `[get_ports 2 SCLK]` 应为排版笔误，标准写法为 `[get_ports SCLK]`。`get_ports` 用法见 [59 - Synopsys Tcl §3](./59-synopsys-tcl-入门.md#3-综合软件常见指令get_ports)。

**省略 `-waveform` 时：** 默认 `{0 <period/2>}`，即 **50% 占空比**、上升沿在 0。

---

#### Figure 7-2：波形与四要素的对应

课件波形 **SYSCLK**（时间轴 0 → 5 → 20 → 25）：

```
SYSCLK
  ‾‾‾|___________|‾‾‾|___
     0   5      20  25   → time (ns)

     |←─→|              High duration（高电平持续时间）= 5 ns
         |←──────────→|  Low duration（低电平持续时间）= 15 ns
     |←──────────────→|  Period（周期）= 20 ns
     ↑       ↑
  rising   falling
  edge=0   edge=5
```

| 波形标注 | 数值 | 计算 |
|----------|------|------|
| **High duration** | 0 → 5 | 5 ns |
| **Low duration** | 5 → 20 | 15 ns |
| **Period** | 0 → 20 | **20 ns**（= `-period 20`） |
| **Duty cycle** | 高电平 / 周期 | 5 / 20 = **25%** |
| **下一上升沿** | t = 20 | 第二个周期起点 |
| **下一下降沿** | t = 25 | 第二个周期内下降沿（5 + 20） |

**`-waveform {0 5}` 的规律：**

```
-waveform {t_rise1  t_fall1  t_rise2  t_fall2  ...}

本例只有 2 个数 → 第一个周期：
  上升沿 @ 0 ns，下降沿 @ 5 ns
后续周期按 period 重复：
  上升沿 @ 20, 40, 60 …
  下降沿 @ 25, 45, 65 …
```

**占空比公式：**

```
Duty cycle = (t_fall1 - t_rise1) / period
           = (5 - 0) / 20
           = 25%
```

---

#### 时钟源：Port 还是 Pin？

| 类型 | 场景 | SDC 示例 |
|------|------|----------|
| **Port** | 时钟从芯片 **引脚** 进入（晶振、外部 PLL） | `[get_ports SCLK]` |
| **Pin** | 时钟在 **芯片内部** 产生（分频器输出、PLL 输出 pin） | `[get_pins pll_inst/CLKOUT]` |

STA 从 **时钟源** 出发，沿时钟树传播到各 FF 的 CLK pin，才能算 Launch/Capture 时间。详见 [14 - Launch/Capture Path](./14-launch-capture-path-入门.md)。

---

#### 与 Setup / STA 的关系

`create_clock` 定义的 **period** 就是 Reg-to-Reg 路径的 **时序预算**：

```
Setup 检查（简化）：
  数据必须在「下一个时钟沿」之前到达 Capture FF

  Required Time ≈ Launch 时间 + Period − T_setup
  Arrival Time  ≈ Launch 时间 + 数据路径 delay

  Period 越小（频率越高）→ 预算越紧 → Setup 越难满足
```

| 本课件例子 | 含义 |
|------------|------|
| `period 20` | 目标频率 **50 MHz**；数据路径 delay + setup 须在 20 ns 内完成 |
| 慢角 PVT（SS） | 同样 period 20，但 cell delay **变大** → Setup 更紧（见 [48 - PVT §6](./48-pvt-入门.md#6-为什么-delay-最大时sta-要查-setup深入)） |
| `-waveform` | 决定 **理想** 时钟高/低相位；实际还有 skew、jitter（进阶用 `set_clock_uncertainty`） |

**班车类比（延续 §2）：**

| SDC 参数 | 班车类比 |
|----------|----------|
| `-period 20` | 每 **20 分钟** 发一班 |
| `-waveform {0 5}` | 班车 **5 分钟** 在站装货（高电平），**15 分钟** 在路上（低电平） |
| `[get_ports SCLK]` | 班车从 **SCLK 这个进站口** 发出 |

---

#### 常见 `create_clock` 变体

```tcl
# 默认 50% 占空比（省略 -waveform）
create_clock -name clk -period 10 [get_ports clk]
# 等价于 -waveform {0 5}

# 显式 50% 占空比，period 10 ns
create_clock -name clk -period 10 -waveform {0 5} [get_ports clk]

# 25% 占空比，period 20 ns（与课件一致）
create_clock -name SYSCLK -period 20 -waveform {0 5} [get_ports SCLK]

# 33% 占空比，period 12 ns：高电平 4 ns
create_clock -name clk -period 12 -waveform {0 4} [get_ports clk]
```

---

### 5.2 课件图：两种 `create_clock` 写法对比（Figure 7-3 / 7-4）

![Specifying Clocks 续：默认 50% 占空比 vs 任意边沿时刻（SCAN_CLK / BDYCLK）](./assets/sdc-specifying-clocks-examples-slide.png)

课件给出 **两个并列例子**，对比「最简写法」与「自定义边沿」——与 §5.1 的 SYSCLK 例子形成完整系列。

#### 左图：最简时钟（Figure 7-3 — SCAN_CLK）

**SDC：**

```tcl
create_clock -period 5 [get_ports SCAN_CLK]
```

| 部分 | 含义 |
|------|------|
| 无 `-name` | 时钟名默认取 **port 名** `SCAN_CLK` |
| `-period 5` | 周期 **5 ns**（= **200 MHz**） |
| 无 `-waveform` | 默认 **`{0 2.5}`** → 50% 占空比 |
| `[get_ports SCAN_CLK]` | 时钟源 = port `SCAN_CLK` |

**波形（Figure 7-3）：**

```
SCAN_CLK
  ‾‾‾|_____|‾‾‾|_____
     0  2.5 5  7.5 10  → time (ns)
     ↑     ↑
  rise@0  fall@2.5
     |←→|  Period = 5 ns
```

| 参数 | 数值 |
|------|------|
| 上升沿 | 0, 5, 10, … |
| 下降沿 | 2.5, 7.5, 12.5, … |
| 高电平 | 2.5 ns |
| 低电平 | 2.5 ns |
| 占空比 | **50%** |
| 频率 | 1/5 ns = **200 MHz** |

**人话：** 只写 `-period`，就是最常见的 **对称方波时钟**——上升沿在 0，下降沿在 period/2。

---

#### 右图：任意边沿时钟（Figure 7-4 — BDYCLK）

**SDC：**

```tcl
create_clock -name BDYCLK -period 15 \
  -waveform {5 12} [get_ports GBLCLK]
```

| 部分 | 含义 |
|------|------|
| `-name BDYCLK` | 时钟对象名 **BDYCLK**（可与 port 名 `GBLCLK` 不同） |
| `-period 15` | 周期 **15 ns**（≈ **66.7 MHz**） |
| `-waveform {5 12}` | 第一个上升沿 @ **5 ns**，第一个下降沿 @ **12 ns** |
| `[get_ports GBLCLK]` | 时钟源 = port `GBLCLK` |

**波形（Figure 7-4）：**

```
BDYCLK
  _____|‾‾‾‾|___________|‾‾‾‾|___
       0  5  12    15  20  27  → time (ns)
          ↑   ↑         ↑   ↑
       rise fall    period  rise fall
       @5  @12     boundary @20 @27

     |←──────────→|  One period = 15 ns（虚线框）
```

| 参数 | 数值 | 计算 |
|------|------|------|
| 第一上升沿 | **5 ns** | `-waveform` 第 1 个数 |
| 第一下降沿 | **12 ns** | `-waveform` 第 2 个数 |
| 高电平 | 5 → 12 | **7 ns** |
| 低电平 | 12 → 15（+ 0→5） | **8 ns**（本周期内 12→15 为 3 ns，加上 0→5 前段 5 ns） |
| 占空比 | 7 / 15 | **≈ 46.7%** |
| 第二上升沿 | **20 ns** | 5 + 15 |
| 第二下降沿 | **27 ns** | 12 + 15 |

**与 §5.1 SYSCLK 的对比：**

| 例子 | period | waveform | 第一上升沿 | 占空比 | 特点 |
|------|--------|----------|------------|--------|------|
| **SYSCLK**（§5.1） | 20 | `{0 5}` | 0 ns | 25% | 上升沿在 0，窄脉冲 |
| **SCAN_CLK**（左图） | 5 | 默认 `{0 2.5}` | 0 ns | 50% | 最简写法 |
| **BDYCLK**（右图） | 15 | `{5 12}` | **5 ns** | ≈47% | 上升沿 **偏移**，非对称 |

**人话：** `BDYCLK` 的时钟不是从 t=0 就上升——**第一个有效上升沿在 5 ns**。STA 会把所有 Launch/Capture 沿按这个 **偏移后的波形** 对齐，而不是假设 0 ns 就是上升沿。

---

#### 为什么 `-name` 可以和 port 名不同？

| 写法 | 时钟名 | port 名 | 场景 |
|------|--------|---------|------|
| `create_clock -period 5 [get_ports SCAN_CLK]` | `SCAN_CLK`（默认） | `SCAN_CLK` | 简单设计，一一对应 |
| `create_clock -name BDYCLK ... [get_ports GBLCLK]` | **BDYCLK** | **GBLCLK** | 报告/脚本里用更好记的名字；或多 port 映射同一逻辑时钟 |

后续 SDC 引用时钟时用 **时钟名**：

```tcl
set_input_delay 1.0 -clock BDYCLK [get_ports din]
report_timing -from [get_clocks BDYCLK]
```

---

#### 两例与 Setup 检查

| 时钟 | period | Setup 预算（直觉） |
|------|--------|-------------------|
| **SCAN_CLK** | 5 ns | 数据路径须在 **5 ns** 内完成（减 setup）→ 高频、时序紧 |
| **BDYCLK** | 15 ns | 预算 **15 ns** → 相对宽松，但边沿在 5 ns/12 ns，Launch/Capture 配对仍按 **实际沿** 算 |

**SS 慢角：** period 不变，cell delay 变大 → 5 ns 的 SCAN_CLK 比 15 ns 的 BDYCLK **更容易 Setup 违例**。

---

#### 三例速查总表（§5.1 + §5.2）

| 课件图 | 命令要点 | period | waveform | 占空比 |
|--------|----------|--------|----------|--------|
| Figure 7-2 SYSCLK | `-name` + `-waveform` | 20 | `{0 5}` | 25% |
| Figure 7-3 SCAN_CLK | 仅 `-period` | 5 | 默认 `{0 2.5}` | 50% |
| Figure 7-4 BDYCLK | `-name` + 偏移 `-waveform` | 15 | `{5 12}` | ≈47% |

---

**人话：** 数据从 **芯片外面** 进来，相对时钟沿 **晚一点才到**。

```
时钟沿 ────┐
           │
           │  2ns 后
           ↓
        数据才到 input 引脚
           │
           ↓
        进入芯片内部 → FF
```

```tcl
set_input_delay 2 -clock clk [all_inputs]
```

翻译：**时钟沿之后 2ns，外部数据才稳定到达输入口。**

芯片内部只有 **更少的时间** 来处理——因为货到站就晚了 2ns。

**类比：** 班车 10:00 到站，但货车 10:02 才卸完货，你只有 8 分钟完成分拣，不是 10 分钟。

---

## 7. 问题 3：出站后客户几点要收货？→ `set_output_delay`

**人话：** 数据从芯片 **输出引脚** 出去之后，**板子上的其他芯片** 还要一点时间才能采到。

```tcl
set_output_delay 2 -clock clk [all_outputs]
```

翻译：**输出数据必须在时钟沿之前 2ns 就准备好**，因为外面还要 2ns 才能采。

**类比：** 你要在班车出发前 2 分钟就把货装上车，否则客户收不到。

---

## 8. 问题 4：哪条路不用排队？→ `set_false_path`

**人话：** 有些信号 **根本不走「班车节奏」**，不该按普通时序查。

最典型的：**复位信号 `rst_n`**

```
rst_n 随时可能拉低，不是每个时钟沿乖乖采样
→ 不能要求它「10ns 内必须到达某个 FF」
→ 告诉工具：这条路别查
```

```tcl
set_false_path -from [get_ports rst_n]
```

翻译：**从 rst_n 出发的路径，不做 setup/hold 检查。**

其他常见例子：测试模式信号、已经做了跨时钟处理的 CDC 路径。

**类比：** 消防通道——不走客户快递时效规则。

---

## 9. 四种路径，各需要什么 SDC？

| 路径 | 人话 | 需要什么 SDC |
|------|------|--------------|
| **FF → FF** | 站内分拣 A 区 → B 区 | 只要 `create_clock` |
| **外面 → FF** | 外地货进站 → 站内 | `create_clock` + `set_input_delay` |
| **FF → 外面** | 站内 → 装车出站 | `create_clock` + `set_output_delay` |
| **复位 rst_n** | 消防通道 | `set_false_path` |

详见 [09 - 时序路径 §2.2](./09-flip-flop-timing-check-and-path.md#22-四种路径类型)。

---

## 10. FF→FF 路径：SDC 和 STA 怎么配合？

```
         班车 1 到了（Launch 时钟沿）
              │
              ↓
         Launch FF 把数据推出去
              │
              ↓
         中间组合逻辑 + 连线（Data Path）
              │
              ↓
         必须在班车 2 出发前到达 Capture FF 的 D
              │
              ↓
         班车 2 到了（Capture 时钟沿）→ 采样
```

| SDC 命令 | 在这条路径里干什么 |
|----------|-------------------|
| `create_clock -period 10` | 定「班车间隔 = 10ns」 |
| `set_input_delay` | 不管（没有外部输入） |
| `set_output_delay` | 不管（没有外部输出） |
| `set_false_path` | 如果这条路不该查，就跳过 |

**Reg-to-Reg 路径，核心就是 `create_clock`。**

---

## 11. 一份「最小 SDC」逐行读

```tcl
# 1. 班车每 10ns 一班（100MHz）
create_clock -name clk -period 10 [get_ports clk]

# 2. 外部数据在时钟沿后 2ns 才到输入口
set_input_delay 2 -clock clk [all_inputs]

# 3. 输出数据要提前 2ns 准备好给外面
set_output_delay 2 -clock clk [all_outputs]

# 4. 复位不走普通时序检查
set_false_path -from [get_ports rst_n]
```

**整份文件就 4 件事：**

1. 时钟多快
2. 输入晚多久
3. 输出早多久
4. 谁不用查

> **注意：** 实际项目中 `set_input_delay` 应 **排除 clk 引脚本身**，否则会给时钟也加 input delay。入门阶段先理解含义即可。

---

## 12. SDC 和 STA 的关系

```
你写 SDC（规则）
      ↓
STA 工具读规则
      ↓
找所有 FF→FF、输入→FF 等路径
      ↓
算：数据到达时间 vs 截止时间
      ↓
Slack > 0 → 来得及 ✅
Slack < 0 → 来不及 ❌
```

**SDC 不「修」时序**，只 **定标准**。  
Slack 负了，要改 RTL、综合或 P&R——不是把 SDC 改松来「骗过」检查。

---

## 13. 两个最容易踩的坑

### 坑 1：约束写太松

```tcl
create_clock -period 100 [get_ports clk]   # 10MHz，太松了
```

STA 全绿，但芯片实际要跑 100MHz → **上板就挂**。

**SDC 必须写真实目标频率。**

### 坑 2：该声明的时钟漏了

两个时钟域，只写了一个 `create_clock` → 另一个域 **根本不查** → 静默 bug，最危险。

---

## 14. 和其他概念怎么连起来

| 你已学的 | 和 SDC 的关系 |
|----------|---------------|
| **Setup / Hold** | SDC 定 deadline，STA 用它们算 slack |
| **Data Path** | SDC 不管路径多长，STA 量出来和 deadline 比 |
| **Launch / Capture Path** | `create_clock` 定周期，skew 影响 deadline |
| **综合** | 也读 SDC，按同样目标优化 |
| **P&R signoff** | 用同一份 SDC 做最终 STA |

---

## 15. 进阶命令（现在可以跳过）

| 命令 | 什么时候需要 |
|------|--------------|
| `set_clock_uncertainty` | 给时钟留 jitter / skew 余量 |
| `set_multicycle_path` | 某路径故意慢 2 拍才采样 |
| `set_clock_groups` | 两个时钟互不同步（异步） |
| `create_generated_clock` | 内部分频 / 门控 / PLL 派生出来的时钟 |

详见 03 - 时序基础 §4 和 [09 - 时序路径 §2.6](./09-flip-flop-timing-check-and-path.md#26-时序路径分类大全)。

---

### 15.1 课件图：主时钟 CLKP 与 ÷4 分频（Figure 8-22）

![Figure 8-22：CLKP 主时钟分支到 Div 4 freq 分频块（Generated Clock）](./assets/sdc-generated-clock-div4-slide.png)

课件 **Figure 8-22** 用一张极简图说明：**芯片里不只有一个时钟**——除了从 port 进来的 **主时钟**，还有内部 **分频派生** 的时钟。

#### 图中有什么？

```
CLKP ──────────────→ （主时钟继续传播…）
  │
  └──→ [ Div 4 freq ] ──→ 分频后的时钟（频率 = CLKP ÷ 4）
```

| 标注 | 含义 |
|------|------|
| **CLKP** | **Primary Clock（主时钟）** — 从芯片 **port** 或顶层进来的源时钟 |
| **Div 4 freq** | **÷4 分频器** — 把 CLKP 频率 **除以 4** |
| 分支线 | CLKP 既直接驱动一部分逻辑，又 **抽一支** 送给分频器 |

**人话：**

- **CLKP** = 「总公司发的标准班车时刻表」（如每 10 ns 一班）
- **Div 4** = 「某部门把时刻表放慢 4 倍」（每 40 ns 一班），给慢速外设用

---

#### 两个基础概念：Primary Clock vs Generated Clock

| 概念 | 英文 | 谁产生 | SDC 命令 |
|------|------|--------|----------|
| **主时钟** | Primary Clock | 芯片 **外部** 或 PLL 参考 port | `create_clock` |
| **派生时钟** | Generated Clock | 芯片 **内部** 由主时钟分频/倍频/门控得到 | `create_generated_clock` |

```
Primary Clock（CLKP）          Generated Clock（CLK_DIV4）
─────────────────────          ───────────────────────────
从 port 进来                    从 CLKP 分频得到
create_clock 定义               create_generated_clock 定义
周期 = 10 ns（例）              周期 = 40 ns（÷4 后）
```

**STA 为什么必须区分？**

若只对 CLKP 写 `create_clock`，工具 **不知道** 分频输出端的周期是 40 ns 还是 10 ns → 挂在分频时钟上的 FF **时序检查会错**（该松的没松、该紧的不紧）。

---

#### SDC 怎么写？（÷4 分频例子）

假设 **CLKP = 100 MHz**（period 10 ns），分频器输出 **CLK_DIV4 = 25 MHz**（period 40 ns）：

```tcl
# ① 主时钟：从 port CLKP 进来
create_clock -name CLKP -period 10 [get_ports CLKP]

# ② 派生时钟：由 CLKP 分频 ÷4，在分频器输出 pin 上定义
create_generated_clock -name CLK_DIV4 \
  -source [get_ports CLKP] \
  -divide_by 4 \
  [get_pins div4_inst/clk_out]
```

| 参数 | 含义 |
|------|------|
| `-source` | **父时钟**是谁（这里是 CLKP） |
| `-divide_by 4` | 频率 ÷4 → **周期 ×4** |
| 最后一项 | 派生时钟定义在 **哪个 pin** 上 |

**频率关系：**

```
F_CLKP     = 100 MHz   →  T = 10 ns
F_CLK_DIV4 = 100/4 MHz  →  T = 40 ns
```

也可用 `-multiply_by`（倍频，PLL 常用），见 [42 - PLL §6.5](./42-pll-入门.md#65-sdc-里的-pll-时钟)。

---

#### 波形直觉

```
CLKP（100 MHz，T=10ns）
  ‾|_|_|_|_|_|_|_|_|_
  0 5 10 15 20 25 30 …

CLK_DIV4（25 MHz，T=40ns，÷4）
  ‾‾‾|___________|___
  0  10         40  …
     （每 4 个 CLKP 周期才 1 个完整 DIV4 周期）
```

挂在 **CLK_DIV4** 域的 FF：Setup 检查用 **40 ns** 的周期预算，不是 10 ns。

---

#### 与 STA / 时钟树的关系

| 话题 | 与本图关系 |
|------|------------|
| **Timing Path** | CLKP 域与 CLK_DIV4 域各有 Reg-to-Reg 路径，**各自用对应时钟的 period** |
| **跨域路径** | 从 CLKP 域 FF → CLK_DIV4 域 FF 属于 **CDC**，不能当普通 Reg-to-Reg 查 |
| **CTS** | CLKP 与分频输出 **都要走时钟树**；分频器输出 pin 常作 **generated clock 的 root** |
| **门级实现** | 「Div 4 freq」块内部可能是 DFF 计数器，见 [58 - 时钟分频电路读图](./58-clock-divider-circuit-入门.md) |

---

#### 主时钟 vs 派生时钟速查

| | **CLKP（Primary）** | **Div4 输出（Generated）** |
|--|---------------------|----------------------------|
| 来源 | 晶振 / PLL 参考 port | 内部分频器 |
| SDC | `create_clock` | `create_generated_clock` |
| 周期（例） | 10 ns | 40 ns |
| Setup 预算 | 按 10 ns 查 | 按 **40 ns** 查 |
| 漏声明后果 | 该域不查时序 | 分频域 **周期算错** |

---

#### 常见变体

| 派生方式 | SDC 参数 | 例子 |
|----------|----------|------|
| 整数分频 | `-divide_by N` | ÷4 → period ×4 |
| 整数倍频 | `-multiply_by N` | ×2 → period ÷2 |
| 门控时钟 | `-divide_by 1` + edges | 使能关断时无沿 |
| PLL 输出 | `-multiply_by` / `-divide_by` | 见 42 篇 |

---

### 15.2 课件图：快时钟域 → 慢时钟域（Figure 8-26）

![Figure 8-26：Fast to Slow Clock Domains — CLKP(快) 到 CLKM(慢) 的 Setup1–Setup4](./assets/sdc-fast-to-slow-clock-domain-slide.png)

课件 **「2 Fast to Slow Clock Domains」**：**CLKP(5 ns) Launch → CLKM(20 ns) Capture** 时，同一 Capture 沿 @20 ns 对应 **4 种 Launch 沿**（0/5/10/15 ns），即 **Setup1–Setup4**；可用窗口分别为 20/15/10/**5 ns**。

**Setup4（Launch@15 → Capture@20）最严格** — 时间窗口最短，代表「最晚仍要赶上这次慢沿」的数据；STA 自动枚举 4 种配对，取 **WNS = Setup4**。

> **完整图解、数值例子、Hold 检查、与异步 CDC 对比** → [61 - 特殊时序检查·多时钟入门 §4](./61-特殊时序检查-多时钟-入门.md#4-课件图快时钟域--慢时钟域figure-8-26)

---

```mermaid
flowchart TB
    subgraph SDC["SDC 回答的 4 个问题"]
        Q1["班车多久一班？<br/>create_clock"]
        Q2["外地货几点到站？<br/>set_input_delay"]
        Q3["出站后何时收货？<br/>set_output_delay"]
        Q4["哪条路不用查？<br/>set_false_path"]
    end

    SDC --> STA["STA 静态时序分析"]
    STA --> R{Slack 为正?}
    R -->|是| OK["满足时序"]
    R -->|否| NG["违例，需优化 RTL/P&R"]
```

---

## 17. 一句话总结

| 命令 | 一句话 |
|------|--------|
| **`create_clock`** | 定义时钟周期、波形、源；FF→FF 的基础 |
| **`set_input_delay`** | 外部数据何时到达输入 pad |
| **`set_output_delay`** | 输出 pad 之后外部何时采样 |
| **`set_false_path`** | 声明「这条路不用查 setup/hold」 |

**SDC 本质：用 Tcl 命令把「设计意图」翻译成 STA 能执行的检查规则。**

**一句话：SDC 就是给 STA 的「考试大纲」——考什么、多少时间交卷、哪些题不算分。**

---

## 18. 自检清单

- [ ] 能解释 SDC 是什么、为什么需要它
- [ ] 能说出 SDC 回答的 4 个核心问题
- [ ] 能读懂最小 SDC 里 4 条命令的含义
- [ ] 知道 FF→FF 路径主要靠 `create_clock`
- [ ] 能说出定义时钟的四要素：source、period、duty cycle、edge times
- [ ] 能解释 `-waveform {0 5}` 与 period 20 对应的波形、占空比 25%
- [ ] 能对比 SCAN_CLK（默认 50%）与 BDYCLK（`-waveform {5 12}` 偏移边沿）
- [ ] 知道约束太松 / 漏声明时钟的后果
- [ ] 理解 SDC 定标准、STA 做检查的分工

---

## 19. 推荐学习顺序

```
03 时序基础 §4（SDC 命令速览）
         ↓
15 本篇（白话搞懂 SDC）  ← 你在这里
         ↓
60 STA 与时钟 CLK 是什么
         ↓
61 特殊时序检查·多时钟（Figure 8-26）
         ↓
41 STA Step 1（四种 timing path）
```

---

## 21. 面试速答

**Q：`create_clock` 需要定义哪四样东西？**

> 时钟源（port/pin）、周期（period）、占空比（由 waveform 决定）、边沿时刻（`-waveform` 里的上升/下降沿时间）。

**Q：`-waveform {0 5}` 配合 `-period 20` 是什么波形？**

> 0 ns 上升、5 ns 下降；高电平 5 ns、低电平 15 ns；周期 20 ns；占空比 25%。下一上升沿在 20 ns。

**Q：`-waveform {5 12}` 配合 `-period 15` 是什么波形？**

> 第一个上升沿在 5 ns、下降沿在 12 ns；高电平 7 ns；周期 15 ns；占空比约 47%。下一上升沿在 20 ns（5+15），下一下降沿在 27 ns（12+15）。时钟名可与 port 不同（如 `-name BDYCLK` 绑定 `GBLCLK` port）。

**Q：快时钟到慢时钟域，为什么 Setup4 最严格？**

> 见 [61 - 特殊时序检查·多时钟 §4.4](./61-特殊时序检查-多时钟-入门.md#44-为什么-setup4-最严格核心)：CLKP(5ns) Launch、CLKM(20ns) Capture 时，Setup4 窗口仅 5ns，STA 取 WNS。

**Q：Primary Clock 和 Generated Clock 区别？**

> Primary 从 port 进来，用 `create_clock`（如 CLKP）。Generated 由主时钟分频/倍频/门控派生，用 `create_generated_clock`（如 CLKP ÷4）。Figure 8-22：CLKP 分支到 Div 4 freq，分频输出 period = 主时钟 ×4。

---

## 22. 延伸阅读

| 资源 | 说明 |
|------|------|
| [60 - STA 与时钟 CLK 小白读懂](./60-sta-clk-入门.md) | STA/CLK 概念、create_clock→Setup Slack 走读 |
| [61 - 特殊时序检查·多时钟入门](./61-特殊时序检查-多时钟-入门.md) | Figure 8-26 快→慢 Setup4、同步多时钟 vs CDC |
| 03 - RTL 综合与时序基础 | SDC 命令速览、STA 入门 |
| [13 - Data Path 入门](./13-data-path-入门.md) | STA 在量什么 |
| [14 - Launch/Capture Path 入门](./14-launch-capture-path-入门.md) | 时钟路径与 skew |
| [09 - 触发器、Timing Check 与时序路径](./09-flip-flop-timing-check-and-path.md) | SDC 与四种路径、例外路径完整版 |
| [48 - PVT §6](./48-pvt-入门.md#6-为什么-delay-最大时sta-要查-setup深入) | period 固定时，慢角 delay 变大与 Setup 签核 |
| [59 - Synopsys Tcl §3](./59-synopsys-tcl-入门.md#3-综合软件常见指令get_ports) | `get_ports` 与 `create_clock` 配合 |
