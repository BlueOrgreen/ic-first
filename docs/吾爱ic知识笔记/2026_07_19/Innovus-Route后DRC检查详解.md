# Innovus Route 后 DRC（Design Rule Check）详解

## 什么是 DRC

DRC（Design Rule
Check，设计规则检查）用于检查版图是否满足晶圆厂（Foundry）的制造规则。

Route 完成后，即使逻辑正确、Timing 全部满足，如果 DRC
不通过，芯片仍可能无法制造或良率很低。

## 为什么 Route 后必须检查 DRC

布线完成后，Metal、Via 都已经确定，需要满足 Foundry 的设计规则，例如：

-   Metal 最小宽度（Min Width）
-   Metal 最小间距（Min Spacing）
-   Via 间距（Via Spacing）
-   最小金属面积（Min Area）
-   Enclosure
-   End Of Line（EOL）

违反规则可能导致：

-   Short（短路）
-   Open（开路）
-   金属断裂
-   制造失败
-   良率下降

## 常见 DRC 类型

### 1. Spacing

不同 Metal 间距小于工艺要求。

### 2. Width

Metal 宽度小于最小宽度。

### 3. Short

不同 Net 意外连接。

### 4. Open

应连接的网络没有连接。

### 5. Via Spacing

Via 之间距离不足。

### 6. Min Area

金属面积小于工艺最小要求。

### 7. End Of Line (EOL)

线尾距离不足。

### 8. Enclosure

Metal 对 Via 包围不足。

### 9. Notch

出现过小凹槽。

## Innovus 中检查 DRC

GUI：

    Verify
      └── Verify DRC

命令：

``` tcl
verify_drc
```

或

``` tcl
verify_drc -report drc.rpt
```

## 出现 DRC 后如何处理

典型流程：

``` text
Route
 ↓
Verify DRC
 ↓
Violation ?
 ↓
Fix
 ↓
Verify DRC
 ↓
直到 0 Violation
```

修复方法：

-   ECO Route
-   调整走线
-   调整 Via
-   增加间距
-   修改 Blockage
-   调整 Cell / Macro

## 为什么 Router 后仍可能有 DRC

-   Routing 为启发式算法
-   特殊网络（Power、Clock）
-   ECO 修改
-   Signoff 规则更严格

## Route 后完整检查流程

  检查项           作用
  ---------------- -----------------
  DRC              制造规则检查
  Connectivity     Open/Short 检查
  Post-Route STA   Setup/Hold
  RC Extraction    提取寄生参数
  Antenna Check    天线效应
  Metal Fill       金属密度
  LVS              版图与网表一致

## 总结

DRC 是保证芯片可制造性的核心检查。Route 完成后应修复所有 DRC，再进行 RC
提取、STA 与 Signoff 验证。
