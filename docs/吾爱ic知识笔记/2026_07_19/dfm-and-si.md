# DFM 与 SI（信号完整性）详解

> 日期：2026-07-19  
> 来源：学习问答整理

---

## 问题

给我讲讲 **DFM** 和 **SI**，需要详细解答。

---

## 解答概要

| 概念 | 全称 | 一句话 |
|------|------|--------|
| **DFM** | Design for Manufacturability（可制造性设计） | 让版图在工艺波动下也能**高良率**批量造出来 |
| **SI** | Signal Integrity（信号完整性） | 保证线上信号波形**干净、可预期**，不被串扰等噪声搞坏功能/时序 |

二者都在 Route / Signoff 附近出现，但管的事不同：

- **DFM** → 制造、良率、工艺可靠性  
- **SI** → 电气噪声、串扰、功能/时序正确性  

---

## 一、DFM（可制造性设计）

### 1.1 是什么

芯片不仅要「功能对、时序过」，还要 **好造、造得稳**。

制造里有大量统计波动：光刻对准误差、蚀刻不均、CMP 厚度不一致、随机颗粒缺陷等。DFM 通过版图规则与修补，让设计对这些波动更「宽容」，提高 **Yield（良率）**。

类比：

| | 含义 |
|--|------|
| **DRC** | 图纸有没有违反消防规范（太窄、太近就不行） |
| **DFM** | 真实施工、材料有误差时，能不能**稳定批量建好** |

### 1.2 DFM vs DRC（常混）

| | **DRC** | **DFM** |
|---|---------|---------|
| **性质** | 硬规则：违反 = **不能流片** | 多为推荐/增强规则：违反 → **良率风险** |
| **例子** | 线宽 < 最小值、间距不够 | 某区域 metal 太稀/太密 → CMP 后厚度不均 |
| **结果** | error → 必须修 | warning → 建议修，foundry 常要求修 |
| **记忆** | 管「能不能造」 | 管「能不能**好**造」 |

```
DRC clean  ≠  DFM clean
```

很多设计 DRC/LVS 都过了，量产良率仍可能不理想——这就是 DFM 要管的事。

### 1.3 常见 DFM 问题与手段

#### （1）金属密度（Metal Density）——最典型

**CMP（化学机械抛光）** 时：

| 情况 | 后果 |
|------|------|
| 金属 **太稀** | 过度抛光（dishing）→ 线变薄、电阻变大 |
| 金属 **太密** | 抛光不足（erosion）→ 线变厚、耦合变强 |

**要求：** 各层 metal 在窗口内密度落在 min～max 之间。

| 修法 | 说明 |
|------|------|
| **Metal fill（dummy fill）** | 空白处填假金属，抬低密度区 |
| **Slotting** | 过宽 metal 开槽，避免局部过密 |

#### （2）Via / Contact

| 问题 | 说明 |
|------|------|
| **Single via** | 单过孔开路 → 功能失效；DFM 常要求 **double via** / 冗余 via |
| **Via enclosure** | 过孔周围 metal 覆盖不够 → 可靠性差 |
| **Via density** | 过孔分布也要相对均衡 |

#### （3）天线效应（Antenna）

长 metal 在制造某步会积累电荷，可能损坏栅氧化层。

- 修法：插 **Antenna cell**、**Metal jump（跳线）**、改 routing 层  
- 常与 DFM/PV 一起在 Signoff 检查  

#### （4）线端间距 / 光刻友好

先进节点对 tip-to-tip、line end、jog 很敏感。Foundry recommended rules：少孤立小图形、少奇奇怪怪的 jog，利于 OPC。

#### （5）Post-Route Wire Widening（培训常见）

绕线后在有资源处 **加宽线宽**（可用 spreading），提升良率，尽量不引入 DRC/antenna、不恶化时序。常用 NONDEFAULT rule。Innovus 示意：

```tcl
set_db route_design_detail_post_route_wire_widen widen
route_design -wire_opt
setNanoRouteMode -droutePostRouteSpreadWire true
```

### 1.4 DFM 在流程中的位置

```
Route
  → DRC / LVS（硬规则）
  → Antenna
  → DFM checks + Metal fill / via doubling / wire widen
  → STA Signoff
  → GDS Tape-out
```

| 阶段 | DFM 相关 |
|------|----------|
| Floorplan / Route | 预防极端密度区 |
| Post-Route | fill、via doubling、wire widen |
| Signoff | Calibre 等跑 DFM deck |
| Foundry review | 代工厂可能要求 DFM fix |

### 1.5 对时序的影响（后端必知）

加 **metal fill** 会改变寄生（多了假金属 → C 变）：

- fill 后往往要 **重抽 SPEF**、重跑 STA  
- 否则 Signoff timing 和 P&R 内部对不上  

### 1.6 DFM 面试一句话

> DFM 为提高良率做版图优化与检查；DRC 管硬规则能不能造，DFM 管工艺波动下能不能好造。典型手段：metal density/fill、double via、antenna、wire widening。

---

## 二、SI（信号完整性）

### 2.1 是什么

**SI（Signal Integrity）** 关心信号在互连上传播时，波形是否干净、可预期：

- 有没有毛刺（glitch）  
- 边沿是否被拖慢/加快  
- 噪声会不会被下游门/触发器错认  

后端里最常见、最核心的 SI 问题是 **Crosstalk（串扰）**。

### 2.2 Crosstalk 基本模型

课件定义：

> **Crosstalk** = 多条正在翻转的线（**aggressors**）通过 **耦合电容 Cc**，把电压跳变传递到另一条静止或翻转中的线（**victim**）上。

```
  net1 ──[buffer]── 正在翻转  → Aggressor（攻击者）
           │
          Cc  ← 两条平行 metal 之间的寄生耦合电容
           │
  net2 ──[buffer]── 被影响     → Victim（受害者）
```

| 术语 | 含义 |
|------|------|
| **Aggressor Net** | 正在切换、制造干扰的 net |
| **Victim Net** | 被干扰的 net |
| **Cc** | 同层（或相邻层）走线间的耦合电容，串扰的物理桥梁 |

角色是**相对**的：每条 net 既可能是 aggressor，也可能是 victim；分析必须 **迭代（iterative）**。

### 2.3 两个关键后果

#### （1）Victim 本来静止 → Glitch（功能噪声）

Victim 应保持 0/1，Aggressor 翻转时通过 Cc「抠」出一个尖峰：

- 尖峰够大 → 可能被当成假数据/假时钟沿  
- 结果：**功能性错误（Functional Failure）**

#### （2）Victim 也在翻转 → Delta Delay（时序噪声）

双方同时切换时，耦合让 Victim 边沿变快或变慢：

| 相对方向 | 效果（直觉） | 时序影响 |
|----------|--------------|----------|
| **同向**翻转 | 边沿被「推一把」，往往变快 | Hold 更危险 |
| **反向**翻转 | 边沿被「拖一把」，往往变慢 | Setup 更危险 |

| 类型 | Victim 状态 | 主要风险 |
|------|-------------|----------|
| **Glitch / Noise** | 静态 | 功能错误 |
| **Delta Delay** | 同步翻转 | Setup / Hold 违例 |

### 2.4 Cc 与物理手段

直觉（见 RC 模型）：

```
Cc ∝ T / S
```

| 变化 | 对 Cc |
|------|-------|
| **S（间距）增大** | Cc **减小** → 串扰减弱 |
| **T（线厚）增大** | Cc **增大** |

这也是 **NDR（更宽线、更大间距）** 常用于 clock 的原因：物理上压 Cc，减小时钟串扰和 delay 不确定性。

### 2.5 SI 分析在流程里做什么

```
Route 完成
  → 抽寄生（含 Cc）→ SPEF
  → SI-aware STA / Noise 分析
  → 看 crosstalk delay、glitch
  → 修：spreading、NDR、插 buffer、upsizing、改 timing
```

Innovus / STA 常用查看：

```tcl
report_delay_calculation -from <point> -to <point> -crosstalk
```

用来看某段 path 的 delay 里，**有多少来自串扰**。

### 2.6 常见缓解手段

| 手段 | 作用 |
|------|------|
| **加大 spacing / wire spreading** | 减小 Cc |
| **NDR（clock 等关键网）** | 宽线大间距，降串扰 |
| **insert_buffer / upsizing** | 加强 victim 驱动，压噪声 |
| **Shielding（屏蔽线）** | 关键信号两侧加 VSS/VDD 屏蔽 |
| **避免长平行走线** | 减少耦合长度 |
| **Post-route SI 分析 + ECO** | 针对热点修 |

### 2.7 SI 面试一句话

> SI 管信号波形完整性；后端核心是 Crosstalk：Aggressor 经 Cc 干扰 Victim，可导致 glitch（功能）或 delta delay（时序）。修法包括加大间距、NDR、buffer/upsizing、屏蔽等。

---

## 三、DFM 与 SI 怎么区分、又怎么相关

| | DFM | SI |
|--|-----|-----|
| **目标** | 良率、可制造性 | 功能/时序电气正确 |
| **典型问题** | density、via、antenna、CMP | crosstalk、glitch、delta delay |
| **典型修法** | fill、double via、wire widen | spreading、NDR、buffer |
| **主要检查** | DFM deck / Calibre | SI-aware STA / noise report |

**相关点（容易搅在一起）：**

1. **Wire spreading** 既利于制造（DFM），也减小 Cc（SI）  
2. **Metal fill** 属 DFM，但改变寄生 → 影响 SI/STA，fill 后要重抽 SPEF  
3. **Wire widening** 常标成 DFM，也可能改变 delay 与耦合  

记忆：

> **DFM 问：这版图好不好造？**  
> **SI 问：这根线上的信号会不会被邻居带坏？**

---

## 四、在后端流程中的位置（合看）

```
Placement → CTS → Route
                    ├─ Detail Route / DRC
                    ├─ DFM：fill、via、widen、antenna …
                    ├─ 抽 SPEF（含 Cc）
                    ├─ SI / Noise / Crosstalk STA
                    └─ Timing Signoff → GDS
```

培训笔记顺序也常是：**Route → DFM（wire widen）→ SI Analysis → Chip Finish**。

---

## 五、延伸阅读

- [19 - DFM 入门](../../19-dfm-入门.md)
- [SI Analysis：Crosstalk](../2026_07_14/si-analysis-crosstalk.md)
- [吾爱 IC 培训笔记（三）§10.5 DFM / §11 SI](../2026_07_13/three-2026-07-13.md)
- [NDR 与时钟树综合](../2026_07_13/ndr-in-cts.md)
- [47 - RC 模型入门 · 耦合电容 Cc](../../47-rc-model-入门.md)
- [21 - StarRC 入门](../../21-starrc-入门.md)
- [本目录 · generateRCFactor](./generate-rc-factor.md)
