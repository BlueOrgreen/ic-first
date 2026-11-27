# `verify_drc`

> 工具：Cadence Innovus  
> 来源：学习截图命令整理

---

## 命令

```tcl
verify_drc
```

截图会话示例：

```text
innovus 236> verify_drc
*** Starting Verify DRC (MEM: 2689.4) ***
```

`MEM: 2689.4` 表示启动检查时工具占用的内存（约 MB 量级，以当时会话为准），属状态信息。

---

## 一句话

跑 **DRC（Design Rule Check，设计规则检查）**：查版图金属/via 等几何是否违反工艺规则（线宽、间距、enclosure 等），不只查「电通不通」。

---

## 为什么 short 查完还要做 DRC

Powerplan 后常见检查顺序：

```
verifyConnectivity（special）  → 有没有断（floating / 开路）
        ↓
verify_PG_short                → 有没有短（VDD↔VSS 等）
        ↓
verify_drc                     → 几何规则过不过（线宽、间距…）
```

| 检查 | 回答的问题 |
|------|------------|
| Connectivity | 该连的连上了吗？ |
| PG short | 不该连的碰到了吗？ |
| **DRC** | 即使电气「对」，几何是否违反 foundry 规则？ |

例如：两根线间距小于最小 spacing——**未必已经短路**，但 **DRC 违规**，制造/可靠性不过；线太细可能过 EM/工艺规则，也不只靠 short 检查能抓全。

所以：**short 查电气短路；DRC 查物理规则。** 两者都要。

相关：[verify_PG_short](./verify-pg-short.md)、[verifyConnectivity special](./verify-connectivity-special-vdd.md)

---

## `verify_drc` 大致查什么

（具体规则来自 tech LEF / DRF / 工艺文件，项目不同略有差异。）

| 类别 | 例子 |
|------|------|
| **Width** | 金属/via 过细 |
| **Spacing** | 同层金属间距不够 |
| **Enclosure / Overlap** | via 被金属包住不够 |
| **Short 相关几何** | 某些短路也会以 DRC 形式出现（与 verify_PG_short 互补） |
| 其它 | 工艺规定的 notch、min area 等 |

Powerplan 阶段重点看：**Ring / Stripe / Via / Rail** 相关违规；信号详细布线后还会再跑更全的 DRC。

---

## 流程位置（Powerplan 后）

```
打完 PG（物理供电路径）
    ↓
连通性 + PG short
    ↓
verify_drc          ← Innovus 内建 DRC（实现阶段、快速迭代）
    ↓
修违例（加宽、拉开间距、补 via…）
    ↓
再进 Placement / 后续
    ↓
… 流片前 Signoff …
    ↓
Calibre DRC          ← 验收 / 签核（foundry 认可的正式结果）
```

---

## 为什么还要去 Calibre 查 DRC

培训里常说：

> 还需要去 **Calibre** 查 DRC，因为 **Calibre 是验收工具**。

| | **Innovus `verify_drc`** | **Calibre DRC** |
|--|-------------------------|-----------------|
| 角色 | P&R **实现工具里的**规则检查 | **物理验证 / Signoff（验收）** 工具 |
| 目的 | 做 PG、布线时 **快速发现、快速改** | 流片前 **正式签核**，对 foundry / 项目验收负责 |
| 规则 deck | 与实现库/tech 绑定，偏实现友好 | 通常用 foundry 下发的 **正式 DRC deck** |
| 能否代替签核 | **不能** 单靠它当最终验收 | 多数项目以 Calibre（或指定 PV 工具）结果为准 |

要点：

1. **`verify_drc` 必要，但不等于验收通过**——实现阶段用来收敛违例。  
2. **Calibre 才是（或之一）验收/签核工具**——最终「DRC clean」要以 Calibre 报告为准。  
3. 两边规则/引擎不完全相同，Innovus 过了、Calibre 仍可能报；修 Calibre 违例时回 Innovus 改版图，再导出去查。

（部分公司签核用 Mentor **Calibre**，也有用 Cadence **Pegasus** 等；口语「去 Calibre 查」= 去 **Signoff PV** 跑正式 DRC。）

延伸：[25 - Physical Verification 入门](../25-physical-verification-入门.md)、20 - Signoff 入门、[Powerplan 查 DRC 的目的](../吾爱ic知识笔记/powerplan/powerplan-drc-purpose.md)

---

## 注意点

- Innovus 内 `verify_drc` = **实现阶段 DRC**；**验收**还要跑 **Calibre（或项目指定的 PV）DRC**  
- 报告违例后需结合 GUI 定位层与坐标再改 PG 或布线  
- 可加选项缩小范围（如指定 layer、区域），以当前版本 `man verify_drc` / help 为准  

---

## 面试一句话

> Powerplan 后先查连通和 PG short，再用 Innovus `verify_drc` 做实现阶段规则检查；流片验收还要跑 **Calibre DRC**，因为 **Calibre 是签核/验收工具**，`verify_drc` 不能替代正式 PV。
