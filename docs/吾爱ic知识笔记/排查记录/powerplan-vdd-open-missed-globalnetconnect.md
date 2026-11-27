# Powerplan：`verifyConnectivity -net VDD` 报 25 个 Open

> 日期：2026-08-13  
> 来源：学习排查整理  
> 阶段：Powerplan（打 Stripe 之后）

---

## 问题

打完 Power Stripe 后执行：

```tcl
verifyConnectivity -noAntenna -noSoftPGConnect -noUnroutedNet -error 1000000 -net VDD
```

Violation Browser 出现 **25 个 Connectivity Open**（全是 **VDD**）。

根因：Powerplan 前 **没有执行** `clearGlobalNets` / `createPGPin` / `globalNetConnect` 这一组指令。

---

## 现象

![Violation Browser：VDD Connectivity Open × 25](./images/vdd-connectivity-open-25.png)

| 项 | 内容 |
|----|------|
| 检查命令 | `verifyConnectivity … -net VDD` |
| Browser 分类 | **Verify → Connectivity → Open** |
| 数量 | **25** |
| OBJECT1 | 均为 **VDD** |
| 分布 | 坐标呈条带状分布，像多条 stripe 相关悬空 |

含义：**VDD 网上有多处该通未通（open / floating）**，不是 Spacing 类几何 DRC。

---

## 原因分析

### 直接原因（本例确认）

漏做了全局电源 **逻辑绑定**：

![漏执行的 globalNetConnect 脚本](./images/globalNetConnect-missed.png)

```tcl
clearGlobalNets

createPGPin VDD
createPGPin VSS

globalNetConnect VDD -type pgpin -pin {VDD} -inst *
globalNetConnect VSS -type pgpin -pin {VSS} -inst *
```

| 没做会怎样 | 说明 |
|------------|------|
| 无 `createPGPin` / `globalNetConnect` | 实例 PG pin 与全局 net **VDD/VSS** 未建立逻辑归属 |
| 再打 Stripe | 金属可能画了，但工具侧 **供电连通关系不完整** → `verifyConnectivity` 大量 **Open** |

标准顺序应是：

```
clearGlobalNets → createPGPin → globalNetConnect
        ↓
再 Ring / Stripe / Via / sroute
        ↓
verifyConnectivity / verify_PG_short
```

本例是 **先打了 Stripe，前面绑定步骤跳过了**。

### 其它也可能叠加（排查时一并看）

即使补了 `globalNetConnect`，若仍有 Open，再查：

| 可能 | 说明 |
|------|------|
| Stripe 未接到 Ring | 条带够不着 core ring |
| 异层无 Via | Stripe 与 Ring 不同层，缺 via 仍电气开路 |
| 未 sroute | follow-pin / 与主网连通未做完 |

---

## 解决步骤

### 1. 补上全局绑定（必须）

在 Innovus 中执行：

```tcl
clearGlobalNets

createPGPin VDD
createPGPin VSS

globalNetConnect VDD -type pgpin -pin {VDD} -inst *
globalNetConnect VSS -type pgpin -pin {VSS} -inst *
```

### 2. 视情况重建 / 补连通 PG 几何

若 Stripe 是在未 connect 状态下打的，建议：

```tcl
# 可选：清掉旧 stripe/followpin 后重打（更干净）
editDelete -shape STRIPE
editDelete -shape FOLLOWPIN
```

然后按流程重做：

1. （可选）`source /data/scripts/innovus_via_defint/innovus_via_defint.tcl` 减轻打孔过密  
2. Add Ring（若还没有）  
3. Add Stripes（保证接到 Core ring）+ Via  
4. SRoute Follow Pin（若需要）  

GUI 见：[Powerplan GUI](../../innovus/powerplan-gui.md)

### 3. 再验证

```tcl
verifyConnectivity -noAntenna -noSoftPGConnect -noUnroutedNet -error 1000000 -net VDD
verifyConnectivity -noAntenna -noSoftPGConnect -noUnroutedNet -error 1000000 -net VSS
verify_PG_short -no_routing_blkg
```

期望：**Connectivity Open 清零**（或只剩可解释项），再继续 Calibre DRC 等。

---

## 经验总结

| 要点 | 内容 |
|------|------|
| 现象 | VDD `verifyConnectivity` → 多条 **Open** |
| 根因 | 漏跑 **`globalNetConnect`（及 clear/createPGPin）** |
| 修复 | 先补逻辑绑定，再必要时重打 Stripe/Via，再 verify |
| 预防 | Powerplan **第一步**就做 global net connection，再画金属 |

一句话：

> **先 `globalNetConnect` 再打 Stripe；漏做会导致 VDD Connectivity Open。补上绑定（必要时重打 PG）后再查连通。**

---

## 相关笔记

- [Global Net Connect 与信号/PG](../2026_08_08/global-net-connect-signal-vs-pg.md)
- [踩坑记录 · Route 后 DRC 爆 5 万条（假违例）](../../踩坑记录/routing-drc-50k-fake-pg-globalnetconnect.md) —— 同根因拖到 route 后的放大版
- [命令集合 · Powerplan](../../命令集合/powerplan-commnad.md)
- [Powerplan 任务](../powerplan/powerplan-task.md)
- [Net Floating](../powerplan/net-floating.md)
- [verify_PG_short](../../命令集合/verify-pg-short.md)
