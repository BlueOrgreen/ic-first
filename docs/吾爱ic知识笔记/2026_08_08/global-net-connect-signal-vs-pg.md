# Global Net Connect、逻辑绑定，以及信号线 vs PG

> 日期：2026-08-08  
> 来源：学习问答整理

---

## 1. 什么时候做 Global Net Connections

**Global Net Connection**（Innovus 里一般是 `globalNetConnect`）要在 **画物理 PDN（Ring/Stripe/sroute）之前** 做，把各实例的电源/地 pin **逻辑上绑到同一条全局 PG net**。

### 在流程里的位置

```
读库 / 网表 / SDC（Data Setup）
        ↓
Floorplan（die、core、macro、IO…）
        ↓
★ globalNetConnect（VDD/VSS 等）   ← 这里
        ↓
Powerplan：Ring → Stripe → Via → Rail → sroute
        ↓
Placement / CTS / Route …
```

| 时机 | 要不要做 |
|------|----------|
| **Floorplan 之后、Powerplan 之前** | **必须**（标准时机） |
| 已有多电源域 / UPF 时 | 按 domain 分别 connect（或脚本里按规则连） |
| 只做信号 Global Route 时 | **无关**——那是另一回事，不是 `globalNetConnect` |
| Placement 之后才第一次做 | **偏晚**：Stripe/sroute 时工具可能还不清楚 pin 属于哪条 PG net |

### 为什么要这时做

- 它建的是 **连接关系**（哪些 pin 属于 `VDD`/`VSS`），还不是金属几何。
- 后面的 `addRing` / `addStripe` / `sroute`、查 PG open/short，都依赖这套绑定。
- 只画 stripe、不 connect → 容易出现「金属有了，cell 逻辑上却没挂到正确电源网」。

### 和 Powerplan 的分工

| | `globalNetConnect` | Powerplan 物理结构 |
|--|--------------------|-------------------|
| 做的事 | pin ↔ 全局 net **逻辑绑定** | Ring/Stripe/Via/Rail/sroute **几何通路** |
| 结果 | 「知道该接哪条电」 | 「电真能从 Pad 流到 cell」 |

> **Floorplan 定好骨架后立刻做 global net connection，再进 Powerplan；不要拖到 placement/route 才补。**

---

## 2. pin ↔ 全局 net 逻辑绑定到底做了什么，以及怎么做

### 到底做了什么

网表里每个 std cell / macro / pad 都有 **PG pin**（如 `VDD`、`VSS`），但工具一开始不一定知道：

> 「实例 A 的脚 `VDD`」和「顶层电源网 `VDD`」是不是同一条电。

`globalNetConnect` 就是在数据库里登记：

```
某类 pin（按名字/类型）  →  挂到指定的全局 net（如 VDD / VSS）
```

| 做了 | 没做 |
|------|------|
| 更新 **connectivity**：pin 归属哪条 special/global net | **不画** Ring / Stripe / Via / Rail |
| 后续 `sroute`、查 PG open、IR 知道「这些脚该接这张网」 | **不保证** 物理上已经通电 |

可以想成：先在原理图上把所有电源脚都点到同一条 `VDD` 线上；金属怎么走是下一步 Powerplan 的事。

```
实例 U1.VDD ─┐
实例 U2.VDD ─┼──► 全局 net「VDD」   ← globalNetConnect
Pad P1.VDD  ─┘
                 （此时还没有 stripe 金属）
```

### 怎么做（Innovus）

常见写法：按 **pin 名** 把全芯片同类脚绑到对应电源网。

```tcl
# 所有实例上名为 VDD 的 PG pin → 接到全局 net VDD
globalNetConnect VDD -type pgpin -pin VDD -inst * -verbose

# 所有名为 VSS 的 PG pin → 接到全局 net VSS
globalNetConnect VSS -type pgpin -pin VSS -inst * -verbose
```

| 参数 | 含义 |
|------|------|
| 第一个参数 `VDD`/`VSS` | **目标全局 net 名** |
| `-type pgpin` | 连的是 **电源/地脚**（不是信号脚） |
| `-pin VDD` | 匹配实例上叫这个名字的 pin |
| `-inst *` | 哪些实例（`*` = 全部；也可写层次/通配） |
| `-verbose` | 打印连了多少（可选） |

多电源域时按域分别绑，例如：

```tcl
globalNetConnect VDD_CORE -type pgpin -pin VDD -inst DTMF_INST/*
globalNetConnect VDD_IO   -type pgpin -pin VDD -inst IOPADS_INST/*
```

常见扩展（视库/流程）：

```tcl
# 常值脚 / tie（按你们脚本习惯）
globalNetConnect VDD -type tiehi
globalNetConnect VSS -type tielo

# 需要覆盖已有连接时
globalNetConnect VDD -type pgpin -pin VDD -inst * -override
```

GUI：Power / Net 相关菜单里一般有 **Global Net Connect**；生产流程几乎都用 Tcl 写进 powerplan 脚本，保证可重复。

### 做完怎么确认

```tcl
# 看电源相关 net / 连接（命令名随版本略有差异）
report_nets -power
# 或 verifyConnectivity / check_pg 一类，看 open 是否因未 connect
```

| 现象 | 可能原因 |
|------|----------|
| `sroute` 后大量 PG **open** | 没 connect，或 pin 名与库不一致（`VDD` vs `VPWR`） |
| 金属 stripe 画了，cell 仍不在正确电源网 | 只做了物理、逻辑绑定错/漏 |

### 和「物理供电」的顺序

```
globalNetConnect     →  pin 逻辑上属于哪条 VDD/VSS
addRing / addStripe  →  画出金属
sroute               →  pin 几何接到 rail
```

> **逻辑绑定 = 告诉工具「这些 PG pin 属于哪条全局电源网」；用 `globalNetConnect <net> -type pgpin -pin <pin名> -inst *` 在 Powerplan 画线之前做完。**

---

## 3. 信号线和 PG 分别指的是什么

### 信号线（Signal）

逻辑真正「传数据/控制/时钟」的连线：

| 例子 | 说明 |
|------|------|
| 数据 | `data_out[2]`、`read_data` |
| 控制 | `enable`、`reset`、`scan_en` |
| 时钟 | `CLK`、`clk_core`（也是信号，但常单独当 clock net 处理） |

特点：

- 来自 **Verilog 网表**里的普通 net
- 由 **Route / NanoRoute**（Global → Detail）布金属
- 要满足 **时序、DRV、串扰、antenna** 等

口语「打线 / 信号布线」多半指这类。

### PG（Power / Ground）

**电源和地** 网络，给晶体管供电，不传逻辑 0/1 数据：

| 常见名 | 含义 |
|--------|------|
| **P**ower | `VDD`、`VDD_CORE`、`VDDA`… |
| **G**round | `VSS`、`VSS_CORE`、`GND`… |

特点：

- 走 **Powerplan**：Ring / Stripe / Via / Rail + **`sroute`**
- 用 **`globalNetConnect`** 做 pin ↔ 全局 PG net 绑定
- 关心 **IR Drop、EM、PG open/short**，不是 setup/hold 主路径

口语「打 PG / 做电源地」指这类。

### 对比

| | **信号线** | **PG** |
|--|------------|--------|
| 干什么 | 传逻辑电平 / 时钟边沿 | 供电、回流 |
| 典型 net | `read_data`、`clk` | `VDD`、`VSS` |
| 主要阶段 | Placement 后 → **Route** | Floorplan 后 → **Powerplan** |
| 主要命令感 | `routeDesign`、shield 等 | `globalNetConnect`、`addRing`、`sroute` |

> **信号线 = 干活的逻辑连线；PG = 电源/地供电网。**

---

## 相关笔记

- [物理供电路径](../powerplan/physical-power-path.md)
- [sroute（Special Route）](../2026_07_21/sroute-special-route.md)
- [Powerplan：Ring / Stripe / Pin / Rail](../2026_07_16/powerplan-ring-stripe-pin-rail.md)
- [Powerplan 要做哪些事情](../floorplan/powerplan-tasks.md)
