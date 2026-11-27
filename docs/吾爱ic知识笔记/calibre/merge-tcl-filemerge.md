# Calibre `merge.tcl`：layout filemerge 合并 GDS

> 日期：2026-09-06  
> 来源：截图识别整理（picture-tcl）  
> 阶段：ChipFinish / streamOut 之后 → Calibre DRC·LVS 之前  
> 脚本示意路径：`~/Desktop/28/calibre/merge`（`merge.tcl`）

---

## 说明

Innovus `streamOut` 出来的 GDS 里，std cell / SRAM 等常常只是 **引用（abstract）**，没有完整内部几何。Calibre 做 DRC/LVS 前要用库与 IP 的 **真实 GDS** 和设计 GDS **merge** 成一份完整版图。

本笔记转录 `layout filemerge` 脚本，并附简要解析。

---

## 截图

![merge.tcl：layout filemerge](./images/calibre-merge-tcl.png)

---

## 命令转录

```tcl
layout filemerge \
-in ../../innovus/data/cortexa7core.gds2 \
-in /data/lib/gds/tcbn28hpcplusbwp40p140.gds \
-in /mnt/pdk/TSMCHOME/digital/Back_End/gds/tcbn28hpcplusbwp40p140cg_150a/tcbn28hpcplusbwp40p140cg.gds \
-in /data/lib/gds/tem5n28hpcplvta1024x32m4swso_110a.gds \
-in /data/lib/gds/tem5n28hpcplvta128x20m4swso_110a.gds \
-in /data/lib/gds/tem5n28hpcplvta128x30m4swso_110a.gds \
-in /data/lib/gds/tem5n28hpcplvta192x43m4swso_110a.gds \
-in /data/lib/gds/tem5n28hpcplvta2048x36m8swso_110a.gds \
-in /data/lib/gds/tem5n28hpcplvta512x31m4swso_110a.gds \
-topcell cortexa7core \
-mode overwrite \
-out ../../innovus/data/cortexa7core.merge_kwy.gds
```

> **转录注记**
> - 续行符 `\`、路径与 SRAM 文件名照图保留。
> - 图中高亮行为：`…/tcbn28hpcplusbwp40p140cg.gds`（cg 库 GDS）。
> - 输出名 `merge_kwy.gds` 中的 `kwy` 按图照录（或为个人后缀）。

---

## 解析

| 部分 | 含义 |
|------|------|
| **`layout filemerge`** | Calibre 把多份 layout（GDS/OASIS）合成一份 |
| **`-in …/cortexa7core.gds2`** | Innovus 导出的 **设计顶层** GDS |
| **`-in …/tcbn28hpcplusbwp40p140*.gds`** | **标准单元** 等库 GDS（含完整 cell 几何） |
| **`-in …/tem5n28hpcplvta*.gds`** | 各规格 **SRAM / Memory** IP 的 GDS |
| **`-topcell cortexa7core`** | 合并结果的顶层 cell 名 |
| **`-mode overwrite`** | 输出已存在则覆盖 |
| **`-out …/cortexa7core.merge_kwy.gds`** | 合并后的完整 GDS，供后续 Calibre DRC/LVS |

### 输入分类（本脚本）

```
设计 GDS（Innovus streamOut）
  + std cell 库 GDS
  + memory / macro GDS（多颗）
        ↓
layout filemerge
        ↓
merged GDS（完整几何）→ calibredrc / LVS …
```

### 流程位置

```
Innovus streamOut → *.gds2
        ↓
calibre/merge：make merge / 跑 merge.tcl
        ↓
innovus/data 下 *.merge*.gds
        ↓
calibre/drc：打开 merged + rule → nmDRC
```

项目里常见说法：去 **`calibre/merge`** 执行 **`make merge`**，在 data 下生成 merged 文件。见 [Powerplan 任务 · Calibre DRC 步骤](../powerplan/powerplan-task.md)。

---

## 一句话

> **`layout filemerge` = 设计 GDS + 库/IP GDS → 一份完整 merged GDS，给 Calibre 做物理验证。**

---

## 相关笔记

- [Powerplan 任务：Calibre DRC 打开 merged](../powerplan/powerplan-task.md)
- [ChipFinish 命令：streamOut](../chipFinish/chipfinish-commands.md)
- [ChipFinish 后 DIODMY / OD.S.14](../排查记录/chipfinish-drc-diodmy-ods14.md)
- [26 - GDS 入门](../../26-gds-入门.md)
- [25 - 物理验证入门](../../25-physical-verification-入门.md)
