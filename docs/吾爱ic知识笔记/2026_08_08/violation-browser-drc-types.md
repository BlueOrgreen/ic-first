# Violation Browser：NanoRoute DRC / Verify DRC / checkPlace DRC

> 日期：2026-08-10  
> 来源：学习问答整理

---

## 原话

> Violation Browser 包括 NanoRoute DRC、Verify DRC、checkPlace DRC。

---

## 解析

**Violation Browser** = Innovus 里集中查看、筛选、定位 **各类违例** 的 GUI 面板（不是单独一种检查命令）。

上面这句话的意思是：Browser 里能看到的 DRC/违例来源，至少常包括下面三类检查的结果——它们 **检查时机、对象不同**，但都可以汇总进同一个浏览器里看。

```
        ┌─ NanoRoute DRC   （布线过程/布线引擎相关）
verify →┤─ Verify DRC      （显式几何规则检查）
        └─ checkPlace DRC  （摆放合法性相关）
              ↓
      Violation Browser（统一浏览、跳转）
```

---

## 三类分别是什么

| 来源 | 大致做什么 | 常见阶段 |
|------|------------|----------|
| **NanoRoute DRC** | Detail Route / NanoRoute 布线时产生的 **绕线几何违例**（间距、短线、via 冲突等）；Search & Repair 主要在清这类 | **Route** 中 / 后 |
| **Verify DRC** | 对当前版图跑 **`verify_drc`**（或 Verify → Verify DRC），按 Tech 规则查线宽、间距、enclosure 等 | Powerplan / Route / Chip Finish 等任意需要验收几何时 |
| **checkPlace DRC** | **`checkPlace`（或同类摆放检查）** 发现的放置问题：重叠、出 row、不合法 site、密度相关等，界面上常归在 place 类 “DRC/violation” | **Placement** 后；ECO 插 cell / legalize 后也常再查 |

> 注意：这里的 “DRC” 有时是界面分类名；**checkPlace** 更偏 **placement legality**，和 Calibre/金属几何 DRC 不是同一套规则，但都会进 Violation Browser 方便统一看。

---

## 和流程的对应

| 阶段 | 更常看 Browser 里哪一类 |
|------|------------------------|
| Placement / refinePlace 后 | **checkPlace** |
| Detail Route / S&R 后 | **NanoRoute DRC** |
| 主动跑 `verify_drc` 后 | **Verify DRC** |
| ECO 插 BUF / 改线后 | 三类都可能更新，需再刷新/再跑检查 |

---

## 怎么用（概念）

1. 先跑对应检查（route / `verify_drc` / `checkPlace`）  
2. 打开 **Violation Browser**  
3. 按类型筛选（NanoRoute / Verify / Place…）→ 点违例 **跳转到版图位置** → 修（S&R、ecoRoute、挪 cell 等）  
4. 再检查，直到 Browser 清空或只剩可接受项  

---

## 一句话

> **Violation Browser = 违例汇总窗口；NanoRoute DRC、Verify DRC、checkPlace DRC 是三种常见来源——分别对应布线引擎违例、显式 verify_drc、摆放检查。**

---

## 相关笔记

- [Violation Browser 优先看 Short](./violation-browser-priority-short.md)
- [Route 后修 DRC（course）](./course.md)
- [有 DRC 加不上 Power Via](./drc-cannot-add-power-via.md)
- [命令集合 · verify_drc](../../命令集合/verify-drc.md)
- [Powerplan 查 DRC](../powerplan/powerplan-drc-purpose.md)
