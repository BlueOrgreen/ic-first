# 项目典型案例（面试提纲）

> 来源：课程 / 面试材料截图整理  
> 用途：项目经历深挖提纲；各条后续可单独展开成案例笔记

[← 面试汇总目录](./README.md) | [返回文档索引](../README.md)

---

## 原图

![项目典型案例](./images/interview-case-project-typical.png)

---

## 案例清单

### 1. **PG Open Issue 和修复**


### 2. **Powerplan PG DRC 和 PG Mesh 对绕线的影响**


### 3. **模块分布问题**（Timing Path data path 上有很多 inverter、buffer 案例）


### 4. **PR 各个阶段 Timing 一致性，PR 和 PT 之间的 Timing 一致性**


### 5. **优化 PPA 尝试的各种方法**（useful skew、Early Clock Flow、Group Path、High Effort Flow、Special NDR 约束特殊 net）以及效果

Group Path: 对某些关键路径path用 lvt


### 6. **通过手工插 buffer、upsize cell、clock tree eco 方法来修复 DMSA 修不掉的 timing path**（材料中标红，重点案例）


### 7. **Calibre DRC 典型案例**


### 8. **Calibre LVS 典型问题，Debug 分析思路和修复过程**

---

## 相关已有笔记（可先串读）

| 案例方向 | 相关文档 |
|----------|----------|
| PG / Mesh / 绕线 | [Powerplan PG DRC](../吾爱ic知识笔记/powerplan/powerplan-drc-purpose.md)、[Special vs Signal Route](../吾爱ic知识笔记/2026_09_05/special-route-vs-signal-route.md) |
| 模块分布 / Region | [Module Constraint](../吾爱ic知识笔记/2026_07_27/module-constraints-softguide-fence.md)、[Congestion 何时看](./10-congestion-when-to-check.md) |
| PR / PT Timing 一致 | [Place/CTS/Route Timing 一致性](./15-place-cts-route-timing-consistency.md)、[Innovus vs PT Uncertainty](../吾爱ic知识笔记/starrc/innovus-vs-pt-uncertainty-consistency.md) |
| PPA / useful skew / NDR | [CTS useful skew](../吾爱ic知识笔记/cts/basic.md)、[PT NDR 排查](../吾爱ic知识笔记/pt/pt-command.md) |
| 手工 ECO / DMSA | [DMSA ECO Flow](../吾爱ic知识笔记/eco/dmsa-eco-flow.md)、[ecoRoute](../吾爱ic知识笔记/eco/ecoroute.md) |
| Calibre DRC / LVS | [PV 面试卡片](<./PV面试卡片 |DRC,ERC,LVS检查.md>)、[layout filemerge](../吾爱ic知识笔记/calibre/merge-tcl-filemerge.md) |
