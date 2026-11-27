# Violation Browser 看 DRC：优先看 Short

> 日期：2026-08-10  
> 来源：学习问答整理

---

## 原话

> 看 Violation Browser 的 DRC 时，优先看 Short。

---

## 配图（Verify → Geometry → Metal_Short）

![Violation Browser：Metal_Short / Metal1](./images/violation-browser-metal-short.png)

图示路径：

```
Verify
  └── Geometry
        └── Metal_Short
              └── Metal1(1)    ← 本例大量短路在 M1
```

右侧列表常见列：`LAYER`、`OBJECT1`、`OBJECT2`（如 `NET VSS` / `NET VDD` 与 instance port）。  
底部可看到 DRC/Report 文件名（如 `tdsp_core.viols.drc`、`tdsp_core.viols.rpt`）。

---

## 为什么优先看 Short

| 原因 | 说明 |
|------|------|
| **电气致命** | Short = 不该连的金属连在一起（如 VDD 碰信号、两 net 粘连）→ 功能/供电直接错 |
| **会掩盖其它问题** | 短路不修，后面 timing、IR、connectivity 都不可信 |
| **数量往往最多、最扎眼** | 图中 Verify 约 4191，其中 Metal_Short 就占 **4156**，应先啃这一类 |
| **修法路径清晰** | 对症：拉开/删重叠金属、改 via、ecoRoute、查 PG 与 signal 误连 |

其它类型（Influence_Spacing、MinStep、Off_Grid、Protrusion…）也要清，但 **先 Short，再 spacing/其它几何**。

---

## 建议查看顺序

```
1. Metal_Short / Short（各层，尤其 M1）
        ↓
2. 其它严重几何（大间距违例、via enclosure 等）
        ↓
3. Off_Grid / MinStep / Protrusion 等细节
        ↓
4. 再结合 Connectivity / PG short（若流程分开查）
```

操作习惯：

1. Violation Browser 左侧点开 **Verify → Geometry → Metal_Short → 某层**  
2. 勾选 **Auto Zoom / Show Selected / Blink Vio**，逐条跳到版图  
3. 看 `OBJECT1` / `OBJECT2` 是哪两条 net、哪个 instance  
4. 修完再 `verify_drc`，刷新 Browser  

---

## 一句话

> **Violation Browser 里看 DRC：先清 Short（尤其 Metal_Short），再处理其它几何违例。**

---

## 相关笔记

- [Violation Browser 三类来源](./violation-browser-drc-types.md)
- [Route 后修 DRC（course）](./course.md)
- [有 DRC 加不上 Power Via](./drc-cannot-add-power-via.md)
- [verify_PG_short](../../命令集合/verify-pg-short.md)
