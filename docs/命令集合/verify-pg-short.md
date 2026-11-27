# `verify_PG_short -no_routing_blkg`

> 工具：Cadence Innovus  
> 来源：学习截图命令整理

---

## 命令

```tcl
verify_PG_short -no_routing_blkg
```

截图会话示例：

```text
innovus 230> verify_PG_short -no_routing_blkg
```

（提示符可能显示为 `us 230>`，即为 Innovus 会话。）

---

## 一句话

检查 **Power / Ground（PG）网络之间有没有短路（short）**——例如 VDD 与 VSS、或不同电源网的金属 shape 在不该连通处碰到一起。

和「供上电」的连通检查互补：

| 检查 | 关注 |
|------|------|
| `verifyConnectivity -type special` | 该通的有没有通（开路 / floating） |
| **`verify_PG_short`** | 不该通的有没有通（**短路**） |

---

## 逐项拆解

| 部分 | 含义 |
|------|------|
| `verify_PG_short` | Verify **PG Short**：查电源地（及各 PG net）之间的短路 |
| `-no_routing_blkg` | **忽略 routing blockage**（布线阻挡区）参与/干扰本次检查 |

截图上方可见同类选项片段（如 `…_blkg -no_routing_blkg`），表示检查时可关掉某些 blockage 相关干扰，让报告聚焦真实 PG 金属相碰。

---

## 在查什么（和「同层不同 net 的 shape」）

PG short 典型场景：

```
同一层金属上：
  VDD 的 shape ════╗
                   ╠══ 碰到了 → SHORT
  VSS 的 shape ════╝
```

不同 net 可以同层有 shape，但 **不能非法相碰**；`verify_PG_short` 就是抓这类 **电源地短路**。

相关概念可对照：不同 net 同层 metal shape 的正常 vs 短路。

---

## 流程位置

```
Powerplan：打 Ring / Stripe / Via / Rail / sroute
        ↓
verifyConnectivity … -net VDD/VSS   ← 有没有断（floating）
        ↓
verify_PG_short …                   ← 有没有短（VDD↔VSS 等）
        ↓
verify_drc                          ← 线宽/间距等几何规则
        ↓
通过后再往下做 Placement / 信号布线等
```

DRC 见：[verify_drc](./verify-drc.md)
---

## 和相关命令对照

| 命令 | 作用 |
|------|------|
| [verifyConnectivity special](./verify-connectivity-special-vdd.md) | Special net **连通**（开路） |
| **`verify_PG_short`** | PG **短路** |
| [verify_drc](./verify-drc.md) | **设计规则**（线宽、间距等） |
| [Net Floating](../吾爱ic知识笔记/powerplan/net-floating.md) | Floating = 悬空/开路，与 short 相反 |

---

## 注意点

- 查出 short 后要回到版图看是哪一层、哪两段 shape 相交（常与 stripe/via/sroute 重叠有关）  
- 多电源域时，不同电源网（如 `VDD` 与 `VDD_LOCAL`）若错误短接也会被此类检查盯上（以工具规则与 net 分类为准）  
- `-no_routing_blkg` 只影响 **是否考虑 routing blockage**；不等于关掉所有 blockage  

---

## 面试一句话

> `verify_PG_short` 查电源地有没有短路；`-no_routing_blkg` 表示检查时不考虑 routing blockage。Powerplan 后常与 `verifyConnectivity`、[`verify_drc`](./verify-drc.md) 一起做：断路、短路、几何规则都要过。
