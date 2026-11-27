# Innovus：`restoreDesign` 的作用与 GUI 操作

> 日期：2026-07-19  
> 来源：学习问答整理

---

## 问题

Innovus 的 `restoreDesign` 作用是什么？在 GUI 界面里怎么操作？

---

## 解答

**`restoreDesign`** 用来把之前 **`saveDesign` 存下来的 Innovus 设计数据库** 重新加载进工具，相当于「打开存档」，从断点继续做，而不必重新 `init_design` 跑完前面所有步骤。

---

## 1. 作用是什么

| 项目 | 说明 |
|------|------|
| **做什么** | 恢复已保存的设计状态（网表、floorplan、placement、CTS、route 等当时存进去的内容） |
| **配套命令** | 先 `saveDesign xxx.enc`，后 `restoreDesign xxx.enc` |
| **典型用途** | 关机/崩溃后接着做；对比 PreCTS/PostCTS；调试时回到某阶段 |
| **不是什么** | 不是读 Verilog；不是 `source` 整个 flow 脚本从头跑 |

类比：

```
saveDesign   ≈ 存盘（生成 .enc + .enc.dat）
restoreDesign ≈ 读档（把存盘状态装回 Innovus）
```

常见文件形态：

```
prects.enc          ← 恢复脚本/入口（小文件）
prects.enc.dat/     ← 真正的设计数据库目录（大）
```

命令行示例：

```tcl
saveDesign prects.enc
# ... 关掉 Innovus 或崩了之后 ...
restoreDesign prects.enc
# 有的写法带设计名：
# restoreDesign prects.enc top
```

---

## 2. 和相关命令的区别

| 命令 | 作用 |
|------|------|
| `init_design` / 读 netlist+SDC+LEF | **从头建库**，从综合结果导入 |
| `saveDesign` | 把当前内存里的设计**存到磁盘** |
| `restoreDesign` | 把磁盘上的存档**读回内存** |
| `source run.tcl` | 执行 Tcl 脚本（可能包含 save/restore） |
| `read_db`（Common UI 模式） | 新界面下类似的读库方式 |

注意：restore 回来的是**存档那一刻**的状态；存档之后改过的 SDC/脚本不会自动带上，需要再 source 或手工改。

---

## 3. GUI 里怎么操作

经典 Innovus GUI：

1. 启动 Innovus，打开主窗口  
2. 菜单：**File → Restore Design**  
3. 在 Restore Design 对话框里：  
   - **Data Type** 选 **Innovus**（不要选成 DEF/其它）  
   - **Browse** 选你的 `xxx.enc` 文件  
4. 点 **OK / Open**，等加载完成  
5. 用 **Fit** 看版图是否出来，再继续后续操作  

对应存盘：

- **File → Save Design**  
- Data Type 同样选 **Innovus**  
- 指定文件名（如 `prects.enc`）

命令行等价：

```tcl
restoreDesign ./prects.enc
```

---

## 4. 实操注意点

| 注意 | 说明 |
|------|------|
| 选 `.enc` | 一般点 `.enc` 入口文件；`.dat` 是数据目录，由工具自动关联 |
| 版本一致 | 尽量用**同一大版本** Innovus 存/读，跨版本可能不兼容 |
| 路径 | `.enc` 里常写相对路径，换目录 restore 可能失败，尽量在原目录开 |
| 当前已有设计 | 若已 load 过设计，restore 可能覆盖或提示；不确定时先新开一个 Innovus 再 restore |
| 崩溃恢复 | CTS 崩之前若 `saveDesign` 过，可用 restore 回到崩前状态继续分析 |

---

## 5. 面试一句话

> **`restoreDesign` = 加载 `saveDesign` 存下的 Innovus 数据库（`.enc` / `.enc.dat`），从某阶段断点继续。**  
> GUI：**File → Restore Design → Data Type: Innovus → 选 .enc → OK**。

---

## 延伸阅读

- [本目录 · timeDesign -preCTS](./timedesign-prects.md)
- [CTS SEGV 排查 · saveDesign](../排查记录/cts-ccopt-segv-placedb-legalize.md)
- [32 - Data Setup 入门](../../32-data-setup-入门.md)
- 04 - 后端流程与签核
