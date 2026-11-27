# CTS 崩溃：PlaceDB / CCOpt / Legalize 基础概念与排查

> 日期：2026-07-16  
> 来源：学习问答整理 · 排查记录  
> 阶段：Innovus CCOpt / CTS · Legalization

---

## 问题

1. CTS 这一步 Innovus 直接崩溃，怎么分析问题在哪？  
2. 因为横向走向面积不够开了 row 间距，只要设置了 row 间距，到 CTS 就崩。  
3. **PlaceDB、CCOpt、Legalize** 这些基础概念是什么？和崩溃有何关系？

---

## 现象截图

![Innovus CTS/CCOpt：Legalization setup 后 SEGV，stack 含 PlaceDBFE](./images/cts-ccopt-segv-legalize.png)

| 项 | 内容 |
|----|------|
| 工具 | Cadence Innovus **20.1** |
| 日志 | `innovus.logdebug`（`~/TG00PR/innovus`） |
| 流程位置 | `optDesignGlobalRouteStep` 结束 → Rebuilding timing graph → **Legalization setup（cell based）** |
| 错误 | `Innovus terminated by internal (SEGV) error/signal` |
| Stack 关键符号 | `PlaceDBFE::setHybridDesignPattern` / `readRowsFromSP` / `readTestBenchFromSPLight` |
| eGR 拥塞 | Overflow 约 **17.89% H + 22.30% V**（前一轮约 14%/12%） |
| 内存 | 崩前约 **4466 MB**（不太像典型 OOM） |
| 复现条件 | **设置 row 间距后**，进 CTS/CCOpt 必崩 |

---

## 解答概要

**崩的不是“建树算法算挂了”，而是 CCOpt 流程里 Legalize 去读 PlaceDB/Row 时 SEGV。**  
一设 row 间距就崩 + stack 点名 `PlaceDBFE`/`readRowsFromSP` → 优先怀疑 **row 间距把棋盘（PlaceDB）弄脏了**，而不是 skew 目标太紧。

口诀：

> **CCOpt 是做事的人，Legalize 是摆正棋子，PlaceDB 是棋盘。**  
> 棋盘坏了，摆正时崩——别先怪建树算法。

---

## 1. PlaceDB（Placement Database）

**是什么：** Innovus 内部的**摆放数据库**——工具脑子里「哪些地方能摆 cell、怎么对齐」的那份模型。

大致包含：

| 内容 | 含义 |
|------|------|
| **Site / Row** | 标准单元只能落在哪些行、哪个格子上 |
| **Blockage / Halo** | 哪里禁摆、哪里限密度 |
| **已摆 cell 的坐标与朝向** | 当前物理位置 |
| **合法化规则** | 对齐 site、不重叠、不越界、满足 height 等 |

日志里的 **PlaceDBFE**（Placement DB Front-End）就是访问这份库的引擎：

- `readRowsFromSP`：从内部结构读 row  
- `setHybridDesignPattern`：设置/识别混合 row 模式（不同 site、gap、多高度等）

**直觉：** PlaceDB 不是网表，也不是 DEF 文件本身，而是运行时根据 **Tech LEF site + floorplan row + blockage** 建出来的「棋盘」。  
Row 一改歪（比如非法 row 间距），PlaceDB 就可能坏；后面谁读它（尤其 legalize）谁倒霉。

---

## 2. Legalize（合法化）

**是什么：** 把 cell 从「大概位置」挪到 **物理上合法** 的位置。

Placement / CTS / ECO 常常先给出近似坐标（甚至重叠、不对齐 site），legalize 负责：

```
非法/粗糙位置
    → 对齐到 row/site
    → 消除重叠
    → 避开 blockage / macro / halo
    → 满足 multi-height、方向等规则
合法、可进后续 route 的 placement
```

Innovus 里常见入口：

| 命令/场景 | 作用 |
|-----------|------|
| `refinePlace` | 显式做一轮 legalize / 微调 |
| Placement 结束时 | 自动 legalize |
| **CCOpt 插 clock buffer 后** | 必须 legalize，否则新 cell 可能非法 |
| ECO 后 `legalize placement` | 改完网表再摆正 |

日志里的 **cell based legalization** = 按 cell 为单位做合法化，是 CCOpt/opt 流程里的常规步骤。

**和 PlaceDB 的关系：** Legalize **完全依赖 PlaceDB 的 row/site 规则**。PlaceDB 里 row 有非法 gap/错位，legalize 一启动就可能 SEGV 或报大量 illegal。

---

## 3. CCOpt（Clock Concurrent Optimization）

**是什么：** Innovus 的 **时钟树综合 + 时钟相关优化** 引擎；命令一般是 `ccopt_design`。

传统 CTS 大致是「先建树，再优化」；**CCOpt** 强调在建树过程中同时考虑：

- 插哪些 clock buffer/inverter  
- skew / latency / transition  
- 与 data path 的 concurrent 优化（视模式）  
- 早期 global route（eGR）估拥塞与线长  

CCOpt 典型内部节奏：

```
建树 / 插大量 clock cell
    → 更新 timing graph
    → Early Global Route（估绕线）
    → Legalize（新 cell 必须落合法位置）  ← 本次崩在这
    → 再 opt / 再迭代 …
```

**为什么 floorplan/row 有问题，往往到 CTS 才爆：**  
Placement 阶段 cell 相对少，还能凑合；CCOpt 突然塞进大批 clock cell，legalize 压力和读 PlaceDB 的次数暴增。

---

## 4. 三者关系

```
Floorplan 建 Row / Halo / Blockage
        ↓
   构建 PlaceDB（棋盘规则）
        ↓
   Placement 摆 std cell ──→ Legalize 摆正
        ↓
   CCOpt（ccopt_design）
        │
        ├─ 插 clock cell（网表+坐标变了）
        ├─ eGR 估拥塞
        └─ Legalize ← 再读 PlaceDB / Row
                ↓
           合法后继续 CTS/opt
```

| 概念 | 层级 | 一句话 |
|------|------|--------|
| **PlaceDB** | 内部数据 | 「棋盘」：row/site/禁区 |
| **Legalize** | 动作 | 按棋盘把棋子摆到合法格 |
| **CCOpt** | 流程引擎 | 建时钟树时不断「下棋 + 合法化 + 估绕线」 |

### 和相近词别混

| 词 | 别当成 |
|----|--------|
| **Placement** | 整阶段「摆 std cell」；legalize 只是其中一步 |
| **CTS** | 泛指时钟树综合；Innovus 里具体引擎常是 CCOpt |
| **optDesign** | 更广的时序/DRC 优化；CCOpt 内部也会调类似步骤 |
| **Global Route / eGR** | 估绕线拥塞，不负责把 cell 对齐 site |

---

## 5. 和本次崩溃的对应

| 日志 / 现象 | 含义 |
|-------------|------|
| `Using cell based legalization` | CCOpt 正在 legalize |
| `PlaceDBFE` / `readRowsFromSP` | legalize 去读 row 棋盘 |
| 一设 row 间距 CTS 就崩 | gap 破坏 PlaceDB / hybrid pattern |
| eGR overflow 17–22% | 横向资源本就紧；开 row gap 是在治拥塞，但方式踩雷 |
| 内存 ~4.5GB | 暂不优先怀疑 OOM |

拉大 row 间距的本意是多留**行间水平通道**，但非 abut 的 row 容易导致：

| 风险 | 后果 |
|------|------|
| gap 不是 site/row height 的合法整数关系 | hybrid pattern / row DB 不一致 |
| 中间空隙没有合法 site，却被当成可摆区 | legalize 读写 row 异常 → SEGV |
| power rail 不再 abut | follow-pin / sroute 假设被打破 |
| multi-height / tap / endcap 跨 row 规则乱 | PlaceDBFE 初始化失败 |

---

## 6. 排查步骤（建议顺序）

### 6.1 对照实验

| 实验 | 预期 |
|------|------|
| A：row abut（间距=0）→ `checkPlace` → `refinePlace` → `ccopt_design` | 应能过 CTS（或不 SEGV） |
| B：有 row 间距的 db → 只跑 `checkPlace` / `refinePlace` | 若这里就崩 → 坐实是 row，不是 CTS |
| C：`report_row` / GUI 看 gap | 看间距是否均匀、site/方向是否异常 |

```tcl
checkFPlan
checkPlace
report_row
refinePlace   ;# 若这里就 SEGV，更不用怪 ccopt
```

### 6.2 横向不够时更稳的修法

1. 加大 die / 降 utilization  
2. 拉开 macro、加大 halo、加宽 channel  
3. partial blockage / density screen 压局部 dens  
4. 调整电源 strap，避免把横向 track 吃光  
5. **仅当库+工具文档明确支持** 时再用官方方式建 row gap，并重建 row → 重 place → 验证 `refinePlace` 通过后再进 CTS

### 6.3 若必须保留 gap

- 用原生流程**重建** floorplan row，不要在已 place 设计上硬改  
- 改完 row 后**重新 placement**  
- CTS 前强制 `checkPlace` + `refinePlace` + `saveDesign`  
- 仍崩 → 按 Innovus 20.1 + row gap + CCOpt legalize 提 Cadence SR；项目主路径改用「无 gap + 更大 channel」

---

## 延伸阅读

- [24 - CTS 入门](../../24-cts-入门.md)
- [37 - Row 与 Site 入门](../../37-row-site-入门.md)
- [Floorplan 要做哪些事情](../floorplan/floorplan-tasks.md)
- [Placement Blockage 和 Halo](../2026_07_16/placement-blockage-and-halo.md)
